/**
 * Sandbox Service - Code Execution Engine
 * 
 * Provides isolated code execution with:
 * - Multiple runtime support (Node.js, Python, Browser)
 * - File system management
 * - Process execution with timeout
 * - Output streaming
 * - Resource limits
 */

import { spawn, ChildProcess } from "child_process";
import * as fs from "fs/promises";
import * as path from "path";
import { randomUUID } from "crypto";

// Types
export type Runtime = "node" | "python" | "browser";
export type SessionStatus = "pending" | "running" | "success" | "error" | "timeout";

export interface SandboxFile {
  path: string;
  content: string;
  isEntryPoint?: boolean;
}

export interface ExecutionConfig {
  runtime: Runtime;
  entryFile: string;
  files: SandboxFile[];
  timeout?: number;  // ms, default 30000
  maxOutputSize?: number;  // bytes, default 1MB
  env?: Record<string, string>;
}

export interface ExecutionResult {
  status: SessionStatus;
  output: string;
  errorOutput: string;
  exitCode: number | null;
  executionTimeMs: number;
  errors: ParsedError[];
}

export interface ParsedError {
  type: "syntax" | "type" | "runtime" | "logic" | "import" | "build";
  severity: "fatal" | "error" | "warning" | "info";
  code?: string;
  message: string;
  file?: string;
  line?: number;
  column?: number;
  snippet?: string;
  stack?: string;
}

// Constants
const SANDBOX_BASE_DIR = "/tmp/zidni-sandbox";
const DEFAULT_TIMEOUT = 30000;  // 30 seconds
const MAX_OUTPUT_SIZE = 1024 * 1024;  // 1MB

/**
 * Create a new sandbox session
 */
export async function createSandbox(sessionId?: string): Promise<string> {
  const id = sessionId || randomUUID();
  const sandboxPath = path.join(SANDBOX_BASE_DIR, id);
  
  await fs.mkdir(sandboxPath, { recursive: true });
  
  return id;
}

/**
 * Write files to sandbox
 */
export async function writeFiles(sessionId: string, files: SandboxFile[]): Promise<void> {
  const sandboxPath = path.join(SANDBOX_BASE_DIR, sessionId);
  
  for (const file of files) {
    const filePath = path.join(sandboxPath, file.path);
    const dirPath = path.dirname(filePath);
    
    await fs.mkdir(dirPath, { recursive: true });
    await fs.writeFile(filePath, file.content, "utf-8");
  }
}

/**
 * Read a file from sandbox
 */
export async function readFile(sessionId: string, filePath: string): Promise<string> {
  const fullPath = path.join(SANDBOX_BASE_DIR, sessionId, filePath);
  return fs.readFile(fullPath, "utf-8");
}

/**
 * List files in sandbox
 */
export async function listFiles(sessionId: string, dir: string = "."): Promise<string[]> {
  const sandboxPath = path.join(SANDBOX_BASE_DIR, sessionId, dir);
  const entries = await fs.readdir(sandboxPath, { withFileTypes: true, recursive: true });
  
  return entries
    .filter(e => e.isFile())
    .map(e => path.relative(sandboxPath, path.join((e as any).parentPath || sandboxPath, e.name)));
}

/**
 * Execute code in sandbox
 */
