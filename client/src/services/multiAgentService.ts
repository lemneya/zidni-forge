/**
 * Multi-Agent Collaboration Service
 * Orchestrates multiple specialized AI agents working together on complex tasks
 */

export type AgentSpecialty = 
  | 'frontend'
  | 'backend'
  | 'testing'
  | 'devops'
  | 'ux'
  | 'security'
  | 'database'
  | 'architecture'
  | 'documentation'
  | 'coordinator';

export interface SpecialistAgent {
  id: string;
  name: string;
  specialty: AgentSpecialty;
  description: string;
  capabilities: string[];
  preferredLLM: string;
  avatar: string;
  color: string;
  status: 'idle' | 'working' | 'waiting' | 'reviewing' | 'done';
  currentTask?: string;
}

export interface AgentMessage {
  id: string;
  fromAgent: string;
  toAgent: string | 'all';
  type: 'task' | 'question' | 'answer' | 'handoff' | 'review' | 'approval' | 'feedback';
  content: string;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

export interface CollaborationTask {
  id: string;
  title: string;
  description: string;
  requiredSpecialties: AgentSpecialty[];
  assignedAgents: string[];
  status: 'pending' | 'in_progress' | 'review' | 'completed' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'critical';
  dependencies: string[];
  subtasks: SubTask[];
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface SubTask {
  id: string;
  parentTaskId: string;
  title: string;
  assignedAgent: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  output?: string;
  startedAt?: number;
  completedAt?: number;
}

export interface CollaborationSession {
  id: string;
  name: string;
  goal: string;
  agents: SpecialistAgent[];
  tasks: CollaborationTask[];
  messages: AgentMessage[];
  status: 'active' | 'paused' | 'completed';
  createdAt: number;
  updatedAt: number;
}

export interface TaskDelegation {
  taskId: string;
  fromAgent: string;
  toAgent: string;
  reason: string;
  context: string;
}

export interface AgentHandoff {
  fromAgent: string;
  toAgent: string;
  artifact: string;
  artifactType: 'code' | 'design' | 'spec' | 'test' | 'config' | 'doc';
  notes: string;
}

// Specialist Agent Definitions
export const SPECIALIST_AGENTS: Omit<SpecialistAgent, 'id' | 'status' | 'currentTask'>[] = [
  {
    name: 'Aria',
    specialty: 'coordinator',
    description: 'Project coordinator who breaks down tasks and orchestrates agent collaboration',
    capabilities: ['task decomposition', 'agent assignment', 'progress tracking', 'conflict resolution', 'timeline management'],
    preferredLLM: 'gpt-4o',
    avatar: '👩‍💼',
    color: '#8B5CF6'
  },
  {
    name: 'Felix',
    specialty: 'frontend',
    description: 'Frontend specialist expert in React, Vue, CSS, animations, and responsive design',
    capabilities: ['React/Vue components', 'CSS/Tailwind', 'animations', 'responsive design', 'accessibility', 'state management'],
    preferredLLM: 'claude-sonnet',
    avatar: '🎨',
    color: '#3B82F6'
  },
  {
    name: 'Nova',
    specialty: 'backend',
    description: 'Backend engineer specializing in APIs, databases, and server architecture',
    capabilities: ['REST/GraphQL APIs', 'database design', 'authentication', 'caching', 'microservices', 'Node.js/Python'],
    preferredLLM: 'claude-sonnet',
    avatar: '⚙️',
    color: '#10B981'
  },
  {
    name: 'Quinn',
    specialty: 'testing',
    description: 'QA specialist focused on test coverage, automation, and quality assurance',
    capabilities: ['unit tests', 'integration tests', 'e2e tests', 'test automation', 'coverage analysis', 'bug detection'],
    preferredLLM: 'glm-4',
    avatar: '🧪',
    color: '#F59E0B'
  },
  {
    name: 'Dash',
    specialty: 'devops',
    description: 'DevOps engineer handling CI/CD, deployment, and infrastructure',
    capabilities: ['CI/CD pipelines', 'Docker', 'Kubernetes', 'cloud deployment', 'monitoring', 'infrastructure as code'],
    preferredLLM: 'glm-4',
    avatar: '🚀',
    color: '#EF4444'
  },
  {
    name: 'Maya',
    specialty: 'ux',
    description: 'UX designer creating intuitive user experiences and interfaces',
    capabilities: ['wireframing', 'user flows', 'prototyping', 'usability analysis', 'design systems', 'accessibility'],
    preferredLLM: 'gpt-4o',
    avatar: '✨',
    color: '#EC4899'
  },
  {
    name: 'Sage',
    specialty: 'security',
    description: 'Security expert ensuring code safety and vulnerability prevention',
    capabilities: ['security audits', 'vulnerability scanning', 'authentication', 'encryption', 'OWASP compliance', 'penetration testing'],
    preferredLLM: 'claude-sonnet',
    avatar: '🛡️',
    color: '#6366F1'
  },
  {
    name: 'Atlas',
    specialty: 'database',
    description: 'Database architect optimizing data models and query performance',
    capabilities: ['schema design', 'query optimization', 'migrations', 'indexing', 'data modeling', 'SQL/NoSQL'],
    preferredLLM: 'glm-4',
    avatar: '🗄️',
    color: '#14B8A6'
  },
  {
    name: 'Arch',
    specialty: 'architecture',
    description: 'System architect designing scalable and maintainable software structures',
    capabilities: ['system design', 'design patterns', 'scalability', 'code organization', 'API design', 'technical decisions'],
    preferredLLM: 'gpt-4o',
    avatar: '🏛️',
    color: '#8B5CF6'
  },
  {
    name: 'Docs',
    specialty: 'documentation',
    description: 'Technical writer creating clear documentation and guides',
    capabilities: ['API docs', 'README files', 'tutorials', 'code comments', 'architecture docs', 'user guides'],
    preferredLLM: 'glm-4-flash',
    avatar: '📚',
    color: '#78716C'
  }
];

export class MultiAgentService {
  private sessions: Map<string, CollaborationSession> = new Map();
  private messageListeners: Map<string, ((message: AgentMessage) => void)[]> = new Map();
  private statusListeners: Map<string, ((agent: SpecialistAgent) => void)[]> = new Map();

