import { eq, and, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users,
  InsertProject, projects, Project,
  InsertConstitutionalRule, constitutionalRules, ConstitutionalRule,
  InsertRuleViolation, ruleViolations,
  InsertSolutionBlock, solutionBlocks, SolutionBlock,
  InsertGeneration, generations, Generation,
  InsertGenerationVersion, generationVersions,
  InsertAgentMistake, agentMistakes,
  InsertAppDna, appDna,
  InsertUserApiKey, userApiKeys, UserApiKey
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================
// USER OPERATIONS
// ============================================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================
// PROJECT OPERATIONS
// ============================================

export async function createProject(project: InsertProject): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projects).values(project);
  return result[0].insertId;
}

export async function getProjectsByUser(userId: number): Promise<Project[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.updatedAt));
}

export async function getProjectById(projectId: number, userId: number): Promise<Project | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  return result[0];
}

export async function updateProject(projectId: number, userId: number, data: Partial<InsertProject>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(projects)
    .set(data)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
}

export async function deleteProject(projectId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
}

// ============================================
// CONSTITUTIONAL RULES OPERATIONS
// ============================================

export async function createRule(rule: InsertConstitutionalRule): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(constitutionalRules).values(rule);
  return result[0].insertId;
}

export async function getRulesByProject(projectId: number): Promise<ConstitutionalRule[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(constitutionalRules)
    .where(and(eq(constitutionalRules.projectId, projectId), eq(constitutionalRules.isActive, true)))
    .orderBy(constitutionalRules.ruleType);
}

export async function updateRule(ruleId: number, data: Partial<InsertConstitutionalRule>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(constitutionalRules).set(data).where(eq(constitutionalRules.id, ruleId));
}

export async function deleteRule(ruleId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(constitutionalRules).where(eq(constitutionalRules.id, ruleId));
}

export async function incrementRuleViolation(ruleId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(constitutionalRules)
    .set({ 
      violationsCount: sql`${constitutionalRules.violationsCount} + 1`,
      lastViolationAt: new Date()
    })
    .where(eq(constitutionalRules.id, ruleId));
}

// ============================================
// RULE VIOLATIONS OPERATIONS
// ============================================

export async function logViolation(violation: InsertRuleViolation): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(ruleViolations).values(violation);
  
  // Also increment the rule's violation count
  if (violation.ruleId) {
    await incrementRuleViolation(violation.ruleId);
  }
  
  return result[0].insertId;
}

export async function getViolationsByProject(projectId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  
  // Get violations for rules belonging to this project
  return db.select({
    violation: ruleViolations,
    rule: constitutionalRules
  })
    .from(ruleViolations)
    .innerJoin(constitutionalRules, eq(ruleViolations.ruleId, constitutionalRules.id))
    .where(eq(constitutionalRules.projectId, projectId))
    .orderBy(desc(ruleViolations.createdAt))
    .limit(limit);
}

// ============================================
// SOLUTION BLOCKS OPERATIONS
// ============================================

export async function createBlock(block: InsertSolutionBlock): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(solutionBlocks).values(block);
  return result[0].insertId;
}

export async function getBlocksByUser(userId: number): Promise<SolutionBlock[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(solutionBlocks)
    .where(eq(solutionBlocks.userId, userId))
    .orderBy(desc(solutionBlocks.lastUsedAt));
}

export async function getBlocksByCategory(userId: number, category: SolutionBlock['category']): Promise<SolutionBlock[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(solutionBlocks)
    .where(and(eq(solutionBlocks.userId, userId), eq(solutionBlocks.category, category)))
    .orderBy(desc(solutionBlocks.testedCount));
}

export async function getBlocksByStack(userId: number, stack: SolutionBlock['stack']): Promise<SolutionBlock[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(solutionBlocks)
    .where(and(eq(solutionBlocks.userId, userId), eq(solutionBlocks.stack, stack)))
    .orderBy(desc(solutionBlocks.testedCount));
}

