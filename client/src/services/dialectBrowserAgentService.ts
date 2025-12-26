/**
 * Dialect Browser Agent Service
 * Autonomous web scraping agent for Hassania dialect data collection
 */

// ============================================================================
// TYPES
// ============================================================================

export type ScrapingTargetType = 
  | 'twitter'
  | 'youtube'
  | 'news'
  | 'forum'
  | 'blog'
  | 'radio_transcript'
  | 'image_ocr';

export type AgentStatus = 'idle' | 'planning' | 'scraping' | 'extracting' | 'validating' | 'paused' | 'error';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface ScrapingTarget {
  id: string;
  type: ScrapingTargetType;
  name: string;
  nameArabic: string;
  url: string;
  selectors: {
    content: string;
    author?: string;
    date?: string;
    engagement?: string;
  };
  searchTerms: string[];
  language: 'ar' | 'fr' | 'mixed';
  enabled: boolean;
  lastScraped?: Date;
  itemsCollected: number;
  successRate: number;
}

export interface ScrapingTask {
  id: string;
  targetId: string;
  status: AgentStatus;
  priority: TaskPriority;
  searchQuery: string;
  maxItems: number;
  collectedItems: number;
  validItems: number;
  errors: string[];
  startedAt?: Date;
  completedAt?: Date;
  duration?: number;
}

export interface CollectedItem {
  id: string;
  taskId: string;
  targetId: string;
  text: string;
  source: string;
  sourceUrl: string;
  author?: string;
  date?: Date;
  engagement?: {
    likes?: number;
    comments?: number;
    shares?: number;
  };
  dialectConfidence: number;
  hasHassaniaMarkers: boolean;
  detectedMarkers: string[];
  status: 'pending' | 'validated' | 'rejected';
  collectedAt: Date;
}

export interface AgentSchedule {
  id: string;
  targetId: string;
  frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
  nextRun: Date;
  lastRun?: Date;
  enabled: boolean;
  maxItemsPerRun: number;
}

export interface AgentSession {
  id: string;
  status: AgentStatus;
  currentTask?: ScrapingTask;
  tasksQueue: ScrapingTask[];
  completedTasks: ScrapingTask[];
  totalItemsCollected: number;
  totalValidItems: number;
  startedAt: Date;
  lastActivity: Date;
  errors: string[];
}

