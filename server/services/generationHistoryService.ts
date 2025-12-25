/**
 * GENERATION HISTORY SERVICE
 * 
 * Tracks all code generations with their auto-fix iterations,
 * allowing users to review, compare, and restore previous versions.
 */

import * as db from "../db";
import { invokeLLM } from "../_core/llm";

// Types
export interface GenerationFile {
  path: string;
  content: string;
  language?: string;
}

export interface GenerationInput {
  userId: number;
  projectId?: number;
  prompt: string;
  llmProvider: string;
  llmModel?: string;
  inputFiles?: GenerationFile[];
  dnaTemplatesUsed?: string[];
  blocksUsed?: string[];
}

export interface GenerationOutput {
  files: GenerationFile[];
  summary?: string;
}

export interface IterationInput {
  historyId: number;
  iterationNumber: number;
  files: GenerationFile[];
  trigger: "initial" | "auto_fix" | "manual_edit" | "regenerate" | "council_fix";
  executionStatus?: "pending" | "success" | "error" | "not_run";
  errorCount?: number;
  errors?: any[];
  fixStrategy?: string;
  fixPrompt?: string;
  fixTokens?: number;
  diffFromPrevious?: string;
}

export interface HistoryFilter {
  userId: number;
  projectId?: number;
  status?: string;
  hasErrors?: boolean;
  isBookmarked?: boolean;
  tags?: string[];
  fromDate?: Date;
  toDate?: Date;
  limit?: number;
  offset?: number;
}

export interface HistoryStats {
  totalGenerations: number;
  successfulGenerations: number;
  fixedGenerations: number;
  failedGenerations: number;
  totalIterations: number;
  averageIterationsPerFix: number;
  totalCostUsd: number;
  mostUsedProvider: string;
  mostUsedDna: string;
}

/**
 * Create a new generation history entry
 */
export async function createGenerationHistory(
  input: GenerationInput,
  output: GenerationOutput,
  tokens?: { prompt: number; completion: number },
  costUsd?: number,
  executionTimeMs?: number
): Promise<number> {
  // Generate summary if not provided
  let summary = output.summary;
  if (!summary && output.files.length > 0) {
    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: "Generate a brief 1-2 sentence summary of what this code does. Be concise."
          },
          {
            role: "user",
            content: `Files generated:\n${output.files.map(f => `${f.path}:\n${f.content.slice(0, 500)}`).join("\n\n")}`
          }
        ]
      });
      const content = response.choices[0]?.message?.content;
      summary = typeof content === 'string' ? content : undefined;
    } catch (e) {
      // Ignore summary generation errors
    }
  }

  const historyId = await db.createGenerationHistory({
    userId: input.userId,
    projectId: input.projectId,
    prompt: input.prompt,
    llmProvider: input.llmProvider,
    llmModel: input.llmModel,
    inputFiles: input.inputFiles,
    dnaTemplatesUsed: input.dnaTemplatesUsed,
    blocksUsed: input.blocksUsed,
    outputFiles: output.files,
    outputSummary: summary,
    hadErrors: false,
    autoFixIterations: 0,
    finalStatus: "not_executed",
    promptTokens: tokens?.prompt,
    completionTokens: tokens?.completion,
    totalCostUsd: costUsd !== undefined ? String(costUsd) : undefined,
    executionTimeMs
  });

  // Create initial iteration
  await createIteration({
    historyId,
    iterationNumber: 0,
    files: output.files,
    trigger: "initial",
    executionStatus: "not_run"
  });

  return historyId;
}

/**
 * Create a new iteration for a generation
 */
export async function createIteration(input: IterationInput): Promise<number> {
  return db.createGenerationIteration({
    historyId: input.historyId,
    iterationNumber: input.iterationNumber,
    files: input.files,
    diffFromPrevious: input.diffFromPrevious,
    trigger: input.trigger,
    executionStatus: input.executionStatus || "not_run",
    errorCount: input.errorCount || 0,
    errors: input.errors,
    fixStrategy: input.fixStrategy,
    fixPrompt: input.fixPrompt,
    fixTokens: input.fixTokens
  });
}