export async function getBlockById(blockId: number, userId: number): Promise<SolutionBlock | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(solutionBlocks)
    .where(and(eq(solutionBlocks.id, blockId), eq(solutionBlocks.userId, userId)))
    .limit(1);
  return result[0];
}

export async function updateBlock(blockId: number, userId: number, data: Partial<InsertSolutionBlock>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(solutionBlocks)
    .set(data)
    .where(and(eq(solutionBlocks.id, blockId), eq(solutionBlocks.userId, userId)));
}

export async function markBlockUsed(blockId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(solutionBlocks)
    .set({ 
      testedCount: sql`${solutionBlocks.testedCount} + 1`,
      lastUsedAt: new Date()
    })
    .where(eq(solutionBlocks.id, blockId));
}

export async function deleteBlock(blockId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(solutionBlocks)
    .where(and(eq(solutionBlocks.id, blockId), eq(solutionBlocks.userId, userId)));
}

// ============================================
// GENERATION OPERATIONS
// ============================================

export async function createGeneration(generation: InsertGeneration): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(generations).values(generation);
  return result[0].insertId;
}

export async function getGenerationsByProject(projectId: number): Promise<Generation[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(generations)
    .where(eq(generations.projectId, projectId))
    .orderBy(desc(generations.createdAt));
}

export async function getGenerationById(generationId: number): Promise<Generation | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(generations)
    .where(eq(generations.id, generationId))
    .limit(1);
  return result[0];
}

export async function updateGeneration(generationId: number, data: Partial<InsertGeneration>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(generations).set(data).where(eq(generations.id, generationId));
}

// ============================================
// GENERATION VERSIONS OPERATIONS
// ============================================

export async function createVersion(version: InsertGenerationVersion): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(generationVersions).values(version);
  return result[0].insertId;
}

export async function getVersionsByProject(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(generationVersions)
    .where(eq(generationVersions.projectId, projectId))
    .orderBy(desc(generationVersions.createdAt));
}

// ============================================
// AGENT MISTAKES OPERATIONS (for learning)
// ============================================

export async function logMistake(mistake: InsertAgentMistake): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(agentMistakes).values(mistake);
  return result[0].insertId;
}

export async function getMistakesByUser(userId: number, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(agentMistakes)
    .where(eq(agentMistakes.userId, userId))
    .orderBy(desc(agentMistakes.createdAt))
    .limit(limit);
}

export async function getGlobalMistakes(limit = 20) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(agentMistakes)
    .where(eq(agentMistakes.isGlobal, true))
    .orderBy(desc(agentMistakes.createdAt))
    .limit(limit);
}

// ============================================
// APP DNA OPERATIONS (Phase 3)
// ============================================

export async function upsertAppDna(dna: InsertAppDna) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(appDna).values(dna).onDuplicateKeyUpdate({
    set: {
      value: dna.value,
      confidence: dna.confidence,
      learnedFrom: sql`${appDna.learnedFrom} + 1`,
      updatedAt: new Date()
    }
  });
}

export async function getAppDnaByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(appDna)
    .where(eq(appDna.userId, userId))
    .orderBy(desc(appDna.confidence));
}

// ============================================
// COUNCIL OF FIVE OPERATIONS
// ============================================

import {
  InsertCouncilSession, councilSessions, CouncilSession,
  InsertCouncilAgent, councilAgents, CouncilAgent,
  InsertDebateRound, debateRounds, DebateRound,
  InsertDebateArgument, debateArguments, DebateArgument,
  InsertCouncilVote, councilVotes, CouncilVote
} from "../drizzle/schema";

export async function createCouncilSession(session: InsertCouncilSession): Promise<CouncilSession> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(councilSessions).values(session);
  const insertId = result[0].insertId;
  
  const created = await db.select().from(councilSessions)
    .where(eq(councilSessions.id, insertId))
    .limit(1);
  return created[0];
}

