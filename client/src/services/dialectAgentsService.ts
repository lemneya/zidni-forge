/**
 * Dialect Agents Service
 * Three specialized agents for Arabic dialect fine-tuning:
 * - Al-Jami' (الجامع) - The Collector
 * - Al-Muwallid (المولّد) - The Generator
 * - Al-Musahhih (المصحّح) - The Corrector
 */

import { 
  DialectDataItem, 
  DataSource, 
  DataStatus,
  DialectInfo,
  dialectLabService,
  ARABIC_DIALECTS
} from './dialectLabService';

// ============================================================================
// AGENT TYPES
// ============================================================================

export type AgentId = 'al-jami' | 'al-muwallid' | 'al-musahhih';

export interface DialectAgent {
  id: AgentId;
  name: string;
  nameArabic: string;
  role: string;
  description: string;
  avatar: string;
  capabilities: string[];
  status: 'idle' | 'working' | 'paused' | 'error';
  currentTask?: AgentTask;
  stats: AgentStats;
}

export interface AgentTask {
  id: string;
  type: string;
  description: string;
  progress: number;
  startedAt: Date;
  estimatedCompletion?: Date;
  details?: Record<string, unknown>;
}

export interface AgentStats {
  tasksCompleted: number;
  itemsProcessed: number;
  successRate: number;
  averageProcessingTime: number; // seconds
  lastActiveAt?: Date;
}

// ============================================================================
// AL-JAMI' (THE COLLECTOR) TYPES
// ============================================================================

export interface ScraperConfig {
  source: DataSource;
  enabled: boolean;
  url?: string;
  selector?: string;
  rateLimit: number; // requests per minute
  maxItems: number;
  filters: {
    minLength: number;
    maxLength: number;
    excludePatterns: string[];
    requireArabic: boolean;
  };
}

export interface CollectionJob {
  id: string;
  projectId: string;
  source: DataSource;
  status: 'queued' | 'running' | 'paused' | 'complete' | 'failed';
  progress: number;
  itemsCollected: number;
  itemsFiltered: number;
  errors: string[];
  startedAt?: Date;
  completedAt?: Date;
}

// ============================================================================
// AL-MUWALLID (THE GENERATOR) TYPES
// ============================================================================

export type GenerationType = 
  | 'paraphrase'           // Same meaning, different words
  | 'context_expansion'    // Add situational context
  | 'question_answer'      // Create Q&A pairs
  | 'register_shift'       // Formal ↔ informal
  | 'sentiment_variation'  // Positive ↔ negative
  | 'topic_transfer';      // Apply pattern to new topic

export interface GenerationConfig {
  type: GenerationType;
  enabled: boolean;
  count: number; // How many variations per input
  temperature: number;
  preserveMarkers: boolean;
  targetDialect: string;
}

export interface GenerationJob {
  id: string;
  projectId: string;
  sourceItemIds: string[];
  config: GenerationConfig;
  status: 'queued' | 'running' | 'complete' | 'failed';
  progress: number;
  generatedCount: number;
  failedCount: number;
  startedAt?: Date;
  completedAt?: Date;
}

export interface GenerationPrompt {
  type: GenerationType;
  systemPrompt: string;
  userPromptTemplate: string;
  exampleInput?: string;
  exampleOutput?: string;
}

// ============================================================================
// AL-MUSAHHIH (THE CORRECTOR) TYPES
// ============================================================================

export interface ValidationQueue {
  projectId: string;
  items: ValidationItem[];
  currentIndex: number;
  completedCount: number;
  sessionStartedAt?: Date;
}

export interface ValidationItem {
  dataItem: DialectDataItem;
  suggestedCorrections?: string[];
  confidence: number;
  flags: ValidationFlag[];
}

export type ValidationFlag = 
  | 'low_confidence'
  | 'possible_msa'
  | 'code_switching'
  | 'unusual_pattern'
  | 'short_text'
  | 'needs_review';

export interface CorrectionPattern {
  id: string;
  projectId: string;
  original: string;
  corrected: string;
  frequency: number;
  learnedAt: Date;
}