/**
 * Update generation history after execution/auto-fix
 */
export async function updateGenerationStatus(
  historyId: number,
  updates: {
    hadErrors?: boolean;
    autoFixIterations?: number;
    finalStatus?: "success" | "fixed" | "partial_fix" | "failed" | "not_executed";
    totalCostUsd?: number;
    executionTimeMs?: number;
  }
): Promise<void> {
  // Convert totalCostUsd to string for database
  const dbUpdates: any = { ...updates };
  if (updates.totalCostUsd !== undefined) {
    dbUpdates.totalCostUsd = String(updates.totalCostUsd);
  }
  await db.updateGenerationHistory(historyId, dbUpdates);
}

/**
 * Get generation history with filters
 */
export async function getGenerationHistory(filter: HistoryFilter): Promise<any[]> {
  return db.getGenerationHistory(filter);
}

/**
 * Get a single generation with all iterations
 */
export async function getGenerationWithIterations(historyId: number): Promise<{
  history: any;
  iterations: any[];
} | null> {
  const history = await db.getGenerationHistoryById(historyId);
  if (!history) return null;

  const iterations = await db.getGenerationIterations(historyId);
  
  return { history, iterations };
}

/**
 * Get generation statistics for a user
 */
export async function getGenerationStats(userId: number): Promise<HistoryStats> {
  const history = await db.getGenerationHistory({ userId, limit: 1000 });
  
  const stats: HistoryStats = {
    totalGenerations: history.length,
    successfulGenerations: history.filter(h => h.finalStatus === "success").length,
    fixedGenerations: history.filter(h => h.finalStatus === "fixed").length,
    failedGenerations: history.filter(h => h.finalStatus === "failed").length,
    totalIterations: history.reduce((sum, h) => sum + (h.autoFixIterations || 0), 0),
    averageIterationsPerFix: 0,
    totalCostUsd: history.reduce((sum, h) => sum + (parseFloat(String(h.totalCostUsd || '0')) || 0), 0),
    mostUsedProvider: "",
    mostUsedDna: ""
  };

  // Calculate average iterations per fix
  const fixedCount = stats.fixedGenerations + stats.successfulGenerations;
  if (fixedCount > 0) {
    stats.averageIterationsPerFix = stats.totalIterations / fixedCount;
  }

  // Find most used provider
  const providerCounts: Record<string, number> = {};
  history.forEach(h => {
    providerCounts[h.llmProvider] = (providerCounts[h.llmProvider] || 0) + 1;
  });
  const providerEntries = Object.entries(providerCounts);
  stats.mostUsedProvider = providerEntries.length > 0 
    ? providerEntries.sort((a, b) => b[1] - a[1])[0][0] 
    : "none";

  // Find most used DNA
  const dnaCounts: Record<string, number> = {};
  history.forEach(h => {
    const dnas = h.dnaTemplatesUsed as string[] || [];
    dnas.forEach(dna => {
      dnaCounts[dna] = (dnaCounts[dna] || 0) + 1;
    });
  });
  const dnaEntries = Object.entries(dnaCounts);
  stats.mostUsedDna = dnaEntries.length > 0 
    ? dnaEntries.sort((a, b) => b[1] - a[1])[0][0] 
    : "none";

  return stats;
}

/**
 * Bookmark/unbookmark a generation
 */
export async function toggleBookmark(historyId: number, userId: number): Promise<boolean> {
  const history = await db.getGenerationHistoryById(historyId);
  if (!history || history.userId !== userId) {
    throw new Error("Generation not found or access denied");
  }

  const newValue = !history.isBookmarked;
  await db.updateGenerationHistory(historyId, { isBookmarked: newValue });
  return newValue;
}

/**
 * Add tags to a generation
 */
export async function addTags(historyId: number, userId: number, tags: string[]): Promise<void> {
  const history = await db.getGenerationHistoryById(historyId);
  if (!history || history.userId !== userId) {
    throw new Error("Generation not found or access denied");
  }

  const existingTags = (history.tags as string[]) || [];
  const newTags = Array.from(new Set([...existingTags, ...tags]));
  await db.updateGenerationHistory(historyId, { tags: newTags });
}