export async function getCouncilSession(sessionId: number): Promise<CouncilSession | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(councilSessions)
    .where(eq(councilSessions.id, sessionId))
    .limit(1);
  return result[0];
}

export async function getCouncilSessionsByGeneration(generationId: number): Promise<CouncilSession[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(councilSessions)
    .where(eq(councilSessions.generationId, generationId))
    .orderBy(desc(councilSessions.createdAt));
}

export async function updateCouncilSession(sessionId: number, data: Partial<InsertCouncilSession>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(councilSessions).set(data).where(eq(councilSessions.id, sessionId));
}

// Council Agents (personas)
export async function getCouncilAgents(): Promise<CouncilAgent[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(councilAgents)
    .where(eq(councilAgents.isActive, true));
}

export async function upsertCouncilAgent(agent: InsertCouncilAgent) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(councilAgents).values(agent).onDuplicateKeyUpdate({
    set: {
      name: agent.name,
      description: agent.description,
      systemPrompt: agent.systemPrompt,
      expertise: agent.expertise,
      voteWeight: agent.voteWeight,
      avatarEmoji: agent.avatarEmoji,
      isActive: agent.isActive,
      updatedAt: new Date()
    }
  });
}

// Debate Rounds
export async function createDebateRound(round: InsertDebateRound): Promise<DebateRound> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(debateRounds).values(round);
  const insertId = result[0].insertId;
  
  const created = await db.select().from(debateRounds)
    .where(eq(debateRounds.id, insertId))
    .limit(1);
  return created[0];
}

export async function getDebateRoundsBySession(sessionId: number): Promise<DebateRound[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(debateRounds)
    .where(eq(debateRounds.sessionId, sessionId))
    .orderBy(debateRounds.roundNumber);
}

export async function updateDebateRound(roundId: number, data: Partial<InsertDebateRound>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(debateRounds).set(data).where(eq(debateRounds.id, roundId));
}

// Debate Arguments
export async function createDebateArgument(argument: InsertDebateArgument): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(debateArguments).values(argument);
  return result[0].insertId;
}

export async function getArgumentsByRound(roundId: number): Promise<DebateArgument[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(debateArguments)
    .where(eq(debateArguments.roundId, roundId))
    .orderBy(debateArguments.createdAt);
}

export async function getArgumentsBySession(sessionId: number): Promise<DebateArgument[]> {
  const db = await getDb();
  if (!db) return [];
  
  // Get all rounds for this session, then get arguments
  const rounds = await getDebateRoundsBySession(sessionId);
  const roundIds = rounds.map(r => r.id);
  
  if (roundIds.length === 0) return [];
  
  const allArguments: DebateArgument[] = [];
  for (const roundId of roundIds) {
    const args = await getArgumentsByRound(roundId);
    allArguments.push(...args);
  }
  
  return allArguments;
}

// Council Votes
export async function createCouncilVote(vote: InsertCouncilVote): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(councilVotes).values(vote);
  return result[0].insertId;
}

export async function getVotesBySession(sessionId: number): Promise<CouncilVote[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(councilVotes)
    .where(eq(councilVotes.sessionId, sessionId));
}

// Full council session with all related data
export async function getFullCouncilSession(sessionId: number) {
  const session = await getCouncilSession(sessionId);
  if (!session) return null;
  
  const rounds = await getDebateRoundsBySession(sessionId);
  const votes = await getVotesBySession(sessionId);
  
  // Get arguments for each round
  const roundsWithArguments = await Promise.all(
    rounds.map(async (round) => ({
      ...round,
      arguments: await getArgumentsByRound(round.id)
    }))
  );
  
  return {
    session,
    rounds: roundsWithArguments,
    votes
  };
}

// Get council sessions for a project
export async function getCouncilSessionsByProject(projectId: number): Promise<CouncilSession[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(councilSessions)
    .where(eq(councilSessions.projectId, projectId))
    .orderBy(desc(councilSessions.createdAt));
}

// ============================================
// APP DNA PATTERNS OPERATIONS
// ============================================

