/**
 * Dialect Lab Service
 * Infrastructure for Arabic dialect fine-tuning with specialized agents
 */

// ============================================================================
// DIALECT DEFINITIONS
// ============================================================================

export type DialectGroup = 'maghrebi' | 'egyptian' | 'levantine' | 'gulf' | 'iraqi' | 'yemeni' | 'sudanese';

export interface DialectInfo {
  id: string;
  name: string;
  nameArabic: string;
  group: DialectGroup;
  isoCode: string;
  speakers: number; // in millions
  countries: string[];
  characteristics: string[];
  linguisticMarkers: LinguisticMarker[];
  dataAvailability: 'high' | 'medium' | 'low' | 'very-low';
  priority: number; // 1-4, lower is higher priority
}

export interface LinguisticMarker {
  feature: string;
  hassaniaForm: string;
  arabicScript: string;
  examples: string[];
  weight: number; // importance for classification 0-1
}

// All 22 Arabic Dialects
export const ARABIC_DIALECTS: DialectInfo[] = [
  // Tier 1: Most Data Available
  {
    id: 'egyptian',
    name: 'Egyptian (Masri)',
    nameArabic: 'مصري',
    group: 'egyptian',
    isoCode: 'arz',
    speakers: 100,
    countries: ['Egypt'],
    characteristics: ['Most understood due to media', 'Distinct vocabulary', 'Unique negation patterns'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'إيه', arabicScript: 'إيه', examples: ['إيه ده؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'دلوقتي', arabicScript: 'دلوقتي', examples: ['دلوقتي كده'], weight: 0.95 },
      { feature: 'want', hassaniaForm: 'عايز', arabicScript: 'عايز', examples: ['أنا عايز'], weight: 0.9 },
      { feature: 'how', hassaniaForm: 'إزاي', arabicScript: 'إزاي', examples: ['إزاي كده؟'], weight: 0.95 },
    ],
    dataAvailability: 'high',
    priority: 1,
  },
  {
    id: 'lebanese',
    name: 'Lebanese',
    nameArabic: 'لبناني',
    group: 'levantine',
    isoCode: 'apc',
    speakers: 5,
    countries: ['Lebanon'],
    characteristics: ['French influence', 'Mediterranean vocabulary', 'Distinct intonation'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شو', arabicScript: 'شو', examples: ['شو هيدا؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'هلق', arabicScript: 'هلق', examples: ['هلق بدي'], weight: 0.95 },
      { feature: 'want', hassaniaForm: 'بدي', arabicScript: 'بدي', examples: ['بدي روح'], weight: 0.9 },
    ],
    dataAvailability: 'high',
    priority: 1,
  },
  {
    id: 'saudi',
    name: 'Saudi (Najdi/Hijazi)',
    nameArabic: 'سعودي',
    group: 'gulf',
    isoCode: 'ars',
    speakers: 35,
    countries: ['Saudi Arabia'],
    characteristics: ['Regional variations (Najdi, Hijazi)', 'Classical Arabic influence'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'وش / إيش', arabicScript: 'وش', examples: ['وش تبي؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'الحين', arabicScript: 'الحين', examples: ['الحين وين؟'], weight: 0.95 },
      { feature: 'want', hassaniaForm: 'أبي', arabicScript: 'أبي', examples: ['أبي أروح'], weight: 0.9 },
    ],
    dataAvailability: 'high',
    priority: 1,
  },
  
  // Tier 2: Moderate Data
  {
    id: 'moroccan',
    name: 'Moroccan (Darija)',
    nameArabic: 'دارجة مغربية',
    group: 'maghrebi',
    isoCode: 'ary',
    speakers: 35,
    countries: ['Morocco'],
    characteristics: ['Heavy Berber influence', 'French loanwords', 'Unique phonology'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شنو / أشنو', arabicScript: 'شنو', examples: ['شنو هادا؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'دابا', arabicScript: 'دابا', examples: ['دابا غادي'], weight: 0.95 },
      { feature: 'want', hassaniaForm: 'بغيت', arabicScript: 'بغيت', examples: ['بغيت نمشي'], weight: 0.9 },
    ],
    dataAvailability: 'medium',
    priority: 2,
  },
  {
    id: 'iraqi',
    name: 'Iraqi (Mesopotamian)',
    nameArabic: 'عراقي',
    group: 'iraqi',
    isoCode: 'acm',
    speakers: 40,
    countries: ['Iraq'],
    characteristics: ['Blend of Gulf and Levantine', 'Unique vocabulary', 'Persian influence'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شنو / شنهو', arabicScript: 'شنو', examples: ['شنو هذا؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'هسة', arabicScript: 'هسة', examples: ['هسة شنو؟'], weight: 0.95 },
      { feature: 'want', hassaniaForm: 'أريد', arabicScript: 'أريد', examples: ['أريد أروح'], weight: 0.85 },
    ],
    dataAvailability: 'medium',
    priority: 2,
  },
  {
    id: 'algerian',
    name: 'Algerian',
    nameArabic: 'جزائري',
    group: 'maghrebi',
    isoCode: 'arq',
    speakers: 45,
    countries: ['Algeria'],
    characteristics: ['French influence', 'Berber substrate', 'Distinct from Moroccan'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'واش', arabicScript: 'واش', examples: ['واش راك؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'دروك', arabicScript: 'دروك', examples: ['دروك نروح'], weight: 0.95 },
    ],
    dataAvailability: 'medium',
    priority: 2,
  },
  
  // Tier 3: Limited Data
  {
    id: 'syrian',
    name: 'Syrian',
    nameArabic: 'سوري',
    group: 'levantine',
    isoCode: 'apc',
    speakers: 20,
    countries: ['Syria'],
    characteristics: ['Similar to Lebanese', 'Regional variations'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شو', arabicScript: 'شو', examples: ['شو هاد؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'هلق', arabicScript: 'هلق', examples: ['هلق بدي'], weight: 0.95 },
    ],
    dataAvailability: 'medium',
    priority: 3,
  },
  {
    id: 'tunisian',
    name: 'Tunisian',
    nameArabic: 'تونسي',
    group: 'maghrebi',
    isoCode: 'aeb',
    speakers: 12,
    countries: ['Tunisia'],
    characteristics: ['Italian/French influence', 'Distinct from other Maghrebi'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شنوة', arabicScript: 'شنوة', examples: ['شنوة هذا؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'توا', arabicScript: 'توا', examples: ['توا نمشي'], weight: 0.95 },
    ],
    dataAvailability: 'low',
    priority: 3,
  },
  {
    id: 'sudanese',
    name: 'Sudanese',
    nameArabic: 'سوداني',
    group: 'sudanese',
    isoCode: 'apd',
    speakers: 45,
    countries: ['Sudan'],
    characteristics: ['African language influence', 'Unique vocabulary'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شنو', arabicScript: 'شنو', examples: ['شنو دا؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'هسي', arabicScript: 'هسي', examples: ['هسي جاي'], weight: 0.95 },
    ],
    dataAvailability: 'low',
    priority: 3,
  },
  {
    id: 'yemeni',
    name: 'Yemeni',
    nameArabic: 'يمني',
    group: 'yemeni',
    isoCode: 'ayh',
    speakers: 30,
    countries: ['Yemen'],
    characteristics: ['Archaic features', 'South Arabian substrate'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'ايش', arabicScript: 'ايش', examples: ['ايش هذا؟'], weight: 0.9 },
    ],
    dataAvailability: 'low',
    priority: 3,
  },
  
  // Tier 4: Very Limited Data (Including Hassania)
  {
    id: 'hassania',
    name: 'Hassania',
    nameArabic: 'حسانية',
    group: 'maghrebi',
    isoCode: 'mey',
    speakers: 4,
    countries: ['Mauritania', 'Western Sahara', 'Southern Morocco', 'Mali', 'Senegal'],
    characteristics: [
      'Bedouin Arabic preservation',
      'Berber (Zenaga) substrate',
      'French loanwords',
      'Unique phonology',
      'Poetic tradition',
    ],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'اشنهو', arabicScript: 'اشنهو', examples: ['اشنهو هذا؟', 'وشنهو تبغي؟'], weight: 0.95 },
      { feature: 'now', hassaniaForm: 'ذرك', arabicScript: 'ذرك', examples: ['ذرك نمشي', 'ذرك جيت'], weight: 0.95 },
      { feature: 'want', hassaniaForm: 'نبغي', arabicScript: 'نبغي', examples: ['نبغي نروح', 'نبغي ناكل'], weight: 0.9 },
      { feature: 'how', hassaniaForm: 'كيفاش', arabicScript: 'كيفاش', examples: ['كيفاش راك؟'], weight: 0.85 },
      { feature: 'negation', hassaniaForm: 'ما...ش', arabicScript: 'ما...ش', examples: ['ما نعرفش', 'ما جاش'], weight: 0.9 },
      { feature: 'where', hassaniaForm: 'فين', arabicScript: 'فين', examples: ['فين مشيت؟'], weight: 0.85 },
      { feature: 'music', hassaniaForm: 'أزوان', arabicScript: 'أزوان', examples: ['أزوان موريتاني'], weight: 1.0 },
      { feature: 'tent', hassaniaForm: 'خيمة', arabicScript: 'خيمة', examples: ['خيمة كبيرة'], weight: 0.8 },
    ],
    dataAvailability: 'very-low',
    priority: 4,
  },
  {
    id: 'libyan',
    name: 'Libyan',
    nameArabic: 'ليبي',
    group: 'maghrebi',
    isoCode: 'ayl',
    speakers: 7,
    countries: ['Libya'],
    characteristics: ['Mix of Maghrebi and Egyptian influence'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شن', arabicScript: 'شن', examples: ['شن هذا؟'], weight: 0.9 },
    ],
    dataAvailability: 'very-low',
    priority: 4,
  },
  {
    id: 'emirati',
    name: 'Emirati',
    nameArabic: 'إماراتي',
    group: 'gulf',
    isoCode: 'afb',
    speakers: 1,
    countries: ['UAE'],
    characteristics: ['Similar to other Gulf dialects', 'Indian/Persian influence'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شو', arabicScript: 'شو', examples: ['شو هذا؟'], weight: 0.9 },
      { feature: 'now', hassaniaForm: 'الحين', arabicScript: 'الحين', examples: ['الحين وين؟'], weight: 0.95 },
    ],
    dataAvailability: 'low',
    priority: 4,
  },
  {
    id: 'kuwaiti',
    name: 'Kuwaiti',
    nameArabic: 'كويتي',
    group: 'gulf',
    isoCode: 'afb',
    speakers: 2,
    countries: ['Kuwait'],
    characteristics: ['Gulf dialect', 'Persian influence'],
    linguisticMarkers: [],
    dataAvailability: 'low',
    priority: 4,
  },
  {
    id: 'qatari',
    name: 'Qatari',
    nameArabic: 'قطري',
    group: 'gulf',
    isoCode: 'afb',
    speakers: 0.3,
    countries: ['Qatar'],
    characteristics: ['Gulf dialect'],
    linguisticMarkers: [],
    dataAvailability: 'low',
    priority: 4,
  },
  {
    id: 'bahraini',
    name: 'Bahraini',
    nameArabic: 'بحريني',
    group: 'gulf',
    isoCode: 'afb',
    speakers: 0.5,
    countries: ['Bahrain'],
    characteristics: ['Gulf dialect', 'Persian influence'],
    linguisticMarkers: [],
    dataAvailability: 'low',
    priority: 4,
  },
  {
    id: 'omani',
    name: 'Omani',
    nameArabic: 'عماني',
    group: 'gulf',
    isoCode: 'acx',
    speakers: 3,
    countries: ['Oman'],
    characteristics: ['Distinct from other Gulf', 'Swahili influence in coastal areas'],
    linguisticMarkers: [],
    dataAvailability: 'very-low',
    priority: 4,
  },
  {
    id: 'jordanian',
    name: 'Jordanian',
    nameArabic: 'أردني',
    group: 'levantine',
    isoCode: 'ajp',
    speakers: 7,
    countries: ['Jordan'],
    characteristics: ['Levantine dialect', 'Bedouin influence in south'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شو', arabicScript: 'شو', examples: ['شو هاد؟'], weight: 0.9 },
    ],
    dataAvailability: 'medium',
    priority: 3,
  },
  {
    id: 'palestinian',
    name: 'Palestinian',
    nameArabic: 'فلسطيني',
    group: 'levantine',
    isoCode: 'ajp',
    speakers: 5,
    countries: ['Palestine', 'Israel', 'Jordan'],
    characteristics: ['Levantine dialect', 'Regional variations'],
    linguisticMarkers: [
      { feature: 'what', hassaniaForm: 'شو', arabicScript: 'شو', examples: ['شو هاد؟'], weight: 0.9 },
    ],
    dataAvailability: 'medium',
    priority: 3,
  },
  {
    id: 'mauritanian',
    name: 'Mauritanian Arabic',
    nameArabic: 'عربي موريتاني',
    group: 'maghrebi',
    isoCode: 'mey',
    speakers: 4,
    countries: ['Mauritania'],
    characteristics: ['Same as Hassania - formal name'],
    linguisticMarkers: [],
    dataAvailability: 'very-low',
    priority: 4,
  },
  {
    id: 'chadian',
    name: 'Chadian Arabic',
    nameArabic: 'عربي تشادي',
    group: 'sudanese',
    isoCode: 'shu',
    speakers: 2,
    countries: ['Chad'],
    characteristics: ['Sudanese influence', 'African language substrate'],
    linguisticMarkers: [],
    dataAvailability: 'very-low',
    priority: 4,
  },
];

