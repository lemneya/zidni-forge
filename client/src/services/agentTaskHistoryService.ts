/**
 * Agent Task History Service
 * Stores and retrieves completed multi-agent collaboration sessions
 */

export interface TaskStep {
  id: string;
  title: string;
  description: string;
  assignedAgent: string;
  agentSpecialty: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';
  startTime: number | null;
  endTime: number | null;
  duration: number | null;
  output: string | null;
  error: string | null;
  dependencies: string[];
}

export interface AgentAssignment {
  agentId: string;
  agentName: string;
  specialty: string;
  tasksAssigned: number;
  tasksCompleted: number;
  avgTaskDuration: number;
  successRate: number;
}

export interface TaskSession {
  id: string;
  userId: string;
  
  // Project info
  projectName: string;
  projectDescription: string;
  projectGoal: string;
  
  // Task decomposition
  taskPlan: TaskStep[];
  totalSteps: number;
  completedSteps: number;
  
  // Agent assignments
  agents: AgentAssignment[];
  leadAgent: string;
  
  // Timing
  startTime: number;
  endTime: number | null;
  totalDuration: number | null;
  
  // Outcomes
  status: 'planning' | 'in_progress' | 'completed' | 'failed' | 'cancelled';
  successRate: number;
  finalOutput: string | null;
  
  // Metadata
  tags: string[];
  notes: string;
  starred: boolean;
  
  // Metrics
  totalTokensUsed: number;
  totalCost: number;
  messagesExchanged: number;
}

export interface TaskStepTemplate {
  id: string;
  title: string;
  description: string;
  assignedAgent: string;
  agentSpecialty: string;
  dependencies: string[];
}

export interface TaskPattern {
  id: string;
  name: string;
  description: string;
  projectType: string;
  taskPlanTemplate: TaskStepTemplate[];
  usageCount: number;
  avgSuccessRate: number;
  avgDuration: number;
  lastUsed: number;
}

export interface TaskHistoryFilters {
  status?: TaskSession['status'];
  projectType?: string;
  dateRange?: { start: number; end: number };
  starred?: boolean;
  tags?: string[];
  searchQuery?: string;
}

class AgentTaskHistoryService {
  private sessions: TaskSession[] = [];
  private patterns: TaskPattern[] = [];
  private storageKey = 'zidni_task_history';
  private patternsKey = 'zidni_task_patterns';

  constructor() {
    this.loadFromStorage();
    this.initializeDefaultPatterns();
  }

  /**
   * Create a new task session
   */
  createSession(params: {
    userId: string;
    projectName: string;
    projectDescription: string;
    projectGoal: string;
    taskPlan: TaskStepTemplate[];
    agents: Omit<AgentAssignment, 'tasksCompleted' | 'avgTaskDuration' | 'successRate'>[];
    leadAgent: string;
  }): TaskSession {
    const session: TaskSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: params.userId,
      projectName: params.projectName,
      projectDescription: params.projectDescription,
      projectGoal: params.projectGoal,
      taskPlan: params.taskPlan.map(step => ({
        ...step,
        status: 'pending',
        startTime: null,
        endTime: null,
        duration: null,
        output: null,
        error: null
      })),
      totalSteps: params.taskPlan.length,
      completedSteps: 0,
      agents: params.agents.map(agent => ({
        ...agent,
        tasksCompleted: 0,
        avgTaskDuration: 0,
        successRate: 0
      })),
      leadAgent: params.leadAgent,
      startTime: Date.now(),
      endTime: null,
      totalDuration: null,
      status: 'planning',
      successRate: 0,
      finalOutput: null,
      tags: [],
      notes: '',
      starred: false,
      totalTokensUsed: 0,
      totalCost: 0,
      messagesExchanged: 0
    };