/**
 * Add notes to a generation
 */
export async function addNotes(historyId: number, userId: number, notes: string): Promise<void> {
  const history = await db.getGenerationHistoryById(historyId);
  if (!history || history.userId !== userId) {
    throw new Error("Generation not found or access denied");
  }

  await db.updateGenerationHistory(historyId, { notes });
}

/**
 * Restore files from a specific iteration
 */
export async function restoreFromIteration(
  historyId: number,
  iterationNumber: number,
  userId: number
): Promise<GenerationFile[]> {
  const history = await db.getGenerationHistoryById(historyId);
  if (!history || history.userId !== userId) {
    throw new Error("Generation not found or access denied");
  }

  const iterations = await db.getGenerationIterations(historyId);
  const iteration = iterations.find(i => i.iterationNumber === iterationNumber);
  
  if (!iteration) {
    throw new Error("Iteration not found");
  }

  return iteration.files as GenerationFile[];
}

/**
 * Compare two iterations
 */
export async function compareIterations(
  historyId: number,
  iteration1: number,
  iteration2: number
): Promise<{
  files1: GenerationFile[];
  files2: GenerationFile[];
  diffs: Array<{
    path: string;
    status: "added" | "removed" | "modified" | "unchanged";
    diff?: string;
  }>;
}> {
  const iterations = await db.getGenerationIterations(historyId);
  const iter1 = iterations.find(i => i.iterationNumber === iteration1);
  const iter2 = iterations.find(i => i.iterationNumber === iteration2);

  if (!iter1 || !iter2) {
    throw new Error("Iteration not found");
  }

  const files1 = iter1.files as GenerationFile[];
  const files2 = iter2.files as GenerationFile[];

  const diffs: Array<{
    path: string;
    status: "added" | "removed" | "modified" | "unchanged";
    diff?: string;
  }> = [];

  // Find all unique paths
  const allPaths = Array.from(new Set([
    ...files1.map(f => f.path),
    ...files2.map(f => f.path)
  ]));

  for (const path of allPaths) {
    const file1 = files1.find(f => f.path === path);
    const file2 = files2.find(f => f.path === path);

    if (!file1 && file2) {
      diffs.push({ path, status: "added" });
    } else if (file1 && !file2) {
      diffs.push({ path, status: "removed" });
    } else if (file1 && file2) {
      if (file1.content === file2.content) {
        diffs.push({ path, status: "unchanged" });
      } else {
        // Generate simple diff
        const diff = generateSimpleDiff(file1.content, file2.content);
        diffs.push({ path, status: "modified", diff });
      }
    }
  }

  return { files1, files2, diffs };
}

/**
 * Generate a simple line-by-line diff
 */
function generateSimpleDiff(content1: string, content2: string): string {
  const lines1 = content1.split("\n");
  const lines2 = content2.split("\n");
  
  const diff: string[] = [];
  const maxLines = Math.max(lines1.length, lines2.length);

  for (let i = 0; i < maxLines; i++) {
    const line1 = lines1[i];
    const line2 = lines2[i];

    if (line1 === undefined) {
      diff.push(`+ ${line2}`);
    } else if (line2 === undefined) {
      diff.push(`- ${line1}`);
    } else if (line1 !== line2) {
      diff.push(`- ${line1}`);
      diff.push(`+ ${line2}`);
    }
  }

  return diff.join("\n");
}

/**
 * Delete a generation history entry
 */
export async function deleteGeneration(historyId: number, userId: number): Promise<void> {
  const history = await db.getGenerationHistoryById(historyId);
  if (!history || history.userId !== userId) {
    throw new Error("Generation not found or access denied");
  }

  await db.deleteGenerationHistory(historyId);
}

/**
 * Export generation history as JSON
 */
export async function exportHistory(userId: number): Promise<string> {
  const history = await db.getGenerationHistory({ userId, limit: 10000 });
  
  const exportData = await Promise.all(
    history.map(async (h) => {
      const iterations = await db.getGenerationIterations(h.id);
      return {
        ...h,
        iterations
      };
    })
  );

  return JSON.stringify(exportData, null, 2);
}