import {
  InsertAppDnaPattern, appDnaPatterns, AppDnaPattern,
  InsertAppDnaConvention, appDnaConventions, AppDnaConvention,
  InsertAppDnaLearningHistory, appDnaLearningHistory, AppDnaLearningHistory,
  InsertGithubImport, githubImports, GithubImport,
  InsertImportedTemplate, importedTemplates, ImportedTemplate,
  InsertTemplateFile, templateFiles, TemplateFile
} from "../drizzle/schema";

export async function createAppDnaPattern(pattern: InsertAppDnaPattern): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(appDnaPatterns).values(pattern);
  return result[0].insertId;
}

export async function getAppDnaPatternsByUser(userId: number): Promise<AppDnaPattern[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(appDnaPatterns)
    .where(and(
      eq(appDnaPatterns.userId, userId),
      eq(appDnaPatterns.isActive, true)
    ))
    .orderBy(desc(appDnaPatterns.usageCount));
}

export async function getAppDnaPatternById(patternId: number): Promise<AppDnaPattern | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(appDnaPatterns)
    .where(eq(appDnaPatterns.id, patternId))
    .limit(1);
  
  return result[0] || null;
}

export async function updateAppDnaPattern(patternId: number, data: Partial<InsertAppDnaPattern>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(appDnaPatterns).set(data).where(eq(appDnaPatterns.id, patternId));
}

export async function deleteAppDnaPattern(patternId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(appDnaPatterns)
    .set({ isActive: false })
    .where(eq(appDnaPatterns.id, patternId));
}

export async function incrementPatternUsage(userId: number, patternName: string, wasSuccessful: boolean) {
  const db = await getDb();
  if (!db) return;
  
  const patterns = await db.select().from(appDnaPatterns)
    .where(and(
      eq(appDnaPatterns.userId, userId),
      eq(appDnaPatterns.name, patternName)
    ))
    .limit(1);
  
  if (patterns.length > 0) {
    const pattern = patterns[0];
    const newUsageCount = pattern.usageCount + 1;
    const newSuccessRate = wasSuccessful 
      ? Math.min(100, pattern.successRate + 1)
      : Math.max(0, pattern.successRate - 5);
    
    await db.update(appDnaPatterns)
      .set({ 
        usageCount: newUsageCount,
        successRate: newSuccessRate
      })
      .where(eq(appDnaPatterns.id, pattern.id));
  }
}

// ============================================
// APP DNA CONVENTIONS OPERATIONS
// ============================================

export async function createAppDnaConvention(convention: InsertAppDnaConvention): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(appDnaConventions).values(convention);
  return result[0].insertId;
}

export async function getAppDnaConventionsByUser(userId: number): Promise<AppDnaConvention[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(appDnaConventions)
    .where(eq(appDnaConventions.userId, userId))
    .orderBy(desc(appDnaConventions.confidence));
}

export async function updateAppDnaConvention(conventionId: number, data: Partial<InsertAppDnaConvention>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(appDnaConventions).set(data).where(eq(appDnaConventions.id, conventionId));
}

export async function deleteAppDnaConvention(conventionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(appDnaConventions).where(eq(appDnaConventions.id, conventionId));
}

// ============================================
// APP DNA LEARNING HISTORY OPERATIONS
// ============================================

export async function createAppDnaLearningHistory(history: InsertAppDnaLearningHistory): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(appDnaLearningHistory).values(history);
  return result[0].insertId;
}

export async function getAppDnaLearningHistoryByUser(userId: number, limit = 50): Promise<AppDnaLearningHistory[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(appDnaLearningHistory)
    .where(eq(appDnaLearningHistory.userId, userId))
    .orderBy(desc(appDnaLearningHistory.createdAt))
    .limit(limit);
}

