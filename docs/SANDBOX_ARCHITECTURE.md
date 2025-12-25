# Code Execution Sandbox & Auto-Fix Loop Architecture

## Overview

The Code Execution Sandbox enables Zidni Forge to run generated code in real-time, detect errors, and automatically iterate to fix them. This transforms the platform from a "code generator" into a true "app builder."

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        ZIDNI FORGE UI                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Code Editor  │  │ Live Preview │  │ Console & Fix Panel  │  │
│  │   (Monaco)   │  │   (iframe)   │  │   (Error + Fixes)    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
└─────────┼─────────────────┼─────────────────────┼───────────────┘
          │                 │                     │
          ▼                 ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    EXECUTION ORCHESTRATOR                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   Session Manager                        │    │
│  │  • Create/destroy sandbox sessions                       │    │
│  │  • Track execution state and history                     │    │
│  │  • Manage resource limits (CPU, memory, time)            │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    WEBCONTAINER SANDBOX                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ File System │  │  Process    │  │    Output Streams       │  │
│  │  (Virtual)  │  │  Manager    │  │  (stdout/stderr/logs)   │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
│                                                                  │
│  Supported Runtimes:                                            │
│  • Node.js 18+ (JavaScript, TypeScript)                         │
│  • Vite Dev Server (React, Vue, Svelte)                         │
│  • Python 3.11 (via Pyodide)                                    │
└─────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ERROR DETECTION ENGINE                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   Error Parser                           │    │
│  │  • TypeScript compiler errors (tsc)                      │    │
│  │  • ESLint/Prettier warnings                              │    │
│  │  • Runtime exceptions (uncaught errors)                  │    │
│  │  • Build failures (Vite, Webpack)                        │    │
│  └─────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   Error Classifier                       │    │
│  │  • SYNTAX: Missing brackets, typos, invalid syntax       │    │
│  │  • TYPE: TypeScript type mismatches                      │    │
│  │  • RUNTIME: Null references, undefined access            │    │
│  │  • LOGIC: Infinite loops, wrong output                   │    │
│  │  • IMPORT: Missing modules, wrong paths                  │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    AUTO-FIX LOOP                                 │
│                                                                  │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │  Error   │───▶│  Create  │───▶│ Generate │───▶│ Validate │  │
│  │ Detected │    │Fix Prompt│    │   Fix    │    │   Fix    │  │
│  └──────────┘    └──────────┘    └──────────┘    └────┬─────┘  │
│       ▲                                               │         │
│       │         ┌──────────────────────────────────────┘         │
│       │         ▼                                               │
│       │    ┌──────────┐    ┌──────────┐    ┌──────────┐        │
│       │    │  Apply   │───▶│Re-Execute│───▶│  Check   │        │
│       │    │   Fix    │    │   Code   │    │  Result  │        │
│       │    └──────────┘    └──────────┘    └────┬─────┘        │
│       │                                         │               │
│       │         ┌───────────────────────────────┘               │
│       │         ▼                                               │
│       │    ┌─────────────────────────────────────────────┐     │
│       │    │              Decision Gate                  │     │
│       │    │  • Success? → Return fixed code             │     │
│       │    │  • New error? → Loop (max 5 iterations)     │     │
│       │    │  • Same error? → Try different strategy     │     │
│       │    │  • Max iterations? → Return best attempt    │     │
│       └────│  • Constitutional violation? → Reject fix   │     │
│            └─────────────────────────────────────────────┘     │
│                                                                  │
│  Guardrails:                                                    │
│  • Constitutional Gatekeeper validates all fixes                │
│  • Council of Five reviews complex/risky fixes                  │
│  • App DNA ensures fixes match user's style                     │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema

### execution_sessions
Tracks each code execution session.

```sql
CREATE TABLE execution_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  projectId INT,
  generationId INT,
  sessionType ENUM('sandbox', 'preview', 'test') NOT NULL,
  status ENUM('pending', 'running', 'success', 'error', 'timeout') NOT NULL,
  runtime ENUM('node', 'python', 'browser') NOT NULL,
  entryFile VARCHAR(255) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completedAt TIMESTAMP,
  executionTimeMs INT,
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (projectId) REFERENCES projects(id),
  FOREIGN KEY (generationId) REFERENCES generations(id)
);
```

### execution_files
Stores files for each execution session.

```sql
CREATE TABLE execution_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sessionId INT NOT NULL,
  filePath VARCHAR(512) NOT NULL,
  content TEXT NOT NULL,
  version INT DEFAULT 1,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sessionId) REFERENCES execution_sessions(id)
);
```

### execution_errors
Captures detected errors with full context.

