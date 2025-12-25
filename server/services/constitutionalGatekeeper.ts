/**
 * CONSTITUTIONAL GATEKEEPER
 * 
 * This is the core enforcement engine for Zidni Forge.
 * Rules are enforced by CODE, not by prompts.
 * The AI cannot bypass these rules - they are validated AFTER generation.
 */

import { ConstitutionalRule } from "../../drizzle/schema";
import * as db from "../db";

// Types for file changes that AI proposes
export interface FileChange {
  path: string;
  action: "create" | "modify" | "delete";
  content?: string;
}

export interface ValidationResult {
  valid: boolean;
  violations: Violation[];
  warnings: Warning[];
  blockedFiles: string[];
  allowedFiles: string[];
}

export interface Violation {
  ruleId: number;
  ruleType: string;
  ruleValue: string;
  reason: string;
  file: string;
  action: string;
  severity: "critical" | "high" | "medium";
}

export interface Warning {
  type: string;
  message: string;
  file?: string;
  suggestion?: string;
}

export interface PreEmptiveAnalysis {
  risks: Risk[];
  guidance: string[];
  suggestedApproach: string;
}

export interface Risk {
  type: string;
  description: string;
  likelihood: "high" | "medium" | "low";
  mitigation: string;
}

/**
 * The Constitutional Gatekeeper class
 * Validates all AI outputs against project rules
 */
export class ConstitutionalGatekeeper {
  private rules: ConstitutionalRule[] = [];
  private projectId: number;

  constructor(projectId: number) {
    this.projectId = projectId;
  }

  /**
   * Load rules from database
   */
  async loadRules(): Promise<void> {
    this.rules = await db.getRulesByProject(this.projectId);
  }

  /**
   * Get rules organized by type
   */
  getRulesByType(): Record<string, ConstitutionalRule[]> {
    const byType: Record<string, ConstitutionalRule[]> = {};
    for (const rule of this.rules) {
      if (!byType[rule.ruleType]) {
        byType[rule.ruleType] = [];
      }
      byType[rule.ruleType].push(rule);
    }
    return byType;
  }

  /**
   * MAIN VALIDATION METHOD
   * This runs AFTER AI generates output, BEFORE showing to user
   */
  async validate(fileChanges: FileChange[]): Promise<ValidationResult> {
    const violations: Violation[] = [];
    const warnings: Warning[] = [];
    const blockedFiles: string[] = [];
    const allowedFiles: string[] = [];

    const rulesByType = this.getRulesByType();

    for (const change of fileChanges) {
      let isBlocked = false;

      // CHECK 1: Locklist (files that can NEVER be modified)
      const locklistRules = rulesByType["locklist"] || [];
      for (const rule of locklistRules) {
        if (this.matchesPattern(change.path, rule.ruleValue)) {
          violations.push({
            ruleId: rule.id,
            ruleType: "locklist",
            ruleValue: rule.ruleValue,
            reason: rule.reason || "This file is locked and cannot be modified",
            file: change.path,
            action: change.action,
            severity: "critical"
          });
          isBlocked = true;
          
          // Log the violation
          await db.logViolation({
            ruleId: rule.id,
            attemptedAction: `${change.action} ${change.path}`,
            violationType: "locklist_violation",
            wasBlocked: true
          });
        }
      }

      // CHECK 2: Allowlist (fail-closed - only allowed files can be modified)
      const allowlistRules = rulesByType["allowlist"] || [];
      if (allowlistRules.length > 0 && !isBlocked) {
        let isAllowed = false;
        for (const rule of allowlistRules) {
          if (this.matchesPattern(change.path, rule.ruleValue)) {
            isAllowed = true;
            break;
          }
        }
        
        if (!isAllowed) {
          violations.push({
            ruleId: allowlistRules[0].id,
            ruleType: "allowlist",
            ruleValue: "allowlist policy",
            reason: "This file is not in the allowlist for this task",
            file: change.path,
            action: change.action,
            severity: "high"
          });
          isBlocked = true;
          
          await db.logViolation({
            ruleId: allowlistRules[0].id,
            attemptedAction: `${change.action} ${change.path}`,
            violationType: "allowlist_violation",
            wasBlocked: true
          });
        }
      }

      // CHECK 3: Pollution patterns (generated files that shouldn't be committed)
      const pollutionRules = rulesByType["pollution_pattern"] || [];
      for (const rule of pollutionRules) {
        if (this.matchesPattern(change.path, rule.ruleValue)) {
          violations.push({
            ruleId: rule.id,
            ruleType: "pollution_pattern",
            ruleValue: rule.ruleValue,
            reason: rule.reason || "This file matches a pollution pattern",
            file: change.path,
            action: change.action,
            severity: "medium"
          });
          isBlocked = true;
        }
      }

      // CHECK 4: No new files (unless explicitly allowed)
      const noNewFilesRules = rulesByType["no_new_files"] || [];
      if (noNewFilesRules.length > 0 && change.action === "create") {
        // Check if this new file is explicitly allowed
        let isExplicitlyAllowed = false;
        for (const rule of allowlistRules) {
          if (this.matchesPattern(change.path, rule.ruleValue)) {
            isExplicitlyAllowed = true;
            break;
          }
        }
        
        if (!isExplicitlyAllowed) {
          violations.push({
            ruleId: noNewFilesRules[0].id,
            ruleType: "no_new_files",
            ruleValue: "no_new_files policy",
            reason: "Creating new files is not allowed unless explicitly permitted",
            file: change.path,
            action: change.action,
            severity: "high"
          });
          isBlocked = true;
        }
      }

      // CHECK 5: Naming conventions
      const namingRules = rulesByType["naming_convention"] || [];
      for (const rule of namingRules) {
        if (!this.matchesNamingConvention(change.path, rule.ruleValue)) {
          warnings.push({
            type: "naming_convention",
            message: `File name doesn't follow convention: ${rule.ruleValue}`,
            file: change.path,
            suggestion: rule.reason || undefined
          });
        }
      }

      // CHECK 6: Import restrictions (check content)
      if (change.content) {
        const importRules = rulesByType["import_restriction"] || [];
        for (const rule of importRules) {
          if (this.hasRestrictedImport(change.content, rule.ruleValue)) {
            violations.push({
              ruleId: rule.id,
              ruleType: "import_restriction",
              ruleValue: rule.ruleValue,
              reason: rule.reason || "This import is restricted",
              file: change.path,
              action: "import",
              severity: "medium"
            });
          }
        }
      }

      // Track blocked vs allowed
      if (isBlocked) {
        blockedFiles.push(change.path);
      } else {
        allowedFiles.push(change.path);
      }
    }

    return {
      valid: violations.filter(v => v.severity === "critical" || v.severity === "high").length === 0,
      violations,
      warnings,
      blockedFiles,
      allowedFiles
    };
  }

