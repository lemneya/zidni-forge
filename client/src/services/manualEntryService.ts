/**
 * Manual Entry Service
 * Direct input system for Hassania and Arabic dialect data
 */

// ============================================================================
// TYPES
// ============================================================================

export type EntryCategory = 
  | 'conversation'
  | 'poetry'
  | 'proverb'
  | 'news'
  | 'story'
  | 'song_lyrics'
  | 'religious'
  | 'technical'
  | 'casual'
  | 'formal'
  | 'other';

export type ConfidenceLevel = 'native' | 'fluent' | 'intermediate' | 'learning';

export interface ManualEntry {
  id: string;
  projectId: string;
  dialectId: string;
  text: string;
  translation?: string;
  transliteration?: string;
  category: EntryCategory;
  tags: string[];
  confidenceLevel: ConfidenceLevel;
  isNativeSpeaker: boolean;
  notes?: string;
  createdAt: Date;
  createdBy: string;
  status: 'pending' | 'validated' | 'rejected';
  validatedBy?: string;
  validatedAt?: Date;
}

export interface BulkEntryResult {
  total: number;
  successful: number;
  failed: number;
  entries: ManualEntry[];
  errors: Array<{ line: number; text: string; error: string }>;
}

export interface EntryTemplate {
  id: string;
  name: string;
  nameArabic: string;
  description: string;
  category: EntryCategory;
  prompts: string[];
  examples: Array<{
    hassania: string;
    english: string;
  }>;
}

export interface EntryStats {
  totalEntries: number;
  byCategory: Record<EntryCategory, number>;
  byConfidence: Record<ConfidenceLevel, number>;
  pendingValidation: number;
  validated: number;
  rejected: number;
  uniqueContributors: number;
}

// ============================================================================
// ENTRY CATEGORIES
// ============================================================================

export const ENTRY_CATEGORIES: Array<{
  id: EntryCategory;
  name: string;
  nameArabic: string;
  icon: string;
  description: string;
}> = [
  {
    id: 'conversation',
    name: 'Conversation',
    nameArabic: 'محادثة',
    icon: '💬',
    description: 'Daily conversations, greetings, questions',
  },
  {
    id: 'poetry',
    name: 'Poetry',
    nameArabic: 'شعر',
    icon: '📜',
    description: 'Traditional and modern Hassania poetry',
  },
  {
    id: 'proverb',
    name: 'Proverb',
    nameArabic: 'مثل',
    icon: '💡',
    description: 'Proverbs, sayings, and wisdom',
  },
  {
    id: 'news',
    name: 'News',
    nameArabic: 'أخبار',
    icon: '📰',
    description: 'News-style text and commentary',
  },
  {
    id: 'story',
    name: 'Story',
    nameArabic: 'قصة',
    icon: '📖',
    description: 'Narratives, folktales, anecdotes',
  },
  {
    id: 'song_lyrics',
    name: 'Song Lyrics',
    nameArabic: 'كلمات أغاني',
    icon: '🎵',
    description: 'Azawan and other Hassania music lyrics',
  },
  {
    id: 'religious',
    name: 'Religious',
    nameArabic: 'ديني',
    icon: '🕌',
    description: 'Religious expressions and texts',
  },
  {
    id: 'technical',
    name: 'Technical',
    nameArabic: 'تقني',
    icon: '⚙️',
    description: 'Technical terms, instructions',
  },
  {
    id: 'casual',
    name: 'Casual',
    nameArabic: 'عامي',
    icon: '😊',
    description: 'Informal, slang, youth language',
  },
  {
    id: 'formal',
    name: 'Formal',
    nameArabic: 'رسمي',
    icon: '👔',
    description: 'Formal speech, official language',
  },
  {
    id: 'other',
    name: 'Other',
    nameArabic: 'أخرى',
    icon: '📝',
    description: 'Other types of content',
  },
];

// ============================================================================
// ENTRY TEMPLATES (Prompts for native speakers)
// ============================================================================