  /**
   * Create a new collaboration session
   */
  createSession(name: string, goal: string, requiredSpecialties?: AgentSpecialty[]): CollaborationSession {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    
    // Select agents based on required specialties or include all
    const selectedAgents = requiredSpecialties
      ? SPECIALIST_AGENTS.filter(a => requiredSpecialties.includes(a.specialty) || a.specialty === 'coordinator')
      : SPECIALIST_AGENTS;
    
    const agents: SpecialistAgent[] = selectedAgents.map((agent, index) => ({
      ...agent,
      id: `${sessionId}_agent_${index}`,
      status: 'idle' as const,
      currentTask: undefined
    }));
    
    const session: CollaborationSession = {
      id: sessionId,
      name,
      goal,
      agents,
      tasks: [],
      messages: [],
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    
    this.sessions.set(sessionId, session);
    return session;
  }

  /**
   * Get a session by ID
   */
  getSession(sessionId: string): CollaborationSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): CollaborationSession[] {
    return Array.from(this.sessions.values()).filter(s => s.status === 'active');
  }

  /**
   * Decompose a high-level goal into tasks
   */
  decomposeGoal(sessionId: string, goal: string): CollaborationTask[] {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    // This would normally call an LLM to decompose the goal
    // For now, return a structured decomposition based on common patterns
    const tasks = this.analyzeGoalForTasks(goal, session.agents);
    
    session.tasks = tasks;
    session.updatedAt = Date.now();
    
    return tasks;
  }