export async function executeCode(config: ExecutionConfig): Promise<ExecutionResult> {
  const sessionId = await createSandbox();
  const sandboxPath = path.join(SANDBOX_BASE_DIR, sessionId);
  const startTime = Date.now();
  
  try {
    // Write files to sandbox
    await writeFiles(sessionId, config.files);
    
    // Prepare execution based on runtime
    const { command, args } = getExecutionCommand(config.runtime, config.entryFile, sandboxPath);
    
    // Execute with timeout
    const result = await executeWithTimeout(
      command,
      args,
      sandboxPath,
      config.timeout || DEFAULT_TIMEOUT,
      config.env
    );
    
    const executionTimeMs = Date.now() - startTime;
    
    // Parse errors from output
    const errors = parseErrors(result.stderr, result.stdout, config.runtime);
    
    return {
      status: result.exitCode === 0 && errors.filter(e => e.severity === "fatal" || e.severity === "error").length === 0
        ? "success"
        : "error",
      output: truncateOutput(result.stdout, config.maxOutputSize || MAX_OUTPUT_SIZE),
      errorOutput: truncateOutput(result.stderr, config.maxOutputSize || MAX_OUTPUT_SIZE),
      exitCode: result.exitCode,
      executionTimeMs,
      errors
    };
  } catch (error: any) {
    const executionTimeMs = Date.now() - startTime;
    
    if (error.message === "TIMEOUT") {
      return {
        status: "timeout",
        output: "",
        errorOutput: `Execution timed out after ${config.timeout || DEFAULT_TIMEOUT}ms`,
        exitCode: null,
        executionTimeMs,
        errors: [{
          type: "runtime",
          severity: "fatal",
          message: `Execution timed out after ${config.timeout || DEFAULT_TIMEOUT}ms`,
        }]
      };
    }
    
    return {
      status: "error",
      output: "",
      errorOutput: error.message,
      exitCode: 1,
      executionTimeMs,
      errors: [{
        type: "runtime",
        severity: "fatal",
        message: error.message,
        stack: error.stack
      }]
    };
  } finally {
    // Cleanup sandbox
    await cleanupSandbox(sessionId);
  }
}

/**
 * Get execution command based on runtime
 */
function getExecutionCommand(runtime: Runtime, entryFile: string, cwd: string): { command: string; args: string[] } {
  switch (runtime) {
    case "node":
      // Check if TypeScript
      if (entryFile.endsWith(".ts") || entryFile.endsWith(".tsx")) {
        return { command: "npx", args: ["tsx", entryFile] };
      }
      return { command: "node", args: [entryFile] };
      
    case "python":
      return { command: "python3", args: [entryFile] };
      
    case "browser":
      // For browser, we'd need to use a headless browser or jsdom
      // For now, fall back to Node with jsdom
      return { command: "node", args: [entryFile] };
      
    default:
      throw new Error(`Unsupported runtime: ${runtime}`);
  }
}

/**
 * Execute command with timeout
 */
function executeWithTimeout(
  command: string,
  args: string[],
  cwd: string,
  timeout: number,
  env?: Record<string, string>
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  return new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    let killed = false;
    
    const proc = spawn(command, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: ["pipe", "pipe", "pipe"]
    });
    
    const timer = setTimeout(() => {
      killed = true;
      proc.kill("SIGKILL");
      reject(new Error("TIMEOUT"));
    }, timeout);
    
    proc.stdout?.on("data", (data) => {
      stdout += data.toString();
      if (stdout.length > MAX_OUTPUT_SIZE) {
        stdout = stdout.slice(0, MAX_OUTPUT_SIZE) + "\n... (output truncated)";
      }
    });
    
    proc.stderr?.on("data", (data) => {
      stderr += data.toString();
      if (stderr.length > MAX_OUTPUT_SIZE) {
        stderr = stderr.slice(0, MAX_OUTPUT_SIZE) + "\n... (output truncated)";
      }
    });
    
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (!killed) {
        resolve({ stdout, stderr, exitCode: code });
      }
    });
    
    proc.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

/**
 * Parse errors from execution output
 */