// ============================================================================
// PROJECT TYPES
// ============================================================================

export type ProjectStatus = 'setup' | 'collecting' | 'generating' | 'validating' | 'training' | 'complete' | 'paused';

export interface DialectProject {
  id: string;
  dialectId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
  
  // Progress tracking
  stats: ProjectStats;
  
  // Configuration
  config: ProjectConfig;
  
  // Models
  models: TrainedModel[];
}

export interface ProjectStats {
  rawDataCount: number;
  syntheticDataCount: number;
  validatedDataCount: number;
  rejectedDataCount: number;
  correctedDataCount: number;
  
  // Quality metrics
  averageConfidence: number;
  nativeSpeakerValidationRate: number;
  
  // Training
  totalTrainingExamples: number;
  currentModelVersion: number;
}

export interface ProjectConfig {
  // Data collection
  enabledSources: DataSource[];
  minSentenceLength: number;
  maxSentenceLength: number;
  filterMSA: boolean; // Filter out Modern Standard Arabic
  filterCodeSwitching: boolean; // Filter out mixed language
  
  // Synthetic generation
  syntheticMultiplier: number; // How many variations per real example
  preserveMarkers: string[]; // Dialect markers to preserve
  
  // Validation
  requireNativeSpeaker: boolean;
  minConfidenceThreshold: number;
  
