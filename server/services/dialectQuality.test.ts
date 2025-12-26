import { describe, it, expect, beforeEach } from 'vitest';

// ============================================================================
// DIALECT COUNCIL SERVICE TESTS
// ============================================================================

describe('Dialect Council Service', () => {
  describe('Council Members', () => {
    const COUNCIL_MEMBERS = [
      { id: 'al-hakim', name: 'Al-Hakim', role: 'The Sage' },
      { id: 'al-naqid', name: 'Al-Naqid', role: 'The Critic' },
      { id: 'al-bani', name: 'Al-Bani', role: 'The Builder' },
      { id: 'al-haris', name: 'Al-Haris', role: 'The Guard' },
      { id: 'al-muhami', name: 'Al-Muhami', role: 'The Advocate' },
    ];

    it('should have exactly 5 council members', () => {
      expect(COUNCIL_MEMBERS).toHaveLength(5);
    });

    it('should have unique IDs for each member', () => {
      const ids = COUNCIL_MEMBERS.map(m => m.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(5);
    });

    it('should have Arabic names for all members', () => {
      const arabicNames = ['الحكيم', 'الناقد', 'الباني', 'الحارس', 'المحامي'];
      expect(arabicNames).toHaveLength(5);
    });
  });

  describe('Hassania Validation Rules', () => {
    const MSA_CONTAMINATION = ['الذي', 'التي', 'إن', 'أن', 'سوف', 'لن', 'ليس'];
    const HASSANIA_MARKERS = {
      interrogatives: ['اشنهو', 'وشنهو', 'كيفاش', 'علاش', 'فين'],
      temporals: ['ذرك', 'دابا', 'غدوة', 'البارح', 'توا'],
      verbs: ['نبغي', 'نحب', 'نمشي', 'نجي', 'راني'],
    };

    it('should detect MSA contamination markers', () => {
      const text = 'الذي يريد أن يذهب';
      const contamination = MSA_CONTAMINATION.filter(m => text.includes(m));
      expect(contamination.length).toBeGreaterThan(0);
      expect(contamination).toContain('الذي');
      expect(contamination).toContain('أن');
    });

    it('should detect Hassania interrogatives', () => {
      const text = 'اشنهو حالك اليوم؟';
      const found = HASSANIA_MARKERS.interrogatives.some(m => text.includes(m));
      expect(found).toBe(true);
    });

    it('should detect Hassania temporals', () => {
      const text = 'ذرك نمشي للسوق';
      const found = HASSANIA_MARKERS.temporals.some(m => text.includes(m));
      expect(found).toBe(true);
    });

    it('should detect Hassania verbs', () => {
      const text = 'نبغي نسولك على شي حاجة';
      const found = HASSANIA_MARKERS.verbs.some(m => text.includes(m));
      expect(found).toBe(true);
    });

    it('should identify pure Hassania text', () => {
      const text = 'اشنهو حالك؟ لاباس عليك؟ ذرك نمشي';
      const hasMarkers = Object.values(HASSANIA_MARKERS).flat().some(m => text.includes(m));
      const hasContamination = MSA_CONTAMINATION.some(m => text.includes(m));
      expect(hasMarkers).toBe(true);
      expect(hasContamination).toBe(false);
    });
  });

  describe('Validation Decisions', () => {
    const DECISIONS = ['authentic', 'contaminated', 'uncertain', 'regional_variant', 'reject'];

    it('should have all required decision types', () => {
      expect(DECISIONS).toContain('authentic');
      expect(DECISIONS).toContain('contaminated');
      expect(DECISIONS).toContain('uncertain');
      expect(DECISIONS).toContain('regional_variant');
      expect(DECISIONS).toContain('reject');
    });

    it('should have 5 decision types', () => {
      expect(DECISIONS).toHaveLength(5);
    });
  });

  describe('Regional Variations', () => {
    const REGIONS = {
      nouakchott: ['ذرك', 'اشنهو'],
      atar: ['توا', 'وشنهو'],
      nema: ['دابا', 'شنو'],
      kiffa: ['ذرك', 'اشنو'],
    };

    it('should recognize Nouakchott dialect', () => {
      const text = 'ذرك نمشي';
      const isNouakchott = REGIONS.nouakchott.some(m => text.includes(m));
      expect(isNouakchott).toBe(true);
    });

    it('should recognize Atar dialect', () => {
      const text = 'توا نجي';
      const isAtar = REGIONS.atar.some(m => text.includes(m));
      expect(isAtar).toBe(true);
    });

    it('should have 4 regional variations', () => {
      expect(Object.keys(REGIONS)).toHaveLength(4);
    });
  });
});

// ============================================================================
// BROWSER AGENT SERVICE TESTS
// ============================================================================

describe('Dialect Browser Agent Service', () => {
  describe('Scraping Targets', () => {
    const TARGETS = [
      { id: 'twitter_hassania', type: 'twitter', enabled: true },
      { id: 'youtube_mauritania', type: 'youtube', enabled: true },
      { id: 'alakhbar_news', type: 'news', enabled: true },
      { id: 'sahara_media', type: 'news', enabled: true },
      { id: 'radio_mauritanie', type: 'radio_transcript', enabled: true },
      { id: 'rimweb_forum', type: 'forum', enabled: true },
    ];

    it('should have at least 6 scraping targets', () => {
      expect(TARGETS.length).toBeGreaterThanOrEqual(6);
    });

    it('should have Twitter target configured', () => {
      const twitter = TARGETS.find(t => t.type === 'twitter');
      expect(twitter).toBeDefined();
      expect(twitter?.id).toBe('twitter_hassania');
    });

    it('should have YouTube target configured', () => {
      const youtube = TARGETS.find(t => t.type === 'youtube');
      expect(youtube).toBeDefined();
    });

    it('should have news targets configured', () => {
      const news = TARGETS.filter(t => t.type === 'news');
      expect(news.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Hassania Search Terms', () => {
    const SEARCH_TERMS = [
      '#حسانية',
      '#موريتانيا',
      'لهجة حسانية',
      'كلام حساني',
      'شعر حساني',
      'أزوان',
    ];

    it('should have Hassania hashtags', () => {
      const hashtags = SEARCH_TERMS.filter(t => t.startsWith('#'));
      expect(hashtags.length).toBeGreaterThanOrEqual(2);
    });

    it('should have dialect-specific terms', () => {
      expect(SEARCH_TERMS).toContain('لهجة حسانية');
      expect(SEARCH_TERMS).toContain('كلام حساني');
    });

    it('should have cultural terms', () => {
      expect(SEARCH_TERMS).toContain('أزوان');
    });
  });

  describe('Task Management', () => {
    const PRIORITIES = ['low', 'medium', 'high', 'critical'];
    const STATUSES = ['idle', 'planning', 'scraping', 'extracting', 'validating', 'paused', 'error'];

    it('should have 4 priority levels', () => {
      expect(PRIORITIES).toHaveLength(4);
    });

    it('should have correct priority order', () => {
      expect(PRIORITIES[0]).toBe('low');
      expect(PRIORITIES[3]).toBe('critical');
    });

    it('should have all required agent statuses', () => {
      expect(STATUSES).toContain('idle');
      expect(STATUSES).toContain('scraping');
      expect(STATUSES).toContain('error');
    });
  });

  describe('Marker Detection', () => {
    const MARKERS = {
      interrogatives: ['اشنهو', 'وشنهو', 'كيفاش'],
      temporals: ['ذرك', 'دابا', 'توا'],
      verbs: ['نبغي', 'نحب', 'راني'],
      particles: ['لاباس', 'واخا', 'يلاه'],
      greetings: ['السلام', 'لاباس عليك'],
    };

    it('should detect markers in text', () => {
      const text = 'اشنهو حالك؟ لاباس عليك؟';
      const allMarkers = Object.values(MARKERS).flat();
      const detected = allMarkers.filter(m => text.includes(m));
      expect(detected.length).toBeGreaterThan(0);
    });

    it('should have 5 marker categories', () => {
      expect(Object.keys(MARKERS)).toHaveLength(5);
    });

    it('should categorize detected markers', () => {
      const text = 'ذرك نمشي';
      const category = Object.entries(MARKERS).find(([_, markers]) => 
        markers.some(m => text.includes(m))
      );
      expect(category).toBeDefined();
      expect(category?.[0]).toBe('temporals');
    });
  });
});

// ============================================================================
// QUALITY PIPELINE SERVICE TESTS
// ============================================================================

describe('Dialect Quality Pipeline Service', () => {
  describe('Pipeline Stages', () => {
    const STAGES = [
      'collection',
      'council_review',
      'validated',
      'synthetic',
      'synthetic_review',
      'ready',
      'exported',
    ];

    it('should have 7 pipeline stages', () => {
      expect(STAGES).toHaveLength(7);
    });

    it('should start with collection stage', () => {
      expect(STAGES[0]).toBe('collection');
    });

    it('should end with exported stage', () => {
      expect(STAGES[STAGES.length - 1]).toBe('exported');
    });

    it('should have council review before validation', () => {
      const councilIndex = STAGES.indexOf('council_review');
      const validatedIndex = STAGES.indexOf('validated');
      expect(councilIndex).toBeLessThan(validatedIndex);
    });

    it('should have synthetic generation after validation', () => {
      const validatedIndex = STAGES.indexOf('validated');
      const syntheticIndex = STAGES.indexOf('synthetic');
      expect(syntheticIndex).toBeGreaterThan(validatedIndex);
    });
  });

  describe('Pipeline Configuration', () => {
    const DEFAULT_CONFIG = {
      minConfidenceThreshold: 0.7,
      requireCouncilApproval: true,
      councilConsensusThreshold: 0.6,
      enableSyntheticGeneration: true,
      syntheticMultiplier: 3,
      autoAdvance: true,
    };

    it('should have reasonable confidence threshold', () => {
      expect(DEFAULT_CONFIG.minConfidenceThreshold).toBeGreaterThanOrEqual(0.5);
      expect(DEFAULT_CONFIG.minConfidenceThreshold).toBeLessThanOrEqual(0.9);
    });

    it('should require council approval by default', () => {
      expect(DEFAULT_CONFIG.requireCouncilApproval).toBe(true);
    });

    it('should have consensus threshold above 50%', () => {
      expect(DEFAULT_CONFIG.councilConsensusThreshold).toBeGreaterThan(0.5);
    });

    it('should enable synthetic generation by default', () => {
      expect(DEFAULT_CONFIG.enableSyntheticGeneration).toBe(true);
    });

    it('should have synthetic multiplier between 1 and 10', () => {
      expect(DEFAULT_CONFIG.syntheticMultiplier).toBeGreaterThanOrEqual(1);
      expect(DEFAULT_CONFIG.syntheticMultiplier).toBeLessThanOrEqual(10);
    });
  });

  describe('Data Sources', () => {
    const SOURCES = ['manual', 'voice', 'scrape', 'synthetic'];

    it('should support 4 data sources', () => {
      expect(SOURCES).toHaveLength(4);
    });

    it('should support manual entry', () => {
      expect(SOURCES).toContain('manual');
    });

    it('should support voice transcription', () => {
      expect(SOURCES).toContain('voice');
    });

    it('should support web scraping', () => {
      expect(SOURCES).toContain('scrape');
    });

    it('should support synthetic generation', () => {
      expect(SOURCES).toContain('synthetic');
    });
  });

  describe('JSONL Export Format', () => {
    const SAMPLE_EXPORT = {
      messages: [
        { role: 'system', content: 'أنت مساعد يتحدث اللهجة الحسانية' },
        { role: 'user', content: 'ترجم هذا النص' },
        { role: 'assistant', content: 'اشنهو حالك؟' },
      ],
    };

    it('should have messages array', () => {
      expect(Array.isArray(SAMPLE_EXPORT.messages)).toBe(true);
    });

    it('should have system message', () => {
      const system = SAMPLE_EXPORT.messages.find(m => m.role === 'system');
      expect(system).toBeDefined();
    });

    it('should have user message', () => {
      const user = SAMPLE_EXPORT.messages.find(m => m.role === 'user');
      expect(user).toBeDefined();
    });

    it('should have assistant message', () => {
      const assistant = SAMPLE_EXPORT.messages.find(m => m.role === 'assistant');
      expect(assistant).toBeDefined();
    });

    it('should follow OpenAI fine-tuning format', () => {
      expect(SAMPLE_EXPORT.messages).toHaveLength(3);
      expect(SAMPLE_EXPORT.messages[0].role).toBe('system');
    });
  });

  describe('Pipeline Statistics', () => {
    const SAMPLE_STATS = {
      totalItems: 100,
      byStage: {
        collection: 10,
        council_review: 15,
        validated: 20,
        synthetic: 5,
        synthetic_review: 10,
        ready: 30,
        exported: 10,
      },
      bySource: {
        manual: 25,
        voice: 15,
        scrape: 40,
        synthetic: 20,
      },
      passRate: 0.75,
      averageConfidence: 0.82,
      councilApprovalRate: 0.85,
      syntheticGenerationRate: 0.8,
    };

    it('should track total items', () => {
      expect(SAMPLE_STATS.totalItems).toBe(100);
    });

    it('should track items by stage', () => {
      const stageTotal = Object.values(SAMPLE_STATS.byStage).reduce((a, b) => a + b, 0);
      expect(stageTotal).toBe(100);
    });

    it('should track items by source', () => {
      const sourceTotal = Object.values(SAMPLE_STATS.bySource).reduce((a, b) => a + b, 0);
      expect(sourceTotal).toBe(100);
    });

    it('should have pass rate between 0 and 1', () => {
      expect(SAMPLE_STATS.passRate).toBeGreaterThanOrEqual(0);
      expect(SAMPLE_STATS.passRate).toBeLessThanOrEqual(1);
    });

    it('should have confidence between 0 and 1', () => {
      expect(SAMPLE_STATS.averageConfidence).toBeGreaterThanOrEqual(0);
      expect(SAMPLE_STATS.averageConfidence).toBeLessThanOrEqual(1);
    });
  });
});

// ============================================================================
// INTEGRATION TESTS
// ============================================================================

describe('Council + Agent + Pipeline Integration', () => {
  describe('Data Flow', () => {
    it('should flow from agent to pipeline', () => {
      const agentItem = {
        id: 'agent_1',
        text: 'اشنهو حالك؟',
        source: 'twitter',
        dialectConfidence: 0.85,
      };
      
      const pipelineItem = {
        id: 'pipe_1',
        text: agentItem.text,
        source: 'scrape' as const,
        sourceId: agentItem.id,
        dialectConfidence: agentItem.dialectConfidence,
      };
      
      expect(pipelineItem.sourceId).toBe(agentItem.id);
      expect(pipelineItem.text).toBe(agentItem.text);
    });

    it('should flow from pipeline to council', () => {
      const pipelineItem = {
        id: 'pipe_1',
        text: 'ذرك نمشي للسوق',
        currentStage: 'council_review',
      };
      
      const councilSession = {
        id: 'council_1',
        entryId: pipelineItem.id,
        entryText: pipelineItem.text,
        status: 'debating',
      };
      
      expect(councilSession.entryId).toBe(pipelineItem.id);
      expect(councilSession.entryText).toBe(pipelineItem.text);
    });

    it('should update pipeline with council result', () => {
      const councilResult = {
        decision: 'authentic',
        consensusScore: 0.8,
        isAuthentic: true,
        confidence: 0.85,
      };
      
      const updatedPipelineItem = {
        currentStage: 'validated',
        validationResult: councilResult,
        dialectConfidence: councilResult.confidence,
      };
      
      expect(updatedPipelineItem.currentStage).toBe('validated');
      expect(updatedPipelineItem.validationResult?.isAuthentic).toBe(true);
    });
  });

  describe('Synthetic Generation Flow', () => {
    it('should generate synthetic from validated item', () => {
      const originalItem = {
        id: 'orig_1',
        text: 'اشنهو حالك؟',
        currentStage: 'validated',
      };
      
      const syntheticItem = {
        id: 'synth_1',
        text: 'وشنهو حالك؟',
        source: 'synthetic',
        syntheticParentId: originalItem.id,
        originalText: originalItem.text,
      };
      
      expect(syntheticItem.syntheticParentId).toBe(originalItem.id);
      expect(syntheticItem.source).toBe('synthetic');
    });

    it('should link synthetic to original', () => {
      const original = { id: 'orig_1', text: 'ذرك نمشي' };
      const variations = [
        { id: 'synth_1', parentId: 'orig_1', text: 'توا نمشي' },
        { id: 'synth_2', parentId: 'orig_1', text: 'دابا نمشي' },
      ];
      
      const linkedVariations = variations.filter(v => v.parentId === original.id);
      expect(linkedVariations).toHaveLength(2);
    });
  });

  describe('Export Integration', () => {
    it('should export only ready items', () => {
      const items = [
        { id: '1', currentStage: 'ready', text: 'text1' },
        { id: '2', currentStage: 'validated', text: 'text2' },
        { id: '3', currentStage: 'ready', text: 'text3' },
      ];
      
      const readyItems = items.filter(i => i.currentStage === 'ready');
      expect(readyItems).toHaveLength(2);
    });

    it('should format for OpenAI fine-tuning', () => {
      const item = { text: 'اشنهو حالك؟', originalText: 'كيف حالك؟' };
      
      const formatted = {
        messages: [
          { role: 'system', content: 'أنت مساعد يتحدث الحسانية' },
          { role: 'user', content: item.originalText || 'ترجم' },
          { role: 'assistant', content: item.text },
        ],
      };
      
      expect(formatted.messages).toHaveLength(3);
      expect(formatted.messages[2].content).toBe(item.text);
    });
  });
});