  /**
   * PRE-EMPTIVE ANALYSIS
   * Analyzes a user request BEFORE generation to anticipate problems
   */
  async analyzeRequest(prompt: string): Promise<PreEmptiveAnalysis> {
    const risks: Risk[] = [];
    const guidance: string[] = [];
    const rulesByType = this.getRulesByType();

    // Analyze prompt for potential issues
    const promptLower = prompt.toLowerCase();

    // Check if prompt might affect locked files
    const locklistRules = rulesByType["locklist"] || [];
    for (const rule of locklistRules) {
      const fileName = rule.ruleValue.split("/").pop() || rule.ruleValue;
      const fileNameWithoutExt = fileName.replace(/\.[^/.]+$/, "");
      
      if (promptLower.includes(fileNameWithoutExt.toLowerCase())) {
        risks.push({
          type: "potential_locklist_violation",
          description: `Request might affect locked file: ${rule.ruleValue}`,
          likelihood: "high",
          mitigation: rule.reason || "Create alternative file instead of modifying locked file"
        });
        guidance.push(`⚠️ ${rule.ruleValue} is LOCKED. ${rule.reason || "Do not modify."}`);
      }
    }

    // Check for common patterns that cause issues
    const riskyPatterns = [
      { pattern: /add.*theme|dark.*mode|light.*mode/i, risk: "Theme changes often affect multiple files" },
      { pattern: /refactor|restructure|reorganize/i, risk: "Refactoring can touch many files unexpectedly" },
      { pattern: /fix.*all|update.*all/i, risk: "Bulk operations are risky" },
      { pattern: /wrapper|shell|proxy/i, risk: "Creating wrapper files often indicates architectural drift" },
    ];

    for (const { pattern, risk } of riskyPatterns) {
      if (pattern.test(prompt)) {
        risks.push({
          type: "risky_pattern",
          description: risk,
          likelihood: "medium",
          mitigation: "Be specific about which files should change"
        });
      }
    }

    // Generate suggested approach
    let suggestedApproach = "Proceed with generation, following all constitutional rules.";
    
    if (risks.length > 0) {
      suggestedApproach = `Found ${risks.length} potential risk(s). Generation will proceed with extra validation. `;
      if (locklistRules.length > 0) {
        suggestedApproach += `Locked files will be protected: ${locklistRules.map(r => r.ruleValue).join(", ")}`;
      }
    }

    return {
      risks,
      guidance,
      suggestedApproach
    };
  }