export async function increasePreferenceConfidence(userId: number, key: string, amount: number) {
  const db = await getDb();
  if (!db) return;
  
  const prefs = await db.select().from(appDna)
    .where(and(
      eq(appDna.userId, userId),
      eq(appDna.key, key)
    ))
    .limit(1);
  
  if (prefs.length > 0) {
    const pref = prefs[0];
    const newConfidence = Math.min(100, pref.confidence + amount);
    
    await db.update(appDna)
      .set({ confidence: newConfidence })
      .where(eq(appDna.id, pref.id));
  }
}

// ============================================
// GITHUB IMPORTS OPERATIONS
// ============================================

export async function createGithubImport(importData: InsertGithubImport): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(githubImports).values(importData);
  return result[0].insertId;
}

export async function getGithubImportsByUser(userId: number): Promise<GithubImport[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(githubImports)
    .where(eq(githubImports.userId, userId))
    .orderBy(desc(githubImports.createdAt));
}

export async function updateGithubImport(importId: number, data: Partial<InsertGithubImport>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(githubImports).set(data).where(eq(githubImports.id, importId));
}

// ============================================
// IMPORTED TEMPLATES OPERATIONS
// ============================================

export async function createImportedTemplate(template: InsertImportedTemplate): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(importedTemplates).values(template);
  return result[0].insertId;
}

export async function getImportedTemplatesByUser(userId: number): Promise<ImportedTemplate[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(importedTemplates)
    .where(and(
      eq(importedTemplates.userId, userId),
      eq(importedTemplates.isActive, true)
    ))
    .orderBy(desc(importedTemplates.usageCount));
}

export async function getImportedTemplateById(templateId: number): Promise<ImportedTemplate | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(importedTemplates)
    .where(eq(importedTemplates.id, templateId))
    .limit(1);
  
  return result[0] || null;
}

export async function incrementTemplateUsage(templateId: number) {
  const db = await getDb();
  if (!db) return;
  
  await db.update(importedTemplates)
    .set({ usageCount: sql`${importedTemplates.usageCount} + 1` })
    .where(eq(importedTemplates.id, templateId));
}

// ============================================
// TEMPLATE FILES OPERATIONS
// ============================================

export async function createTemplateFile(file: InsertTemplateFile): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(templateFiles).values(file);
  return result[0].insertId;
}

export async function getTemplateFilesByTemplate(templateId: number): Promise<TemplateFile[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(templateFiles)
    .where(eq(templateFiles.templateId, templateId));
}

export async function deleteTemplateFiles(templateId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(templateFiles).where(eq(templateFiles.templateId, templateId));
}


// ============================================
// USER API KEYS OPERATIONS
// ============================================

export async function createUserApiKey(apiKey: InsertUserApiKey): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(userApiKeys).values(apiKey);
  return result[0].insertId;
}

export async function getUserApiKeys(userId: number): Promise<UserApiKey[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(userApiKeys)
    .where(eq(userApiKeys.userId, userId))
    .orderBy(desc(userApiKeys.createdAt));
}

export async function getUserApiKeyById(keyId: number, userId: number): Promise<UserApiKey | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(userApiKeys)
    .where(and(
      eq(userApiKeys.id, keyId),
      eq(userApiKeys.userId, userId)
    ))
    .limit(1);
  
  return results[0] || null;
}

export async function getUserApiKeyByProvider(userId: number, provider: string): Promise<UserApiKey | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(userApiKeys)
    .where(and(
      eq(userApiKeys.userId, userId),
      eq(userApiKeys.provider, provider as any),
      eq(userApiKeys.isValid, true)
    ))
    .limit(1);
  
  return results[0] || null;
}

export async function updateUserApiKey(keyId: number, userId: number, data: Partial<InsertUserApiKey>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(userApiKeys)
    .set(data)
    .where(and(
      eq(userApiKeys.id, keyId),
      eq(userApiKeys.userId, userId)
    ));
}

export async function deleteUserApiKey(keyId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(userApiKeys)
    .where(and(
      eq(userApiKeys.id, keyId),
      eq(userApiKeys.userId, userId)
    ));
}

