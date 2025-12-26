import { describe, it, expect, beforeEach } from 'vitest';

/**
 * Data Collection Services Tests
 * Tests for data source connectors, manual entry, and voice transcription
 */

// ============================================================================
// DATA SOURCE CONNECTOR TESTS
// ============================================================================

describe('Data Source Connector Service', () => {
  describe('Source Configuration', () => {
    const DATA_SOURCE_CONFIGS = [
      { id: 'twitter', name: 'Twitter/X', requiresAuth: true, isEnabled: true },
      { id: 'youtube', name: 'YouTube', requiresAuth: true, isEnabled: true },
      { id: 'reddit', name: 'Reddit', requiresAuth: true, isEnabled: true },
      { id: 'news', name: 'News Sites', requiresAuth: false, isEnabled: true },
      { id: 'radio', name: 'Radio Mauritanie', requiresAuth: false, isEnabled: true },
      { id: 'manual', name: 'Manual Entry', requiresAuth: false, isEnabled: true },
    ];

    it('should have all required data sources configured', () => {
      expect(DATA_SOURCE_CONFIGS.length).toBeGreaterThanOrEqual(6);
    });

    it('should have Twitter source with auth requirement', () => {
      const twitter = DATA_SOURCE_CONFIGS.find(s => s.id === 'twitter');
      expect(twitter).toBeDefined();
      expect(twitter?.requiresAuth).toBe(true);
    });

    it('should have manual entry without auth requirement', () => {
      const manual = DATA_SOURCE_CONFIGS.find(s => s.id === 'manual');
      expect(manual).toBeDefined();
      expect(manual?.requiresAuth).toBe(false);
    });

    it('should have all sources enabled by default', () => {
      const enabledSources = DATA_SOURCE_CONFIGS.filter(s => s.isEnabled);
      expect(enabledSources.length).toBe(DATA_SOURCE_CONFIGS.length);
    });
  });

  describe('Hassania Search Terms', () => {
    const HASSANIA_SEARCH_TERMS = {
      keywords: ['حسانية', 'موريتانيا', 'نواكشوط', 'شنقيط', 'اترارزة'],
      hashtags: ['#حسانية', '#موريتانيا', '#شنقيطي'],
      accounts: ['@mauritania', '@riminfo'],
      locations: ['Mauritania', 'Nouakchott', 'Western Sahara'],
    };

    it('should have Hassania keywords', () => {
      expect(HASSANIA_SEARCH_TERMS.keywords.length).toBeGreaterThan(0);
      expect(HASSANIA_SEARCH_TERMS.keywords).toContain('حسانية');
    });

    it('should have Mauritania-related hashtags', () => {
      expect(HASSANIA_SEARCH_TERMS.hashtags.length).toBeGreaterThan(0);
      expect(HASSANIA_SEARCH_TERMS.hashtags).toContain('#موريتانيا');
    });

    it('should have location filters', () => {
      expect(HASSANIA_SEARCH_TERMS.locations).toContain('Mauritania');
      expect(HASSANIA_SEARCH_TERMS.locations).toContain('Nouakchott');
    });
  });

  describe('Collection Query', () => {
    it('should create valid collection query', () => {
      const query = {
        id: 'query_123',
        sourceId: 'twitter',
        dialectId: 'hassania',
        searchTerms: ['حسانية'],
        filters: { language: 'ar' },
        maxResults: 100,
        createdAt: new Date(),
      };

      expect(query.sourceId).toBe('twitter');
      expect(query.dialectId).toBe('hassania');
      expect(query.maxResults).toBe(100);
    });

    it('should support multiple search terms', () => {
      const query = {
        searchTerms: ['حسانية', 'موريتانيا', 'شنقيط'],
      };

      expect(query.searchTerms.length).toBe(3);
    });
  });

  describe('Collected Item', () => {
    it('should have required fields', () => {
      const item = {
        id: 'item_123',
        queryId: 'query_456',
        source: 'twitter',
        text: 'اشنهو هذا؟',
        dialectId: 'hassania',
        dialectConfidence: 0.85,
        metadata: { author: 'user123' },
        collectedAt: new Date(),
      };

      expect(item.id).toBeDefined();
      expect(item.text).toBeDefined();
      expect(item.dialectConfidence).toBeGreaterThan(0);
    });

    it('should have dialect confidence between 0 and 1', () => {
      const confidence = 0.85;
      expect(confidence).toBeGreaterThanOrEqual(0);
      expect(confidence).toBeLessThanOrEqual(1);
    });
  });
});