export interface ValidationSession {
  id: string;
  projectId: string;
  validatorId: string;
  startedAt: Date;
  endedAt?: Date;
  itemsReviewed: number;
  approved: number;
  rejected: number;
  corrected: number;
}

// ============================================================================
// AGENT DEFINITIONS
// ============================================================================

const DIALECT_AGENTS: DialectAgent[] = [
  {
    id: 'al-jami',
    name: "Al-Jami'",
    nameArabic: 'الجامع',
    role: 'Data Collector',
    description: 'Collects and classifies dialect data from various sources including social media, news, radio transcripts, and literature.',
    avatar: '📚',
    capabilities: [
      'Scrape text from configured sources',
      'Classify text by dialect',
      'Extract clean sentences from noisy data',
      'Track collection progress',
      'Filter MSA and code-switching',
      'Detect dialect markers',
    ],
    status: 'idle',
    stats: {
      tasksCompleted: 0,
      itemsProcessed: 0,
      successRate: 0,
      averageProcessingTime: 0,
    },
  },
  {
    id: 'al-muwallid',
    name: 'Al-Muwallid',
    nameArabic: 'المولّد',
    role: 'Synthetic Generator',
    description: 'Generates high-quality synthetic variations of dialect data using strong LLMs while preserving dialect markers.',
    avatar: '✨',
    capabilities: [
      'Generate paraphrases',
      'Create context expansions',
      'Build question-answer pairs',
      'Shift registers (formal/informal)',
      'Preserve dialect markers',
      'Maintain consistency',
    ],
    status: 'idle',
    stats: {
      tasksCompleted: 0,
      itemsProcessed: 0,
      successRate: 0,
      averageProcessingTime: 0,
    },
  },
  {
    id: 'al-musahhih',
    name: 'Al-Musahhih',
    nameArabic: 'المصحّح',
    role: 'Quality Validator',
    description: 'Manages the validation workflow, learns from native speaker corrections, and ensures data quality for fine-tuning.',
    avatar: '✅',
    capabilities: [
      'Present items for validation',
      'Learn from corrections',
      'Flag low-confidence items',
      'Build correction patterns',
      'Prepare training datasets',
      'Track validation progress',
    ],
    status: 'idle',
    stats: {
      tasksCompleted: 0,
      itemsProcessed: 0,
      successRate: 0,
      averageProcessingTime: 0,
    },
  },
];

// ============================================================================
// GENERATION PROMPTS
// ============================================================================

