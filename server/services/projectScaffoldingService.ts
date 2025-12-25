/**
 * PROJECT SCAFFOLDING SERVICE
 * 
 * Creates new projects from templates with:
 * - File system initialization
 * - Dependency installation
 * - Configuration customization
 * - DNA template injection
 */

import { PROJECT_TEMPLATES, ProjectTemplate, TemplateFile } from "./templatesService";
import { PERFECT_10_DNA } from "./dnaBankService";
import * as fs from "fs";
import * as path from "path";

// Types
export interface ProjectConfig {
  name: string;
  description?: string;
  author?: string;
  license?: string;
  customizations?: Record<string, string>;
}

export interface ScaffoldResult {
  success: boolean;
  projectPath: string;
  filesCreated: number;
  errors: string[];
  warnings: string[];
  nextSteps: string[];
}

export interface ProjectMetadata {
  id: string;
  name: string;
  templateId: string;
  templateName: string;
  createdAt: Date;
  updatedAt: Date;
  path: string;
  status: "created" | "initializing" | "ready" | "error";
  dnaTemplates: string[];
  config: ProjectConfig;
}

// Project storage
const PROJECTS_DIR = "/home/ubuntu/ai-creative-studio/projects";
const projects: Map<string, ProjectMetadata> = new Map();

// Ensure projects directory exists
function ensureProjectsDir(): void {
  if (!fs.existsSync(PROJECTS_DIR)) {
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  }
}

/**
 * Generate a unique project ID
 */