export function parseErrors(stderr: string, stdout: string, runtime: Runtime): ParsedError[] {
  const errors: ParsedError[] = [];
  const combined = stderr + "\n" + stdout;
  
  // TypeScript/JavaScript errors
  const tsErrorRegex = /(.+?)\((\d+),(\d+)\):\s*error\s*(TS\d+):\s*(.+)/g;
  let match: RegExpExecArray | null;
  while ((match = tsErrorRegex.exec(combined)) !== null) {
    errors.push({
      type: "type",
      severity: "error",
      code: match[4],
      message: match[5],
      file: match[1],
      line: parseInt(match[2]),
      column: parseInt(match[3])
    });
  }
  
  // Node.js runtime errors
  const nodeErrorRegex = /(\w+Error):\s*(.+?)(?:\n\s+at\s+(.+?)\s+\((.+?):(\d+):(\d+)\))?/g;
  let nodeMatch: RegExpExecArray | null;
  while ((nodeMatch = nodeErrorRegex.exec(combined)) !== null) {
    // Skip if already captured as TS error
    if (!errors.some(e => e.message === nodeMatch![2])) {
      errors.push({
        type: "runtime",
        severity: "error",
        code: nodeMatch![1],
        message: nodeMatch![2],
        file: nodeMatch![4],
        line: nodeMatch![5] ? parseInt(nodeMatch![5]) : undefined,
        column: nodeMatch![6] ? parseInt(nodeMatch![6]) : undefined,
        stack: nodeMatch![0]
      });
    }
  }
  
  // Syntax errors
  const syntaxErrorRegex = /SyntaxError:\s*(.+?)(?:\n\s+at\s+(.+?):(\d+):(\d+))?/g;
  let syntaxMatch: RegExpExecArray | null;
  while ((syntaxMatch = syntaxErrorRegex.exec(combined)) !== null) {
    errors.push({
      type: "syntax",
      severity: "fatal",
      message: syntaxMatch[1],
      file: syntaxMatch[2],
      line: syntaxMatch[3] ? parseInt(syntaxMatch[3]) : undefined,
      column: syntaxMatch[4] ? parseInt(syntaxMatch[4]) : undefined
    });
  }
  
  // Module not found errors
  const moduleErrorRegex = /Cannot find module '(.+?)'/g;
  let moduleMatch: RegExpExecArray | null;
  while ((moduleMatch = moduleErrorRegex.exec(combined)) !== null) {
    errors.push({
      type: "import",
      severity: "error",
      message: `Cannot find module '${moduleMatch[1]}'`
    });
  }
  
  // Python errors
  if (runtime === "python") {
    const pythonErrorRegex = /File "(.+?)", line (\d+)(?:, in (.+?))?\n\s+(.+?)\n(\w+Error):\s*(.+)/g;
    let pythonMatch: RegExpExecArray | null;
    while ((pythonMatch = pythonErrorRegex.exec(combined)) !== null) {
      errors.push({
        type: "runtime",
        severity: "error",
        code: pythonMatch[5],
        message: pythonMatch[6],
        file: pythonMatch[1],
        line: parseInt(pythonMatch[2]),
        snippet: pythonMatch[4]
      });
    }
  }
  
  // ESLint warnings/errors
  const eslintRegex = /(.+?):(\d+):(\d+):\s*(error|warning)\s+(.+?)\s+(\S+)/g;
  let eslintMatch: RegExpExecArray | null;
  while ((eslintMatch = eslintRegex.exec(combined)) !== null) {
    errors.push({
      type: "syntax",
      severity: eslintMatch[4] === "error" ? "error" : "warning",
      code: eslintMatch[6],
      message: eslintMatch[5],
      file: eslintMatch[1],
      line: parseInt(eslintMatch[2]),
      column: parseInt(eslintMatch[3])
    });
  }
  
  return errors;
}

/**
 * Truncate output to max size
 */
function truncateOutput(output: string, maxSize: number): string {
  if (output.length <= maxSize) return output;
  return output.slice(0, maxSize) + "\n... (output truncated)";
}

/**
 * Cleanup sandbox directory
 */
async function cleanupSandbox(sessionId: string): Promise<void> {
  const sandboxPath = path.join(SANDBOX_BASE_DIR, sessionId);
  try {
    await fs.rm(sandboxPath, { recursive: true, force: true });
  } catch (error) {
    console.warn(`Failed to cleanup sandbox ${sessionId}:`, error);
  }
}

/**
 * TypeScript-specific execution with type checking
 */