    this.sessions.push(session);
    this.saveToStorage();
    return session;
  }

  /**
   * Update task step status
   */
  updateTaskStep(sessionId: string, stepId: string, update: Partial<TaskStep>): TaskSession | null {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) return null;

    const step = session.taskPlan.find(s => s.id === stepId);
    if (!step) return null;

    Object.assign(step, update);

    // Update step timing
    if (update.status === 'in_progress' && !step.startTime) {
      step.startTime = Date.now();
    }
    if ((update.status === 'completed' || update.status === 'failed') && step.startTime) {
      step.endTime = Date.now();
      step.duration = step.endTime - step.startTime;
    }

    // Update session stats
    session.completedSteps = session.taskPlan.filter(
      s => s.status === 'completed' || s.status === 'skipped'
    ).length;
    
    const completedOrFailed = session.taskPlan.filter(
      s => s.status === 'completed' || s.status === 'failed'
    );
    session.successRate = completedOrFailed.length > 0
      ? (session.taskPlan.filter(s => s.status === 'completed').length / completedOrFailed.length) * 100
      : 0;

    // Update agent stats
    this.updateAgentStats(session);

    this.saveToStorage();
    return session;
  }

  /**
   * Complete a session
   */
  completeSession(sessionId: string, params: {
    finalOutput?: string;
    status?: 'completed' | 'failed' | 'cancelled';
    totalTokensUsed?: number;
    totalCost?: number;
    messagesExchanged?: number;
  }): TaskSession | null {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) return null;

    session.endTime = Date.now();
    session.totalDuration = session.endTime - session.startTime;
    session.status = params.status || 'completed';
    
    if (params.finalOutput) session.finalOutput = params.finalOutput;
    if (params.totalTokensUsed) session.totalTokensUsed = params.totalTokensUsed;
    if (params.totalCost) session.totalCost = params.totalCost;
    if (params.messagesExchanged) session.messagesExchanged = params.messagesExchanged;

    // Learn pattern from successful sessions
    if (session.status === 'completed' && session.successRate >= 80) {
      this.learnPattern(session);
    }

    this.saveToStorage();
    return session;
  }

  /**
   * Get session by ID
   */
  getSession(sessionId: string): TaskSession | null {
    return this.sessions.find(s => s.id === sessionId) || null;
  }

  /**
   * Get all sessions for a user
   */
  getUserSessions(userId: string, filters?: TaskHistoryFilters): TaskSession[] {
    let results = this.sessions.filter(s => s.userId === userId);

    if (filters) {
      if (filters.status) {
        results = results.filter(s => s.status === filters.status);
      }
      if (filters.starred !== undefined) {
        results = results.filter(s => s.starred === filters.starred);
      }
      if (filters.dateRange) {
        results = results.filter(
          s => s.startTime >= filters.dateRange!.start && s.startTime <= filters.dateRange!.end
        );
      }
      if (filters.tags && filters.tags.length > 0) {
        results = results.filter(s => filters.tags!.some(tag => s.tags.includes(tag)));
      }
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        results = results.filter(
          s => s.projectName.toLowerCase().includes(query) ||
               s.projectDescription.toLowerCase().includes(query) ||
               s.projectGoal.toLowerCase().includes(query)
        );
      }
    }

    return results.sort((a, b) => b.startTime - a.startTime);
  }

  /**
   * Toggle starred status
   */
  toggleStarred(sessionId: string): boolean {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) return false;

    session.starred = !session.starred;
    this.saveToStorage();
    return session.starred;
  }

  /**
   * Add tags to session
   */
  addTags(sessionId: string, tags: string[]): void {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) return;

    session.tags = Array.from(new Set([...session.tags, ...tags]));
    this.saveToStorage();
  }

  /**
   * Update session notes
   */
  updateNotes(sessionId: string, notes: string): void {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) return;

    session.notes = notes;
    this.saveToStorage();
  }

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): boolean {
    const index = this.sessions.findIndex(s => s.id === sessionId);
    if (index === -1) return false;

    this.sessions.splice(index, 1);
    this.saveToStorage();
    return true;
  }

  /**
   * Get task patterns
   */
  getPatterns(projectType?: string): TaskPattern[] {
    if (projectType) {
      return this.patterns.filter(p => p.projectType === projectType);
    }
    return [...this.patterns].sort((a, b) => b.usageCount - a.usageCount);
  }

  /**
   * Get pattern by ID
   */
  getPattern(patternId: string): TaskPattern | null {
    return this.patterns.find(p => p.id === patternId) || null;
  }

  /**
   * Create session from pattern
   */
  createFromPattern(patternId: string, params: {
    userId: string;
    projectName: string;
    projectDescription: string;
    projectGoal: string;
    agents: Omit<AgentAssignment, 'tasksCompleted' | 'avgTaskDuration' | 'successRate'>[];
    leadAgent: string;
  }): TaskSession | null {
    const pattern = this.patterns.find(p => p.id === patternId);
    if (!pattern) return null;

    // Update pattern usage
    pattern.usageCount++;
    pattern.lastUsed = Date.now();
    this.savePatternsToStorage();

    // Create session with pattern's task plan
    const taskPlan = pattern.taskPlanTemplate.map((step, index) => ({
      ...step,
      id: `step_${Date.now()}_${index}`
    }));

    return this.createSession({
      ...params,
      taskPlan
    });
  }

  /**
   * Get session statistics
   */
  getStatistics(userId: string): {
    totalSessions: number;
    completedSessions: number;
    avgSuccessRate: number;
    avgDuration: number;
    totalTokensUsed: number;
    totalCost: number;
    topAgents: { agentName: string; tasksCompleted: number }[];
    recentActivity: TaskSession[];
  } {
    const userSessions = this.sessions.filter(s => s.userId === userId);
    const completed = userSessions.filter(s => s.status === 'completed');

    // Aggregate agent performance
    const agentStats = new Map<string, number>();
    for (const session of userSessions) {
      for (const agent of session.agents) {
        const current = agentStats.get(agent.agentName) || 0;
        agentStats.set(agent.agentName, current + agent.tasksCompleted);
      }
    }

    const topAgents = Array.from(agentStats.entries())
      .map(([agentName, tasksCompleted]) => ({ agentName, tasksCompleted }))
      .sort((a, b) => b.tasksCompleted - a.tasksCompleted)
      .slice(0, 5);

    return {
      totalSessions: userSessions.length,
      completedSessions: completed.length,
      avgSuccessRate: completed.length > 0
        ? completed.reduce((sum, s) => sum + s.successRate, 0) / completed.length
        : 0,
      avgDuration: completed.length > 0
        ? completed.reduce((sum, s) => sum + (s.totalDuration || 0), 0) / completed.length
        : 0,
      totalTokensUsed: userSessions.reduce((sum, s) => sum + s.totalTokensUsed, 0),
      totalCost: userSessions.reduce((sum, s) => sum + s.totalCost, 0),
      topAgents,
      recentActivity: userSessions.slice(0, 10)
    };
  }

  /**
   * Export session as JSON
   */
  exportSession(sessionId: string): string | null {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) return null;

    return JSON.stringify({
      exportedAt: Date.now(),
      version: '1.0.0',
      session
    }, null, 2);
  }

  /**
   * Export all sessions
   */
  exportAllSessions(userId: string): string {
    const userSessions = this.sessions.filter(s => s.userId === userId);
    return JSON.stringify({
      exportedAt: Date.now(),
      version: '1.0.0',
      sessions: userSessions,
      patterns: this.patterns
    }, null, 2);
  }

  private updateAgentStats(session: TaskSession): void {
    for (const agent of session.agents) {
      const agentTasks = session.taskPlan.filter(t => t.assignedAgent === agent.agentId);
      const completedTasks = agentTasks.filter(t => t.status === 'completed');
      const failedTasks = agentTasks.filter(t => t.status === 'failed');

      agent.tasksCompleted = completedTasks.length;
      
      const tasksWithDuration = completedTasks.filter(t => t.duration !== null);
      agent.avgTaskDuration = tasksWithDuration.length > 0
        ? tasksWithDuration.reduce((sum, t) => sum + (t.duration || 0), 0) / tasksWithDuration.length
        : 0;

      const totalFinished = completedTasks.length + failedTasks.length;
      agent.successRate = totalFinished > 0
        ? (completedTasks.length / totalFinished) * 100
        : 0;
    }
  }

  private learnPattern(session: TaskSession): void {
    // Check if similar pattern exists
    const existingPattern = this.patterns.find(
      p => p.projectType === this.inferProjectType(session.projectGoal) &&
           p.taskPlanTemplate.length === session.taskPlan.length
    );

    if (existingPattern) {
      // Update existing pattern stats
      existingPattern.usageCount++;
      existingPattern.avgSuccessRate = 
        (existingPattern.avgSuccessRate * (existingPattern.usageCount - 1) + session.successRate) / 
        existingPattern.usageCount;
      existingPattern.avgDuration = 
        (existingPattern.avgDuration * (existingPattern.usageCount - 1) + (session.totalDuration || 0)) / 
        existingPattern.usageCount;
      existingPattern.lastUsed = Date.now();
    } else {
      // Create new pattern
      const pattern: TaskPattern = {
        id: `pattern_${Date.now()}`,
        name: `${session.projectName} Pattern`,
        description: `Learned from successful ${session.projectName} project`,
        projectType: this.inferProjectType(session.projectGoal),
        taskPlanTemplate: session.taskPlan.map(step => ({
          id: step.id,
          title: step.title,
          description: step.description,
          assignedAgent: step.assignedAgent,
          agentSpecialty: step.agentSpecialty,
          dependencies: step.dependencies
        })),
        usageCount: 1,
        avgSuccessRate: session.successRate,
        avgDuration: session.totalDuration || 0,
        lastUsed: Date.now()
      };
      this.patterns.push(pattern);
    }

    this.savePatternsToStorage();
  }

  private inferProjectType(goal: string): string {
    const goalLower = goal.toLowerCase();
    if (goalLower.includes('e-commerce') || goalLower.includes('shop') || goalLower.includes('store')) {
      return 'e-commerce';
    }
    if (goalLower.includes('dashboard') || goalLower.includes('admin')) {
      return 'dashboard';
    }
    if (goalLower.includes('chat') || goalLower.includes('messaging')) {
      return 'chat';
    }
    if (goalLower.includes('blog') || goalLower.includes('cms')) {
      return 'content';
    }
    if (goalLower.includes('api') || goalLower.includes('backend')) {
      return 'api';
    }
    if (goalLower.includes('mobile') || goalLower.includes('app')) {
      return 'mobile';
    }
    return 'general';
  }

  private initializeDefaultPatterns(): void {
    if (this.patterns.length > 0) return;

    const defaultPatterns: TaskPattern[] = [
      {
        id: 'pattern_ecommerce',
        name: 'E-commerce Platform',
        description: 'Standard pattern for building e-commerce applications',
        projectType: 'e-commerce',
        taskPlanTemplate: [
          { id: 't1', title: 'Design database schema', description: 'Create product, cart, order tables', assignedAgent: 'database', agentSpecialty: 'database', dependencies: [] },
          { id: 't2', title: 'Build product catalog API', description: 'CRUD endpoints for products', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t1'] },
          { id: 't3', title: 'Create authentication system', description: 'User registration and login', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t1'] },
          { id: 't4', title: 'Build product listing UI', description: 'Grid view with filters', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: ['t2'] },
          { id: 't5', title: 'Implement shopping cart', description: 'Add/remove items, quantity', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: ['t2', 't3'] },
          { id: 't6', title: 'Create checkout flow', description: 'Payment integration', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t5'] },
          { id: 't7', title: 'Security audit', description: 'Review auth and payment security', assignedAgent: 'security', agentSpecialty: 'security', dependencies: ['t6'] },
          { id: 't8', title: 'Write tests', description: 'Unit and integration tests', assignedAgent: 'testing', agentSpecialty: 'testing', dependencies: ['t4', 't5', 't6'] }
        ],
        usageCount: 0,
        avgSuccessRate: 0,
        avgDuration: 0,
        lastUsed: 0
      },
      {
        id: 'pattern_dashboard',
        name: 'Admin Dashboard',
        description: 'Standard pattern for admin/analytics dashboards',
        projectType: 'dashboard',
        taskPlanTemplate: [
          { id: 't1', title: 'Design data models', description: 'Define entities and relationships', assignedAgent: 'database', agentSpecialty: 'database', dependencies: [] },
          { id: 't2', title: 'Create data API', description: 'Aggregation and query endpoints', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t1'] },
          { id: 't3', title: 'Build dashboard layout', description: 'Sidebar, header, main content', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: [] },
          { id: 't4', title: 'Create chart components', description: 'Line, bar, pie charts', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: ['t2', 't3'] },
          { id: 't5', title: 'Build data tables', description: 'Sortable, filterable tables', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: ['t2', 't3'] },
          { id: 't6', title: 'Add export functionality', description: 'CSV, PDF exports', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t2'] },
          { id: 't7', title: 'Write tests', description: 'Component and API tests', assignedAgent: 'testing', agentSpecialty: 'testing', dependencies: ['t4', 't5', 't6'] }
        ],
        usageCount: 0,
        avgSuccessRate: 0,
        avgDuration: 0,
        lastUsed: 0
      },
      {
        id: 'pattern_chat',
        name: 'Chat Application',
        description: 'Standard pattern for real-time chat apps',
        projectType: 'chat',
        taskPlanTemplate: [
          { id: 't1', title: 'Design message schema', description: 'Messages, conversations, users', assignedAgent: 'database', agentSpecialty: 'database', dependencies: [] },
          { id: 't2', title: 'Set up WebSocket server', description: 'Real-time message delivery', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t1'] },
          { id: 't3', title: 'Build chat UI', description: 'Message list, input, sidebar', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: [] },
          { id: 't4', title: 'Implement real-time sync', description: 'WebSocket client integration', assignedAgent: 'frontend', agentSpecialty: 'frontend', dependencies: ['t2', 't3'] },
          { id: 't5', title: 'Add file sharing', description: 'Image and document uploads', assignedAgent: 'backend', agentSpecialty: 'backend', dependencies: ['t2'] },
          { id: 't6', title: 'Write tests', description: 'Real-time and UI tests', assignedAgent: 'testing', agentSpecialty: 'testing', dependencies: ['t4', 't5'] }
        ],
        usageCount: 0,
        avgSuccessRate: 0,
        avgDuration: 0,
        lastUsed: 0
      }
    ];

    this.patterns = defaultPatterns;
    this.savePatternsToStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        this.sessions = data.sessions || [];
      }

      const patternsStored = localStorage.getItem(this.patternsKey);
      if (patternsStored) {
        const data = JSON.parse(patternsStored);
        this.patterns = data.patterns || [];
      }
    } catch (e) {
      console.error('Failed to load task history from storage:', e);
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        sessions: this.sessions.slice(-500) // Keep last 500 sessions
      }));
    } catch (e) {
      console.error('Failed to save task history to storage:', e);
    }
  }

  private savePatternsToStorage(): void {
    try {
      localStorage.setItem(this.patternsKey, JSON.stringify({
        patterns: this.patterns
      }));
    } catch (e) {
      console.error('Failed to save patterns to storage:', e);
    }
  }
}

// Singleton instance
let taskHistoryServiceInstance: AgentTaskHistoryService | null = null;

export function getAgentTaskHistoryService(): AgentTaskHistoryService {
  if (!taskHistoryServiceInstance) {
    taskHistoryServiceInstance = new AgentTaskHistoryService();
  }
  return taskHistoryServiceInstance;
}

export { AgentTaskHistoryService };
