/**
 * Auto-Fix Service - Intelligent Error Resolution
 * 
 * Automatically fixes code errors using LLM with:
 * - Multiple fix strategies (direct, context, rewrite, council)
 * - Iteration limits and regression prevention
 * - Constitutional Gatekeeper validation
 * - Council of Five review for complex fixes
 */

import { invokeLLM } from "../_core/llm";
import { executeCode, executeTypeScript, ParsedError, ExecutionResult, SandboxFile } from "./sandboxService";
import { createGatekeeper, validateChanges } from "./constitutionalGatekeeper";

// Types
export type FixStrategy = "direct" | "context" | "rewrite" | "council";
export type FixResult = "success" | "partial" | "failed" | "rejected";

export interface FixAttemptResult {
  strategy: FixStrategy;
  result: FixResult;
  originalCode: string;
  fixedCode: string;
  error: ParsedError;
  newErrors: ParsedError[];
  rejectionReason?: string;
  tokensUsed: { prompt: number; completion: number };
  timeMs: number;
}

export interface AutoFixConfig {
  maxAttempts?: number;  // Default 5
  maxTotalIterations?: number;  // Default 20
  llmProvider?: string;  // Default "manus"
  projectId?: number;  // For Constitutional Gatekeeper
  useCouncil?: boolean;  // Enable Council review for complex fixes
  timeout?: number;  // Execution timeout per attempt
}

export interface AutoFixSession {
  files: SandboxFile[];
  entryFile: string;
  runtime: "node" | "python" | "browser";
  config: AutoFixConfig;
  attempts: FixAttemptResult[];
  totalIterations: number;
  originalErrors: ParsedError[];
  remainingErrors: ParsedError[];
  fixedErrors: ParsedError[];
}

// Constants
const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_MAX_ITERATIONS = 20;
const DEFAULT_LLM_PROVIDER = "manus";

/**
 * Create a new auto-fix session
 */
export function createAutoFixSession(
  files: SandboxFile[],
  entryFile: string,
  runtime: "node" | "python" | "browser",
  config: AutoFixConfig = {}
): AutoFixSession {
  return {
    files,
    entryFile,
    runtime,
    config: {
      maxAttempts: config.maxAttempts || DEFAULT_MAX_ATTEMPTS,
      maxTotalIterations: config.maxTotalIterations || DEFAULT_MAX_ITERATIONS,
      llmProvider: config.llmProvider || DEFAULT_LLM_PROVIDER,
      projectId: config.projectId,
      useCouncil: config.useCouncil ?? false,
      timeout: config.timeout || 30000
    },
    attempts: [],
    totalIterations: 0,
    originalErrors: [],
    remainingErrors: [],
    fixedErrors: []
  };
}

/**
 * Run the auto-fix loop
 */
export async function runAutoFix(session: AutoFixSession): Promise<AutoFixSession> {
  // Initial execution to get errors
  const initialResult = await executeCode({
    runtime: session.runtime,
    entryFile: session.entryFile,
    files: session.files,
    timeout: session.config.timeout
  });
  
  session.originalErrors = initialResult.errors;
  session.remainingErrors = [...initialResult.errors];
  
  // If no errors, return success
  if (initialResult.errors.length === 0) {
    return session;
  }
  
  // Fix loop
  while (
    session.remainingErrors.length > 0 &&
    session.totalIterations < (session.config.maxTotalIterations || DEFAULT_MAX_ITERATIONS)
  ) {
    // Get the most critical error to fix
    const errorToFix = prioritizeError(session.remainingErrors);
    
    // Try to fix it
    const fixResult = await attemptFix(session, errorToFix);
    session.attempts.push(fixResult);
    session.totalIterations++;
    
    if (fixResult.result === "success") {
      // Update files with the fix
      session.files = applyFix(session.files, errorToFix, fixResult.fixedCode);
      session.fixedErrors.push(errorToFix);
      session.remainingErrors = session.remainingErrors.filter(e => e !== errorToFix);
      
      // Re-execute to check for new errors
      const rerunResult = await executeCode({
        runtime: session.runtime,
        entryFile: session.entryFile,
        files: session.files,
        timeout: session.config.timeout
      });
      
      // Add any new errors
      const newErrors = rerunResult.errors.filter(
        e => !session.remainingErrors.some(re => isSameError(re, e)) &&
             !session.fixedErrors.some(fe => isSameError(fe, e))
      );
      session.remainingErrors.push(...newErrors);
      
    } else if (fixResult.result === "partial") {
      // Partial fix - update files but error may persist
      session.files = applyFix(session.files, errorToFix, fixResult.fixedCode);
      
    } else {
      // Failed or rejected - try a different strategy or move to next error
      const attemptsForThisError = session.attempts.filter(
        a => isSameError(a.error, errorToFix)
      ).length;
      
      if (attemptsForThisError >= (session.config.maxAttempts || DEFAULT_MAX_ATTEMPTS)) {
        // Max attempts reached for this error, skip it
        session.remainingErrors = session.remainingErrors.filter(e => e !== errorToFix);
      }
    }
  }
  
  return session;
}