  // Fine-tuning
  baseModel: string;
  trainingEpochs: number;
}

// ============================================================================
// DATA TYPES
// ============================================================================

export type DataSource = 
  | 'twitter'
  | 'facebook'
  | 'youtube'
  | 'news_comments'
  | 'radio_transcripts'
  | 'poetry'
  | 'literature'
  | 'voice_messages'
  | 'podcasts'
  | 'manual_entry';

export type DataStatus = 'raw' | 'cleaned' | 'classified' | 'synthetic' | 'pending_validation' | 'validated' | 'rejected' | 'corrected';

export interface DialectDataItem {
  id: string;
  projectId: string;
  
  // Content
  text: string;
  textArabic: string;
  audioUrl?: string;
  
  // Metadata
  source: DataSource;
  sourceUrl?: string;
  status: DataStatus;
  
  // Classification
  dialectConfidence: number;
  detectedMarkers: string[];
  
  // Validation
  validatedBy?: string;
  validatedAt?: Date;
  validationNotes?: string;
  correctedText?: string;
  
  // Synthetic generation
  isGenerated: boolean;
  parentId?: string; // Original item this was generated from
  generationPrompt?: string;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface InstructionPair {
  id: string;
  projectId: string;
  
  // The pair
  instruction: string;
  instructionArabic: string;
  response: string;
  responseArabic: string;
  
  // Context
  context?: string;
  category: 'conversation' | 'translation' | 'question_answer' | 'task' | 'creative';
  
  // Quality
  status: DataStatus;
  confidence: number;
  
  createdAt: Date;
}

// ============================================================================
// TRAINING TYPES
// ============================================================================

export type TrainingStatus = 'queued' | 'preparing' | 'training' | 'validating' | 'complete' | 'failed' | 'cancelled';

export interface TrainingJob {
  id: string;
  projectId: string;
  