export async function executeTypeScript(config: ExecutionConfig): Promise<ExecutionResult> {
  const sessionId = await createSandbox();
  const sandboxPath = path.join(SANDBOX_BASE_DIR, sessionId);
  const startTime = Date.now();
  
  try {
    // Write files
    await writeFiles(sessionId, config.files);
    
    // Add tsconfig if not present
    const hasTsConfig = config.files.some(f => f.path === "tsconfig.json");
    if (!hasTsConfig) {
      await fs.writeFile(
        path.join(sandboxPath, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            target: "ES2020",
            module: "ESNext",
            moduleResolution: "bundler",
            strict: true,
            esModuleInterop: true,
            skipLibCheck: true,
            noEmit: true
          }
        }, null, 2)
      );
    }
    
    // First, run TypeScript compiler for type checking
    const tscResult = await executeWithTimeout(
      "npx",
      ["tsc", "--noEmit"],
      sandboxPath,
      10000,  // 10 second timeout for type checking
      config.env
    );
    
    const typeErrors = parseErrors(tscResult.stderr, tscResult.stdout, "node");
    
    // If there are type errors, return them without executing
    if (typeErrors.length > 0) {
      return {
        status: "error",
        output: "",
        errorOutput: tscResult.stderr,
        exitCode: 1,
        executionTimeMs: Date.now() - startTime,
        errors: typeErrors
      };
    }
    
    // Execute the code
    const execResult = await executeWithTimeout(
      "npx",
      ["tsx", config.entryFile],
      sandboxPath,
      config.timeout || DEFAULT_TIMEOUT,
      config.env
    );
    
    const runtimeErrors = parseErrors(execResult.stderr, execResult.stdout, "node");
    
    return {
      status: execResult.exitCode === 0 && runtimeErrors.length === 0 ? "success" : "error",
      output: execResult.stdout,
      errorOutput: execResult.stderr,
      exitCode: execResult.exitCode,
      executionTimeMs: Date.now() - startTime,
      errors: runtimeErrors
    };
    
  } catch (error: any) {
    const executionTimeMs = Date.now() - startTime;
    
    if (error.message === "TIMEOUT") {
      return {
        status: "timeout",
        output: "",
        errorOutput: `Execution timed out`,
        exitCode: null,
        executionTimeMs,
        errors: [{
          type: "runtime",
          severity: "fatal",
          message: "Execution timed out"
        }]
      };
    }
    
    return {
      status: "error",
      output: "",
      errorOutput: error.message,
      exitCode: 1,
      executionTimeMs,
      errors: [{
        type: "runtime",
        severity: "fatal",
        message: error.message
      }]
    };
  } finally {
    await cleanupSandbox(sessionId);
  }
}

/**
 * Execute with npm install first
 */
export async function executeWithDependencies(
  config: ExecutionConfig,
  dependencies: Record<string, string>
): Promise<ExecutionResult> {
  const sessionId = await createSandbox();
  const sandboxPath = path.join(SANDBOX_BASE_DIR, sessionId);
  const startTime = Date.now();
  
  try {
    // Write files
    await writeFiles(sessionId, config.files);
    
    // Create package.json
    const packageJson = {
      name: "sandbox-project",
      version: "1.0.0",
      type: "module",
      dependencies
    };
    
    await fs.writeFile(
      path.join(sandboxPath, "package.json"),
      JSON.stringify(packageJson, null, 2)
    );
    
    // Install dependencies
    const installResult = await executeWithTimeout(
      "npm",
      ["install", "--silent"],
      sandboxPath,
      60000,  // 60 second timeout for npm install
      config.env
    );
    
    if (installResult.exitCode !== 0) {
      return {
        status: "error",
        output: installResult.stdout,
        errorOutput: installResult.stderr,
        exitCode: installResult.exitCode,
        executionTimeMs: Date.now() - startTime,
        errors: [{
          type: "import",
          severity: "fatal",
          message: "Failed to install dependencies",
          stack: installResult.stderr
        }]
      };
    }
    
    // Execute the code
    const { command, args } = getExecutionCommand(config.runtime, config.entryFile, sandboxPath);
    const execResult = await executeWithTimeout(
      command,
      args,
      sandboxPath,
      config.timeout || DEFAULT_TIMEOUT,
      config.env
    );
    
    const errors = parseErrors(execResult.stderr, execResult.stdout, config.runtime);
    
    return {
      status: execResult.exitCode === 0 && errors.length === 0 ? "success" : "error",
      output: execResult.stdout,
      errorOutput: execResult.stderr,
      exitCode: execResult.exitCode,
      executionTimeMs: Date.now() - startTime,
      errors
    };
    
  } catch (error: any) {
    return {
      status: "error",
      output: "",
      errorOutput: error.message,
      exitCode: 1,
      executionTimeMs: Date.now() - startTime,
      errors: [{
        type: "runtime",
        severity: "fatal",
        message: error.message
      }]
    };
  } finally {
    await cleanupSandbox(sessionId);
  }
}

// Types are already exported via interface declarations above
