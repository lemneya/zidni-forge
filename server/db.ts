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
  InsertAppDna, appDna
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