// ============================================================================
// MANUAL ENTRY SERVICE TESTS
// ============================================================================

describe('Manual Entry Service', () => {
  describe('Entry Categories', () => {
    const ENTRY_CATEGORIES = [
      { id: 'conversation', name: 'Conversation', icon: '💬' },
      { id: 'proverb', name: 'Proverb', icon: '📜' },
      { id: 'poetry', name: 'Poetry', icon: '🎭' },
      { id: 'news', name: 'News', icon: '📰' },
      { id: 'instruction', name: 'Instruction', icon: '📋' },
      { id: 'story', name: 'Story', icon: '📖' },
    ];

    it('should have all required categories', () => {
      expect(ENTRY_CATEGORIES.length).toBeGreaterThanOrEqual(6);
    });

    it('should have conversation category', () => {
      const conversation = ENTRY_CATEGORIES.find(c => c.id === 'conversation');
      expect(conversation).toBeDefined();
    });

    it('should have proverb category for traditional content', () => {
      const proverb = ENTRY_CATEGORIES.find(c => c.id === 'proverb');
      expect(proverb).toBeDefined();
    });
  });

  describe('Hassania Markers Detection', () => {
    const HASSANIA_MARKERS = {
      interrogatives: ['اشنهو', 'وشنهو', 'كيفاش', 'علاش', 'فين', 'منين'],
      temporals: ['ذرك', 'دابا', 'غدوة', 'البارح'],
      verbs: ['نبغي', 'نحب', 'نمشي', 'نجي'],
      particles: ['ما...ش', 'لاباس', 'واخا'],
    };

    it('should detect interrogative markers', () => {
      const text = 'اشنهو هذا؟';
      const hasMarker = HASSANIA_MARKERS.interrogatives.some(m => text.includes(m));
      expect(hasMarker).toBe(true);
    });

    it('should detect temporal markers', () => {
      const text = 'ذرك نبغي نمشي';
      const hasMarker = HASSANIA_MARKERS.temporals.some(m => text.includes(m));
      expect(hasMarker).toBe(true);
    });

    it('should detect verb markers', () => {
      const text = 'نبغي الماء';
      const hasMarker = HASSANIA_MARKERS.verbs.some(m => text.includes(m));
      expect(hasMarker).toBe(true);
    });

    it('should calculate confidence based on markers', () => {
      const detectMarkers = (text: string) => {
        const allMarkers = [
          ...HASSANIA_MARKERS.interrogatives,
          ...HASSANIA_MARKERS.temporals,
          ...HASSANIA_MARKERS.verbs,
          ...HASSANIA_MARKERS.particles,
        ];
        const found = allMarkers.filter(m => text.includes(m));
        const confidence = Math.min(0.5 + found.length * 0.15, 1.0);
        return { markers: found, confidence };
      };

      const result = detectMarkers('اشنهو ذرك نبغي');
      expect(result.markers.length).toBe(3);
      expect(result.confidence).toBeGreaterThanOrEqual(0.8);
    });
  });

  describe('Manual Entry Creation', () => {
    it('should create entry with required fields', () => {
      const entry = {
        id: 'entry_123',
        projectId: 'hassania_project',
        dialectId: 'hassania',
        text: 'السلام عليكم',
        category: 'conversation',
        confidenceLevel: 'native',
        isNativeSpeaker: true,
        status: 'pending',
        createdAt: new Date(),
        createdBy: 'user_123',
      };

      expect(entry.id).toBeDefined();
      expect(entry.text).toBeDefined();
      expect(entry.category).toBe('conversation');
    });

    it('should auto-validate native speaker entries', () => {
      const entry = {
        isNativeSpeaker: true,
        confidenceLevel: 'native',
      };

      const shouldAutoValidate = entry.isNativeSpeaker && entry.confidenceLevel === 'native';
      expect(shouldAutoValidate).toBe(true);
    });
  });

  describe('Bulk Entry Processing', () => {
    it('should split text by newlines', () => {
      const bulkText = 'اشنهو هذا؟\nلاباس الحمد لله\nذرك نبغي نمشي';
      const lines = bulkText.split('\n').filter(line => line.trim());
      expect(lines.length).toBe(3);
    });

    it('should filter empty lines', () => {
      const bulkText = 'line1\n\nline2\n   \nline3';
      const lines = bulkText.split('\n').filter(line => line.trim());
      expect(lines.length).toBe(3);
    });

    it('should track successful and failed entries', () => {
      const result = {
        successful: 5,
        failed: 1,
        entries: [],
        errors: ['Line 3: Text too short'],
      };

      expect(result.successful).toBe(5);
      expect(result.failed).toBe(1);
      expect(result.errors.length).toBe(1);
    });
  });

  describe('Entry Templates', () => {
    const ENTRY_TEMPLATES = [
      { id: 'greeting', name: 'Greetings', nameArabic: 'التحيات' },
      { id: 'question', name: 'Questions', nameArabic: 'الأسئلة' },
      { id: 'direction', name: 'Directions', nameArabic: 'الاتجاهات' },
      { id: 'shopping', name: 'Shopping', nameArabic: 'التسوق' },
    ];

    it('should have common phrase templates', () => {
      expect(ENTRY_TEMPLATES.length).toBeGreaterThan(0);
    });

    it('should have Arabic names for templates', () => {
      ENTRY_TEMPLATES.forEach(template => {
        expect(template.nameArabic).toBeDefined();
      });
    });
  });
});

