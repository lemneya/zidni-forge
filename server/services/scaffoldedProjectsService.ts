/**
 * Scaffolded Projects Service
 * Manages projects created from templates
 */

import { getDb } from '../db';
import { scaffoldedProjects, type ScaffoldedProject, type InsertScaffoldedProject } from '../../drizzle/schema';
import { eq, desc, and, like, sql } from 'drizzle-orm';

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
}

export interface CreateProjectInput {
  userId: number;
  name: string;
  description?: string;
  templateId: string;
  templateName: string;
  files: ProjectFile[];
  dnaTemplates?: string[];
}

export interface ProjectListItem {
  id: number;
  name: string;
  description: string | null;
  templateId: string;
  templateName: string;
  filesCount: number;
  status: string;
  lastOpenedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectStats {
  total: number;
  active: number;
  completed: number;
  archived: number;
  byTemplate: { templateId: string; templateName: string; count: number }[];
}

/**
 * Create a new scaffolded project
 */
export async function createScaffoldedProject(input: CreateProjectInput): Promise<ScaffoldedProject> {
  const db = await getDb();
  const [project] = await db!.insert(scaffoldedProjects).values({
    userId: input.userId,
    name: input.name,
    description: input.description || null,
    templateId: input.templateId,
    templateName: input.templateName,
    files: input.files,
    filesCount: input.files.length,
    dnaTemplates: input.dnaTemplates || null,
    status: 'created',
  });

  // Fetch and return the created project
  const [created] = await db!
    .select()
    .from(scaffoldedProjects)
    .where(eq(scaffoldedProjects.id, project.insertId))
    .limit(1);

  return created;
}

/**
 * Get all projects for a user
 */
export async function getUserProjects(
  userId: number,
  options?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }
): Promise<ProjectListItem[]> {
  const db = await getDb();
  let query = db!
    .select({
      id: scaffoldedProjects.id,
      name: scaffoldedProjects.name,
      description: scaffoldedProjects.description,
      templateId: scaffoldedProjects.templateId,
      templateName: scaffoldedProjects.templateName,
      filesCount: scaffoldedProjects.filesCount,
      status: scaffoldedProjects.status,
      lastOpenedAt: scaffoldedProjects.lastOpenedAt,
      createdAt: scaffoldedProjects.createdAt,
      updatedAt: scaffoldedProjects.updatedAt,
    })
    .from(scaffoldedProjects)
    .where(
      and(
        eq(scaffoldedProjects.userId, userId),
        options?.status ? eq(scaffoldedProjects.status, options.status as any) : undefined,
        options?.search ? like(scaffoldedProjects.name, `%${options.search}%`) : undefined
      )
    )
    .orderBy(desc(scaffoldedProjects.updatedAt))
    .limit(options?.limit || 50)
    .offset(options?.offset || 0);

  return query;
}

/**
 * Get a single project by ID
 */
export async function getProjectById(projectId: number, userId: number): Promise<ScaffoldedProject | null> {
  const db = await getDb();
  const [project] = await db!
    .select()
    .from(scaffoldedProjects)
    .where(and(eq(scaffoldedProjects.id, projectId), eq(scaffoldedProjects.userId, userId)))
    .limit(1);

  return project || null;
}

/**
 * Update project status
 */
export async function updateProjectStatus(
  projectId: number,
  userId: number,
  status: 'created' | 'in_progress' | 'completed' | 'archived' | 'deleted'
): Promise<boolean> {
  const db = await getDb();
  const result = await db!
    .update(scaffoldedProjects)
    .set({ status })
    .where(and(eq(scaffoldedProjects.id, projectId), eq(scaffoldedProjects.userId, userId)));

  return (result as any).affectedRows > 0;
}

/**
 * Mark project as opened (for Sandbox integration)
 */
export async function markProjectOpened(projectId: number, userId: number, sandboxSessionId?: number): Promise<boolean> {
  const db = await getDb();
  const result = await db!
    .update(scaffoldedProjects)
    .set({
      lastOpenedAt: new Date(),
      sandboxSessionId: sandboxSessionId || null,
      status: 'in_progress',
    })
    .where(and(eq(scaffoldedProjects.id, projectId), eq(scaffoldedProjects.userId, userId)));

  return (result as any).affectedRows > 0;
}

/**
 * Delete a project (soft delete)
 */
export async function deleteProject(projectId: number, userId: number): Promise<boolean> {
  return updateProjectStatus(projectId, userId, 'deleted');
}

/**
 * Get project statistics for a user
 */
export async function getProjectStats(userId: number): Promise<ProjectStats> {
  const db = await getDb();
  // Get counts by status
  const statusCounts = await db!
    .select({
      status: scaffoldedProjects.status,
      count: sql<number>`count(*)`,
    })
    .from(scaffoldedProjects)
    .where(eq(scaffoldedProjects.userId, userId))
    .groupBy(scaffoldedProjects.status);

  // Get counts by template
  const templateCounts = await db!
    .select({
      templateId: scaffoldedProjects.templateId,
      templateName: scaffoldedProjects.templateName,
      count: sql<number>`count(*)`,
    })
    .from(scaffoldedProjects)
    .where(eq(scaffoldedProjects.userId, userId))
    .groupBy(scaffoldedProjects.templateId, scaffoldedProjects.templateName)
    .orderBy(desc(sql`count(*)`))
    .limit(5);

  const stats: ProjectStats = {
    total: 0,
    active: 0,
    completed: 0,
    archived: 0,
    byTemplate: templateCounts.map((t: { templateId: string; templateName: string; count: number }) => ({
      templateId: t.templateId,
      templateName: t.templateName,
      count: Number(t.count),
    })),
  };

  for (const row of statusCounts) {
    const count = Number(row.count);
    stats.total += count;
    if (row.status === 'created' || row.status === 'in_progress') {
      stats.active += count;
    } else if (row.status === 'completed') {
      stats.completed = count;
    } else if (row.status === 'archived') {
      stats.archived = count;
    }
  }

  return stats;
}

/**
 * Get recent projects for dashboard
 */
export async function getRecentProjects(userId: number, limit: number = 5): Promise<ProjectListItem[]> {
  const db = await getDb();
  return db!
    .select({
      id: scaffoldedProjects.id,
      name: scaffoldedProjects.name,
      description: scaffoldedProjects.description,
      templateId: scaffoldedProjects.templateId,
      templateName: scaffoldedProjects.templateName,
      filesCount: scaffoldedProjects.filesCount,
      status: scaffoldedProjects.status,
      lastOpenedAt: scaffoldedProjects.lastOpenedAt,
      createdAt: scaffoldedProjects.createdAt,
      updatedAt: scaffoldedProjects.updatedAt,
    })
    .from(scaffoldedProjects)
    .where(eq(scaffoldedProjects.userId, userId))
    .orderBy(desc(scaffoldedProjects.updatedAt))
    .limit(limit);
}