const GENERATION_PROMPTS: Record<GenerationType, GenerationPrompt> = {
  paraphrase: {
    type: 'paraphrase',
    systemPrompt: `You are an expert in {{dialect_name}} ({{dialect_arabic}}) dialect. Your task is to create natural paraphrases that a native speaker would use. Preserve all dialect markers and avoid Modern Standard Arabic (MSA).

Key dialect markers to preserve:
{{markers}}`,
    userPromptTemplate: `Create {{count}} natural paraphrases of this {{dialect_name}} sentence. Each paraphrase should:
- Use different words but keep the same meaning
- Sound natural to a native {{dialect_name}} speaker
- Preserve dialect-specific vocabulary and grammar

Original: {{text}}

Respond with a JSON array of paraphrases.`,
    exampleInput: 'اشنهو هذا؟',
    exampleOutput: '["وشنهو هذا الشي؟", "هذا اشنهو؟", "شنهو اللي هنا؟"]',
  },
  context_expansion: {
    type: 'context_expansion',
    systemPrompt: `You are an expert in {{dialect_name}} ({{dialect_arabic}}) dialect. Your task is to expand short phrases into full contextual sentences that sound natural.`,
    userPromptTemplate: `Expand this {{dialect_name}} phrase into {{count}} full sentences with different contexts (greeting, question, statement, exclamation):

Phrase: {{text}}

Respond with a JSON array of expanded sentences.`,
  },
  question_answer: {
    type: 'question_answer',
    systemPrompt: `You are an expert in {{dialect_name}} ({{dialect_arabic}}) dialect. Create natural question-answer pairs that could occur in everyday conversation.`,
    userPromptTemplate: `Based on this {{dialect_name}} text, create {{count}} question-answer pairs that a native speaker might have:

Text: {{text}}

Respond with a JSON array of objects with "question" and "answer" fields.`,
  },
  register_shift: {
    type: 'register_shift',
    systemPrompt: `You are an expert in {{dialect_name}} ({{dialect_arabic}}) dialect. Your task is to shift between formal and informal registers while staying in the dialect.`,
    userPromptTemplate: `Convert this {{dialect_name}} text to both more formal and more informal versions:

Text: {{text}}

Respond with a JSON object with "formal" and "informal" fields.`,
  },
  sentiment_variation: {
    type: 'sentiment_variation',
    systemPrompt: `You are an expert in {{dialect_name}} ({{dialect_arabic}}) dialect. Create variations with different emotional tones.`,
    userPromptTemplate: `Create {{count}} variations of this {{dialect_name}} text with different sentiments (happy, sad, angry, neutral, surprised):

Text: {{text}}

Respond with a JSON array of objects with "sentiment" and "text" fields.`,
  },
  topic_transfer: {
    type: 'topic_transfer',
    systemPrompt: `You are an expert in {{dialect_name}} ({{dialect_arabic}}) dialect. Apply the grammatical pattern to new topics.`,
    userPromptTemplate: `This {{dialect_name}} sentence has a specific grammatical pattern. Create {{count}} new sentences using the same pattern but about different topics:

Original: {{text}}

Respond with a JSON array of new sentences.`,
  },
};

// ============================================================================
// DIALECT AGENTS SERVICE
// ============================================================================

class DialectAgentsService {
  private agents: Map<AgentId, DialectAgent> = new Map();
  private collectionJobs: Map<string, CollectionJob[]> = new Map();
  private generationJobs: Map<string, GenerationJob[]> = new Map();
  private validationQueues: Map<string, ValidationQueue> = new Map();
  private correctionPatterns: Map<string, CorrectionPattern[]> = new Map();
  private validationSessions: Map<string, ValidationSession[]> = new Map();
  
  constructor() {
    // Initialize agents
    DIALECT_AGENTS.forEach(agent => {
      this.agents.set(agent.id, { ...agent });
    });
  }
  
  // -------------------------------------------------------------------------
  // AGENT MANAGEMENT
  // -------------------------------------------------------------------------
  
  getAgent(id: AgentId): DialectAgent | undefined {
    return this.agents.get(id);
  }
  
  getAllAgents(): DialectAgent[] {
    return Array.from(this.agents.values());
  }
  
  updateAgentStatus(id: AgentId, status: DialectAgent['status'], task?: AgentTask): void {
    const agent = this.agents.get(id);
    if (agent) {
      agent.status = status;
      agent.currentTask = task;
      if (status === 'working') {
        agent.stats.lastActiveAt = new Date();
      }
    }
  }
  
  // -------------------------------------------------------------------------
  // AL-JAMI' (COLLECTOR) METHODS
  // -------------------------------------------------------------------------
  
