import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Projects - Each app generation project
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  stack: mysqlEnum("stack", ["flutter", "react", "nextjs", "node", "python"]).default("flutter").notNull(),
  status: mysqlEnum("status", ["active", "archived", "completed"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Constitutional Rules - Unbreakable rules for each project
 * These are enforced by CODE, not by prompts
 */
export const constitutionalRules = mysqlTable("constitutional_rules", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  ruleType: mysqlEnum("ruleType", [
    "locklist",           // Files that can NEVER be modified
    "allowlist",          // Files that CAN be modified (fail-closed)
    "pollution_pattern",  // Patterns for files that should never be committed
    "no_new_files",       // Prevent creation of new files unless explicitly allowed
    "naming_convention",  // Enforce naming patterns
    "import_restriction"  // Restrict certain imports
  ]).notNull(),
  ruleValue: text("ruleValue").notNull(),  // The actual rule (file path, pattern, etc.)
  reason: text("reason"),                   // Why this rule exists
  isActive: boolean("isActive").default(true).notNull(),
  violationsCount: int("violationsCount").default(0).notNull(),
  lastViolationAt: timestamp("lastViolationAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ConstitutionalRule = typeof constitutionalRules.$inferSelect;
export type InsertConstitutionalRule = typeof constitutionalRules.$inferInsert;

/**
 * Rule Violations - Log every time AI tries to break a rule
 * Used for learning and showing the user what was prevented
 */
export const ruleViolations = mysqlTable("rule_violations", {
  id: int("id").autoincrement().primaryKey(),
  ruleId: int("ruleId").notNull(),
  generationId: int("generationId"),
  attemptedAction: text("attemptedAction").notNull(),  // What the AI tried to do
  violationType: varchar("violationType", { length: 64 }).notNull(),
  wasBlocked: boolean("wasBlocked").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RuleViolation = typeof ruleViolations.$inferSelect;
export type InsertRuleViolation = typeof ruleViolations.$inferInsert;

/**
 * Solution Blocks - Reusable, pre-tested code components
 */
export const solutionBlocks = mysqlTable("solution_blocks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: mysqlEnum("category", [
    "auth",        // Authentication flows
    "crud",        // Data operations
    "ui_layout",   // Layout components
    "ui_widget",   // Reusable widgets
    "service",     // Business logic services
    "model",       // Data models
    "util",        // Utility functions
    "config",      // Configuration files
    "navigation",  // Routing/navigation
    "state",       // State management
    "api",         // API integrations
    "media",       // Media handling
    "storage",     // File/data storage
  ]).notNull(),
  stack: mysqlEnum("stack", ["flutter", "react", "nextjs", "node", "python", "universal"]).notNull(),
  files: json("files").notNull(),  // Array of {path, content, language}
  dependencies: json("dependencies"),  // Required packages/dependencies
  tags: json("tags"),  // Searchable tags
  isLocked: boolean("isLocked").default(false).notNull(),  // Locked blocks can't be regenerated
  testedCount: int("testedCount").default(0).notNull(),
  successRate: int("successRate").default(100).notNull(),  // Percentage
  lastUsedAt: timestamp("lastUsedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SolutionBlock = typeof solutionBlocks.$inferSelect;
export type InsertSolutionBlock = typeof solutionBlocks.$inferInsert;

/**
 * Generations - Each code generation request and its output
 */
export const generations = mysqlTable("generations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  userId: int("userId").notNull(),
  prompt: text("prompt").notNull(),
  enhancedPrompt: text("enhancedPrompt"),  // Prompt after context injection
  status: mysqlEnum("status", [
    "pending",
    "generating",
    "validating",
    "blocked",      // Blocked by constitutional rules
    "completed",
    "failed"
  ]).default("pending").notNull(),
  options: json("options"),  // Solution Architect's proposed options
  chosenOption: int("chosenOption"),  // Which option was selected
  councilDebate: json("councilDebate"),  // Council of Five debate transcript (Phase 2)
  councilVote: json("councilVote"),  // Voting results (Phase 2)
  output: json("output"),  // Generated files {path, content}
  blocksUsed: json("blocksUsed"),  // IDs of solution blocks that were assembled
  validationResult: json("validationResult"),  // Constitutional validation result
  reflexionAttempts: int("reflexionAttempts").default(0),  // Self-correction attempts (Phase 2)
  errorMessage: text("errorMessage"),
  generationTimeMs: int("generationTimeMs"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Generation = typeof generations.$inferSelect;
export type InsertGeneration = typeof generations.$inferInsert;

/**
 * Generation Versions - Semantic versioning for generated apps
 */
export const generationVersions = mysqlTable("generation_versions", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  generationId: int("generationId").notNull(),
  version: varchar("version", { length: 32 }).notNull(),  // e.g., "1.0.0", "1.1.0"
  versionLabel: varchar("versionLabel", { length: 255 }),  // e.g., "Added dark mode"
  files: json("files").notNull(),  // Snapshot of all files at this version
  isStable: boolean("isStable").default(false).notNull(),  // Marked as stable/golden
  isBranch: boolean("isBranch").default(false).notNull(),
  branchName: varchar("branchName", { length: 128 }),
  parentVersionId: int("parentVersionId"),  // For branching
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GenerationVersion = typeof generationVersions.$inferSelect;
export type InsertGenerationVersion = typeof generationVersions.$inferInsert;

/**
 * Agent Mistakes - Learning from errors (for Reflexion engine)
 */
export const agentMistakes = mysqlTable("agent_mistakes", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId"),
  userId: int("userId").notNull(),
  mistakeType: varchar("mistakeType", { length: 64 }).notNull(),
  attemptedAction: text("attemptedAction").notNull(),
  correctAction: text("correctAction"),
  learnedRule: text("learnedRule"),  // What should be remembered
  isGlobal: boolean("isGlobal").default(false).notNull(),  // Applies to all projects
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentMistake = typeof agentMistakes.$inferSelect;
export type InsertAgentMistake = typeof agentMistakes.$inferInsert;

/**
 * App DNA - User's personal patterns and preferences (Phase 3)
 */
export const appDna = mysqlTable("app_dna", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  category: mysqlEnum("category", [
    "stack_preference",      // Preferred technologies
    "pattern_preference",    // Code patterns
    "decision_preference",   // How user makes decisions
    "naming_preference",     // Naming conventions
    "structure_preference",  // File/folder structure
  ]).notNull(),
  key: varchar("key", { length: 128 }).notNull(),
  value: text("value").notNull(),
  confidence: int("confidence").default(50).notNull(),  // 0-100
  learnedFrom: int("learnedFrom").default(0).notNull(),  // Number of data points
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AppDna = typeof appDna.$inferSelect;
export type InsertAppDna = typeof appDna.$inferInsert;