export interface OcrResult {
  id: string;
  imageUrl: string;
  extractedText: string;
  confidence: number;
  language: string;
  boundingBoxes: Array<{
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

// ============================================================================
// SCRAPING TARGETS
// ============================================================================

export const HASSANIA_SCRAPING_TARGETS: ScrapingTarget[] = [
  {
    id: 'twitter_hassania',
    type: 'twitter',
    name: 'Twitter/X Hassania',
    nameArabic: 'تويتر الحسانية',
    url: 'https://twitter.com/search',
    selectors: {
      content: '[data-testid="tweetText"]',
      author: '[data-testid="User-Name"]',
      date: 'time',
      engagement: '[data-testid="like"]',
    },
    searchTerms: [
      '#حسانية',
      '#موريتانيا',
      '#الحسانية',
      'لهجة حسانية',
      'كلام حساني',
      'شعر حساني',
      'أزوان',
    ],
    language: 'ar',
    enabled: true,
    itemsCollected: 0,
    successRate: 0,
  },
  {
    id: 'youtube_mauritania',
    type: 'youtube',
    name: 'YouTube Mauritania',
    nameArabic: 'يوتيوب موريتانيا',
    url: 'https://www.youtube.com/results',
    selectors: {
      content: '#content-text',
      author: '#author-text',
      date: '#published-time-text',
      engagement: '#vote-count-middle',
    },
    searchTerms: [
      'موريتانيا',
      'نواكشوط',
      'حسانية',
      'أزوان موريتاني',
      'شعر حساني',
      'medh mauritanie',
    ],
    language: 'ar',
    enabled: true,
    itemsCollected: 0,
    successRate: 0,
  },
  {
    id: 'alakhbar_news',
    type: 'news',
    name: 'Al Akhbar News',
    nameArabic: 'الأخبار',
    url: 'https://alakhbar.info',
    selectors: {
      content: '.article-content p',
      author: '.author-name',
      date: '.article-date',
    },
    searchTerms: ['موريتانيا', 'نواكشوط', 'الشنقيط'],
    language: 'ar',
    enabled: true,
    itemsCollected: 0,
    successRate: 0,
  },
  {
    id: 'sahara_media',
    type: 'news',
    name: 'Sahara Media',
    nameArabic: 'صحراء ميديا',
    url: 'https://saharamedias.net',
    selectors: {
      content: '.entry-content p',
      author: '.author',
      date: '.date',
    },
    searchTerms: ['موريتانيا', 'الصحراء'],
    language: 'ar',
    enabled: true,
    itemsCollected: 0,
    successRate: 0,
  },
  {
    id: 'radio_mauritanie',
    type: 'radio_transcript',
    name: 'Radio Mauritanie',
    nameArabic: 'إذاعة موريتانيا',
    url: 'https://www.radiomauritanie.mr',
    selectors: {
      content: '.transcript-text',
      date: '.broadcast-date',
    },
    searchTerms: ['برنامج', 'حوار', 'أخبار'],
    language: 'ar',
    enabled: true,
    itemsCollected: 0,
    successRate: 0,
  },
  {
    id: 'rimweb_forum',
    type: 'forum',
    name: 'RimWeb Forum',
    nameArabic: 'منتدى ريم ويب',
    url: 'https://rimweb.net',
    selectors: {
      content: '.post-content',
      author: '.post-author',
      date: '.post-date',
    },
    searchTerms: ['حسانية', 'لهجة', 'تقاليد'],
    language: 'mixed',
    enabled: true,
    itemsCollected: 0,
    successRate: 0,
  },
  {
    id: 'mauritania_blogs',
    type: 'blog',
    name: 'Mauritanian Blogs',
    nameArabic: 'مدونات موريتانية',
    url: 'https://www.blogger.com/search',
    selectors: {
      content: '.post-body',
      author: '.post-author',
      date: '.date-header',
    },
    searchTerms: ['موريتانيا', 'الشنقيط', 'حسانية'],
    language: 'mixed',
    enabled: false,
    itemsCollected: 0,
    successRate: 0,
  },
];

// ============================================================================
// HASSANIA MARKERS FOR VALIDATION
// ============================================================================

const HASSANIA_MARKERS = {
  interrogatives: ['اشنهو', 'وشنهو', 'كيفاش', 'علاش', 'فين', 'منين', 'شكون', 'اشحال'],
  temporals: ['ذرك', 'دابا', 'غدوة', 'البارح', 'توا', 'هذيك'],
  verbs: ['نبغي', 'نحب', 'نمشي', 'نجي', 'راني', 'راك', 'راه', 'راها'],
  particles: ['لاباس', 'واخا', 'يلاه', 'برك', 'غير', 'هاك', 'هاذي'],
  greetings: ['السلام', 'لاباس عليك', 'اشنهو حالك', 'كيف راك'],
  expressions: ['والله', 'إن شاء الله', 'ما شاء الله', 'يا ربي'],
};

// ============================================================================
// BROWSER AGENT SERVICE
// ============================================================================

class DialectBrowserAgentService {
  private targets: Map<string, ScrapingTarget> = new Map();
  private tasks: Map<string, ScrapingTask> = new Map();
  private collectedItems: Map<string, CollectedItem> = new Map();
  private schedules: Map<string, AgentSchedule> = new Map();
  private currentSession: AgentSession | null = null;
  
  constructor() {
    // Initialize targets
    HASSANIA_SCRAPING_TARGETS.forEach(target => {
      this.targets.set(target.id, { ...target });
    });
  }
  
  // -------------------------------------------------------------------------
  // SESSION MANAGEMENT
  // -------------------------------------------------------------------------
  
  startSession(): AgentSession {
    this.currentSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'idle',
      tasksQueue: [],
      completedTasks: [],
      totalItemsCollected: 0,
      totalValidItems: 0,
      startedAt: new Date(),
      lastActivity: new Date(),
      errors: [],
    };
    return this.currentSession;
  }
  
  getSession(): AgentSession | null {
    return this.currentSession;
  }
  
  pauseSession(): void {
    if (this.currentSession) {
      this.currentSession.status = 'paused';
      this.currentSession.lastActivity = new Date();
    }
  }
  
  resumeSession(): void {
    if (this.currentSession && this.currentSession.status === 'paused') {
      this.currentSession.status = 'idle';
      this.currentSession.lastActivity = new Date();
    }
  }
  
  endSession(): AgentSession | null {
    const session = this.currentSession;
    this.currentSession = null;
    return session;
  }
  
  // -------------------------------------------------------------------------
  // TARGET MANAGEMENT
  // -------------------------------------------------------------------------
  
  getTargets(): ScrapingTarget[] {
    return Array.from(this.targets.values());
  }
  
  getTarget(targetId: string): ScrapingTarget | undefined {
    return this.targets.get(targetId);
  }
  
  enableTarget(targetId: string): void {
    const target = this.targets.get(targetId);
    if (target) {
      target.enabled = true;
    }
  }
  
  disableTarget(targetId: string): void {
    const target = this.targets.get(targetId);
    if (target) {
      target.enabled = false;
    }
  }
  
  updateTargetSearchTerms(targetId: string, searchTerms: string[]): void {
    const target = this.targets.get(targetId);
    if (target) {
      target.searchTerms = searchTerms;
    }
  }
  
  // -------------------------------------------------------------------------
  // TASK MANAGEMENT
  // -------------------------------------------------------------------------
  
  createTask(
    targetId: string,
    searchQuery: string,
    maxItems: number = 100,
    priority: TaskPriority = 'medium'
  ): ScrapingTask {
    const task: ScrapingTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      targetId,
      status: 'idle',
      priority,
      searchQuery,
      maxItems,
      collectedItems: 0,
      validItems: 0,
      errors: [],
    };
    
    this.tasks.set(task.id, task);
    
    if (this.currentSession) {
      this.currentSession.tasksQueue.push(task);
      this.sortTasksByPriority();
    }
    
    return task;
  }
  