export const ENTRY_TEMPLATES: EntryTemplate[] = [
  {
    id: 'greetings',
    name: 'Greetings & Responses',
    nameArabic: 'التحيات والردود',
    description: 'Common greetings and how to respond',
    category: 'conversation',
    prompts: [
      'How do you greet someone in the morning?',
      'How do you ask "How are you?"',
      'How do you respond to "How are you?"',
      'How do you say goodbye?',
    ],
    examples: [
      { hassania: 'لاباس عليك؟', english: 'How are you? (lit. No harm on you?)' },
      { hassania: 'لاباس الحمد لله', english: 'Fine, thank God' },
      { hassania: 'كيفاش راك؟', english: 'How are you?' },
    ],
  },
  {
    id: 'questions',
    name: 'Common Questions',
    nameArabic: 'أسئلة شائعة',
    description: 'Everyday questions using Hassania interrogatives',
    category: 'conversation',
    prompts: [
      'How do you ask "What is this?"',
      'How do you ask "Where are you going?"',
      'How do you ask "When will you come?"',
      'How do you ask "Why did you do that?"',
    ],
    examples: [
      { hassania: 'اشنهو هذا؟', english: 'What is this?' },
      { hassania: 'فين ماشي؟', english: 'Where are you going?' },
      { hassania: 'وقتاش تجي؟', english: 'When will you come?' },
    ],
  },
  {
    id: 'expressions',
    name: 'Common Expressions',
    nameArabic: 'تعبيرات شائعة',
    description: 'Frequently used expressions and phrases',
    category: 'conversation',
    prompts: [
      'How do you express agreement?',
      'How do you express disagreement politely?',
      'How do you express surprise?',
      'How do you express gratitude?',
    ],
    examples: [
      { hassania: 'واه صحيح', english: 'Yes, that\'s right' },
      { hassania: 'ما نعرفش', english: 'I don\'t know' },
      { hassania: 'الله يبارك فيك', english: 'May God bless you' },
    ],
  },
  {
    id: 'time_place',
    name: 'Time & Place',
    nameArabic: 'الوقت والمكان',
    description: 'Expressions about time and location',
    category: 'conversation',
    prompts: [
      'How do you say "now"?',
      'How do you say "tomorrow"?',
      'How do you say "here"?',
      'How do you give directions?',
    ],
    examples: [
      { hassania: 'ذرك', english: 'Now' },
      { hassania: 'غدوة', english: 'Tomorrow' },
      { hassania: 'هنا', english: 'Here' },
    ],
  },
  {
    id: 'proverbs',
    name: 'Proverbs & Wisdom',
    nameArabic: 'أمثال وحكم',
    description: 'Traditional Hassania proverbs',
    category: 'proverb',
    prompts: [
      'Share a proverb about patience',
      'Share a proverb about friendship',
      'Share a proverb about hard work',
      'Share a proverb about family',
    ],
    examples: [
      { hassania: 'الصبر مفتاح الفرج', english: 'Patience is the key to relief' },
      { hassania: 'اللي ما عندو صاحب ما عندو شي', english: 'He who has no friend has nothing' },
    ],
  },
  {
    id: 'azawan',
    name: 'Azawan (Music)',
    nameArabic: 'أزوان',
    description: 'Traditional Hassania music and song lyrics',
    category: 'song_lyrics',
    prompts: [
      'Share lyrics from a traditional Azawan song',
      'Share a verse about love',
      'Share a verse about the desert',
      'Share a verse about Mauritania',
    ],
    examples: [
      { hassania: 'يا بلادي يا موريتانيا', english: 'O my country, O Mauritania' },
    ],
  },
];

// ============================================================================
// DIALECT MARKERS FOR VALIDATION
// ============================================================================

export const HASSANIA_MARKERS = {
  interrogatives: ['اشنهو', 'وشنهو', 'فين', 'كيفاش', 'وقتاش', 'علاش', 'شكون'],
  temporal: ['ذرك', 'غدوة', 'البارح', 'دابا'],
  verbs: ['نبغي', 'نمشي', 'نجي', 'نعرف', 'نقدر'],
  negation: ['ما', 'ش'], // ما...ش pattern
  particles: ['راه', 'راك', 'راني', 'واه', 'لا'],
  greetings: ['لاباس', 'الحمد لله', 'السلام عليكم'],
};

// ============================================================================
// MANUAL ENTRY SERVICE
// ============================================================================

class ManualEntryService {
  private entries: Map<string, ManualEntry> = new Map();
  
  // -------------------------------------------------------------------------
  // SINGLE ENTRY
  // -------------------------------------------------------------------------
  