export async function incrementApiKeyUsage(keyId: number) {
  const db = await getDb();
  if (!db) return;
  
  await db.update(userApiKeys)
    .set({ 
      usageCount: sql`${userApiKeys.usageCount} + 1`,
      lastUsedAt: new Date()
    })
    .where(eq(userApiKeys.id, keyId));
}


// ============================================
// GENERATION HISTORY OPERATIONS
// ============================================

import {
  InsertGenerationHistory, generationHistory, GenerationHistory,
  InsertGenerationIteration, generationIterations, GenerationIteration,
  InsertPreviewSession, previewSessions, PreviewSession
} from "../drizzle/schema";

export async function createGenerationHistory(data: Partial<InsertGenerationHistory>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(generationHistory).values(data as InsertGenerationHistory);
  return result[0].insertId;
}

export async function getGenerationHistoryById(historyId: number): Promise<GenerationHistory | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(generationHistory)
    .where(eq(generationHistory.id, historyId))
    .limit(1);
  
  return result[0] || null;
}

export async function getGenerationHistory(filter: {
  userId: number;
  projectId?: number;
  status?: string;
  hasErrors?: boolean;
  isBookmarked?: boolean;
  limit?: number;
  offset?: number;
}): Promise<GenerationHistory[]> {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [eq(generationHistory.userId, filter.userId)];
  
  if (filter.projectId) {
    conditions.push(eq(generationHistory.projectId, filter.projectId));
  }
  if (filter.hasErrors !== undefined) {
    conditions.push(eq(generationHistory.hadErrors, filter.hasErrors));
  }
  if (filter.isBookmarked !== undefined) {
    conditions.push(eq(generationHistory.isBookmarked, filter.isBookmarked));
  }
  
  return db.select().from(generationHistory)
    .where(and(...conditions))
    .orderBy(desc(generationHistory.createdAt))
    .limit(filter.limit || 50)
    .offset(filter.offset || 0);
}

export async function updateGenerationHistory(historyId: number, data: Partial<InsertGenerationHistory>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(generationHistory).set(data).where(eq(generationHistory.id, historyId));
}

export async function deleteGenerationHistory(historyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete iterations first
  await db.delete(generationIterations).where(eq(generationIterations.historyId, historyId));
  // Delete history
  await db.delete(generationHistory).where(eq(generationHistory.id, historyId));
}

// ============================================
// GENERATION ITERATIONS OPERATIONS
// ============================================

export async function createGenerationIteration(data: Partial<InsertGenerationIteration>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(generationIterations).values(data as InsertGenerationIteration);
  return result[0].insertId;
}

export async function getGenerationIterations(historyId: number): Promise<GenerationIteration[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(generationIterations)
    .where(eq(generationIterations.historyId, historyId))
    .orderBy(generationIterations.iterationNumber);
}

export async function getLatestIteration(historyId: number): Promise<GenerationIteration | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(generationIterations)
    .where(eq(generationIterations.historyId, historyId))
    .orderBy(desc(generationIterations.iterationNumber))
    .limit(1);
  
  return result[0] || null;
}

// ============================================
// PREVIEW SESSIONS OPERATIONS
// ============================================

export async function createPreviewSession(data: Partial<InsertPreviewSession>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(previewSessions).values(data as InsertPreviewSession);
  return result[0].insertId;
}

export async function getPreviewSession(sessionId: number): Promise<PreviewSession | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(previewSessions)
    .where(eq(previewSessions.id, sessionId))
    .limit(1);
  
  return result[0] || null;
}

export async function updatePreviewSession(sessionId: number, data: Partial<InsertPreviewSession>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(previewSessions).set(data).where(eq(previewSessions.id, sessionId));
}

export async function getActivePreviewSessions(userId: number): Promise<PreviewSession[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(previewSessions)
    .where(and(
      eq(previewSessions.userId, userId),
      eq(previewSessions.status, "running")
    ))
    .orderBy(desc(previewSessions.createdAt));
}