  private sortTasksByPriority(): void {
    if (!this.currentSession) return;
    
    const priorityOrder: Record<TaskPriority, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };
    
    this.currentSession.tasksQueue.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
    );
  }
  
  async executeTask(taskId: string): Promise<CollectedItem[]> {
    const task = this.tasks.get(taskId);
    if (!task) throw new Error(`Task ${taskId} not found`);
    
    const target = this.targets.get(task.targetId);
    if (!target) throw new Error(`Target ${task.targetId} not found`);
    
    task.status = 'planning';
    task.startedAt = new Date();
    
    if (this.currentSession) {
      this.currentSession.status = 'scraping';
      this.currentSession.currentTask = task;
      this.currentSession.lastActivity = new Date();
    }
    
    const items: CollectedItem[] = [];
    
    try {
      // Simulate scraping based on target type
      task.status = 'scraping';
      const rawItems = await this.scrapeTarget(target, task.searchQuery, task.maxItems);
      
      // Extract and validate
      task.status = 'extracting';
      for (const raw of rawItems) {
        const item = this.processRawItem(raw, task, target);
        items.push(item);
        this.collectedItems.set(item.id, item);
        task.collectedItems++;
        
        if (item.hasHassaniaMarkers) {
          task.validItems++;
        }
      }
      
      // Update target stats
      target.lastScraped = new Date();
      target.itemsCollected += items.length;
      target.successRate = task.validItems / Math.max(task.collectedItems, 1);
      
      task.status = 'idle';
      task.completedAt = new Date();
      task.duration = task.completedAt.getTime() - task.startedAt.getTime();
      
      if (this.currentSession) {
        this.currentSession.totalItemsCollected += items.length;
        this.currentSession.totalValidItems += task.validItems;
        this.currentSession.completedTasks.push(task);
        this.currentSession.tasksQueue = this.currentSession.tasksQueue.filter(t => t.id !== taskId);
        this.currentSession.currentTask = undefined;
        this.currentSession.status = 'idle';
      }
      
    } catch (error) {
      task.status = 'error';
      task.errors.push(error instanceof Error ? error.message : 'Unknown error');
      
      if (this.currentSession) {
        this.currentSession.errors.push(`Task ${taskId}: ${task.errors[task.errors.length - 1]}`);
        this.currentSession.status = 'error';
      }
    }
    
    return items;
  }
  
  private async scrapeTarget(
    target: ScrapingTarget,
    query: string,
    maxItems: number
  ): Promise<Array<{ text: string; source: string; author?: string; date?: string }>> {
    // Simulate scraping - in production, this would use actual browser automation
    const items: Array<{ text: string; source: string; author?: string; date?: string }> = [];
    
    // Generate simulated items based on target type
    const sampleTexts = this.getSampleTexts(target.type);
    const count = Math.min(maxItems, sampleTexts.length);
    
    for (let i = 0; i < count; i++) {
      items.push({
        text: sampleTexts[i],
        source: target.url,
        author: `user_${Math.random().toString(36).substr(2, 6)}`,
        date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    
    return items;
  }
  
  private getSampleTexts(targetType: ScrapingTargetType): string[] {
    // Sample Hassania texts for simulation
    return [
      'اشنهو حالك اليوم؟ لاباس عليك؟',
      'ذرك نمشي للسوق نشري شي حاجة',
      'كيفاش راك مع الخدمة؟ واخا مزيان؟',
      'والله ما عندي وقت، غدوة إن شاء الله',
      'فين مشيتي البارح؟ ما شفتك في الحي',
      'هاذي الكلام ما يعجبنيش، برك خليه',
      'راني نستنى فيك من الصباح، علاش تأخرتي؟',
      'شكون جا معاك؟ ما عرفتوش',
      'يلاه نمشيو، الوقت فات',
      'لاباس، الحمد لله، كيف راك نت؟',
      'اشحال الثمن ديال هاذا؟',
      'منين جيتي؟ ما كنت عارف بلي راك هنا',
      'هاك خذ هاذي، راها مزيانة',
      'نبغي نسولك على شي حاجة',
      'راه مشى من زمان، ما بقاش هنا',
    ];
  }
  
  private processRawItem(
    raw: { text: string; source: string; author?: string; date?: string },
    task: ScrapingTask,
    target: ScrapingTarget
  ): CollectedItem {
    const detectedMarkers = this.detectHassaniaMarkers(raw.text);
    const hasMarkers = detectedMarkers.length > 0;
    
    return {
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      taskId: task.id,
      targetId: target.id,
      text: raw.text,
      source: target.name,
      sourceUrl: raw.source,
      author: raw.author,
      date: raw.date ? new Date(raw.date) : undefined,
      dialectConfidence: hasMarkers ? 0.7 + Math.random() * 0.3 : 0.3 + Math.random() * 0.3,
      hasHassaniaMarkers: hasMarkers,
      detectedMarkers,
      status: 'pending',
      collectedAt: new Date(),
    };
  }
  
  private detectHassaniaMarkers(text: string): string[] {
    const detected: string[] = [];
    
    for (const [category, markers] of Object.entries(HASSANIA_MARKERS)) {
      for (const marker of markers) {
        if (text.includes(marker)) {
          detected.push(`${category}:${marker}`);
        }
      }
    }
    
    return detected;
  }
  
  // -------------------------------------------------------------------------
  // OCR FOR IMAGES
  // -------------------------------------------------------------------------
  
  async extractTextFromImage(imageUrl: string): Promise<OcrResult> {
    // Simulate OCR - in production, would use actual OCR service
    const result: OcrResult = {
      id: `ocr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      imageUrl,
      extractedText: 'اشنهو هاذا الكلام؟ ما فهمتش',
      confidence: 0.85,
      language: 'ar',
      boundingBoxes: [
        { text: 'اشنهو', x: 10, y: 20, width: 50, height: 30 },
        { text: 'هاذا', x: 65, y: 20, width: 40, height: 30 },
        { text: 'الكلام', x: 110, y: 20, width: 60, height: 30 },
      ],
    };
    
    return result;
  }
  
  // -------------------------------------------------------------------------
  // SCHEDULING
  // -------------------------------------------------------------------------
  
  createSchedule(
    targetId: string,
    frequency: AgentSchedule['frequency'],
    maxItemsPerRun: number = 50
  ): AgentSchedule {
    const now = new Date();
    let nextRun: Date;
    
    switch (frequency) {
      case 'hourly':
        nextRun = new Date(now.getTime() + 60 * 60 * 1000);
        break;
      case 'daily':
        nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'weekly':
        nextRun = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        nextRun = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        break;
    }
    
    const schedule: AgentSchedule = {
      id: `schedule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      targetId,
      frequency,
      nextRun,
      enabled: true,
      maxItemsPerRun,
    };
    
    this.schedules.set(schedule.id, schedule);
    return schedule;
  }
  
  getSchedules(): AgentSchedule[] {
    return Array.from(this.schedules.values());
  }
  
  enableSchedule(scheduleId: string): void {
    const schedule = this.schedules.get(scheduleId);
    if (schedule) {
      schedule.enabled = true;
    }
  }
  
  disableSchedule(scheduleId: string): void {
    const schedule = this.schedules.get(scheduleId);
    if (schedule) {
      schedule.enabled = false;
    }
  }
  
  getDueSchedules(): AgentSchedule[] {
    const now = new Date();
    return Array.from(this.schedules.values())
      .filter(s => s.enabled && s.nextRun <= now);
  }
  
  // -------------------------------------------------------------------------
  // COLLECTED ITEMS
  // -------------------------------------------------------------------------
  
  getCollectedItems(filters?: {
    targetId?: string;
    taskId?: string;
    status?: CollectedItem['status'];
    hasMarkers?: boolean;
    minConfidence?: number;
  }): CollectedItem[] {
    let items = Array.from(this.collectedItems.values());
    
    if (filters) {
      if (filters.targetId) {
        items = items.filter(i => i.targetId === filters.targetId);
      }
      if (filters.taskId) {
        items = items.filter(i => i.taskId === filters.taskId);
      }
      if (filters.status) {
        items = items.filter(i => i.status === filters.status);
      }
      if (filters.hasMarkers !== undefined) {
        items = items.filter(i => i.hasHassaniaMarkers === filters.hasMarkers);
      }
      if (filters.minConfidence !== undefined) {
        const minConf = filters.minConfidence;
        items = items.filter(i => i.dialectConfidence >= minConf);
      }
    }
    
    return items.sort((a, b) => b.collectedAt.getTime() - a.collectedAt.getTime());
  }
  
  validateItem(itemId: string): void {
    const item = this.collectedItems.get(itemId);
    if (item) {
      item.status = 'validated';
    }
  }
  
  rejectItem(itemId: string): void {
    const item = this.collectedItems.get(itemId);
    if (item) {
      item.status = 'rejected';
    }
  }
  
  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------
  
  getStats(): {
    totalTargets: number;
    enabledTargets: number;
    totalTasks: number;
    completedTasks: number;
    totalItems: number;
    validItems: number;
    pendingItems: number;
    rejectedItems: number;
    averageConfidence: number;
    topMarkers: Array<{ marker: string; count: number }>;
  } {
    const items = Array.from(this.collectedItems.values());
    const tasks = Array.from(this.tasks.values());
    const targets = Array.from(this.targets.values());
    
    const validItems = items.filter(i => i.status === 'validated').length;
    const pendingItems = items.filter(i => i.status === 'pending').length;
    const rejectedItems = items.filter(i => i.status === 'rejected').length;
    
    const totalConfidence = items.reduce((sum, i) => sum + i.dialectConfidence, 0);
    
    // Count markers
    const markerCounts = new Map<string, number>();
    items.forEach(item => {
      item.detectedMarkers.forEach(marker => {
        const count = markerCounts.get(marker) || 0;
        markerCounts.set(marker, count + 1);
      });
    });
    
    const topMarkers = Array.from(markerCounts.entries())
      .map(([marker, count]) => ({ marker, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    return {
      totalTargets: targets.length,
      enabledTargets: targets.filter(t => t.enabled).length,
      totalTasks: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'idle' && t.completedAt).length,
      totalItems: items.length,
      validItems,
      pendingItems,
      rejectedItems,
      averageConfidence: items.length > 0 ? totalConfidence / items.length : 0,
      topMarkers,
    };
  }
}

// Export singleton instance
export const dialectBrowserAgentService = new DialectBrowserAgentService();

// Export types
export type { DialectBrowserAgentService };