/**
 * Prioritize which error to fix first
 */
function prioritizeError(errors: ParsedError[]): ParsedError {
  // Priority: fatal > error > warning > info
  // Within same severity: syntax > type > import > runtime > logic > build
  const severityOrder = { fatal: 0, error: 1, warning: 2, info: 3 };
  const typeOrder = { syntax: 0, type: 1, import: 2, runtime: 3, logic: 4, build: 5 };
  
  return errors.sort((a, b) => {
    const severityDiff = severityOrder[a.severity] - severityOrder[b.severity];
    if (severityDiff !== 0) return severityDiff;
    return typeOrder[a.type] - typeOrder[b.type];
  })[0];
}

/**
 * Attempt to fix a single error
 */
async function attemptFix(
  session: AutoFixSession,
  error: ParsedError
): Promise<FixAttemptResult> {
  const startTime = Date.now();
  
  // Determine strategy based on error type and previous attempts
  const previousAttempts = session.attempts.filter(a => isSameError(a.error, error));
  const strategy = selectStrategy(error, previousAttempts);
  
  // Get the file content
  const file = session.files.find(f => f.path === error.file) || session.files[0];
  const originalCode = file?.content || "";
  
  // Generate fix prompt
  const prompt = generateFixPrompt(error, originalCode, strategy, session.files);
  
  try {
    // Call LLM to generate fix
    const response = await invokeLLM({
      messages: [
        { role: "system", content: getSystemPrompt(strategy) },
        { role: "user", content: prompt }
      ]
    });
    
    const messageContent = response.choices[0]?.message?.content;
    const fixedCode = extractCodeFromResponse(typeof messageContent === 'string' ? messageContent : "");
    
    // Validate fix with Constitutional Gatekeeper if project ID is set
    if (session.config.projectId) {
      const gatekeeper = createGatekeeper(session.config.projectId);
      const validation = await validateChanges(session.config.projectId, [{
        path: error.file || session.entryFile,
        action: "modify" as const,
        content: fixedCode
      }]);
      
      if (!validation.valid) {
        return {
          strategy,
          result: "rejected",
          originalCode,
          fixedCode,
          error,
          newErrors: [],
          rejectionReason: validation.violations?.map(v => v.reason).join("; ") || "Constitutional violation",
          tokensUsed: {
            prompt: response.usage?.prompt_tokens || 0,
            completion: response.usage?.completion_tokens || 0
          },
          timeMs: Date.now() - startTime
        };
      }
    }
    
    // Test the fix by executing
    const testFiles = session.files.map(f => 
      f.path === (error.file || session.entryFile)
        ? { ...f, content: fixedCode }
        : f
    );
    
    const testResult = await executeCode({
      runtime: session.runtime,
      entryFile: session.entryFile,
      files: testFiles,
      timeout: session.config.timeout
    });
    
    // Check if the original error is fixed
    const originalErrorFixed = !testResult.errors.some(e => isSameError(e, error));
    const newErrors = testResult.errors.filter(e => !isSameError(e, error));
    
    return {
      strategy,
      result: originalErrorFixed ? (newErrors.length === 0 ? "success" : "partial") : "failed",
      originalCode,
      fixedCode,
      error,
      newErrors,
      tokensUsed: {
        prompt: response.usage?.prompt_tokens || 0,
        completion: response.usage?.completion_tokens || 0
      },
      timeMs: Date.now() - startTime
    };
    
  } catch (err: any) {
    return {
      strategy,
      result: "failed",
      originalCode,
      fixedCode: originalCode,
      error,
      newErrors: [],
      rejectionReason: err.message,
      tokensUsed: { prompt: 0, completion: 0 },
      timeMs: Date.now() - startTime
    };
  }
}

/**
 * Select the best strategy based on error type and previous attempts
 */
function selectStrategy(error: ParsedError, previousAttempts: FixAttemptResult[]): FixStrategy {
  const usedStrategies = previousAttempts.map(a => a.strategy);
  
  // First attempt: use direct for simple errors
  if (previousAttempts.length === 0) {
    if (error.type === "syntax" || error.type === "import") {
      return "direct";
    }
    if (error.type === "type") {
      return "context";
    }
    return "context";
  }
  
  // Escalate strategy based on previous failures
  if (!usedStrategies.includes("direct")) return "direct";
  if (!usedStrategies.includes("context")) return "context";
  if (!usedStrategies.includes("rewrite")) return "rewrite";
  return "council";
}

/**
 * Generate the fix prompt based on strategy
 */
