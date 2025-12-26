import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, decimal } from "drizzle-orm/mysql-core";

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

/**
 * Council Sessions - Each debate session by the Council of Five
 */
export const councilSessions = mysqlTable("council_sessions", {
  id: int("id").autoincrement().primaryKey(),
  generationId: int("generationId").notNull(),
  projectId: int("projectId").notNull(),
  userId: int("userId").notNull(),
  topic: text("topic").notNull(),  // What is being debated
  context: text("context"),  // Additional context for the debate
  status: mysqlEnum("status", [
    "pending",
    "debating",
    "voting",
    "consensus_reached",
    "deadlocked",
    "completed"
  ]).default("pending").notNull(),
  consensusType: mysqlEnum("consensusType", [
    "majority",      // 3/5 agree
    "supermajority", // 4/5 agree
    "unanimous",     // 5/5 agree
    "weighted"       // Based on agent expertise
  ]).default("majority").notNull(),
  finalDecision: text("finalDecision"),  // The consensus result
  confidenceScore: int("confidenceScore"),  // 0-100
  totalRounds: int("totalRounds").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type CouncilSession = typeof councilSessions.$inferSelect;
export type InsertCouncilSession = typeof councilSessions.$inferInsert;

/**
 * Council Agents - The five agent personas
 */
export const councilAgents = mysqlTable("council_agents", {
  id: int("id").autoincrement().primaryKey(),
  agentType: mysqlEnum("agentType", [
    "sage",      // The wise strategist (GPT-4 style reasoning)
    "critic",    // The skeptic who finds flaws
    "builder",   // The practical implementer
    "guard",     // The rule enforcer (constitutional)
    "advocate"   // The user's voice (represents user preferences)
  ]).notNull().unique(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description").notNull(),
  systemPrompt: text("systemPrompt").notNull(),
  expertise: json("expertise"),  // Areas of expertise
  voteWeight: int("voteWeight").default(1).notNull(),  // For weighted voting
  avatarEmoji: varchar("avatarEmoji", { length: 8 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CouncilAgent = typeof councilAgents.$inferSelect;
export type InsertCouncilAgent = typeof councilAgents.$inferInsert;

/**
 * Debate Rounds - Each round of debate in a session
 */
export const debateRounds = mysqlTable("debate_rounds", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("sessionId").notNull(),
  roundNumber: int("roundNumber").notNull(),
  topic: text("topic").notNull(),  // What this round is about
  status: mysqlEnum("status", ["active", "completed"]).default("active").notNull(),
  summary: text("summary"),  // AI-generated summary of the round
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type DebateRound = typeof debateRounds.$inferSelect;
export type InsertDebateRound = typeof debateRounds.$inferInsert;

/**
 * Debate Arguments - Individual arguments made by agents
 */
export const debateArguments = mysqlTable("debate_arguments", {
  id: int("id").autoincrement().primaryKey(),
  roundId: int("roundId").notNull(),
  agentType: mysqlEnum("agentType", [
    "sage", "critic", "builder", "guard", "advocate"
  ]).notNull(),
  position: mysqlEnum("position", [
    "support",    // Supports the proposal
    "oppose",     // Opposes the proposal
    "modify",     // Suggests modifications
    "abstain"     // No strong opinion
  ]).notNull(),
  argument: text("argument").notNull(),  // The actual argument
  reasoning: text("reasoning"),  // Detailed reasoning
  suggestedChanges: json("suggestedChanges"),  // Specific changes proposed
  confidence: int("confidence").default(50).notNull(),  // 0-100
  referencesRules: json("referencesRules"),  // Constitutional rules referenced
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DebateArgument = typeof debateArguments.$inferSelect;
export type InsertDebateArgument = typeof debateArguments.$inferInsert;

/**
 * Council Votes - Final votes from each agent
 */
export const councilVotes = mysqlTable("council_votes", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("sessionId").notNull(),
  agentType: mysqlEnum("agentType", [
    "sage", "critic", "builder", "guard", "advocate"
  ]).notNull(),
  vote: mysqlEnum("vote", [
    "approve",       // Approve the proposal
    "reject",        // Reject the proposal
    "approve_with_changes",  // Approve with modifications
    "abstain"        // No vote
  ]).notNull(),
  confidence: int("confidence").default(50).notNull(),  // 0-100
  reasoning: text("reasoning"),  // Why they voted this way
  requiredChanges: json("requiredChanges"),  // Changes required for approval
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CouncilVote = typeof councilVotes.$inferSelect;
export type InsertCouncilVote = typeof councilVotes.$inferInsert;

/**
 * App DNA Patterns - Learned code patterns from user's projects
 */
export const appDnaPatterns = mysqlTable("app_dna_patterns", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 128 }).notNull(),
  description: text("description"),
  category: mysqlEnum("category", [
    "authentication",
    "state_management", 
    "api_calls",
    "ui_components",
    "navigation",
    "data_models",
    "error_handling",
    "testing",
    "other"
  ]).notNull(),
  framework: varchar("framework", { length: 64 }),  // flutter, react, etc.
  codeTemplate: text("codeTemplate").notNull(),
  variables: json("variables"),  // Variables that can be customized
  usageCount: int("usageCount").default(0).notNull(),
  successRate: int("successRate").default(100).notNull(),  // 0-100
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AppDnaPattern = typeof appDnaPatterns.$inferSelect;
export type InsertAppDnaPattern = typeof appDnaPatterns.$inferInsert;

/**
 * App DNA Conventions - User's coding conventions
 */
export const appDnaConventions = mysqlTable("app_dna_conventions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  conventionType: mysqlEnum("conventionType", [
    "naming",           // Variable/function naming
    "file_structure",   // How files are organized
    "imports",          // Import ordering/grouping
    "comments",         // Comment style
    "formatting",       // Code formatting preferences
    "architecture"      // Architectural patterns
  ]).notNull(),
  key: varchar("key", { length: 128 }).notNull(),
  value: text("value").notNull(),
  examples: json("examples"),  // Example usages
  confidence: int("confidence").default(50).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AppDnaConvention = typeof appDnaConventions.$inferSelect;
export type InsertAppDnaConvention = typeof appDnaConventions.$inferInsert;

/**
 * App DNA Learning History - Track what the system learned from
 */
export const appDnaLearningHistory = mysqlTable("app_dna_learning_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sourceType: mysqlEnum("sourceType", [
    "generation",       // Learned from a generation
    "modification",     // User modified generated code
    "import",           // Imported from GitHub
    "manual",           // User manually added
    "feedback"          // User gave explicit feedback
  ]).notNull(),
  sourceId: int("sourceId"),  // ID of the source (generation, import, etc.)
  learnedItem: text("learnedItem").notNull(),  // What was learned
  category: varchar("category", { length: 64 }).notNull(),
  confidence: int("confidence").default(50).notNull(),
  wasApplied: boolean("wasApplied").default(false).notNull(),
  wasSuccessful: boolean("wasSuccessful"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AppDnaLearningHistory = typeof appDnaLearningHistory.$inferSelect;
export type InsertAppDnaLearningHistory = typeof appDnaLearningHistory.$inferInsert;

/**
 * GitHub Imports - Track imported templates from GitHub
 */
export const githubImports = mysqlTable("github_imports", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  repoOwner: varchar("repoOwner", { length: 128 }).notNull(),
  repoName: varchar("repoName", { length: 128 }).notNull(),
  branch: varchar("branch", { length: 64 }),
  subPath: varchar("subPath", { length: 255 }),
  framework: varchar("framework", { length: 64 }),
  filesImported: int("filesImported").default(0).notNull(),
  variablesDetected: int("variablesDetected").default(0).notNull(),
  status: mysqlEnum("status", [
    "pending",
    "importing",
    "completed",
    "failed"
  ]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type GithubImport = typeof githubImports.$inferSelect;
export type InsertGithubImport = typeof githubImports.$inferInsert;

/**
 * Imported Templates - Templates from GitHub imports
 */
export const importedTemplates = mysqlTable("imported_templates", {
  id: int("id").autoincrement().primaryKey(),
  importId: int("importId").notNull(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 64 }).notNull(),
  framework: varchar("framework", { length: 64 }),
  filesCount: int("filesCount").default(0).notNull(),
  variables: json("variables"),  // Template variables
  isActive: boolean("isActive").default(true).notNull(),
  usageCount: int("usageCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ImportedTemplate = typeof importedTemplates.$inferSelect;
export type InsertImportedTemplate = typeof importedTemplates.$inferInsert;

/**
 * Template Files - Individual files within imported templates
 */
export const templateFiles = mysqlTable("template_files", {
  id: int("id").autoincrement().primaryKey(),
  templateId: int("templateId").notNull(),
  path: varchar("path", { length: 512 }).notNull(),
  content: text("content").notNull(),
  isTemplate: boolean("isTemplate").default(false).notNull(),  // Has template variables
  variables: json("variables"),  // Variables in this file
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TemplateFile = typeof templateFiles.$inferSelect;
export type InsertTemplateFile = typeof templateFiles.$inferInsert;


/**
 * DNA Bank Templates - The Perfect 10 curated DNA templates
 */
export const dnaBankTemplates = mysqlTable("dna_bank_templates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  description: text("description").notNull(),
  longDescription: text("longDescription"),
  category: mysqlEnum("category", [
    "identity",      // Auth, profile, identity
    "foundation",    // RTL, localization, shell
    "data",          // Firestore, CRUD, backend
    "ai",            // AI plumbing, chatbot, agentic
    "architecture",  // Code patterns, structure
    "tooling"        // Code gen, guardrails
  ]).notNull(),
  framework: mysqlEnum("framework", ["flutter", "react", "universal"]).default("flutter").notNull(),
  version: varchar("version", { length: 32 }).default("1.0.0").notNull(),
  isPerfect10: boolean("isPerfect10").default(false).notNull(),  // Part of the Perfect 10
  rank: int("rank"),  // Position in Perfect 10 (1-10)
  icon: varchar("icon", { length: 64 }),  // Emoji or icon name
  color: varchar("color", { length: 32 }),  // Theme color
  sourceRepo: varchar("sourceRepo", { length: 255 }),  // GitHub source
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  dependencies: json("dependencies"),  // Required packages
  files: json("files").notNull(),  // Template files
  variables: json("variables"),  // Customizable variables
  compatibleWith: json("compatibleWith"),  // Other DNA IDs this works with
  incompatibleWith: json("incompatibleWith"),  // DNA IDs that conflict
  installCount: int("installCount").default(0).notNull(),
  rating: int("rating").default(100).notNull(),  // 0-100
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DnaBankTemplate = typeof dnaBankTemplates.$inferSelect;
export type InsertDnaBankTemplate = typeof dnaBankTemplates.$inferInsert;

/**
 * Project DNA - Which DNA templates are applied to each project
 */
export const projectDna = mysqlTable("project_dna", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  dnaTemplateId: int("dnaTemplateId").notNull(),
  appliedAt: timestamp("appliedAt").defaultNow().notNull(),
  customizations: json("customizations"),  // User customizations to the DNA
  isActive: boolean("isActive").default(true).notNull(),
});

export type ProjectDna = typeof projectDna.$inferSelect;
export type InsertProjectDna = typeof projectDna.$inferInsert;

/**
 * DNA Installation History - Track DNA installations
 */
export const dnaInstallHistory = mysqlTable("dna_install_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId").notNull(),
  dnaTemplateId: int("dnaTemplateId").notNull(),
  action: mysqlEnum("action", ["installed", "uninstalled", "updated"]).notNull(),
  previousVersion: varchar("previousVersion", { length: 32 }),
  newVersion: varchar("newVersion", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DnaInstallHistory = typeof dnaInstallHistory.$inferSelect;
export type InsertDnaInstallHistory = typeof dnaInstallHistory.$inferInsert;

/**
 * User API Keys - Store encrypted API keys for external providers
 */
export const userApiKeys = mysqlTable("user_api_keys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  provider: mysqlEnum("provider", [
    "openai",
    "anthropic",
    "google",
    "elevenlabs",
    "stability",
    "replicate",
    "suno",
    "runway",
    "pika",
    "zhipu",
    "deepseek",
    "mistral",
    "groq",
    "together",
    "minimax"
  ]).notNull(),
  keyName: varchar("keyName", { length: 128 }).notNull(),  // User-friendly name
  encryptedKey: text("encryptedKey").notNull(),  // Encrypted API key
  keyPrefix: varchar("keyPrefix", { length: 16 }),  // First few chars for display (e.g., "sk-...abc")
  isValid: boolean("isValid").default(true).notNull(),
  lastValidatedAt: timestamp("lastValidatedAt"),
  lastUsedAt: timestamp("lastUsedAt"),
  usageCount: int("usageCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserApiKey = typeof userApiKeys.$inferSelect;
export type InsertUserApiKey = typeof userApiKeys.$inferInsert;


// ============================================
// CODE EXECUTION SANDBOX TABLES
// ============================================

/**
 * Execution Sessions - Track each code execution attempt
 */
export const executionSessions = mysqlTable("execution_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  generationId: int("generationId"),
  sessionType: mysqlEnum("sessionType", ["sandbox", "preview", "test"]).default("sandbox").notNull(),
  status: mysqlEnum("status", ["pending", "running", "success", "error", "timeout"]).default("pending").notNull(),
  runtime: mysqlEnum("runtime", ["node", "python", "browser"]).default("node").notNull(),
  entryFile: varchar("entryFile", { length: 255 }).notNull(),
  output: text("output"),  // Combined stdout
  errorOutput: text("errorOutput"),  // Combined stderr
  exitCode: int("exitCode"),
  executionTimeMs: int("executionTimeMs"),
  iterationCount: int("iterationCount").default(0).notNull(),
  maxIterations: int("maxIterations").default(5).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type ExecutionSession = typeof executionSessions.$inferSelect;
export type InsertExecutionSession = typeof executionSessions.$inferInsert;

/**
 * Execution Files - Files within an execution session
 */
export const executionFiles = mysqlTable("execution_files", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("sessionId").notNull(),
  filePath: varchar("filePath", { length: 512 }).notNull(),
  content: text("content").notNull(),
  version: int("version").default(1).notNull(),
  isEntryPoint: boolean("isEntryPoint").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExecutionFile = typeof executionFiles.$inferSelect;
export type InsertExecutionFile = typeof executionFiles.$inferInsert;

/**
 * Execution Errors - Detected errors with full context
 */
export const executionErrors = mysqlTable("execution_errors", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("sessionId").notNull(),
  errorType: mysqlEnum("errorType", ["syntax", "type", "runtime", "logic", "import", "build"]).notNull(),
  severity: mysqlEnum("severity", ["fatal", "error", "warning", "info"]).default("error").notNull(),
  errorCode: varchar("errorCode", { length: 64 }),  // e.g., "TS2322", "E_MODULE_NOT_FOUND"
  message: text("message").notNull(),
  filePath: varchar("filePath", { length: 512 }),
  lineNumber: int("lineNumber"),
  columnNumber: int("columnNumber"),
  codeSnippet: text("codeSnippet"),  // Surrounding code context
  stackTrace: text("stackTrace"),
  isFixed: boolean("isFixed").default(false).notNull(),
  fixedByAttemptId: int("fixedByAttemptId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ExecutionError = typeof executionErrors.$inferSelect;
export type InsertExecutionError = typeof executionErrors.$inferInsert;

/**
 * Fix Attempts - Each auto-fix iteration
 */
export const fixAttempts = mysqlTable("fix_attempts", {
  id: int("id").autoincrement().primaryKey(),
  errorId: int("errorId").notNull(),
  sessionId: int("sessionId").notNull(),
  attemptNumber: int("attemptNumber").notNull(),
  strategy: mysqlEnum("strategy", ["direct", "context", "rewrite", "council"]).default("direct").notNull(),
  llmProvider: varchar("llmProvider", { length: 64 }).notNull(),
  promptUsed: text("promptUsed"),
  promptTokens: int("promptTokens"),
  completionTokens: int("completionTokens"),
  originalCode: text("originalCode"),
  fixedCode: text("fixedCode").notNull(),
  diffPatch: text("diffPatch"),  // Unified diff format
  result: mysqlEnum("result", ["success", "partial", "failed", "rejected"]).default("failed").notNull(),
  rejectionReason: text("rejectionReason"),  // Why fix was rejected (Constitutional, Council, etc.)
  newErrorsIntroduced: int("newErrorsIntroduced").default(0).notNull(),
  executionTimeMs: int("executionTimeMs"),
  costUsd: decimal("costUsd", { precision: 10, scale: 6 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FixAttempt = typeof fixAttempts.$inferSelect;
export type InsertFixAttempt = typeof fixAttempts.$inferInsert;

/**
 * Fix History - Summary of fix sessions for analytics
 */
export const fixHistory = mysqlTable("fix_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sessionId: int("sessionId").notNull(),
  totalErrors: int("totalErrors").notNull(),
  errorsFixed: int("errorsFixed").notNull(),
  totalAttempts: int("totalAttempts").notNull(),
  successRate: decimal("successRate", { precision: 5, scale: 2 }),  // 0.00 to 100.00
  totalCostUsd: decimal("totalCostUsd", { precision: 10, scale: 6 }),
  totalTimeMs: int("totalTimeMs"),
  strategies: json("strategies"),  // { direct: 5, context: 2, council: 1 }
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FixHistory = typeof fixHistory.$inferSelect;
export type InsertFixHistory = typeof fixHistory.$inferInsert;


// ============================================
// GENERATION HISTORY TABLES
// ============================================

/**
 * Generation History - Complete history of all code generations
 */
export const generationHistory = mysqlTable("generation_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  generationId: int("generationId"),  // Links to generations table
  sessionId: int("sessionId"),  // Links to execution session if executed
  
  // Generation details
  prompt: text("prompt").notNull(),
  llmProvider: varchar("llmProvider", { length: 64 }).notNull(),
  llmModel: varchar("llmModel", { length: 128 }),
  
  // Input context
  inputFiles: json("inputFiles"),  // Files provided as context
  dnaTemplatesUsed: json("dnaTemplatesUsed"),  // DNA templates applied
  blocksUsed: json("blocksUsed"),  // Solution blocks used
  
  // Output
  outputFiles: json("outputFiles").notNull(),  // Generated files
  outputSummary: text("outputSummary"),  // AI-generated summary
  
  // Auto-fix tracking
  hadErrors: boolean("hadErrors").default(false).notNull(),
  autoFixIterations: int("autoFixIterations").default(0).notNull(),
  finalStatus: mysqlEnum("finalStatus", [
    "success",        // Generated and executed successfully
    "fixed",          // Had errors but auto-fixed
    "partial_fix",    // Some errors fixed, some remain
    "failed",         // Could not fix errors
    "not_executed"    // Generated but not executed
  ]).default("not_executed").notNull(),
  
  // Cost tracking
  promptTokens: int("promptTokens"),
  completionTokens: int("completionTokens"),
  totalCostUsd: decimal("totalCostUsd", { precision: 10, scale: 6 }),
  
  // Metadata
  executionTimeMs: int("executionTimeMs"),
  isBookmarked: boolean("isBookmarked").default(false).notNull(),
  tags: json("tags"),  // User-defined tags
  notes: text("notes"),  // User notes
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GenerationHistory = typeof generationHistory.$inferSelect;
export type InsertGenerationHistory = typeof generationHistory.$inferInsert;

/**
 * Generation Iterations - Track each auto-fix iteration of a generation
 */
export const generationIterations = mysqlTable("generation_iterations", {
  id: int("id").autoincrement().primaryKey(),
  historyId: int("historyId").notNull(),  // Links to generation_history
  iterationNumber: int("iterationNumber").notNull(),
  
  // Version content
  files: json("files").notNull(),  // Files at this iteration
  diffFromPrevious: text("diffFromPrevious"),  // Unified diff from previous iteration
  
  // What triggered this iteration
  trigger: mysqlEnum("iterationTrigger", [
    "initial",        // First generation
    "auto_fix",       // Auto-fix iteration
    "manual_edit",    // User edited code
    "regenerate",     // User requested regeneration
    "council_fix"     // Council of Five suggested fix
  ]).notNull(),
  
  // Execution result at this iteration
  executionStatus: mysqlEnum("iterationExecStatus", [
    "pending",
    "success",
    "error",
    "not_run"
  ]).default("not_run").notNull(),
  errorCount: int("errorCount").default(0).notNull(),
  errors: json("errors"),  // Errors at this iteration
  
  // Fix details (if trigger is auto_fix or council_fix)
  fixStrategy: varchar("fixStrategy", { length: 32 }),
  fixPrompt: text("fixPrompt"),
  fixTokens: int("fixTokens"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GenerationIteration = typeof generationIterations.$inferSelect;
export type InsertGenerationIteration = typeof generationIterations.$inferInsert;

/**
 * Preview Sessions - Track live preview sessions for web apps
 */
export const previewSessions = mysqlTable("preview_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  historyId: int("historyId"),  // Links to generation_history
  sessionId: int("sessionId"),  // Links to execution_sessions
  
  // Preview configuration
  framework: mysqlEnum("framework", ["react", "vue", "vanilla", "nextjs"]).default("react").notNull(),
  deviceType: mysqlEnum("deviceType", ["desktop", "tablet", "mobile"]).default("desktop").notNull(),
  viewportWidth: int("viewportWidth").default(1280).notNull(),
  viewportHeight: int("viewportHeight").default(720).notNull(),
  
  // WebContainer state
  containerId: varchar("containerId", { length: 128 }),
  containerUrl: varchar("containerUrl", { length: 512 }),
  status: mysqlEnum("status", [
    "initializing",
    "installing",
    "building",
    "running",
    "error",
    "stopped"
  ]).default("initializing").notNull(),
  
  // Hot reload tracking
  lastReloadAt: timestamp("lastReloadAt"),
  reloadCount: int("reloadCount").default(0).notNull(),
  
  // Error overlay
  hasErrors: boolean("hasErrors").default(false).notNull(),
  errorOverlay: text("errorOverlay"),  // HTML content for error overlay
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PreviewSession = typeof previewSessions.$inferSelect;
export type InsertPreviewSession = typeof previewSessions.$inferInsert;


/**
 * Scaffolded Projects - Projects created from templates
 */
export const scaffoldedProjects = mysqlTable("scaffolded_projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Project info
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  templateId: varchar("templateId", { length: 64 }).notNull(),
  templateName: varchar("templateName", { length: 255 }).notNull(),
  
  // Project content
  files: json("files").notNull(),  // Array of { path, content, language }
  filesCount: int("filesCount").default(0).notNull(),
  
  // DNA templates applied
  dnaTemplates: json("dnaTemplates"),  // Array of DNA template IDs
  
  // Status
  status: mysqlEnum("scaffoldedStatus", [
    "created",
    "in_progress",
    "completed",
    "archived",
    "deleted"
  ]).default("created").notNull(),
  
  // Sandbox integration
  lastOpenedAt: timestamp("lastOpenedAt"),
  sandboxSessionId: int("sandboxSessionId"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ScaffoldedProject = typeof scaffoldedProjects.$inferSelect;
export type InsertScaffoldedProject = typeof scaffoldedProjects.$inferInsert;

/**
 * Usage Analytics - Track API calls and costs
 */
export const usageAnalytics = mysqlTable("usage_analytics", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // What was used
  providerType: mysqlEnum("providerType", [
    "llm",        // LLM providers (OpenAI, Anthropic, etc.)
    "voice",      // Voice synthesis
    "image",      // Image generation
    "video",      // Video generation
    "music",      // Music generation
    "execution"   // Code execution
  ]).notNull(),
  providerId: varchar("providerId", { length: 64 }).notNull(),
  providerName: varchar("providerName", { length: 128 }).notNull(),
  
  // Usage details
  operation: varchar("operation", { length: 64 }).notNull(),  // e.g., "text-to-speech", "generate-image"
  inputTokens: int("inputTokens"),
  outputTokens: int("outputTokens"),
  durationMs: int("durationMs"),
  
  // Cost tracking
  costUsd: decimal("costUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  
  // Context
  projectId: int("projectId"),
  generationId: int("generationId"),
  
  // Status
  status: mysqlEnum("usageStatus", ["success", "error", "pending"]).default("success").notNull(),
  errorMessage: text("errorMessage"),
  
  // Metadata
  metadata: json("metadata"),  // Additional provider-specific data
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UsageAnalytics = typeof usageAnalytics.$inferSelect;
export type InsertUsageAnalytics = typeof usageAnalytics.$inferInsert;

/**
 * Daily Usage Summary - Aggregated daily stats for faster queries
 */
export const dailyUsageSummary = mysqlTable("daily_usage_summary", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: timestamp("date").notNull(),
  
  // Aggregated counts
  llmCalls: int("llmCalls").default(0).notNull(),
  voiceCalls: int("voiceCalls").default(0).notNull(),
  imageCalls: int("imageCalls").default(0).notNull(),
  videoCalls: int("videoCalls").default(0).notNull(),
  musicCalls: int("musicCalls").default(0).notNull(),
  executionCalls: int("executionCalls").default(0).notNull(),
  
  // Aggregated costs
  llmCostUsd: decimal("llmCostUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  voiceCostUsd: decimal("voiceCostUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  imageCostUsd: decimal("imageCostUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  videoCostUsd: decimal("videoCostUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  musicCostUsd: decimal("musicCostUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  totalCostUsd: decimal("totalCostUsd", { precision: 10, scale: 6 }).default("0").notNull(),
  
  // Token usage
  totalInputTokens: int("totalInputTokens").default(0).notNull(),
  totalOutputTokens: int("totalOutputTokens").default(0).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DailyUsageSummary = typeof dailyUsageSummary.$inferSelect;
export type InsertDailyUsageSummary = typeof dailyUsageSummary.$inferInsert;


/**
 * Agent Memory - Stores conversation history and context
 */
export const agentMemory = mysqlTable("agent_memory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  
  // Message data
  role: mysqlEnum("memoryRole", ["user", "agent", "council", "system"]).notNull(),
  content: text("content").notNull(),
  
  // Context
  command: varchar("command", { length: 64 }),  // build, research, fix, explain, etc.
  taskId: varchar("taskId", { length: 64 }),
  stepId: varchar("stepId", { length: 64 }),
  
  // Metadata
  confidence: decimal("confidence", { precision: 5, scale: 4 }),
  metadata: json("metadata"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentMemory = typeof agentMemory.$inferSelect;
export type InsertAgentMemory = typeof agentMemory.$inferInsert;

/**
 * Agent Preferences - Learned user preferences
 */
export const agentPreferences = mysqlTable("agent_preferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Preference category
  category: mysqlEnum("prefCategory", [
    "coding_style", "framework", "language", "architecture",
    "ui_preference", "communication", "workflow", "tools"
  ]).notNull(),
  
  // Preference data
  key: varchar("prefKey", { length: 128 }).notNull(),
  value: text("prefValue").notNull(),
  
  // Learning metadata
  confidence: decimal("confidence", { precision: 5, scale: 4 }).default("0.5").notNull(),
  occurrences: int("occurrences").default(1).notNull(),
  lastUsed: timestamp("lastUsed").defaultNow().notNull(),
  
  // Source of learning
  source: mysqlEnum("prefSource", ["explicit", "inferred", "default"]).default("inferred").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AgentPreference = typeof agentPreferences.$inferSelect;
export type InsertAgentPreference = typeof agentPreferences.$inferInsert;

/**
 * Agent Context - Stores important context for recall
 */
export const agentContext = mysqlTable("agent_context", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Context type
  contextType: mysqlEnum("contextType", [
    "project_info", "code_snippet", "decision", "error_fix",
    "user_feedback", "successful_pattern", "failed_pattern"
  ]).notNull(),
  
  // Context data
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  
  // Relevance
  importance: mysqlEnum("importance", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  tags: json("tags"),  // Array of tags for search
  
  // Reference
  projectId: int("projectId"),
  sessionId: varchar("sessionId", { length: 64 }),
  
  // Expiry
  expiresAt: timestamp("expiresAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AgentContext = typeof agentContext.$inferSelect;
export type InsertAgentContext = typeof agentContext.$inferInsert;

/**
 * Agent Thought Stream - Real-time thought process for collaborative mode
 */
export const agentThoughts = mysqlTable("agent_thoughts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  taskId: varchar("taskId", { length: 64 }).notNull(),
  
  // Thought data
  thoughtType: mysqlEnum("thoughtType", [
    "planning", "reasoning", "researching", "coding",
    "debugging", "validating", "waiting", "asking"
  ]).notNull(),
  
  content: text("content").notNull(),
  
  // Status
  status: mysqlEnum("thoughtStatus", ["active", "completed", "cancelled", "paused"]).default("active").notNull(),
  
  // Confidence and progress
  confidence: decimal("confidence", { precision: 5, scale: 4 }),
  progress: int("progress").default(0),  // 0-100
  
  // User interaction
  userFeedback: mysqlEnum("userFeedback", ["accepted", "rejected", "modified", "none"]).default("none"),
  userComment: text("userComment"),
  
  // Timing
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentThought = typeof agentThoughts.$inferSelect;
export type InsertAgentThought = typeof agentThoughts.$inferInsert;


/**
 * Audit Logs - Complete audit trail for forensic recovery
 * Gate 3: Every critical action is traceable
 */
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  
  // Timestamp (server time)
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  
  // User identification (nullable for unauthenticated)
  userId: int("userId"),
  openIdMasked: varchar("openIdMasked", { length: 16 }),  // First 6-8 chars + "..."
  role: mysqlEnum("auditRole", ["owner", "admin", "staff", "readonly", "none"]).default("none").notNull(),
  
  // Action classification
  action: mysqlEnum("auditAction", [
    "AUTH_LOGIN",
    "AUTH_DENIED",
    "AUTH_LOGOUT",
    "PROJECT_CREATE",
    "PROJECT_UPDATE",
    "PROJECT_DELETE",
    "PROJECT_GET",
    "GENERATION_REQUEST",
    "GENERATION_RESULT",
    "GENERATION_FAILED",
    "SETTINGS_UPDATE",
    "ALLOWLIST_CHANGE",
    "API_KEY_CHANGE"
  ]).notNull(),
  
  // Resource tracking
  resourceType: mysqlEnum("resourceType", [
    "auth",
    "project",
    "generation",
    "settings",
    "allowlist",
    "api_key",
    "system"
  ]).notNull(),
  resourceId: varchar("resourceId", { length: 64 }),  // Can be int or string
  
  // Correlation ID for request tracing
  requestId: varchar("requestId", { length: 64 }).notNull(),
  
  // Request metadata
  ip: varchar("ip", { length: 45 }),  // IPv6 max length
  userAgent: text("userAgent"),
  
  // Safe metadata (NEVER store secrets)
  metaJson: json("metaJson"),  // Additional context, no secrets
  
  // Result
  status: mysqlEnum("auditStatus", ["success", "fail"]).notNull(),
  errorCode: varchar("errorCode", { length: 32 }),
  errorMessage: text("errorMessage"),  // Redacted, no secrets
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