  getDefaultScraperConfigs(dialectId: string): ScraperConfig[] {
    const dialect = dialectLabService.getDialectById(dialectId);
    
    return [
      {
        source: 'twitter',
        enabled: true,
        rateLimit: 30,
        maxItems: 1000,
        filters: {
          minLength: 10,
          maxLength: 280,
          excludePatterns: ['http', 'https', '@', '#'],
          requireArabic: true,
        },
      },
      {
        source: 'youtube',
        enabled: true,
        rateLimit: 10,
        maxItems: 500,
        filters: {
          minLength: 20,
          maxLength: 500,
          excludePatterns: [],
          requireArabic: true,
        },
      },
      {
        source: 'news_comments',
        enabled: dialect?.dataAvailability !== 'very-low',
        rateLimit: 20,
        maxItems: 2000,
        filters: {
          minLength: 15,
          maxLength: 1000,
          excludePatterns: [],
          requireArabic: true,
        },
      },
      {
        source: 'poetry',
        enabled: true,
        rateLimit: 5,
        maxItems: 500,
        filters: {
          minLength: 10,
          maxLength: 200,
          excludePatterns: [],
          requireArabic: true,
        },
      },
      {
        source: 'radio_transcripts',
        enabled: dialect?.id === 'hassania',
        rateLimit: 5,
        maxItems: 1000,
        filters: {
          minLength: 20,
          maxLength: 500,
          excludePatterns: [],
          requireArabic: true,
        },
      },
      {
        source: 'manual_entry',
        enabled: true,
        rateLimit: 100,
        maxItems: 10000,
        filters: {
          minLength: 5,
          maxLength: 1000,
          excludePatterns: [],
          requireArabic: false,
        },
      },
    ];
  }
  