  /**
   * Analyze goal and create task breakdown
   */
  private analyzeGoalForTasks(goal: string, agents: SpecialistAgent[]): CollaborationTask[] {
    const tasks: CollaborationTask[] = [];
    const goalLower = goal.toLowerCase();
    
    // Architecture task (always first for complex projects)
    if (goalLower.includes('app') || goalLower.includes('system') || goalLower.includes('platform')) {
      tasks.push(this.createTask('Architecture Design', 'Design system architecture and component structure', ['architecture'], agents));
    }
    
    // Database task
    if (goalLower.includes('data') || goalLower.includes('store') || goalLower.includes('crud') || goalLower.includes('database')) {
      tasks.push(this.createTask('Database Schema', 'Design and implement database schema', ['database'], agents, tasks.map(t => t.id)));
    }
    
    // Backend task
    if (goalLower.includes('api') || goalLower.includes('backend') || goalLower.includes('server')) {
      tasks.push(this.createTask('Backend API', 'Implement backend API endpoints', ['backend'], agents, tasks.map(t => t.id)));
    }
    
    // Frontend task
    if (goalLower.includes('ui') || goalLower.includes('frontend') || goalLower.includes('interface') || goalLower.includes('page')) {
      tasks.push(this.createTask('Frontend UI', 'Build user interface components', ['frontend', 'ux'], agents, tasks.map(t => t.id)));
    }
    
    // Security task
    if (goalLower.includes('auth') || goalLower.includes('secure') || goalLower.includes('login')) {
      tasks.push(this.createTask('Security Implementation', 'Implement authentication and security measures', ['security'], agents));
    }
    
    // Testing task (always needed)
    tasks.push(this.createTask('Testing', 'Write tests and ensure quality', ['testing'], agents, tasks.map(t => t.id)));
    
    // Documentation task
    tasks.push(this.createTask('Documentation', 'Create documentation and guides', ['documentation'], agents, tasks.map(t => t.id)));
    
    // DevOps task
    if (goalLower.includes('deploy') || goalLower.includes('ci') || goalLower.includes('production')) {
      tasks.push(this.createTask('DevOps Setup', 'Configure CI/CD and deployment', ['devops'], agents, tasks.map(t => t.id)));
    }
    
    return tasks;
  }