function generateProjectId(): string {
  return `proj_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Sanitize project name for file system
 */
function sanitizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 50);
}

/**
 * Apply customizations to file content
 */
function applyCustomizations(
  content: string,
  config: ProjectConfig,
  template: ProjectTemplate
): string {
  let result = content;

  // Replace template placeholders
  const replacements: Record<string, string> = {
    "{{PROJECT_NAME}}": config.name,
    "{{PROJECT_DESCRIPTION}}": config.description || template.description,
    "{{AUTHOR}}": config.author || "Zidni Forge User",
    "{{LICENSE}}": config.license || "MIT",
    "{{YEAR}}": new Date().getFullYear().toString(),
    "{{DATE}}": new Date().toISOString().split("T")[0],
    "{{TEMPLATE_NAME}}": template.name,
    "{{TEMPLATE_ID}}": template.id,
    // Package.json specific
    '"name": "template-name"': `"name": "${sanitizeName(config.name)}"`,
    '"description": "Template description"': `"description": "${config.description || template.description}"`,
    '"author": ""': `"author": "${config.author || ""}"`,
    // Common patterns
    "TEMPLATE_NAME": config.name,
    "template-name": sanitizeName(config.name),
  };

  // Apply custom replacements
  if (config.customizations) {
    Object.assign(replacements, config.customizations);
  }

  for (const [placeholder, value] of Object.entries(replacements)) {
    result = result.replace(new RegExp(escapeRegex(placeholder), "g"), value);
  }

  return result;
}

/**
 * Escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Inject DNA templates into project files
 */
function injectDnaTemplates(
  files: TemplateFile[],
  dnaTemplateIds: string[],
  _projectId: string
): TemplateFile[] {
  // Use PERFECT_10_DNA as the DNA bank
  const allDnaIds = Array.from(new Set(dnaTemplateIds));

  if (allDnaIds.length === 0) {
    return files;
  }

  const dnaTemplates = allDnaIds
    .map(id => PERFECT_10_DNA.find((d: any) => d.id === id))
    .filter(Boolean) as any[];

  const modifiedFiles = [...files];

  for (const dna of dnaTemplates) {
    if (!dna) continue;

    // Add DNA-specific files
    for (const file of dna.files) {
      const existingIndex = modifiedFiles.findIndex(f => f.path === file.path);
      if (existingIndex === -1) {
        modifiedFiles.push({
          path: file.path,
          content: file.content,
          language: file.language
        });
      }
    }

    // Add DNA dependencies to package.json
    const packageJsonIndex = modifiedFiles.findIndex(f => 
      f.path === "package.json" || f.path.endsWith("/package.json")
    );

    if (packageJsonIndex !== -1 && dna.dependencies.length > 0) {
      try {
        const pkg = JSON.parse(modifiedFiles[packageJsonIndex].content);
        pkg.dependencies = pkg.dependencies || {};
        
        for (const dep of dna.dependencies) {
          const [name, version] = dep.split("@").filter(Boolean);
          if (name && !pkg.dependencies[name]) {
            pkg.dependencies[name] = version ? `^${version}` : "latest";
          }
        }

        modifiedFiles[packageJsonIndex].content = JSON.stringify(pkg, null, 2);
      } catch (e) {
        // Skip if package.json is not valid JSON
      }
    }

    // Add pubspec.yaml dependencies for Flutter
    const pubspecIndex = modifiedFiles.findIndex(f => 
      f.path === "pubspec.yaml" || f.path.endsWith("/pubspec.yaml")
    );

    if (pubspecIndex !== -1 && dna.dependencies.length > 0) {
      let pubspec = modifiedFiles[pubspecIndex].content;
      
      for (const dep of dna.dependencies) {
        const [name, version] = dep.split("@").filter(Boolean);
        if (name && !pubspec.includes(`${name}:`)) {
          // Add to dependencies section
          const depsMatch = pubspec.match(/dependencies:\n([\s\S]*?)(?=\n\w|$)/);
          if (depsMatch) {
            const indent = "  ";
            const newDep = `${indent}${name}: ${version ? `^${version}` : "any"}\n`;
            pubspec = pubspec.replace(
              depsMatch[0],
              depsMatch[0].trimEnd() + "\n" + newDep
            );
          }
        }
      }

      modifiedFiles[pubspecIndex].content = pubspec;
    }
  }

  return modifiedFiles;
}

/**
 * Create project directory structure
 */
async function createProjectStructure(
  projectPath: string,
  files: TemplateFile[],
  config: ProjectConfig,
  template: ProjectTemplate
): Promise<{ created: number; errors: string[] }> {
  const errors: string[] = [];
  let created = 0;

  for (const file of files) {
    const filePath = path.join(projectPath, file.path);
    const dirPath = path.dirname(filePath);

    try {
      // Create directory if it doesn't exist
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }

      // Apply customizations to content
      const content = applyCustomizations(file.content, config, template);

      // Write file
      fs.writeFileSync(filePath, content, "utf-8");
      created++;
    } catch (error: any) {
      errors.push(`Failed to create ${file.path}: ${error.message}`);
    }
  }

  return { created, errors };
}

/**
 * Generate .zidniforge config file
 */
function generateConfigFile(
  projectId: string,
  template: ProjectTemplate,
  config: ProjectConfig,
  dnaTemplates: string[]
): string {
  const configContent = {
    version: "1.0.0",
    projectId,
    templateId: template.id,
    templateName: template.name,
    createdAt: new Date().toISOString(),
    config: {
      name: config.name,
      description: config.description,
      author: config.author,
      license: config.license
    },
    dnaTemplates,
    stack: template.stack,
    features: template.features.filter(f => f.included).map(f => f.name),
    scripts: {
      dev: "npm run dev",
      build: "npm run build",
      test: "npm run test"
    }
  };

  return JSON.stringify(configContent, null, 2);
}

/**
 * Generate README.md for the project
 */
function generateReadme(
  template: ProjectTemplate,
  config: ProjectConfig,
  dnaTemplates: string[]
): string {
  const dnaNames = dnaTemplates
    .map(id => PERFECT_10_DNA.find((d: any) => d.id === id)?.name)
    .filter(Boolean);

  return `# ${config.name}

${config.description || template.description}

## About

This project was scaffolded from the **${template.name}** template using [Zidni Forge](https://zidniforge.com).

## Tech Stack

${template.stack.map(tech => `- ${tech}`).join("\n")}

## Features

${template.features.filter(f => f.included).map(f => `- **${f.name}**: ${f.description}`).join("\n")}

${dnaNames.length > 0 ? `## DNA Templates Applied

${dnaNames.map(name => `- ${name}`).join("\n")}
` : ""}

## Getting Started

### Prerequisites

- Node.js 18+ (for web projects)
- Flutter SDK 3.0+ (for mobile projects)
- npm or yarn

### Installation

\`\`\`bash
# Install dependencies
npm install

# Start development server
npm run dev
\`\`\`

### Build

\`\`\`bash
npm run build
\`\`\`

## Project Structure

\`\`\`
${template.files.slice(0, 15).map(f => f.path).join("\n")}
${template.files.length > 15 ? "..." : ""}
\`\`\`

## License

${config.license || "MIT"}

---

Generated by Zidni Forge on ${new Date().toLocaleDateString()}
`;
}

// ============================================
// MAIN SCAFFOLDING FUNCTIONS
// ============================================

/**
 * Scaffold a new project from a template
 */
export async function scaffoldProject(
  templateId: string,
  config: ProjectConfig,
  dnaTemplateIds: string[] = []
): Promise<ScaffoldResult> {
  ensureProjectsDir();

  const template = PROJECT_TEMPLATES.find(t => t.id === templateId);
  if (!template) {
    return {
      success: false,
      projectPath: "",
      filesCreated: 0,
      errors: [`Template not found: ${templateId}`],
      warnings: [],
      nextSteps: []
    };
  }

  const projectId = generateProjectId();
  const projectName = sanitizeName(config.name);
  const projectPath = path.join(PROJECTS_DIR, projectName);

  // Check if project already exists
  if (fs.existsSync(projectPath)) {
    return {
      success: false,
      projectPath,
      filesCreated: 0,
      errors: [`Project directory already exists: ${projectPath}`],
      warnings: [],
      nextSteps: []
    };
  }

  // Create project directory
  fs.mkdirSync(projectPath, { recursive: true });

  // Inject DNA templates
  const filesWithDna = injectDnaTemplates(template.files, dnaTemplateIds, projectId);

  // Add config file
  filesWithDna.push({
    path: ".zidniforge",
    content: generateConfigFile(projectId, template, config, dnaTemplateIds),
    language: "json"
  });

  // Add README
  filesWithDna.push({
    path: "README.md",
    content: generateReadme(template, config, dnaTemplateIds),
    language: "markdown"
  });

  // Create project structure
  const { created, errors } = await createProjectStructure(
    projectPath,
    filesWithDna,
    config,
    template
  );

  // Store project metadata
  const metadata: ProjectMetadata = {
    id: projectId,
    name: config.name,
    templateId: template.id,
    templateName: template.name,
    createdAt: new Date(),
    updatedAt: new Date(),
    path: projectPath,
    status: errors.length > 0 ? "error" : "created",
    dnaTemplates: dnaTemplateIds,
    config
  };
  projects.set(projectId, metadata);

  // Generate next steps based on template
  const nextSteps: string[] = [];
  
  if (template.category === "mobile") {
    nextSteps.push("Run `flutter pub get` to install dependencies");
    nextSteps.push("Run `flutter run` to start the app");
  } else {
    nextSteps.push("Run `npm install` to install dependencies");
    nextSteps.push("Run `npm run dev` to start the development server");
  }

  if (template.stack.includes("Stripe")) {
    nextSteps.push("Add your Stripe API keys to .env file");
  }

  if (template.stack.includes("Firebase")) {
    nextSteps.push("Configure Firebase project in firebase_options.dart");
  }

  nextSteps.push("Open the project in your favorite IDE");
  nextSteps.push("Start building your app!");

  return {
    success: errors.length === 0,
    projectPath,
    filesCreated: created,
    errors,
    warnings: [],
    nextSteps
  };
}

/**
 * List all scaffolded projects
 */
export function listProjects(): ProjectMetadata[] {
  return Array.from(projects.values()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
}

/**
 * Get project by ID
 */
export function getProject(projectId: string): ProjectMetadata | undefined {
  return projects.get(projectId);
}

/**
 * Delete a scaffolded project
 */
export async function deleteProject(projectId: string): Promise<boolean> {
  const project = projects.get(projectId);
  if (!project) {
    return false;
  }

  try {
    // Remove project directory
    if (fs.existsSync(project.path)) {
      fs.rmSync(project.path, { recursive: true, force: true });
    }

    // Remove from storage
    projects.delete(projectId);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Export project as ZIP (returns file paths)
 */
export function getProjectFiles(projectId: string): TemplateFile[] | null {
  const project = projects.get(projectId);
  if (!project || !fs.existsSync(project.path)) {
    return null;
  }

  const files: TemplateFile[] = [];

  function readDir(dirPath: string, basePath: string = ""): void {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.join(basePath, entry.name);

      if (entry.isDirectory()) {
        // Skip node_modules and other large directories
        if (!["node_modules", ".git", "build", "dist", ".dart_tool"].includes(entry.name)) {
          readDir(fullPath, relativePath);
        }
      } else {
        try {
          const content = fs.readFileSync(fullPath, "utf-8");
          const ext = path.extname(entry.name).slice(1);
          files.push({
            path: relativePath,
            content,
            language: getLanguageFromExt(ext)
          });
        } catch (e) {
          // Skip binary files
        }
      }
    }
  }

  readDir(project.path);
  return files;
}

/**
 * Get language from file extension
 */
function getLanguageFromExt(ext: string): string {
  const map: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    dart: "dart",
    json: "json",
    yaml: "yaml",
    yml: "yaml",
    md: "markdown",
    css: "css",
    scss: "scss",
    html: "html",
    xml: "xml",
    py: "python",
    rb: "ruby",
    go: "go",
    rs: "rust",
    java: "java",
    kt: "kotlin",
    swift: "swift"
  };

  return map[ext] || "text";
}

/**
 * Get scaffolding statistics
 */
export function getScaffoldingStats(): {
  totalProjects: number;
  byTemplate: Record<string, number>;
  byStatus: Record<string, number>;
  recentProjects: ProjectMetadata[];
} {
  const projectList = listProjects();

  const byTemplate: Record<string, number> = {};
  const byStatus: Record<string, number> = {};

  for (const project of projectList) {
    byTemplate[project.templateId] = (byTemplate[project.templateId] || 0) + 1;
    byStatus[project.status] = (byStatus[project.status] || 0) + 1;
  }

  return {
    totalProjects: projectList.length,
    byTemplate,
    byStatus,
    recentProjects: projectList.slice(0, 5)
  };
}