  startCollectionJob(projectId: string, source: DataSource, config: ScraperConfig): CollectionJob {
    const jobs = this.collectionJobs.get(projectId) || [];
    
    const job: CollectionJob = {
      id: `collect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      source,
      status: 'queued',
      progress: 0,
      itemsCollected: 0,
      itemsFiltered: 0,
      errors: [],
    };
    
    jobs.push(job);
    this.collectionJobs.set(projectId, jobs);
    
    // Update agent status
    this.updateAgentStatus('al-jami', 'working', {
      id: job.id,
      type: 'collection',
      description: `Collecting from ${source}`,
      progress: 0,
      startedAt: new Date(),
    });
    
    // Simulate collection (in real implementation, this would call actual scrapers)
    this.simulateCollection(job, config);
    
    return job;
  }
  
  private async simulateCollection(job: CollectionJob, config: ScraperConfig): Promise<void> {
    job.status = 'running';
    job.startedAt = new Date();
    
    const dialect = dialectLabService.getProject(job.projectId);
    if (!dialect) return;
    
    // Simulate collecting items over time
    const totalItems = Math.min(config.maxItems, 100); // Limit for simulation
    
    for (let i = 0; i < totalItems; i++) {
      await new Promise(resolve => setTimeout(resolve, 50)); // Simulate delay
      
      job.progress = ((i + 1) / totalItems) * 100;
      job.itemsCollected = i + 1;
      
      // Simulate some items being filtered
      if (Math.random() > 0.8) {
        job.itemsFiltered++;
      } else {
        // Add simulated data item
        dialectLabService.addDataItem(job.projectId, {
          text: `Sample ${job.source} text #${i + 1}`,
          textArabic: `نص عينة من ${job.source} رقم ${i + 1}`,
          source: job.source,
          status: 'raw',
          dialectConfidence: 0.7 + Math.random() * 0.3,
          detectedMarkers: ['what', 'now'],
          isGenerated: false,
        });
      }
      
      // Update agent task progress
      const agent = this.agents.get('al-jami');
      if (agent?.currentTask) {
        agent.currentTask.progress = job.progress;
      }
    }
    
    job.status = 'complete';
    job.completedAt = new Date();
    
    // Update agent stats
    const agent = this.agents.get('al-jami');
    if (agent) {
      agent.stats.tasksCompleted++;
      agent.stats.itemsProcessed += job.itemsCollected;
      agent.stats.successRate = (agent.stats.successRate * (agent.stats.tasksCompleted - 1) + 
        (job.itemsCollected / (job.itemsCollected + job.itemsFiltered))) / agent.stats.tasksCompleted;
      agent.status = 'idle';
      agent.currentTask = undefined;
    }
  }
  
  getCollectionJobs(projectId: string): CollectionJob[] {
    return this.collectionJobs.get(projectId) || [];
  }
  
  // -------------------------------------------------------------------------
  // AL-MUWALLID (GENERATOR) METHODS
  // -------------------------------------------------------------------------
  
  getGenerationPrompt(type: GenerationType, dialectId: string, markers: string[]): GenerationPrompt {
    const dialect = dialectLabService.getDialectById(dialectId);
    const prompt = { ...GENERATION_PROMPTS[type] };
    
    // Replace placeholders
    prompt.systemPrompt = prompt.systemPrompt
      .replace('{{dialect_name}}', dialect?.name || 'Arabic')
      .replace('{{dialect_arabic}}', dialect?.nameArabic || 'عربي')
      .replace('{{markers}}', markers.join(', '));
    
    prompt.userPromptTemplate = prompt.userPromptTemplate
      .replace(/\{\{dialect_name\}\}/g, dialect?.name || 'Arabic');
    
    return prompt;
  }
  
  startGenerationJob(
    projectId: string, 
    sourceItemIds: string[], 
    config: GenerationConfig
  ): GenerationJob {
    const jobs = this.generationJobs.get(projectId) || [];
    
    const job: GenerationJob = {
      id: `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      sourceItemIds,
      config,
      status: 'queued',
      progress: 0,
      generatedCount: 0,
      failedCount: 0,
    };
    
    jobs.push(job);
    this.generationJobs.set(projectId, jobs);
    
    // Update agent status
    this.updateAgentStatus('al-muwallid', 'working', {
      id: job.id,
      type: 'generation',
      description: `Generating ${config.type} variations`,
      progress: 0,
      startedAt: new Date(),
    });
    
    // Simulate generation
    this.simulateGeneration(job);
    
    return job;
  }
  
  private async simulateGeneration(job: GenerationJob): Promise<void> {
    job.status = 'running';
    job.startedAt = new Date();
    
    const project = dialectLabService.getProject(job.projectId);
    if (!project) return;
    
    const sourceItems = dialectLabService.getDataItems(job.projectId)
      .filter(item => job.sourceItemIds.includes(item.id));
    
    for (let i = 0; i < sourceItems.length; i++) {
      const sourceItem = sourceItems[i];
      
      // Generate variations
      for (let v = 0; v < job.config.count; v++) {
        await new Promise(resolve => setTimeout(resolve, 100)); // Simulate LLM delay
        
        // Simulate generated text
        const generatedText = `${sourceItem.text} (variation ${v + 1})`;
        
        dialectLabService.addDataItem(job.projectId, {
          text: generatedText,
          textArabic: `${sourceItem.textArabic} (تنويع ${v + 1})`,
          source: sourceItem.source,
          status: 'pending_validation',
          dialectConfidence: sourceItem.dialectConfidence * 0.95,
          detectedMarkers: sourceItem.detectedMarkers,
          isGenerated: true,
          parentId: sourceItem.id,
          generationPrompt: job.config.type,
        });
        
        job.generatedCount++;
      }
      
      job.progress = ((i + 1) / sourceItems.length) * 100;
      
      // Update agent task progress
      const agent = this.agents.get('al-muwallid');
      if (agent?.currentTask) {
        agent.currentTask.progress = job.progress;
      }
    }
    
    job.status = 'complete';
    job.completedAt = new Date();
    
    // Update agent stats
    const agent = this.agents.get('al-muwallid');
    if (agent) {
      agent.stats.tasksCompleted++;
      agent.stats.itemsProcessed += job.generatedCount;
      agent.stats.successRate = (agent.stats.successRate * (agent.stats.tasksCompleted - 1) + 
        (job.generatedCount / (job.generatedCount + job.failedCount))) / agent.stats.tasksCompleted;
      agent.status = 'idle';
      agent.currentTask = undefined;
    }
  }
  
  getGenerationJobs(projectId: string): GenerationJob[] {
    return this.generationJobs.get(projectId) || [];
  }
  
  // -------------------------------------------------------------------------
  // AL-MUSAHHIH (CORRECTOR) METHODS
  // -------------------------------------------------------------------------
  
  createValidationQueue(projectId: string, filters?: {
    status?: DataStatus;
    minConfidence?: number;
    maxConfidence?: number;
    isGenerated?: boolean;
  }): ValidationQueue {
    let items = dialectLabService.getDataItems(projectId);
    
    // Apply filters
    if (filters) {
      if (filters.status) {
        items = items.filter(i => i.status === filters.status);
      }
      if (filters.minConfidence !== undefined) {
        items = items.filter(i => i.dialectConfidence >= filters.minConfidence!);
      }
      if (filters.maxConfidence !== undefined) {
        items = items.filter(i => i.dialectConfidence <= filters.maxConfidence!);
      }
      if (filters.isGenerated !== undefined) {
        items = items.filter(i => i.isGenerated === filters.isGenerated);
      }
    }
    
    // Default: get items pending validation
    if (!filters) {
      items = items.filter(i => 
        i.status === 'raw' || 
        i.status === 'cleaned' || 
        i.status === 'pending_validation'
      );
    }
    
    // Sort by confidence (lowest first - need more review)
    items.sort((a, b) => a.dialectConfidence - b.dialectConfidence);
    
    // Create validation items with flags
    const validationItems: ValidationItem[] = items.map(item => ({
      dataItem: item,
      confidence: item.dialectConfidence,
      flags: this.getValidationFlags(item),
      suggestedCorrections: this.getSuggestedCorrections(projectId, item.text),
    }));
    
    const queue: ValidationQueue = {
      projectId,
      items: validationItems,
      currentIndex: 0,
      completedCount: 0,
    };
    
    this.validationQueues.set(projectId, queue);
    
    return queue;
  }
  
  private getValidationFlags(item: DialectDataItem): ValidationFlag[] {
    const flags: ValidationFlag[] = [];
    
    if (item.dialectConfidence < 0.7) {
      flags.push('low_confidence');
    }
    if (item.text.length < 20) {
      flags.push('short_text');
    }
    // Check for MSA patterns (simplified)
    if (item.text.includes('الذي') || item.text.includes('التي')) {
      flags.push('possible_msa');
    }
    // Check for code-switching (English words)
    if (/[a-zA-Z]{3,}/.test(item.text)) {
      flags.push('code_switching');
    }
    
    return flags;
  }
  
  private getSuggestedCorrections(projectId: string, text: string): string[] {
    const patterns = this.correctionPatterns.get(projectId) || [];
    const suggestions: string[] = [];
    
    for (const pattern of patterns) {
      if (text.includes(pattern.original)) {
        suggestions.push(text.replace(pattern.original, pattern.corrected));
      }
    }
    
    return suggestions;
  }
  
  getValidationQueue(projectId: string): ValidationQueue | undefined {
    return this.validationQueues.get(projectId);
  }
  
  getCurrentValidationItem(projectId: string): ValidationItem | undefined {
    const queue = this.validationQueues.get(projectId);
    if (!queue || queue.currentIndex >= queue.items.length) {
      return undefined;
    }
    return queue.items[queue.currentIndex];
  }
  
  submitValidation(
    projectId: string, 
    itemId: string, 
    validation: {
      approved: boolean;
      correctedText?: string;
      notes?: string;
      validatedBy: string;
    }
  ): void {
    // Update the data item
    dialectLabService.validateDataItem(itemId, projectId, validation);
    
    // Learn from correction if provided
    if (validation.correctedText) {
      const item = dialectLabService.getDataItems(projectId).find(i => i.id === itemId);
      if (item) {
        this.learnCorrection(projectId, item.text, validation.correctedText);
      }
    }
    
    // Advance queue
    const queue = this.validationQueues.get(projectId);
    if (queue) {
      queue.currentIndex++;
      queue.completedCount++;
    }
    
    // Update agent stats
    const agent = this.agents.get('al-musahhih');
    if (agent) {
      agent.stats.itemsProcessed++;
    }
  }
  
  private learnCorrection(projectId: string, original: string, corrected: string): void {
    const patterns = this.correctionPatterns.get(projectId) || [];
    
    // Check if pattern already exists
    const existing = patterns.find(p => p.original === original);
    if (existing) {
      existing.frequency++;
      return;
    }
    
    // Add new pattern
    patterns.push({
      id: `pattern_${Date.now()}`,
      projectId,
      original,
      corrected,
      frequency: 1,
      learnedAt: new Date(),
    });
    
    this.correctionPatterns.set(projectId, patterns);
  }
  
  getCorrectionPatterns(projectId: string): CorrectionPattern[] {
    return this.correctionPatterns.get(projectId) || [];
  }
  
  startValidationSession(projectId: string, validatorId: string): ValidationSession {
    const sessions = this.validationSessions.get(projectId) || [];
    
    const session: ValidationSession = {
      id: `session_${Date.now()}`,
      projectId,
      validatorId,
      startedAt: new Date(),
      itemsReviewed: 0,
      approved: 0,
      rejected: 0,
      corrected: 0,
    };
    
    sessions.push(session);
    this.validationSessions.set(projectId, sessions);
    
    // Update agent status
    this.updateAgentStatus('al-musahhih', 'working', {
      id: session.id,
      type: 'validation',
      description: 'Native speaker validation session',
      progress: 0,
      startedAt: new Date(),
    });
    
    return session;
  }
  
  endValidationSession(projectId: string, sessionId: string): void {
    const sessions = this.validationSessions.get(projectId);
    if (!sessions) return;
    
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      session.endedAt = new Date();
    }
    
    // Update agent
    const agent = this.agents.get('al-musahhih');
    if (agent) {
      agent.stats.tasksCompleted++;
      agent.status = 'idle';
      agent.currentTask = undefined;
    }
  }
  
  getValidationSessions(projectId: string): ValidationSession[] {
    return this.validationSessions.get(projectId) || [];
  }
  
  // -------------------------------------------------------------------------
  // COORDINATION
  // -------------------------------------------------------------------------
  
  getAgentWorkflow(projectId: string): {
    phase: 'collection' | 'generation' | 'validation' | 'training' | 'complete';
    activeAgent: AgentId | null;
    nextSteps: string[];
    progress: number;
  } {
    const project = dialectLabService.getProject(projectId);
    if (!project) {
      return { phase: 'collection', activeAgent: null, nextSteps: ['Create project first'], progress: 0 };
    }
    
    const stats = project.stats;
    
    // Determine phase based on data
    if (stats.rawDataCount < 100) {
      return {
        phase: 'collection',
        activeAgent: 'al-jami',
        nextSteps: [
          'Collect at least 100 raw data items',
          'Enable more data sources',
          'Add manual entries',
        ],
        progress: (stats.rawDataCount / 100) * 25,
      };
    }
    
    if (stats.syntheticDataCount < stats.rawDataCount * 3) {
      return {
        phase: 'generation',
        activeAgent: 'al-muwallid',
        nextSteps: [
          'Generate synthetic variations',
          'Create question-answer pairs',
          'Expand contexts',
        ],
        progress: 25 + (stats.syntheticDataCount / (stats.rawDataCount * 3)) * 25,
      };
    }
    
    if (stats.validatedDataCount < (stats.rawDataCount + stats.syntheticDataCount) * 0.5) {
      return {
        phase: 'validation',
        activeAgent: 'al-musahhih',
        nextSteps: [
          'Validate pending items',
          'Review low-confidence items',
          'Correct errors',
        ],
        progress: 50 + (stats.validatedDataCount / ((stats.rawDataCount + stats.syntheticDataCount) * 0.5)) * 25,
      };
    }
    
    if (project.models.length === 0) {
      return {
        phase: 'training',
        activeAgent: null,
        nextSteps: [
          'Start fine-tuning job',
          'Configure hyperparameters',
          'Estimate cost',
        ],
        progress: 75,
      };
    }
    
    return {
      phase: 'complete',
      activeAgent: null,
      nextSteps: [
        'Test the model',
        'Collect more data for next version',
        'Expand to related dialects',
      ],
      progress: 100,
    };
  }
}

// Export singleton instance
export const dialectAgentsService = new DialectAgentsService();

// Export types
export type { DialectAgentsService };