  private createTask(
    title: string, 
    description: string, 
    specialties: AgentSpecialty[], 
    agents: SpecialistAgent[],
    dependencies: string[] = []
  ): CollaborationTask {
    const assignedAgents = agents
      .filter(a => specialties.includes(a.specialty))
      .map(a => a.id);
    
    return {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title,
      description,
      requiredSpecialties: specialties,
      assignedAgents,
      status: 'pending',
      priority: 'medium',
      dependencies,
      subtasks: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  /**
   * Assign a task to specific agents
   */
  assignTask(sessionId: string, taskId: string, agentIds: string[]): void {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const task = session.tasks.find(t => t.id === taskId);
    if (!task) throw new Error('Task not found');
    
    task.assignedAgents = agentIds;
    task.updatedAt = Date.now();
    
    // Update agent statuses
    for (const agentId of agentIds) {
      const agent = session.agents.find(a => a.id === agentId);
      if (agent) {
        agent.status = 'working';
        agent.currentTask = task.title;
        this.notifyStatusChange(sessionId, agent);
      }
    }
  }

  /**
   * Send a message between agents
   */
  sendMessage(
    sessionId: string, 
    fromAgent: string, 
    toAgent: string | 'all', 
    type: AgentMessage['type'],
    content: string,
    metadata?: Record<string, unknown>
  ): AgentMessage {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const message: AgentMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      fromAgent,
      toAgent,
      type,
      content,
      timestamp: Date.now(),
      metadata
    };
    
    session.messages.push(message);
    session.updatedAt = Date.now();
    
    // Notify listeners
    this.notifyMessage(sessionId, message);
    
    return message;
  }

  /**
   * Perform a handoff between agents
   */
  handoff(sessionId: string, handoff: AgentHandoff): AgentMessage {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    // Update agent statuses
    const fromAgent = session.agents.find(a => a.id === handoff.fromAgent);
    const toAgent = session.agents.find(a => a.id === handoff.toAgent);
    
    if (fromAgent) {
      fromAgent.status = 'done';
      fromAgent.currentTask = undefined;
      this.notifyStatusChange(sessionId, fromAgent);
    }
    
    if (toAgent) {
      toAgent.status = 'working';
      toAgent.currentTask = `Processing ${handoff.artifactType} from ${fromAgent?.name}`;
      this.notifyStatusChange(sessionId, toAgent);
    }
    
    return this.sendMessage(
      sessionId,
      handoff.fromAgent,
      handoff.toAgent,
      'handoff',
      `Handing off ${handoff.artifactType}: ${handoff.notes}`,
      { artifact: handoff.artifact, artifactType: handoff.artifactType }
    );
  }

  /**
   * Request review from another agent
   */
  requestReview(sessionId: string, fromAgent: string, toAgent: string, artifact: string): AgentMessage {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const reviewer = session.agents.find(a => a.id === toAgent);
    if (reviewer) {
      reviewer.status = 'reviewing';
      this.notifyStatusChange(sessionId, reviewer);
    }
    
    return this.sendMessage(
      sessionId,
      fromAgent,
      toAgent,
      'review',
      `Please review: ${artifact}`
    );
  }

  /**
   * Complete a task
   */
  completeTask(sessionId: string, taskId: string, output?: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const task = session.tasks.find(t => t.id === taskId);
    if (!task) throw new Error('Task not found');
    
    task.status = 'completed';
    task.completedAt = Date.now();
    task.updatedAt = Date.now();
    
    // Update assigned agents
    for (const agentId of task.assignedAgents) {
      const agent = session.agents.find(a => a.id === agentId);
      if (agent) {
        agent.status = 'idle';
        agent.currentTask = undefined;
        this.notifyStatusChange(sessionId, agent);
      }
    }
    
    // Broadcast completion
    this.sendMessage(
      sessionId,
      task.assignedAgents[0] || 'system',
      'all',
      'feedback',
      `Task "${task.title}" completed${output ? `: ${output}` : ''}`
    );
  }

  /**
   * Get task dependencies graph
   */
  getTaskGraph(sessionId: string): { nodes: CollaborationTask[]; edges: { from: string; to: string }[] } {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const edges: { from: string; to: string }[] = [];
    
    for (const task of session.tasks) {
      for (const depId of task.dependencies) {
        edges.push({ from: depId, to: task.id });
      }
    }
    
    return { nodes: session.tasks, edges };
  }

  /**
   * Get next available tasks (no pending dependencies)
   */
  getAvailableTasks(sessionId: string): CollaborationTask[] {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const completedIds = new Set(
      session.tasks.filter(t => t.status === 'completed').map(t => t.id)
    );
    
    return session.tasks.filter(task => 
      task.status === 'pending' &&
      task.dependencies.every(depId => completedIds.has(depId))
    );
  }

  /**
   * Subscribe to message updates
   */
  onMessage(sessionId: string, callback: (message: AgentMessage) => void): () => void {
    if (!this.messageListeners.has(sessionId)) {
      this.messageListeners.set(sessionId, []);
    }
    this.messageListeners.get(sessionId)!.push(callback);
    
    return () => {
      const listeners = this.messageListeners.get(sessionId);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) listeners.splice(index, 1);
      }
    };
  }

