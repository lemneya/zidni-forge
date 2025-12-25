/**
 * HygenService - Programmatic wrapper for Hygen template engine
 * 
 * This service allows Zidni Forge to use Hygen templates programmatically,
 * integrating with our Block Assembler and Constitutional Gatekeeper.
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ConstitutionalGatekeeper, type FileChange } from './constitutionalGatekeeper';

const execAsync = promisify(exec);

// Types for Hygen templates
export interface HygenTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  generator: string;  // e.g., "component"
  action: string;     // e.g., "new"
  files: HygenTemplateFile[];
  prompts?: HygenPrompt[];
  metadata: {
    source: 'local' | 'github' | 'imported';
    sourceUrl?: string;
    author?: string;
    version?: string;
    tags: string[];
    framework?: string;  // flutter, react, node, etc.
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface HygenTemplateFile {
  filename: string;      // e.g., "index.ejs.t"
  content: string;       // The template content with frontmatter
  targetPath?: string;   // Parsed from frontmatter "to:"
  isInjection?: boolean; // Parsed from frontmatter "inject:"
}

export interface HygenPrompt {
  type: 'input' | 'select' | 'confirm' | 'multiselect';
  name: string;
  message: string;
  choices?: string[];
  default?: string | boolean;
}

export interface GenerationResult {
  success: boolean;
  files: GeneratedFile[];
  errors: string[];
  warnings: string[];
  validationResult?: {
    valid: boolean;
    violations: Array<{
      file: string;
      rule: string;
      severity: string;
    }>;
  };
}

export interface GeneratedFile {
  path: string;
  content: string;
  action: 'created' | 'injected' | 'modified';
}

export interface AppDNAContext {
  preferences: Record<string, string>;
  patterns: Record<string, string>;
  conventions: {
    naming: 'camelCase' | 'snake_case' | 'PascalCase' | 'kebab-case';
    fileStructure: 'flat' | 'feature-based' | 'layer-based';
    stateManagement?: string;
    authMethod?: string;
    apiStyle?: string;
  };
}

export class HygenService {
  private templatesDir: string;
  private outputDir: string;

  constructor(
    templatesDir: string = '/tmp/zidni-templates',
    outputDir: string = '/tmp/zidni-output'
  ) {
    this.templatesDir = templatesDir;
    this.outputDir = outputDir;
  }

  /**
   * Initialize the templates directory structure
   */
  async initialize(): Promise<void> {
    await fs.mkdir(this.templatesDir, { recursive: true });
    await fs.mkdir(this.outputDir, { recursive: true });
  }

  /**
   * Convert a Block to Hygen template format
   */
  convertBlockToHygen(block: {
    name: string;
    category: string;
    template: string;
    variables: string[];
    targetPath: string;
    isInjection?: boolean;
    injectAfter?: string;
  }): HygenTemplateFile {
    // Build frontmatter
    let frontmatter = `---\nto: ${block.targetPath}\n`;
    
    if (block.isInjection) {
      frontmatter += `inject: true\n`;
      if (block.injectAfter) {
        frontmatter += `after: ${block.injectAfter}\n`;
      }
    }
    
    frontmatter += `---\n`;
    
    return {
      filename: `${block.name.toLowerCase().replace(/\s+/g, '_')}.ejs.t`,
      content: frontmatter + block.template,
      targetPath: block.targetPath,
      isInjection: block.isInjection
    };
  }

  /**
   * Export templates to the filesystem for Hygen to use
   */
  async exportTemplate(template: HygenTemplate): Promise<string> {
    const templatePath = path.join(
      this.templatesDir,
      '_templates',
      template.generator,
      template.action
    );
    
    await fs.mkdir(templatePath, { recursive: true });
    
    // Write each template file
    for (const file of template.files) {
      const filePath = path.join(templatePath, file.filename);
      await fs.writeFile(filePath, file.content, 'utf-8');
    }
    
    // Write prompts if any
    if (template.prompts && template.prompts.length > 0) {
      const promptsContent = this.generatePromptsFile(template.prompts);
      await fs.writeFile(
        path.join(templatePath, 'prompt.js'),
        promptsContent,
        'utf-8'
      );
    }
    
    return templatePath;
  }

  /**
   * Generate prompts.js file for Hygen
   */
  private generatePromptsFile(prompts: HygenPrompt[]): string {
    const promptsArray = prompts.map(p => {
      let prompt: Record<string, unknown> = {
        type: p.type,
        name: p.name,
        message: p.message
      };
      
      if (p.choices) {
        prompt.choices = p.choices;
      }
      if (p.default !== undefined) {
        prompt.initial = p.default;
      }
      
      return prompt;
    });
    
    return `module.exports = {
  prompt: ({ inquirer }) => {
    return inquirer.prompt(${JSON.stringify(promptsArray, null, 2)});
  }
};`;
  }

  /**
   * Run a Hygen generator with given parameters
   */
  async runGenerator(
    generator: string,
    action: string,
    params: Record<string, string>,
    appDNA?: AppDNAContext,
    projectId?: number
  ): Promise<GenerationResult> {
    const result: GenerationResult = {
      success: false,
      files: [],
      errors: [],
      warnings: []
    };

    try {
      // Merge App DNA context into params
      const mergedParams = this.mergeAppDNAParams(params, appDNA);
      
      // Build the hygen command
      const paramString = Object.entries(mergedParams)
        .map(([key, value]) => `--${key} "${value}"`)
        .join(' ');
      
      const command = `cd ${this.outputDir} && HYGEN_TMPLS="${path.join(this.templatesDir, '_templates')}" npx hygen ${generator} ${action} ${paramString}`;
      
      // Execute hygen
      const { stdout, stderr } = await execAsync(command, {
        env: {
          ...process.env,
          HYGEN_TMPLS: path.join(this.templatesDir, '_templates')
        }
      });
      
      // Parse output to find generated files
      const addedFiles = stdout.match(/added: (.+)/g) || [];
      const injectedFiles = stdout.match(/inject: (.+)/g) || [];
      
      for (const match of addedFiles) {
        const filePath = match.replace('added: ', '').trim();
        const fullPath = path.join(this.outputDir, filePath);
        
        try {
          const content = await fs.readFile(fullPath, 'utf-8');
          result.files.push({
            path: filePath,
            content,
            action: 'created'
          });
        } catch {
          result.warnings.push(`Could not read generated file: ${filePath}`);
        }
      }
      
      for (const match of injectedFiles) {
        const filePath = match.replace('inject: ', '').trim();
        result.files.push({
          path: filePath,
          content: '', // Injection modifies existing file
          action: 'injected'
        });
      }
      
      // Validate generated files with Constitutional Gatekeeper
      if (projectId) {
        const gatekeeper = new ConstitutionalGatekeeper(projectId);
        await gatekeeper.loadRules();
        
        const fileChanges: FileChange[] = result.files.map(f => ({
          path: f.path,
          action: f.action === 'created' ? 'create' as const : 'modify' as const,
          content: f.content
        }));
        
        const validation = await gatekeeper.validate(fileChanges);
        
        const violations: Array<{ file: string; rule: string; severity: string }> = 
          validation.violations.map(v => ({
            file: v.file,
            rule: v.ruleValue,
            severity: v.severity
          }));
        
        result.validationResult = {
          valid: validation.valid,
          violations
        };
        
        if (violations.some(v => v.severity === 'critical')) {
          result.success = false;
          result.errors.push('Generated code violates critical rules');
          return result;
        }
      }
      
      if (stderr && !stderr.includes('Loaded templates')) {
        result.warnings.push(stderr);
      }
      
      result.success = true;
      
    } catch (error) {
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : String(error));
    }
    
    return result;
  }

  /**
   * Merge App DNA preferences into template parameters
   */
  private mergeAppDNAParams(
    params: Record<string, string>,
    appDNA?: AppDNAContext
  ): Record<string, string> {
    if (!appDNA) return params;
    
    const merged = { ...params };
    
    // Add preferences as params if not already set
    for (const [key, value] of Object.entries(appDNA.preferences)) {
      if (!merged[key]) {
        merged[key] = value;
      }
    }
    
    // Add conventions
    if (appDNA.conventions) {
      if (!merged.namingConvention) {
        merged.namingConvention = appDNA.conventions.naming;
      }
      if (!merged.fileStructure) {
        merged.fileStructure = appDNA.conventions.fileStructure;
      }
      if (appDNA.conventions.stateManagement && !merged.stateManagement) {
        merged.stateManagement = appDNA.conventions.stateManagement;
      }
      if (appDNA.conventions.authMethod && !merged.authMethod) {
        merged.authMethod = appDNA.conventions.authMethod;
      }
    }
    
    return merged;
  }

  /**
   * Import a template from a GitHub repository
   */
  async importFromGitHub(
    repoUrl: string,
    targetGenerator?: string
  ): Promise<HygenTemplate[]> {
    const templates: HygenTemplate[] = [];
    const tempDir = `/tmp/github-import-${Date.now()}`;
    
    try {
      // Clone the repository
      await execAsync(`git clone --depth 1 ${repoUrl} ${tempDir}`);
      
      // Look for _templates directory or common template patterns
      const templatesPath = path.join(tempDir, '_templates');
      const hasTemplates = await fs.access(templatesPath).then(() => true).catch(() => false);
      
      if (hasTemplates) {
        // It's a Hygen-compatible repo
        templates.push(...await this.parseHygenTemplates(templatesPath, repoUrl));
      } else {
        // Try to convert common project structures to templates
        templates.push(...await this.convertRepoToTemplates(tempDir, repoUrl, targetGenerator));
      }
      
    } catch (error) {
      throw new Error(`Failed to import from GitHub: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      // Cleanup
      await execAsync(`rm -rf ${tempDir}`).catch(() => {});
    }
    
    return templates;
  }

  /**
   * Parse existing Hygen templates from a directory
   */
  private async parseHygenTemplates(
    templatesPath: string,
    sourceUrl: string
  ): Promise<HygenTemplate[]> {
    const templates: HygenTemplate[] = [];
    
    try {
      const generators = await fs.readdir(templatesPath);
      
      for (const generator of generators) {
        const generatorPath = path.join(templatesPath, generator);
        const stat = await fs.stat(generatorPath);
        
        if (!stat.isDirectory()) continue;
        
        const actions = await fs.readdir(generatorPath);
        
        for (const action of actions) {
          const actionPath = path.join(generatorPath, action);
          const actionStat = await fs.stat(actionPath);
          
          if (!actionStat.isDirectory()) continue;
          
          const files = await fs.readdir(actionPath);
          const templateFiles: HygenTemplateFile[] = [];
          const prompts: HygenPrompt[] = [];
          
          for (const file of files) {
            const filePath = path.join(actionPath, file);
            const content = await fs.readFile(filePath, 'utf-8');
            
            if (file === 'prompt.js') {
              // Parse prompts (simplified)
              prompts.push(...this.parsePromptsFile(content));
            } else if (file.endsWith('.ejs.t') || file.endsWith('.t')) {
              templateFiles.push({
                filename: file,
                content,
                ...this.parseFrontmatter(content)
              });
            }
          }
          
          templates.push({
            id: `${generator}-${action}-${Date.now()}`,
            name: `${generator} ${action}`,
            description: `Imported from ${sourceUrl}`,
            category: generator,
            generator,
            action,
            files: templateFiles,
            prompts: prompts.length > 0 ? prompts : undefined,
            metadata: {
              source: 'github',
              sourceUrl,
              tags: [generator],
            },
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }
      }
    } catch (error) {
      console.error('Error parsing Hygen templates:', error);
    }
    
    return templates;
  }

  /**
   * Convert a regular repository to Hygen templates
   */
  private async convertRepoToTemplates(
    repoPath: string,
    sourceUrl: string,
    targetGenerator?: string
  ): Promise<HygenTemplate[]> {
    const templates: HygenTemplate[] = [];
    const generator = targetGenerator || 'imported';
    
    // Detect framework
    const framework = await this.detectFramework(repoPath);
    
    // Get all relevant files
    const files = await this.getRelevantFiles(repoPath, framework);
    
    if (files.length === 0) {
      throw new Error('No relevant template files found in repository');
    }
    
    const templateFiles: HygenTemplateFile[] = [];
    
    for (const file of files) {
      const relativePath = path.relative(repoPath, file);
      const content = await fs.readFile(file, 'utf-8');
      
      // Convert to Hygen template format
      const hygenContent = this.convertToHygenTemplate(content, relativePath, framework);
      
      templateFiles.push({
        filename: `${path.basename(relativePath)}.ejs.t`,
        content: hygenContent,
        targetPath: relativePath
      });
    }
    
    templates.push({
      id: `${generator}-new-${Date.now()}`,
      name: `${generator} scaffold`,
      description: `Converted from ${sourceUrl}`,
      category: generator,
      generator,
      action: 'new',
      files: templateFiles,
      metadata: {
        source: 'github',
        sourceUrl,
        tags: [framework || 'general'],
        framework
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    return templates;
  }

  /**
   * Detect the framework used in a repository
   */
  private async detectFramework(repoPath: string): Promise<string | undefined> {
    try {
      // Check for pubspec.yaml (Flutter)
      const hasPubspec = await fs.access(path.join(repoPath, 'pubspec.yaml')).then(() => true).catch(() => false);
      if (hasPubspec) return 'flutter';
      
      // Check for package.json
      const packageJsonPath = path.join(repoPath, 'package.json');
      const hasPackageJson = await fs.access(packageJsonPath).then(() => true).catch(() => false);
      
      if (hasPackageJson) {
        const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
        const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
        
        if (deps['react'] || deps['react-dom']) return 'react';
        if (deps['vue']) return 'vue';
        if (deps['@angular/core']) return 'angular';
        if (deps['next']) return 'nextjs';
        if (deps['express']) return 'express';
        
        return 'node';
      }
      
      // Check for requirements.txt (Python)
      const hasRequirements = await fs.access(path.join(repoPath, 'requirements.txt')).then(() => true).catch(() => false);
      if (hasRequirements) return 'python';
      
    } catch {
      // Ignore errors
    }
    
    return undefined;
  }

  /**
   * Get relevant files from a repository for templating
   */
  private async getRelevantFiles(repoPath: string, framework?: string): Promise<string[]> {
    const files: string[] = [];
    const ignoreDirs = ['node_modules', '.git', 'build', 'dist', '.dart_tool', '.idea', 'coverage'];
    const ignoreFiles = ['.DS_Store', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'];
    
    const walk = async (dir: string) => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          if (!ignoreDirs.includes(entry.name)) {
            await walk(fullPath);
          }
        } else {
          if (!ignoreFiles.includes(entry.name)) {
            // Filter by relevant extensions
            const ext = path.extname(entry.name);
            const relevantExts = ['.dart', '.ts', '.tsx', '.js', '.jsx', '.vue', '.py', '.yaml', '.json', '.html', '.css', '.scss'];
            
            if (relevantExts.includes(ext)) {
              files.push(fullPath);
            }
          }
        }
      }
    };
    
    await walk(repoPath);
    return files;
  }

  /**
   * Convert file content to Hygen template format
   */
  private convertToHygenTemplate(
    content: string,
    relativePath: string,
    framework?: string
  ): string {
    // Add frontmatter
    let template = `---
to: <%= name %>/${relativePath.replace(/\\/g, '/')}
---
`;
    
    // Convert common patterns to EJS variables
    let processedContent = content;
    
    // Replace common placeholder patterns
    processedContent = processedContent
      .replace(/MyApp/g, '<%= h.changeCase.pascalCase(name) %>')
      .replace(/myApp/g, '<%= h.changeCase.camelCase(name) %>')
      .replace(/my-app/g, '<%= h.changeCase.paramCase(name) %>')
      .replace(/my_app/g, '<%= h.changeCase.snakeCase(name) %>');
    
    // Framework-specific replacements
    if (framework === 'flutter') {
      processedContent = processedContent
        .replace(/com\.example\./g, '<%= package %>.');
    }
    
    return template + processedContent;
  }

  /**
   * Parse frontmatter from template content
   */
  private parseFrontmatter(content: string): { targetPath?: string; isInjection?: boolean } {
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (!frontmatterMatch) return {};
    
    const frontmatter = frontmatterMatch[1];
    const result: { targetPath?: string; isInjection?: boolean } = {};
    
    const toMatch = frontmatter.match(/to:\s*(.+)/);
    if (toMatch) {
      result.targetPath = toMatch[1].trim();
    }
    
    const injectMatch = frontmatter.match(/inject:\s*true/);
    if (injectMatch) {
      result.isInjection = true;
    }
    
    return result;
  }

  /**
   * Parse prompts from prompt.js file (simplified)
   */
  private parsePromptsFile(content: string): HygenPrompt[] {
    // This is a simplified parser - in production you'd want more robust parsing
    const prompts: HygenPrompt[] = [];
    
    const promptMatches = Array.from(content.matchAll(/\{\s*type:\s*['"]([\w]+)['"]\s*,\s*name:\s*['"]([\w]+)['"]\s*,\s*message:\s*['"]([^'"]+)['"]/g));
    
    for (const match of promptMatches) {
      prompts.push({
        type: match[1] as HygenPrompt['type'],
        name: match[2],
        message: match[3]
      });
    }
    
    return prompts;
  }

  /**
   * List all available templates
   */
  async listTemplates(): Promise<{ generator: string; actions: string[] }[]> {
    const result: { generator: string; actions: string[] }[] = [];
    const templatesPath = path.join(this.templatesDir, '_templates');
    
    try {
      const generators = await fs.readdir(templatesPath);
      
      for (const generator of generators) {
        const generatorPath = path.join(templatesPath, generator);
        const stat = await fs.stat(generatorPath);
        
        if (stat.isDirectory()) {
          const actions = await fs.readdir(generatorPath);
          result.push({
            generator,
            actions: actions.filter(async (a) => {
              const actionPath = path.join(generatorPath, a);
              const actionStat = await fs.stat(actionPath);
              return actionStat.isDirectory();
            })
          });
        }
      }
    } catch {
      // Templates directory doesn't exist yet
    }
    
    return result;
  }

  /**
   * Clean up temporary files
   */
  async cleanup(): Promise<void> {
    await execAsync(`rm -rf ${this.templatesDir}`).catch(() => {});
    await execAsync(`rm -rf ${this.outputDir}`).catch(() => {});
  }
}

// Export singleton instance
export const hygenService = new HygenService();
