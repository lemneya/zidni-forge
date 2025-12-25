/**
 * GitHub Template Importer
 * 
 * Imports templates from GitHub repositories and converts them to Zidni Forge blocks.
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';

const execAsync = promisify(exec);

export interface GitHubRepo {
  owner: string;
  name: string;
  branch?: string;
  path?: string;  // Subdirectory to import from
}

export interface ImportedTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  framework: string | null;
  files: ImportedFile[];
  variables: string[];
  sourceUrl: string;
  importedAt: Date;
}

export interface ImportedFile {
  path: string;
  content: string;
  isTemplate: boolean;
  variables: string[];
}

export interface ImportProgress {
  stage: 'cloning' | 'analyzing' | 'converting' | 'complete' | 'error';
  progress: number;  // 0-100
  message: string;
  filesProcessed?: number;
  totalFiles?: number;
}

export interface ImportResult {
  success: boolean;
  templates: ImportedTemplate[];
  errors: string[];
  warnings: string[];
  stats: {
    filesScanned: number;
    filesImported: number;
    variablesDetected: number;
    framework: string | null;
  };
}

// Common patterns to detect and convert to template variables
const VARIABLE_PATTERNS = [
  { pattern: /MyApp/g, variable: 'appName', transform: 'PascalCase' },
  { pattern: /myApp/g, variable: 'appName', transform: 'camelCase' },
  { pattern: /my-app/g, variable: 'appName', transform: 'kebab-case' },
  { pattern: /my_app/g, variable: 'appName', transform: 'snake_case' },
  { pattern: /com\.example\./g, variable: 'packageName', transform: 'package' },
  { pattern: /org\.example\./g, variable: 'packageName', transform: 'package' },
  { pattern: /example\.com/g, variable: 'domain', transform: 'domain' },
  { pattern: /TODO:/g, variable: 'todo', transform: 'marker' },
  { pattern: /FIXME:/g, variable: 'fixme', transform: 'marker' },
];

// Files/directories to ignore during import
const IGNORE_PATTERNS = [
  'node_modules',
  '.git',
  '.dart_tool',
  'build',
  'dist',
  '.idea',
  '.vscode',
  'coverage',
  '__pycache__',
  '.pytest_cache',
  '.next',
  '.nuxt',
  'vendor',
  'Pods',
  '.gradle',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'pubspec.lock',
  '.DS_Store',
  'Thumbs.db',
];

// File extensions to include
const INCLUDE_EXTENSIONS = [
  '.dart', '.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte',
  '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift',
  '.html', '.css', '.scss', '.sass', '.less',
  '.json', '.yaml', '.yml', '.toml',
  '.md', '.txt', '.env.example',
  '.xml', '.gradle', '.plist',
];

export class GitHubImporter {
  private tempDir: string;
  private progressCallback?: (progress: ImportProgress) => void;

  constructor(tempDir: string = '/tmp/github-imports') {
    this.tempDir = tempDir;
  }

  /**
   * Set progress callback for real-time updates
   */
  onProgress(callback: (progress: ImportProgress) => void): void {
    this.progressCallback = callback;
  }

  /**
   * Report progress
   */
  private reportProgress(progress: ImportProgress): void {
    if (this.progressCallback) {
      this.progressCallback(progress);
    }
  }

  /**
   * Parse a GitHub URL into components
   */
  parseGitHubUrl(url: string): GitHubRepo | null {
    // Handle various GitHub URL formats
    const patterns = [
      // https://github.com/owner/repo
      /github\.com\/([^\/]+)\/([^\/\?#]+)/,
      // git@github.com:owner/repo.git
      /git@github\.com:([^\/]+)\/([^\.]+)/,
      // owner/repo shorthand
      /^([^\/]+)\/([^\/\?#]+)$/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return {
          owner: match[1],
          name: match[2].replace('.git', ''),
        };
      }
    }

    return null;
  }

  /**
   * Import templates from a GitHub repository
   */
  async importFromGitHub(
    repoUrl: string,
    options: {
      branch?: string;
      subPath?: string;
      targetCategory?: string;
    } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      templates: [],
      errors: [],
      warnings: [],
      stats: {
        filesScanned: 0,
        filesImported: 0,
        variablesDetected: 0,
        framework: null,
      },
    };

    const repo = this.parseGitHubUrl(repoUrl);
    if (!repo) {
      result.errors.push('Invalid GitHub URL format');
      return result;
    }

    const cloneDir = path.join(this.tempDir, `${repo.owner}-${repo.name}-${Date.now()}`);

    try {
      // Stage 1: Clone repository
      this.reportProgress({
        stage: 'cloning',
        progress: 10,
        message: `Cloning ${repo.owner}/${repo.name}...`,
      });

      const branch = options.branch || 'main';
      const cloneUrl = `https://github.com/${repo.owner}/${repo.name}.git`;
      
      try {
        await execAsync(`git clone --depth 1 --branch ${branch} ${cloneUrl} ${cloneDir}`, {
          timeout: 60000,
        });
      } catch {
        // Try with 'master' if 'main' fails
        await execAsync(`git clone --depth 1 --branch master ${cloneUrl} ${cloneDir}`, {
          timeout: 60000,
        });
      }

      // Stage 2: Analyze repository
      this.reportProgress({
        stage: 'analyzing',
        progress: 30,
        message: 'Analyzing repository structure...',
      });

      const sourcePath = options.subPath 
        ? path.join(cloneDir, options.subPath)
        : cloneDir;

      // Detect framework
      result.stats.framework = await this.detectFramework(sourcePath);

      // Get all relevant files
      const files = await this.getRelevantFiles(sourcePath);
      result.stats.filesScanned = files.length;

      // Stage 3: Convert to templates
      this.reportProgress({
        stage: 'converting',
        progress: 50,
        message: `Converting ${files.length} files to templates...`,
        totalFiles: files.length,
        filesProcessed: 0,
      });

      const importedFiles: ImportedFile[] = [];
      const allVariables = new Set<string>();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const relativePath = path.relative(sourcePath, file);
        
        try {
          const content = await fs.readFile(file, 'utf-8');
          const { convertedContent, variables } = this.convertToTemplate(content, relativePath);
          
          variables.forEach(v => allVariables.add(v));
          
          importedFiles.push({
            path: relativePath,
            content: convertedContent,
            isTemplate: variables.length > 0,
            variables,
          });
          
          result.stats.filesImported++;
        } catch (error) {
          result.warnings.push(`Could not process file: ${relativePath}`);
        }

        this.reportProgress({
          stage: 'converting',
          progress: 50 + Math.floor((i / files.length) * 40),
          message: `Processing ${relativePath}...`,
          totalFiles: files.length,
          filesProcessed: i + 1,
        });
      }

      result.stats.variablesDetected = allVariables.size;

      // Create template object
      const template: ImportedTemplate = {
        id: `github-${repo.owner}-${repo.name}-${Date.now()}`,
        name: options.targetCategory || repo.name,
        description: `Imported from github.com/${repo.owner}/${repo.name}`,
        category: options.targetCategory || this.inferCategory(result.stats.framework),
        framework: result.stats.framework,
        files: importedFiles,
        variables: Array.from(allVariables),
        sourceUrl: repoUrl,
        importedAt: new Date(),
      };

      result.templates.push(template);
      result.success = true;

      this.reportProgress({
        stage: 'complete',
        progress: 100,
        message: `Successfully imported ${result.stats.filesImported} files`,
        totalFiles: files.length,
        filesProcessed: files.length,
      });

    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : String(error));
      this.reportProgress({
        stage: 'error',
        progress: 0,
        message: `Import failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    } finally {
      // Cleanup
      await execAsync(`rm -rf ${cloneDir}`).catch(() => {});
    }

    return result;
  }

  /**
   * Detect the framework used in a repository
   */
  private async detectFramework(repoPath: string): Promise<string | null> {
    const checks: Array<{ file: string; framework: string; check?: (content: string) => boolean }> = [
      { file: 'pubspec.yaml', framework: 'flutter' },
      { file: 'Package.swift', framework: 'swift' },
      { file: 'Cargo.toml', framework: 'rust' },
      { file: 'go.mod', framework: 'go' },
      { file: 'requirements.txt', framework: 'python' },
      { file: 'Gemfile', framework: 'ruby' },
      { file: 'build.gradle', framework: 'android' },
      { file: 'build.gradle.kts', framework: 'android' },
      { 
        file: 'package.json', 
        framework: 'node',
        check: (content) => {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            if (deps['react'] || deps['react-dom']) return false; // Will be caught by react check
            if (deps['vue']) return false;
            if (deps['@angular/core']) return false;
            if (deps['next']) return false;
            return true;
          } catch {
            return true;
          }
        }
      },
      {
        file: 'package.json',
        framework: 'react',
        check: (content) => {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            return !!(deps['react'] || deps['react-dom']);
          } catch {
            return false;
          }
        }
      },
      {
        file: 'package.json',
        framework: 'vue',
        check: (content) => {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            return !!deps['vue'];
          } catch {
            return false;
          }
        }
      },
      {
        file: 'package.json',
        framework: 'angular',
        check: (content) => {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            return !!deps['@angular/core'];
          } catch {
            return false;
          }
        }
      },
      {
        file: 'package.json',
        framework: 'nextjs',
        check: (content) => {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            return !!deps['next'];
          } catch {
            return false;
          }
        }
      },
    ];

    for (const check of checks) {
      const filePath = path.join(repoPath, check.file);
      try {
        const content = await fs.readFile(filePath, 'utf-8');
        if (!check.check || check.check(content)) {
          return check.framework;
        }
      } catch {
        // File doesn't exist, continue
      }
    }

    return null;
  }

  /**
   * Get all relevant files from a directory
   */
  private async getRelevantFiles(dirPath: string): Promise<string[]> {
    const files: string[] = [];

    const walk = async (dir: string) => {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
          if (!IGNORE_PATTERNS.includes(entry.name)) {
            await walk(fullPath);
          }
        } else {
          const ext = path.extname(entry.name).toLowerCase();
          if (INCLUDE_EXTENSIONS.includes(ext) || entry.name.startsWith('.env')) {
            // Skip very large files
            try {
              const stat = await fs.stat(fullPath);
              if (stat.size < 500000) { // 500KB limit
                files.push(fullPath);
              }
            } catch {
              // Skip if can't stat
            }
          }
        }
      }
    };

    await walk(dirPath);
    return files;
  }

  /**
   * Convert file content to template format with variables
   */
  private convertToTemplate(
    content: string,
    relativePath: string
  ): { convertedContent: string; variables: string[] } {
    let convertedContent = content;
    const variables = new Set<string>();

    // Apply variable patterns
    for (const { pattern, variable, transform } of VARIABLE_PATTERNS) {
      if (pattern.test(convertedContent)) {
        variables.add(variable);
        
        // Convert to EJS template syntax
        let replacement: string;
        switch (transform) {
          case 'PascalCase':
            replacement = `<%= h.changeCase.pascalCase(${variable}) %>`;
            break;
          case 'camelCase':
            replacement = `<%= h.changeCase.camelCase(${variable}) %>`;
            break;
          case 'kebab-case':
            replacement = `<%= h.changeCase.paramCase(${variable}) %>`;
            break;
          case 'snake_case':
            replacement = `<%= h.changeCase.snakeCase(${variable}) %>`;
            break;
          case 'package':
            replacement = `<%= ${variable} %>.`;
            break;
          case 'domain':
            replacement = `<%= ${variable} %>`;
            break;
          case 'marker':
            // Keep markers as-is
            replacement = pattern.source.replace(':', '');
            break;
          default:
            replacement = `<%= ${variable} %>`;
        }
        
        // Reset regex lastIndex
        pattern.lastIndex = 0;
        convertedContent = convertedContent.replace(pattern, replacement);
      }
    }

    // Add Hygen frontmatter
    const frontmatter = `---
to: <%= projectName %>/${relativePath.replace(/\\/g, '/')}
---
`;

    return {
      convertedContent: frontmatter + convertedContent,
      variables: Array.from(variables),
    };
  }

  /**
   * Infer category from framework
   */
  private inferCategory(framework: string | null): string {
    const categoryMap: Record<string, string> = {
      flutter: 'mobile',
      swift: 'ios',
      android: 'android',
      react: 'web',
      vue: 'web',
      angular: 'web',
      nextjs: 'web',
      node: 'backend',
      python: 'backend',
      go: 'backend',
      rust: 'systems',
      ruby: 'backend',
    };

    return framework ? categoryMap[framework] || 'general' : 'general';
  }

  /**
   * Preview what would be imported without actually importing
   */
  async previewImport(repoUrl: string): Promise<{
    repo: GitHubRepo | null;
    estimatedFiles: number;
    framework: string | null;
    structure: string[];
  }> {
    const repo = this.parseGitHubUrl(repoUrl);
    if (!repo) {
      return { repo: null, estimatedFiles: 0, framework: null, structure: [] };
    }

    const cloneDir = path.join(this.tempDir, `preview-${Date.now()}`);

    try {
      // Shallow clone just to analyze structure
      const cloneUrl = `https://github.com/${repo.owner}/${repo.name}.git`;
      await execAsync(`git clone --depth 1 ${cloneUrl} ${cloneDir}`, {
        timeout: 30000,
      });

      const framework = await this.detectFramework(cloneDir);
      const files = await this.getRelevantFiles(cloneDir);
      
      // Get top-level structure
      const entries = await fs.readdir(cloneDir, { withFileTypes: true });
      const structure = entries
        .filter(e => !IGNORE_PATTERNS.includes(e.name) && !e.name.startsWith('.'))
        .map(e => e.isDirectory() ? `${e.name}/` : e.name)
        .slice(0, 20);

      return {
        repo,
        estimatedFiles: files.length,
        framework,
        structure,
      };
    } catch (error) {
      return { repo, estimatedFiles: 0, framework: null, structure: [] };
    } finally {
      await execAsync(`rm -rf ${cloneDir}`).catch(() => {});
    }
  }

  /**
   * Search GitHub for template repositories
   */
  async searchTemplates(query: string, framework?: string): Promise<Array<{
    owner: string;
    name: string;
    description: string;
    stars: number;
    url: string;
  }>> {
    // This would typically use GitHub API, but for now return empty
    // In production, you'd use: https://api.github.com/search/repositories
    return [];
  }
}

// Export singleton
export const githubImporter = new GitHubImporter();