  createEntry(
    projectId: string,
    dialectId: string,
    text: string,
    options: {
      translation?: string;
      transliteration?: string;
      category: EntryCategory;
      tags?: string[];
      confidenceLevel: ConfidenceLevel;
      isNativeSpeaker: boolean;
      notes?: string;
      createdBy: string;
    }
  ): ManualEntry {
    const entry: ManualEntry = {
      id: `entry_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      dialectId,
      text: text.trim(),
      translation: options.translation?.trim(),
      transliteration: options.transliteration?.trim(),
      category: options.category,
      tags: options.tags || [],
      confidenceLevel: options.confidenceLevel,
      isNativeSpeaker: options.isNativeSpeaker,
      notes: options.notes?.trim(),
      createdAt: new Date(),
      createdBy: options.createdBy,
      status: options.isNativeSpeaker ? 'validated' : 'pending',
      validatedBy: options.isNativeSpeaker ? options.createdBy : undefined,
      validatedAt: options.isNativeSpeaker ? new Date() : undefined,
    };
    
    this.entries.set(entry.id, entry);
    return entry;
  }
  
  // -------------------------------------------------------------------------
  // BULK ENTRY
  // -------------------------------------------------------------------------
  
  processBulkEntry(
    projectId: string,
    dialectId: string,
    bulkText: string,
    options: {
      category: EntryCategory;
      confidenceLevel: ConfidenceLevel;
      isNativeSpeaker: boolean;
      createdBy: string;
      separator?: string;
    }
  ): BulkEntryResult {
    const separator = options.separator || '\n';
    const lines = bulkText.split(separator).filter(line => line.trim().length > 0);
    
    const result: BulkEntryResult = {
      total: lines.length,
      successful: 0,
      failed: 0,
      entries: [],
      errors: [],
    };
    
    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      
      // Validate line
      if (trimmedLine.length < 3) {
        result.failed++;
        result.errors.push({
          line: index + 1,
          text: trimmedLine,
          error: 'Text too short (minimum 3 characters)',
        });
        return;
      }
      
      if (trimmedLine.length > 1000) {
        result.failed++;
        result.errors.push({
          line: index + 1,
          text: trimmedLine.substring(0, 50) + '...',
          error: 'Text too long (maximum 1000 characters)',
        });
        return;
      }
      
      // Check for Arabic script
      const hasArabic = /[\u0600-\u06FF]/.test(trimmedLine);
      if (!hasArabic) {
        result.failed++;
        result.errors.push({
          line: index + 1,
          text: trimmedLine,
          error: 'No Arabic script detected',
        });
        return;
      }
      
      try {
        const entry = this.createEntry(projectId, dialectId, trimmedLine, {
          category: options.category,
          confidenceLevel: options.confidenceLevel,
          isNativeSpeaker: options.isNativeSpeaker,
          createdBy: options.createdBy,
        });
        
        result.successful++;
        result.entries.push(entry);
      } catch (error) {
        result.failed++;
        result.errors.push({
          line: index + 1,
          text: trimmedLine,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    });
    
    return result;
  }
  
  // -------------------------------------------------------------------------
  // DIALECT MARKER DETECTION
  // -------------------------------------------------------------------------
  
  detectHassaniaMarkers(text: string): {
    markers: string[];
    confidence: number;
    isLikelyHassania: boolean;
  } {
    const foundMarkers: string[] = [];
    
    // Check all marker categories
    Object.entries(HASSANIA_MARKERS).forEach(([, markers]) => {
      markers.forEach(marker => {
        if (text.includes(marker)) {
          foundMarkers.push(marker);
        }
      });
    });
    
    // Check for negation pattern ما...ش
    const hasNegationPattern = /ما\s*\S+\s*ش/.test(text);
    if (hasNegationPattern) {
      foundMarkers.push('ما...ش');
    }
    
    // Calculate confidence based on markers found
    const markerCount = foundMarkers.length;
    let confidence = 0;
    
    if (markerCount >= 3) {
      confidence = 0.95;
    } else if (markerCount === 2) {
      confidence = 0.85;
    } else if (markerCount === 1) {
      confidence = 0.70;
    } else {
      confidence = 0.50; // Could still be Hassania without markers
    }
    
    return {
      markers: Array.from(new Set(foundMarkers)), // Remove duplicates
      confidence,
      isLikelyHassania: confidence >= 0.70,
    };
  }
  
  highlightMarkers(text: string): Array<{ text: string; isMarker: boolean }> {
    const allMarkers = Object.values(HASSANIA_MARKERS).flat();
    const result: Array<{ text: string; isMarker: boolean }> = [];
    
    let remaining = text;
    
    while (remaining.length > 0) {
      let foundMarker = false;
      
      for (const marker of allMarkers) {
        if (remaining.startsWith(marker)) {
          result.push({ text: marker, isMarker: true });
          remaining = remaining.slice(marker.length);
          foundMarker = true;
          break;
        }
      }
      
      if (!foundMarker) {
        // Find next marker position
        let nextMarkerPos = remaining.length;
        for (const marker of allMarkers) {
          const pos = remaining.indexOf(marker);
          if (pos > 0 && pos < nextMarkerPos) {
            nextMarkerPos = pos;
          }
        }
        
        result.push({ text: remaining.slice(0, nextMarkerPos), isMarker: false });
        remaining = remaining.slice(nextMarkerPos);
      }
    }
    
    return result;
  }
  
  // -------------------------------------------------------------------------
  // ENTRY MANAGEMENT
  // -------------------------------------------------------------------------
  
  getEntry(entryId: string): ManualEntry | undefined {
    return this.entries.get(entryId);
  }
  
  getEntriesByProject(projectId: string): ManualEntry[] {
    return Array.from(this.entries.values())
      .filter(e => e.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  
  getEntriesByCategory(projectId: string, category: EntryCategory): ManualEntry[] {
    return this.getEntriesByProject(projectId).filter(e => e.category === category);
  }
  
  getPendingEntries(projectId: string): ManualEntry[] {
    return this.getEntriesByProject(projectId).filter(e => e.status === 'pending');
  }
  
  updateEntry(entryId: string, updates: Partial<ManualEntry>): ManualEntry | undefined {
    const entry = this.entries.get(entryId);
    if (!entry) return undefined;
    
    const updated = { ...entry, ...updates };
    this.entries.set(entryId, updated);
    return updated;
  }
  
  validateEntry(entryId: string, validatedBy: string, approved: boolean): ManualEntry | undefined {
    const entry = this.entries.get(entryId);
    if (!entry) return undefined;
    
    entry.status = approved ? 'validated' : 'rejected';
    entry.validatedBy = validatedBy;
    entry.validatedAt = new Date();
    
    return entry;
  }
  
  deleteEntry(entryId: string): boolean {
    return this.entries.delete(entryId);
  }
  
  // -------------------------------------------------------------------------
  // TEMPLATES & PROMPTS
  // -------------------------------------------------------------------------
  
  getTemplates(): EntryTemplate[] {
    return ENTRY_TEMPLATES;
  }
  
  getTemplate(templateId: string): EntryTemplate | undefined {
    return ENTRY_TEMPLATES.find(t => t.id === templateId);
  }
  
  getCategories(): typeof ENTRY_CATEGORIES {
    return ENTRY_CATEGORIES;
  }
  
  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------
  
  getStats(projectId: string): EntryStats {
    const entries = this.getEntriesByProject(projectId);
    
    const stats: EntryStats = {
      totalEntries: entries.length,
      byCategory: {} as Record<EntryCategory, number>,
      byConfidence: {} as Record<ConfidenceLevel, number>,
      pendingValidation: 0,
      validated: 0,
      rejected: 0,
      uniqueContributors: 0,
    };
    
    const contributors = new Set<string>();
    
    entries.forEach(entry => {
      // By category
      stats.byCategory[entry.category] = (stats.byCategory[entry.category] || 0) + 1;
      
      // By confidence
      stats.byConfidence[entry.confidenceLevel] = (stats.byConfidence[entry.confidenceLevel] || 0) + 1;
      
      // By status
      if (entry.status === 'pending') stats.pendingValidation++;
      else if (entry.status === 'validated') stats.validated++;
      else if (entry.status === 'rejected') stats.rejected++;
      
      // Contributors
      contributors.add(entry.createdBy);
    });
    
    stats.uniqueContributors = Array.from(contributors).length;
    
    return stats;
  }
  
  // -------------------------------------------------------------------------
  // EXPORT
  // -------------------------------------------------------------------------
  
  exportToJSONL(projectId: string, validatedOnly: boolean = true): string {
    const entries = this.getEntriesByProject(projectId)
      .filter(e => !validatedOnly || e.status === 'validated');
    
    return entries.map(entry => {
      const jsonlEntry = {
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that responds in Hassania dialect (حسانية).',
          },
          {
            role: 'user',
            content: entry.translation || `Translate to Hassania: ${entry.text}`,
          },
          {
            role: 'assistant',
            content: entry.text,
          },
        ],
      };
      return JSON.stringify(jsonlEntry);
    }).join('\n');
  }
}

// Export singleton instance
export const manualEntryService = new ManualEntryService();

// Export types
export type { ManualEntryService };