  /**
   * Subscribe to agent status updates
   */
  onStatusChange(sessionId: string, callback: (agent: SpecialistAgent) => void): () => void {
    if (!this.statusListeners.has(sessionId)) {
      this.statusListeners.set(sessionId, []);
    }
    this.statusListeners.get(sessionId)!.push(callback);
    
    return () => {
      const listeners = this.statusListeners.get(sessionId);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) listeners.splice(index, 1);
      }
    };
  }

  private notifyMessage(sessionId: string, message: AgentMessage): void {
    const listeners = this.messageListeners.get(sessionId);
    if (listeners) {
      listeners.forEach(cb => cb(message));
    }
  }

  private notifyStatusChange(sessionId: string, agent: SpecialistAgent): void {
    const listeners = this.statusListeners.get(sessionId);
    if (listeners) {
      listeners.forEach(cb => cb(agent));
    }
  }

  /**
   * Get collaboration statistics
   */
  getStats(sessionId: string): {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    totalMessages: number;
    activeAgents: number;
    estimatedProgress: number;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    
    const completedTasks = session.tasks.filter(t => t.status === 'completed').length;
    const inProgressTasks = session.tasks.filter(t => t.status === 'in_progress').length;
    const activeAgents = session.agents.filter(a => a.status !== 'idle').length;
    
    return {
      totalTasks: session.tasks.length,
      completedTasks,
      inProgressTasks,
      totalMessages: session.messages.length,
      activeAgents,
      estimatedProgress: session.tasks.length > 0 
        ? Math.round((completedTasks / session.tasks.length) * 100)
        : 0
    };
  }

  /**
   * Pause a session
   */
  pauseSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'paused';
      session.updatedAt = Date.now();
    }
  }

  /**
   * Resume a session
   */
  resumeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'active';
      session.updatedAt = Date.now();
    }
  }

  /**
   * Complete a session
   */
  completeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'completed';
      session.updatedAt = Date.now();
      
      // Set all agents to idle
      session.agents.forEach(agent => {
        agent.status = 'idle';
        agent.currentTask = undefined;
      });
    }
  }
}

// Singleton instance
let multiAgentInstance: MultiAgentService | null = null;

export function getMultiAgentService(): MultiAgentService {
  if (!multiAgentInstance) {
    multiAgentInstance = new MultiAgentService();
  }
  return multiAgentInstance;
}

// Helper to get agent by specialty
export function getAgentBySpecialty(agents: SpecialistAgent[], specialty: AgentSpecialty): SpecialistAgent | undefined {
  return agents.find(a => a.specialty === specialty);
}

// Helper to determine best agent for a task description
export function suggestAgentForTask(taskDescription: string): AgentSpecialty[] {
  const desc = taskDescription.toLowerCase();
  const suggestions: AgentSpecialty[] = [];
  
  if (desc.includes('ui') || desc.includes('component') || desc.includes('style') || desc.includes('css') || desc.includes('react') || desc.includes('vue')) {
    suggestions.push('frontend');
  }
  if (desc.includes('api') || desc.includes('endpoint') || desc.includes('server') || desc.includes('backend')) {
    suggestions.push('backend');
  }
  if (desc.includes('test') || desc.includes('spec') || desc.includes('coverage') || desc.includes('qa')) {
    suggestions.push('testing');
  }
  if (desc.includes('deploy') || desc.includes('ci') || desc.includes('docker') || desc.includes('kubernetes')) {
    suggestions.push('devops');
  }
  if (desc.includes('design') || desc.includes('ux') || desc.includes('user experience') || desc.includes('wireframe')) {
    suggestions.push('ux');
  }
  if (desc.includes('security') || desc.includes('auth') || desc.includes('encrypt') || desc.includes('vulnerability')) {
    suggestions.push('security');
  }
  if (desc.includes('database') || desc.includes('schema') || desc.includes('query') || desc.includes('sql')) {
    suggestions.push('database');
  }
  if (desc.includes('architecture') || desc.includes('design pattern') || desc.includes('structure')) {
    suggestions.push('architecture');
  }
  if (desc.includes('doc') || desc.includes('readme') || desc.includes('guide') || desc.includes('tutorial')) {
    suggestions.push('documentation');
  }
  
  return suggestions.length > 0 ? suggestions : ['coordinator'];
}