  // Configuration
  baseModel: string;
  trainingFile: string;
  validationFile?: string;
  hyperparameters: {
    epochs: number;
    batchSize: number;
    learningRateMultiplier: number;
  };
  
  // Status
  status: TrainingStatus;
  progress: number; // 0-100
  currentStep?: string;
  
  // Results
  trainedModelId?: string;
  trainingLoss?: number;
  validationLoss?: number;
  
  // Timing
  startedAt?: Date;
  completedAt?: Date;
  estimatedTimeRemaining?: number; // seconds
  
  // Cost
  estimatedCost: number;
  actualCost?: number;
  
  createdAt: Date;
}

export interface TrainedModel {
  id: string;
  projectId: string;
  
  // Model info
  name: string;
  version: number;
  baseModel: string;
  openaiModelId?: string;
  
  // Training info
  trainingJobId: string;
  trainingExamples: number;
  
  // Performance
  benchmarkScore?: number;
  nativeSpeakerRating?: number;
  
  // Usage
  isActive: boolean;
  totalGenerations: number;
  
  createdAt: Date;
}

// ============================================================================
// DIALECT LAB SERVICE
// ============================================================================

class DialectLabService {
  private projects: Map<string, DialectProject> = new Map();
  private dataItems: Map<string, DialectDataItem[]> = new Map();
  private trainingJobs: Map<string, TrainingJob[]> = new Map();
  