```sql
CREATE TABLE execution_errors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sessionId INT NOT NULL,
  errorType ENUM('syntax', 'type', 'runtime', 'logic', 'import', 'build') NOT NULL,
  severity ENUM('fatal', 'error', 'warning', 'info') NOT NULL,
  message TEXT NOT NULL,
  filePath VARCHAR(512),
  lineNumber INT,
  columnNumber INT,
  codeSnippet TEXT,
  stackTrace TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sessionId) REFERENCES execution_sessions(id)
);
```

### fix_attempts
Tracks each auto-fix iteration.

```sql
CREATE TABLE fix_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  errorId INT NOT NULL,
  sessionId INT NOT NULL,
  attemptNumber INT NOT NULL,
  strategy ENUM('direct', 'context', 'rewrite', 'council') NOT NULL,
  llmProvider VARCHAR(64) NOT NULL,
  promptTokens INT,
  completionTokens INT,
  fixCode TEXT NOT NULL,
  result ENUM('success', 'partial', 'failed', 'rejected') NOT NULL,
  rejectionReason TEXT,
  executionTimeMs INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (errorId) REFERENCES execution_errors(id),
  FOREIGN KEY (sessionId) REFERENCES execution_sessions(id)
);
```

## Error Classification System

| Error Type | Detection Method | Fix Strategy | Example |
|------------|------------------|--------------|---------|
| **SYNTAX** | Parser/Compiler | Direct replacement | Missing semicolon, unmatched brackets |
| **TYPE** | TypeScript tsc | Type annotation fix | `Type 'string' is not assignable to type 'number'` |
| **RUNTIME** | try/catch, stderr | Null check, validation | `Cannot read property 'x' of undefined` |
| **LOGIC** | Test failure, wrong output | Rewrite logic | Infinite loop, wrong calculation |
| **IMPORT** | Module resolution | Path correction, install | `Module not found: 'lodash'` |
| **BUILD** | Vite/Webpack errors | Config fix, dependency | `Failed to resolve import` |

## Auto-Fix Strategies

### Strategy 1: Direct Fix (Fast)
For simple, localized errors with clear solutions.

```typescript
const directFixPrompt = `
Error: ${error.message}
File: ${error.filePath}
Line ${error.lineNumber}: ${error.codeSnippet}

Fix this specific error. Return ONLY the corrected code for lines ${error.lineNumber - 2} to ${error.lineNumber + 2}.
`;
```

### Strategy 2: Context-Aware Fix (Medium)
For errors requiring understanding of surrounding code.

```typescript
const contextFixPrompt = `
Error: ${error.message}
File: ${error.filePath}

Full file content:
\`\`\`
${fileContent}
\`\`\`

Related files:
${relatedFiles.map(f => `// ${f.path}\n${f.content}`).join('\n')}

Fix this error while maintaining consistency with the codebase.
`;
```

### Strategy 3: Full Rewrite (Slow)
For complex errors requiring significant changes.

```typescript
const rewriteFixPrompt = `
The following code has multiple issues:
${errors.map(e => `- ${e.message} at line ${e.lineNumber}`).join('\n')}

Original code:
\`\`\`
${fileContent}
\`\`\`

Rewrite this file to fix all issues while preserving the intended functionality.
`;
```

### Strategy 4: Council Review (Complex)
For risky fixes that could introduce new bugs.

```typescript
// Escalate to Council of Five
const councilReview = await council.reviewFix({
  originalCode,
  proposedFix,
  error,
  context: projectDNA
});

if (councilReview.approved) {
  applyFix(proposedFix);
} else {
  tryAlternativeStrategy();
}
```

## Iteration Limits

| Metric | Limit | Reason |
|--------|-------|--------|
| Max fix attempts per error | 5 | Prevent infinite loops |
| Max total iterations per session | 20 | Resource protection |
| Max execution time per run | 30 seconds | Timeout protection |
| Max file size | 1 MB | Memory protection |
| Max total files | 100 | Sandbox limits |

## Success Metrics

A fix is considered successful when:
1. Code compiles without errors
2. Code runs without runtime exceptions
3. Constitutional Gatekeeper approves the fix
4. No new errors introduced (regression check)
5. Output matches expected behavior (if tests exist)

## Integration Points

### With Constitutional Gatekeeper
- All fixes validated against project rules
- Locklist patterns rejected immediately
- Naming conventions enforced

### With Council of Five
- Complex fixes reviewed by agents
- High-risk changes require majority approval
- Confidence scoring for fix quality

### With App DNA
- Fixes match user's coding style
- Learned patterns applied to solutions
- Preferences respected (tabs vs spaces, etc.)

## Implementation Priority

1. **Phase 1**: Basic execution (run code, capture output)
2. **Phase 2**: Error detection (parse errors, classify)
3. **Phase 3**: Simple auto-fix (syntax, import errors)
4. **Phase 4**: Advanced auto-fix (type, runtime errors)
5. **Phase 5**: Council integration (complex fixes)
6. **Phase 6**: UI polish (timeline, diff view)