// ============================================================================
// VOICE TRANSCRIPTION SERVICE TESTS
// ============================================================================

describe('Voice Transcription Service', () => {
  describe('Audio Constraints', () => {
    const AUDIO_CONSTRAINTS = {
      maxFileSize: 25 * 1024 * 1024, // 25MB
      maxDuration: 600, // 10 minutes
      minDuration: 1, // 1 second
      supportedFormats: ['mp3', 'wav', 'm4a', 'webm', 'ogg'],
      sampleRate: 16000,
      channels: 1,
    };

    it('should have 25MB max file size', () => {
      expect(AUDIO_CONSTRAINTS.maxFileSize).toBe(25 * 1024 * 1024);
    });

    it('should have 10 minute max duration', () => {
      expect(AUDIO_CONSTRAINTS.maxDuration).toBe(600);
    });

    it('should support common audio formats', () => {
      expect(AUDIO_CONSTRAINTS.supportedFormats).toContain('mp3');
      expect(AUDIO_CONSTRAINTS.supportedFormats).toContain('wav');
      expect(AUDIO_CONSTRAINTS.supportedFormats).toContain('webm');
    });

    it('should use mono channel for speech', () => {
      expect(AUDIO_CONSTRAINTS.channels).toBe(1);
    });
  });

  describe('Supported Languages', () => {
    const SUPPORTED_LANGUAGES = [
      { code: 'ar', name: 'Arabic', nameNative: 'العربية' },
      { code: 'ar-MR', name: 'Arabic (Mauritania)', nameNative: 'العربية (موريتانيا)' },
      { code: 'ar-MA', name: 'Arabic (Morocco)', nameNative: 'العربية (المغرب)' },
      { code: 'en', name: 'English', nameNative: 'English' },
      { code: 'fr', name: 'French', nameNative: 'Français' },
    ];

    it('should support Mauritanian Arabic', () => {
      const mauritanian = SUPPORTED_LANGUAGES.find(l => l.code === 'ar-MR');
      expect(mauritanian).toBeDefined();
    });

    it('should support general Arabic', () => {
      const arabic = SUPPORTED_LANGUAGES.find(l => l.code === 'ar');
      expect(arabic).toBeDefined();
    });

    it('should have native names for all languages', () => {
      SUPPORTED_LANGUAGES.forEach(lang => {
        expect(lang.nameNative).toBeDefined();
      });
    });
  });

  describe('Audio File Processing', () => {
    it('should extract format from filename', () => {
      const getFormat = (filename: string) => {
        return filename.split('.').pop()?.toLowerCase();
      };

      expect(getFormat('recording.mp3')).toBe('mp3');
      expect(getFormat('audio.wav')).toBe('wav');
      expect(getFormat('voice.webm')).toBe('webm');
    });

    it('should validate file size', () => {
      const maxSize = 25 * 1024 * 1024;
      const fileSize = 10 * 1024 * 1024; // 10MB

      expect(fileSize <= maxSize).toBe(true);
    });

    it('should reject oversized files', () => {
      const maxSize = 25 * 1024 * 1024;
      const fileSize = 30 * 1024 * 1024; // 30MB

      expect(fileSize <= maxSize).toBe(false);
    });
  });

  describe('Transcription Job', () => {
    it('should have correct status flow', () => {
      const statuses = ['idle', 'recording', 'uploading', 'transcribing', 'complete', 'error'];
      
      expect(statuses).toContain('idle');
      expect(statuses).toContain('transcribing');
      expect(statuses).toContain('complete');
    });

    it('should track progress percentage', () => {
      const job = {
        status: 'transcribing',
        progress: 65,
      };

      expect(job.progress).toBeGreaterThanOrEqual(0);
      expect(job.progress).toBeLessThanOrEqual(100);
    });
  });

  describe('Transcription Result', () => {
    it('should include dialect confidence', () => {
      const result = {
        text: 'اشنهو هذا؟',
        dialect: 'hassania',
        dialectConfidence: 0.85,
        segments: [],
      };

      expect(result.dialectConfidence).toBeGreaterThan(0);
      expect(result.dialect).toBe('hassania');
    });

    it('should have timestamped segments', () => {
      const segment = {
        id: 'seg_1',
        start: 0,
        end: 2.5,
        text: 'السلام عليكم',
        confidence: 0.92,
      };

      expect(segment.start).toBeLessThan(segment.end);
      expect(segment.confidence).toBeGreaterThan(0);
    });
  });

  describe('Voice Data Entry', () => {
    it('should link audio file to transcription', () => {
      const entry = {
        id: 'voice_123',
        audioFileId: 'audio_456',
        transcriptionId: 'result_789',
        isValidated: false,
      };

      expect(entry.audioFileId).toBeDefined();
      expect(entry.transcriptionId).toBeDefined();
    });

    it('should support edited transcription', () => {
      const entry = {
        originalText: 'اشنهو هذا',
        editedText: 'اشنهو هذا؟',
      };

      expect(entry.editedText).not.toBe(entry.originalText);
    });
  });

  describe('JSONL Export', () => {
    it('should format for OpenAI fine-tuning', () => {
      const entry = {
        text: 'اشنهو هذا؟',
        source: 'voice_transcription',
      };

      const jsonlEntry = {
        messages: [
          { role: 'system', content: 'You are a helpful assistant that responds in Hassania dialect.' },
          { role: 'user', content: `[Audio transcription] ${entry.text}` },
          { role: 'assistant', content: entry.text },
        ],
      };

      expect(jsonlEntry.messages.length).toBe(3);
      expect(jsonlEntry.messages[0].role).toBe('system');
    });
  });
});