  // -------------------------------------------------------------------------
  // DIALECT INFORMATION
  // -------------------------------------------------------------------------
  
  getAllDialects(): DialectInfo[] {
    return ARABIC_DIALECTS;
  }
  
  getDialectById(id: string): DialectInfo | undefined {
    return ARABIC_DIALECTS.find(d => d.id === id);
  }
  
  getDialectsByGroup(group: DialectGroup): DialectInfo[] {
    return ARABIC_DIALECTS.filter(d => d.group === group);
  }
  
  getDialectsByPriority(priority: number): DialectInfo[] {
    return ARABIC_DIALECTS.filter(d => d.priority === priority);
  }
  
  getDialectsByDataAvailability(availability: DialectInfo['dataAvailability']): DialectInfo[] {
    return ARABIC_DIALECTS.filter(d => d.dataAvailability === availability);
  }
  
  // -------------------------------------------------------------------------
  // PROJECT MANAGEMENT
  // -------------------------------------------------------------------------
  
  createProject(dialectId: string, name: string, description: string): DialectProject {
    const dialect = this.getDialectById(dialectId);
    if (!dialect) {
      throw new Error(`Unknown dialect: ${dialectId}`);
    }
    
    const project: DialectProject = {
      id: `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      dialectId,
      name,
      description,
      status: 'setup',
      createdAt: new Date(),
      updatedAt: new Date(),
      stats: {
        rawDataCount: 0,
        syntheticDataCount: 0,
        validatedDataCount: 0,
        rejectedDataCount: 0,
        correctedDataCount: 0,
        averageConfidence: 0,
        nativeSpeakerValidationRate: 0,
        totalTrainingExamples: 0,
        currentModelVersion: 0,
      },
      config: this.getDefaultConfig(dialect),
      models: [],
    };
    
    this.projects.set(project.id, project);
    this.dataItems.set(project.id, []);
    this.trainingJobs.set(project.id, []);
    
    return project;
  }
  
  private getDefaultConfig(dialect: DialectInfo): ProjectConfig {
    return {
      enabledSources: ['twitter', 'youtube', 'news_comments', 'poetry'],
      minSentenceLength: 5,
      maxSentenceLength: 500,
      filterMSA: true,
      filterCodeSwitching: true,
      syntheticMultiplier: 5,
      preserveMarkers: dialect.linguisticMarkers.map(m => m.feature),
      requireNativeSpeaker: true,
      minConfidenceThreshold: 0.7,
      baseModel: 'gpt-4o-mini',
      trainingEpochs: 3,
    };
  }
  
  getProject(projectId: string): DialectProject | undefined {
    return this.projects.get(projectId);
  }
  
  getAllProjects(): DialectProject[] {
    return Array.from(this.projects.values());
  }
  
  updateProjectStatus(projectId: string, status: ProjectStatus): void {
    const project = this.projects.get(projectId);
    if (project) {
      project.status = status;
      project.updatedAt = new Date();
    }
  }
  
  updateProjectConfig(projectId: string, config: Partial<ProjectConfig>): void {
    const project = this.projects.get(projectId);
    if (project) {
      project.config = { ...project.config, ...config };
      project.updatedAt = new Date();
    }
  }
  
  // -------------------------------------------------------------------------
  // DATA MANAGEMENT
  // -------------------------------------------------------------------------
  
  addDataItem(projectId: string, item: Omit<DialectDataItem, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>): DialectDataItem {
    const items = this.dataItems.get(projectId);
    if (!items) {
      throw new Error(`Project not found: ${projectId}`);
    }
    
    const newItem: DialectDataItem = {
      ...item,
      id: `data_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    items.push(newItem);
    this.updateProjectStats(projectId);
    
    return newItem;
  }
  
  getDataItems(projectId: string, filters?: {
    status?: DataStatus;
    source?: DataSource;
    isGenerated?: boolean;
    minConfidence?: number;
  }): DialectDataItem[] {
    const items = this.dataItems.get(projectId) || [];
    
    if (!filters) return items;
    
    return items.filter(item => {
      if (filters.status && item.status !== filters.status) return false;
      if (filters.source && item.source !== filters.source) return false;
      if (filters.isGenerated !== undefined && item.isGenerated !== filters.isGenerated) return false;
      if (filters.minConfidence && item.dialectConfidence < filters.minConfidence) return false;
      return true;
    });
  }
  
  validateDataItem(itemId: string, projectId: string, validation: {
    approved: boolean;
    correctedText?: string;
    notes?: string;
    validatedBy: string;
  }): void {
    const items = this.dataItems.get(projectId);
    if (!items) return;
    
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    
    item.status = validation.approved 
      ? (validation.correctedText ? 'corrected' : 'validated')
      : 'rejected';
    item.validatedBy = validation.validatedBy;
    item.validatedAt = new Date();
    item.validationNotes = validation.notes;
    item.correctedText = validation.correctedText;
    item.updatedAt = new Date();
    
    this.updateProjectStats(projectId);
  }
  
  private updateProjectStats(projectId: string): void {
    const project = this.projects.get(projectId);
    const items = this.dataItems.get(projectId);
    
    if (!project || !items) return;
    
    const rawItems = items.filter(i => !i.isGenerated);
    const syntheticItems = items.filter(i => i.isGenerated);
    const validatedItems = items.filter(i => i.status === 'validated' || i.status === 'corrected');
    const rejectedItems = items.filter(i => i.status === 'rejected');
    const correctedItems = items.filter(i => i.status === 'corrected');
    
    project.stats = {
      rawDataCount: rawItems.length,
      syntheticDataCount: syntheticItems.length,
      validatedDataCount: validatedItems.length,
      rejectedDataCount: rejectedItems.length,
      correctedDataCount: correctedItems.length,
      averageConfidence: items.length > 0
        ? items.reduce((sum, i) => sum + i.dialectConfidence, 0) / items.length
        : 0,
      nativeSpeakerValidationRate: items.length > 0
        ? (validatedItems.length + rejectedItems.length) / items.length
        : 0,
      totalTrainingExamples: validatedItems.length,
      currentModelVersion: project.models.length,
    };
    
    project.updatedAt = new Date();
  }
  
  // -------------------------------------------------------------------------
  // TRAINING MANAGEMENT
  // -------------------------------------------------------------------------
  
  createTrainingJob(projectId: string, config: {
    baseModel: string;
    epochs: number;
    batchSize?: number;
    learningRateMultiplier?: number;
  }): TrainingJob {
    const jobs = this.trainingJobs.get(projectId);
    if (!jobs) {
      throw new Error(`Project not found: ${projectId}`);
    }
    
    const validatedData = this.getDataItems(projectId, { status: 'validated' });
    const correctedData = this.getDataItems(projectId, { status: 'corrected' });
    const trainingData = [...validatedData, ...correctedData];
    
    if (trainingData.length < 10) {
      throw new Error('Need at least 10 validated examples to start training');
    }
    
    // Estimate cost (rough estimate based on OpenAI pricing)
    const estimatedTokens = trainingData.length * 100; // ~100 tokens per example
    const estimatedCost = (estimatedTokens / 1000) * 0.008 * config.epochs;
    
    const job: TrainingJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      baseModel: config.baseModel,
      trainingFile: `training_${projectId}.jsonl`,
      hyperparameters: {
        epochs: config.epochs,
        batchSize: config.batchSize || 4,
        learningRateMultiplier: config.learningRateMultiplier || 1.0,
      },
      status: 'queued',
      progress: 0,
      estimatedCost,
      createdAt: new Date(),
    };
    
    jobs.push(job);
    return job;
  }
  