  /**
   * BUILD CONTEXT FOR PROMPT
   * Creates the rules context to inject into AI prompts
   */
  buildPromptContext(): string {
    const rulesByType = this.getRulesByType();
    const lines: string[] = [
      "=== CONSTITUTIONAL RULES (MUST FOLLOW) ===",
      ""
    ];

    // Locklist
    const locklistRules = rulesByType["locklist"] || [];
    if (locklistRules.length > 0) {
      lines.push("LOCKED FILES (DO NOT MODIFY UNDER ANY CIRCUMSTANCE):");
      for (const rule of locklistRules) {
        lines.push(`  - ${rule.ruleValue}${rule.reason ? ` (${rule.reason})` : ""}`);
      }
      lines.push("");
    }

    // Allowlist
    const allowlistRules = rulesByType["allowlist"] || [];
    if (allowlistRules.length > 0) {
      lines.push("ALLOWED FILES (ONLY THESE MAY BE MODIFIED):");
      for (const rule of allowlistRules) {
        lines.push(`  - ${rule.ruleValue}`);
      }
      lines.push("");
    }

    // No new files
    const noNewFilesRules = rulesByType["no_new_files"] || [];
    if (noNewFilesRules.length > 0) {
      lines.push("FILE CREATION POLICY:");
      lines.push("  - Creating new files is FORBIDDEN unless explicitly listed in allowlist");
      lines.push("");
    }

    // Pollution patterns
    const pollutionRules = rulesByType["pollution_pattern"] || [];
    if (pollutionRules.length > 0) {
      lines.push("FORBIDDEN FILE PATTERNS (NEVER CREATE/MODIFY):");
      for (const rule of pollutionRules) {
        lines.push(`  - ${rule.ruleValue}`);
      }
      lines.push("");
    }

    // Naming conventions
    const namingRules = rulesByType["naming_convention"] || [];
    if (namingRules.length > 0) {
      lines.push("NAMING CONVENTIONS:");
      for (const rule of namingRules) {
        lines.push(`  - ${rule.ruleValue}: ${rule.reason || ""}`);
      }
      lines.push("");
    }

    lines.push("IF YOU VIOLATE ANY RULE, YOUR ENTIRE OUTPUT WILL BE REJECTED.");
    lines.push("=== END CONSTITUTIONAL RULES ===");
    lines.push("");

    return lines.join("\n");
  }

  /**
   * Helper: Check if path matches a pattern (supports glob-like patterns)
   */
  private matchesPattern(path: string, pattern: string): boolean {
    // Normalize paths
    const normalizedPath = path.replace(/\\/g, "/");
    const normalizedPattern = pattern.replace(/\\/g, "/");

    // Exact match
    if (normalizedPath === normalizedPattern) {
      return true;
    }

    // Convert glob pattern to regex
    const regexPattern = normalizedPattern
      .replace(/\./g, "\\.")
      .replace(/\*\*/g, "{{DOUBLESTAR}}")
      .replace(/\*/g, "[^/]*")
      .replace(/{{DOUBLESTAR}}/g, ".*");

    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(normalizedPath);
  }

  /**
   * Helper: Check naming convention
   */
  private matchesNamingConvention(path: string, convention: string): boolean {
    const fileName = path.split("/").pop() || path;
    
    switch (convention) {
      case "snake_case":
        return /^[a-z][a-z0-9_]*\.[a-z]+$/.test(fileName);
      case "camelCase":
        return /^[a-z][a-zA-Z0-9]*\.[a-z]+$/.test(fileName);
      case "PascalCase":
        return /^[A-Z][a-zA-Z0-9]*\.[a-z]+$/.test(fileName);
      case "kebab-case":
        return /^[a-z][a-z0-9-]*\.[a-z]+$/.test(fileName);
      default:
        return true;
    }
  }

  /**
   * Helper: Check for restricted imports in content
   */
  private hasRestrictedImport(content: string, restrictedImport: string): boolean {
    const importPatterns = [
      new RegExp(`import.*['"]${restrictedImport}['"]`),
      new RegExp(`from.*['"]${restrictedImport}['"]`),
      new RegExp(`require\\s*\\(\\s*['"]${restrictedImport}['"]\\s*\\)`),
    ];

    return importPatterns.some(pattern => pattern.test(content));
  }
}

/**
 * Factory function to create and initialize a gatekeeper
 */
export async function createGatekeeper(projectId: number): Promise<ConstitutionalGatekeeper> {
  const gatekeeper = new ConstitutionalGatekeeper(projectId);
  await gatekeeper.loadRules();
  return gatekeeper;
}

/**
 * Quick validation helper
 */
export async function validateChanges(projectId: number, fileChanges: FileChange[]): Promise<ValidationResult> {
  const gatekeeper = await createGatekeeper(projectId);
  return gatekeeper.validate(fileChanges);
}

/**
 * Quick pre-emptive analysis helper
 */
export async function analyzePrompt(projectId: number, prompt: string): Promise<PreEmptiveAnalysis> {
  const gatekeeper = await createGatekeeper(projectId);
  return gatekeeper.analyzeRequest(prompt);
}