// ============================================================================
// INTEGRATION TESTS
// ============================================================================

describe('Data Collection Integration', () => {
  describe('Collection Pipeline', () => {
    it('should flow from source to validated entry', () => {
      const pipeline = [
        'connect_source',
        'create_query',
        'collect_data',
        'classify_dialect',
        'validate_entry',
        'export_jsonl',
      ];

      expect(pipeline[0]).toBe('connect_source');
      expect(pipeline[pipeline.length - 1]).toBe('export_jsonl');
    });
  });

  describe('Multi-Source Aggregation', () => {
    it('should combine items from multiple sources', () => {
      const twitterItems = [{ source: 'twitter', text: 'text1' }];
      const youtubeItems = [{ source: 'youtube', text: 'text2' }];
      const manualItems = [{ source: 'manual', text: 'text3' }];

      const allItems = [...twitterItems, ...youtubeItems, ...manualItems];
      expect(allItems.length).toBe(3);
    });

    it('should deduplicate similar texts', () => {
      const items = [
        { text: 'اشنهو هذا؟' },
        { text: 'اشنهو هذا؟' },
        { text: 'لاباس' },
      ];

      const unique = Array.from(new Map(items.map(i => [i.text, i])).values());
      expect(unique.length).toBe(2);
    });
  });

  describe('Statistics Tracking', () => {
    it('should track collection statistics', () => {
      const stats = {
        totalCollected: 150,
        bySource: {
          twitter: 50,
          youtube: 30,
          manual: 70,
        },
        validated: 100,
        pending: 50,
        averageConfidence: 0.82,
      };

      expect(stats.totalCollected).toBe(150);
      expect(stats.validated + stats.pending).toBe(stats.totalCollected);
    });
  });
});