  getTrainingJobs(projectId: string): TrainingJob[] {
    return this.trainingJobs.get(projectId) || [];
  }
  
  updateTrainingJobStatus(jobId: string, projectId: string, update: Partial<TrainingJob>): void {
    const jobs = this.trainingJobs.get(projectId);
    if (!jobs) return;
    
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;
    
    Object.assign(job, update);
    
    // If training complete, create model
    if (update.status === 'complete' && update.trainedModelId) {
      const project = this.projects.get(projectId);
      if (project) {
        const model: TrainedModel = {
          id: `model_${Date.now()}`,
          projectId,
          name: `${project.name} v${project.models.length + 1}`,
          version: project.models.length + 1,
          baseModel: job.baseModel,
          openaiModelId: update.trainedModelId,
          trainingJobId: job.id,
          trainingExamples: this.getDataItems(projectId, { status: 'validated' }).length,
          isActive: true,
          totalGenerations: 0,
          createdAt: new Date(),
        };
        
        // Deactivate previous models
        project.models.forEach(m => m.isActive = false);
        project.models.push(model);
        
        this.updateProjectStats(projectId);
      }
    }
  }
  
  // -------------------------------------------------------------------------
  // DIALECT CLASSIFICATION
  // -------------------------------------------------------------------------
  