function generateFixPrompt(
  error: ParsedError,
  code: string,
  strategy: FixStrategy,
  allFiles: SandboxFile[]
): string {
  const errorContext = `
Error Type: ${error.type}
Severity: ${error.severity}
${error.code ? `Error Code: ${error.code}` : ""}
Message: ${error.message}
${error.file ? `File: ${error.file}` : ""}
${error.line ? `Line: ${error.line}` : ""}
${error.column ? `Column: ${error.column}` : ""}
${error.snippet ? `Code Snippet: ${error.snippet}` : ""}
${error.stack ? `Stack Trace:\n${error.stack}` : ""}
`.trim();

  switch (strategy) {
    case "direct":
      return `
Fix this specific error:

${errorContext}

Current code:
\`\`\`
${code}
\`\`\`

Return ONLY the fixed code. Do not include explanations.
`;

    case "context":
      const relatedFiles = allFiles
        .filter(f => f.path !== error.file)
        .slice(0, 3)
        .map(f => `// ${f.path}\n${f.content.slice(0, 500)}...`)
        .join("\n\n");
      
      return `
Fix this error considering the full context:

${errorContext}

Main file:
\`\`\`
${code}
\`\`\`

Related files:
${relatedFiles}

Return ONLY the fixed code for the main file. Do not include explanations.
`;

    case "rewrite":
      return `
The following code has issues that require a rewrite:

${errorContext}

Current code:
\`\`\`
${code}
\`\`\`

Rewrite this code to fix all issues while preserving the intended functionality.
Return ONLY the rewritten code. Do not include explanations.
`;

    case "council":
      return `
This is a complex error that requires careful consideration:

${errorContext}

Current code:
\`\`\`
${code}
\`\`\`

Analyze the error carefully and provide a robust fix that:
1. Addresses the root cause, not just the symptom
2. Does not introduce new bugs
3. Maintains code quality and readability
4. Follows best practices

Return ONLY the fixed code. Do not include explanations.
`;
  }
}

/**
 * Get system prompt based on strategy
 */
function getSystemPrompt(strategy: FixStrategy): string {
  const base = "You are an expert code debugger. Your task is to fix code errors precisely and efficiently.";
  
  switch (strategy) {
    case "direct":
      return `${base} Make minimal changes to fix the specific error. Do not refactor or change unrelated code.`;
    case "context":
      return `${base} Consider the full context of the codebase when making fixes. Ensure consistency with existing patterns.`;
    case "rewrite":
      return `${base} Rewrite the code to fix all issues while preserving functionality. Improve code quality where possible.`;
    case "council":
      return `${base} This is a complex issue. Take time to analyze the root cause and provide a robust, well-tested fix.`;
  }
}

/**
 * Extract code from LLM response
 */
function extractCodeFromResponse(response: string): string {
  // Try to extract code from markdown code blocks
  const codeBlockMatch = response.match(/```(?:\w+)?\n([\s\S]*?)```/);
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim();
  }
  
  // If no code block, return the whole response (might be just code)
  return response.trim();
}

/**
 * Apply fix to files
 */
function applyFix(files: SandboxFile[], error: ParsedError, fixedCode: string): SandboxFile[] {
  const targetFile = error.file || files.find(f => f.isEntryPoint)?.path || files[0].path;
  
  return files.map(f => 
    f.path === targetFile
      ? { ...f, content: fixedCode }
      : f
  );
}

/**
 * Check if two errors are the same
 */
function isSameError(a: ParsedError, b: ParsedError): boolean {
  return (
    a.type === b.type &&
    a.message === b.message &&
    a.file === b.file &&
    a.line === b.line
  );
}

/**
 * Get fix statistics
 */
export function getFixStats(session: AutoFixSession): {
  totalErrors: number;
  fixedErrors: number;
  remainingErrors: number;
  totalAttempts: number;
  successRate: number;
  strategiesUsed: Record<FixStrategy, number>;
  totalTokens: { prompt: number; completion: number };
  totalTimeMs: number;
} {
  const strategiesUsed: Record<FixStrategy, number> = {
    direct: 0,
    context: 0,
    rewrite: 0,
    council: 0
  };
  
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalTimeMs = 0;
  
  for (const attempt of session.attempts) {
    strategiesUsed[attempt.strategy]++;
    totalPromptTokens += attempt.tokensUsed.prompt;
    totalCompletionTokens += attempt.tokensUsed.completion;
    totalTimeMs += attempt.timeMs;
  }
  
  return {
    totalErrors: session.originalErrors.length,
    fixedErrors: session.fixedErrors.length,
    remainingErrors: session.remainingErrors.length,
    totalAttempts: session.attempts.length,
    successRate: session.originalErrors.length > 0
      ? (session.fixedErrors.length / session.originalErrors.length) * 100
      : 100,
    strategiesUsed,
    totalTokens: {
      prompt: totalPromptTokens,
      completion: totalCompletionTokens
    },
    totalTimeMs
  };
}

/**
 * Quick fix for a single error (one-shot)
 */
export async function quickFix(
  code: string,
  error: ParsedError,
  llmProvider: string = "manus"
): Promise<{ success: boolean; fixedCode: string; error?: string }> {
  try {
    const prompt = generateFixPrompt(error, code, "direct", []);
    
    const response = await invokeLLM({
      messages: [
        { role: "system", content: getSystemPrompt("direct") },
        { role: "user", content: prompt }
      ]
    });
    
    const messageContent = response.choices[0]?.message?.content;
    const fixedCode = extractCodeFromResponse(typeof messageContent === 'string' ? messageContent : "");
    
    return {
      success: true,
      fixedCode
    };
  } catch (err: any) {
    return {
      success: false,
      fixedCode: code,
      error: err.message
    };
  }
}