  classifyDialect(text: string): { dialectId: string; confidence: number; detectedMarkers: string[] }[] {
    const results: { dialectId: string; confidence: number; detectedMarkers: string[] }[] = [];
    
    for (const dialect of ARABIC_DIALECTS) {
      const detectedMarkers: string[] = [];
      let totalWeight = 0;
      let matchedWeight = 0;
      
      for (const marker of dialect.linguisticMarkers) {
        totalWeight += marker.weight;
        
        // Check if any example or the form appears in text
        const forms = [marker.arabicScript, marker.hassaniaForm, ...marker.examples];
        const found = forms.some(form => text.includes(form));
        
        if (found) {
          detectedMarkers.push(marker.feature);
          matchedWeight += marker.weight;
        }
      }
      
      if (totalWeight > 0 && matchedWeight > 0) {
        const confidence = matchedWeight / totalWeight;
        results.push({
          dialectId: dialect.id,
          confidence,
          detectedMarkers,
        });
      }
    }
    
    // Sort by confidence descending
    return results.sort((a, b) => b.confidence - a.confidence);
  }
  
  // -------------------------------------------------------------------------
  // EXPORT FOR FINE-TUNING
  // -------------------------------------------------------------------------
  
  exportToJSONL(projectId: string): string {
    const items = this.getDataItems(projectId, { status: 'validated' });
    const corrected = this.getDataItems(projectId, { status: 'corrected' });
    
    const allItems = [...items, ...corrected];
    const dialect = this.getDialectById(this.projects.get(projectId)?.dialectId || '');
    
    const jsonlLines = allItems.map(item => {
      const text = item.correctedText || item.text;
      
      return JSON.stringify({
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant that responds in ${dialect?.name || 'Arabic'} dialect (${dialect?.nameArabic || 'عربي'}). Preserve dialect markers and natural speech patterns.`,
          },
          {
            role: 'user',
            content: item.text,
          },
          {
            role: 'assistant',
            content: text,
          },
        ],
      });
    });
    
    return jsonlLines.join('\n');
  }
  
  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------
  
  getDialectCoverage(): { dialectId: string; name: string; coverage: number; projects: number }[] {
    const coverage: Map<string, { projects: number; totalData: number }> = new Map();
    
    const projectsArray = Array.from(this.projects.values());
    for (const project of projectsArray) {
      const current = coverage.get(project.dialectId) || { projects: 0, totalData: 0 };
      current.projects++;
      current.totalData += project.stats.validatedDataCount;
      coverage.set(project.dialectId, current);
    }
    
    return ARABIC_DIALECTS.map(dialect => {
      const data = coverage.get(dialect.id);
      return {
        dialectId: dialect.id,
        name: dialect.name,
        coverage: data ? Math.min(data.totalData / 10000, 1) : 0, // 10K = 100% coverage
        projects: data?.projects || 0,
      };
    });
  }
}

// Export singleton instance
export const dialectLabService = new DialectLabService();

// Export types for use in components
export type { DialectLabService };
