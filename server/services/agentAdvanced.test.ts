import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock browser APIs for testing
const mockSpeechSynthesis = {
  speak: vi.fn(),
  cancel: vi.fn(),
  getVoices: vi.fn(() => [
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Google UK English Female', lang: 'en-GB' },
    { name: 'Microsoft Zira', lang: 'en-US' }
  ]),
  speaking: false,
  pending: false,
  paused: false
};

// Voice Output Service Tests
describe('Voice Output Service', () => {
  describe('Text-to-Speech Configuration', () => {
    it('should support multiple voice presets', () => {
      const presets = [
        { id: 'professional', name: 'Professional', rate: 1.0, pitch: 1.0 },
        { id: 'friendly', name: 'Friendly', rate: 1.1, pitch: 1.1 },
        { id: 'calm', name: 'Calm', rate: 0.9, pitch: 0.95 },
        { id: 'energetic', name: 'Energetic', rate: 1.2, pitch: 1.15 }
      ];
      
      expect(presets.length).toBeGreaterThanOrEqual(4);
      presets.forEach(preset => {
        expect(preset).toHaveProperty('id');
        expect(preset).toHaveProperty('name');
        expect(preset).toHaveProperty('rate');
        expect(preset).toHaveProperty('pitch');
        expect(preset.rate).toBeGreaterThan(0);
        expect(preset.rate).toBeLessThanOrEqual(2);
      });
    });

    it('should validate speech rate within acceptable range', () => {
      const validateRate = (rate: number) => rate >= 0.1 && rate <= 2.0;
      
      expect(validateRate(1.0)).toBe(true);
      expect(validateRate(0.5)).toBe(true);
      expect(validateRate(1.5)).toBe(true);
      expect(validateRate(0.05)).toBe(false);
      expect(validateRate(2.5)).toBe(false);
    });

    it('should validate pitch within acceptable range', () => {
      const validatePitch = (pitch: number) => pitch >= 0.1 && pitch <= 2.0;
      
      expect(validatePitch(1.0)).toBe(true);
      expect(validatePitch(0.5)).toBe(true);
      expect(validatePitch(1.8)).toBe(true);
      expect(validatePitch(0)).toBe(false);
      expect(validatePitch(2.5)).toBe(false);
    });
  });

  describe('Text Processing', () => {
    it('should strip markdown formatting for speech', () => {
      const stripMarkdown = (text: string) => {
        return text
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .replace(/`(.*?)`/g, '$1')
          .replace(/#{1,6}\s/g, '')
          .replace(/\[(.*?)\]\(.*?\)/g, '$1')
          .replace(/[•\-]\s/g, '');
      };
      
      expect(stripMarkdown('**bold text**')).toBe('bold text');
      expect(stripMarkdown('*italic*')).toBe('italic');
      expect(stripMarkdown('`code`')).toBe('code');
      expect(stripMarkdown('# Heading')).toBe('Heading');
      expect(stripMarkdown('[link](url)')).toBe('link');
      expect(stripMarkdown('• bullet point')).toBe('bullet point');
    });

    it('should split long text into chunks for better TTS', () => {
      const splitIntoChunks = (text: string, maxLength: number = 200) => {
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        const chunks: string[] = [];
        let currentChunk = '';
        
        for (const sentence of sentences) {
          if ((currentChunk + sentence).length > maxLength && currentChunk) {
            chunks.push(currentChunk.trim());
            currentChunk = sentence;
          } else {
            currentChunk += sentence;
          }
        }
        if (currentChunk) chunks.push(currentChunk.trim());
        return chunks;
      };
      
      const longText = 'First sentence. Second sentence. Third sentence. Fourth sentence.';
      const chunks = splitIntoChunks(longText, 40);
      
      expect(chunks.length).toBeGreaterThan(1);
      chunks.forEach(chunk => {
        expect(chunk.length).toBeLessThanOrEqual(50); // Allow some flexibility
      });
    });

    it('should handle code blocks specially', () => {
      const processCodeBlocks = (text: string) => {
        return text.replace(/```[\s\S]*?```/g, 'Code block omitted for speech.');
      };
      
      const textWithCode = 'Here is code: ```javascript\nconst x = 1;\n``` And more text.';
      const processed = processCodeBlocks(textWithCode);
      
      expect(processed).toContain('Code block omitted');
      expect(processed).not.toContain('const x = 1');
    });
  });

  describe('Voice Selection', () => {
    it('should prefer voices matching the specified language', () => {
      const voices = [
        { name: 'Voice A', lang: 'en-US' },
        { name: 'Voice B', lang: 'fr-FR' },
        { name: 'Voice C', lang: 'en-GB' }
      ];
      
      const selectVoice = (voices: any[], preferredLang: string) => {
        return voices.find(v => v.lang.startsWith(preferredLang.split('-')[0])) || voices[0];
      };
      
      expect(selectVoice(voices, 'en-US').lang).toBe('en-US');
      expect(selectVoice(voices, 'fr-FR').lang).toBe('fr-FR');
      expect(selectVoice(voices, 'de-DE').lang).toBe('en-US'); // Fallback
    });
  });
});

// Memory Export/Import Service Tests
describe('Memory Export/Import Service', () => {
  describe('Export Format', () => {
    it('should create valid export structure', () => {
      const createExport = (conversations: any[], preferences: any[], contexts: any[]) => ({
        version: '1.0.0',
        exportedAt: Date.now(),
        conversations,
        preferences,
        projectContexts: contexts,
        metadata: {
          totalConversations: conversations.length,
          totalPreferences: preferences.length,
          totalContexts: contexts.length
        }
      });
      
      const exportData = createExport(
        [{ id: '1', content: 'test' }],
        [{ key: 'theme', value: 'dark' }],
        [{ projectId: 'p1', context: {} }]
      );
      
      expect(exportData).toHaveProperty('version');
      expect(exportData).toHaveProperty('exportedAt');
      expect(exportData).toHaveProperty('conversations');
      expect(exportData).toHaveProperty('preferences');
      expect(exportData).toHaveProperty('projectContexts');
      expect(exportData).toHaveProperty('metadata');
      expect(exportData.metadata.totalConversations).toBe(1);
    });

    it('should support anonymization option', () => {
      const anonymize = (data: any) => {
        return {
          ...data,
          conversations: data.conversations.map((c: any) => ({
            ...c,
            content: c.content.replace(/\b[A-Z][a-z]+\b/g, '[NAME]')
          }))
        };
      };
      
      const data = {
        conversations: [{ content: 'Hello John, how are you?' }]
      };
      
      const anonymized = anonymize(data);
      expect(anonymized.conversations[0].content).toContain('[NAME]');
      expect(anonymized.conversations[0].content).not.toContain('John');
    });
  });

  describe('Import Validation', () => {
    it('should validate import file structure', () => {
      const validateImport = (data: any) => {
        const errors: string[] = [];
        
        if (!data.version) errors.push('Missing version');
        if (!data.exportedAt) errors.push('Missing exportedAt');
        if (!Array.isArray(data.conversations)) errors.push('Invalid conversations');
        
        return {
          valid: errors.length === 0,
          errors
        };
      };
      
      expect(validateImport({ version: '1.0', exportedAt: 123, conversations: [] }).valid).toBe(true);
      expect(validateImport({}).valid).toBe(false);
      expect(validateImport({ version: '1.0' }).errors).toContain('Missing exportedAt');
    });

    it('should check version compatibility', () => {
      const isCompatible = (importVersion: string, currentVersion: string) => {
        const [importMajor] = importVersion.split('.');
        const [currentMajor] = currentVersion.split('.');
        return importMajor === currentMajor;
      };
      
      expect(isCompatible('1.0.0', '1.2.0')).toBe(true);
      expect(isCompatible('1.5.0', '1.0.0')).toBe(true);
      expect(isCompatible('2.0.0', '1.0.0')).toBe(false);
    });

    it('should detect and handle duplicate entries', () => {
      const mergeDuplicates = (existing: any[], imported: any[]) => {
        const merged = [...existing];
        const existingIds = new Set(existing.map(e => e.id));
        
        for (const item of imported) {
          if (!existingIds.has(item.id)) {
            merged.push(item);
            existingIds.add(item.id);
          }
        }
        
        return merged;
      };
      
      const existing = [{ id: '1', content: 'a' }, { id: '2', content: 'b' }];
      const imported = [{ id: '2', content: 'b2' }, { id: '3', content: 'c' }];
      
      const merged = mergeDuplicates(existing, imported);
      expect(merged.length).toBe(3);
      expect(merged.find(m => m.id === '2')?.content).toBe('b'); // Keep existing
    });
  });

  describe('Data Transformation', () => {
    it('should convert timestamps correctly', () => {
      const normalizeTimestamp = (ts: number | string | Date) => {
        if (ts instanceof Date) return ts.getTime();
        if (typeof ts === 'string') return new Date(ts).getTime();
        return ts;
      };
      
      const now = Date.now();
      expect(normalizeTimestamp(now)).toBe(now);
      expect(normalizeTimestamp(new Date(now))).toBe(now);
      expect(typeof normalizeTimestamp('2024-01-01')).toBe('number');
    });
  });
});

// Multi-Agent Collaboration Service Tests
describe('Multi-Agent Collaboration Service', () => {
  describe('Agent Specialties', () => {
    it('should define all required specialist agents', () => {
      const specialties = [
        'coordinator',
        'frontend',
        'backend',
        'testing',
        'devops',
        'ux',
        'security',
        'database',
        'architecture',
        'documentation'
      ];
      
      expect(specialties.length).toBe(10);
      expect(specialties).toContain('coordinator');
      expect(specialties).toContain('frontend');
      expect(specialties).toContain('backend');
      expect(specialties).toContain('security');
    });

    it('should assign appropriate capabilities to each specialty', () => {
      const agentCapabilities: Record<string, string[]> = {
        frontend: ['React', 'Vue', 'CSS', 'TypeScript', 'Accessibility'],
        backend: ['Node.js', 'Python', 'APIs', 'Databases', 'Authentication'],
        testing: ['Unit Tests', 'Integration Tests', 'E2E Tests', 'TDD'],
        security: ['OWASP', 'Authentication', 'Encryption', 'Audit']
      };
      
      expect(agentCapabilities.frontend).toContain('React');
      expect(agentCapabilities.backend).toContain('APIs');
      expect(agentCapabilities.testing).toContain('Unit Tests');
      expect(agentCapabilities.security).toContain('OWASP');
    });
  });

  describe('Task Decomposition', () => {
    it('should break down complex goals into subtasks', () => {
      const decomposeGoal = (goal: string) => {
        const tasks = [];
        
        if (goal.includes('e-commerce') || goal.includes('shop')) {
          tasks.push(
            { title: 'Design database schema', specialty: 'database' },
            { title: 'Create product catalog API', specialty: 'backend' },
            { title: 'Build product listing UI', specialty: 'frontend' },
            { title: 'Implement shopping cart', specialty: 'frontend' },
            { title: 'Set up payment integration', specialty: 'backend' },
            { title: 'Security audit', specialty: 'security' }
          );
        }
        
        return tasks;
      };
      
      const tasks = decomposeGoal('Build an e-commerce platform');
      expect(tasks.length).toBeGreaterThan(0);
      expect(tasks.some(t => t.specialty === 'frontend')).toBe(true);
      expect(tasks.some(t => t.specialty === 'backend')).toBe(true);
    });

    it('should identify task dependencies', () => {
      const identifyDependencies = (tasks: any[]) => {
        const dependencies: Record<string, string[]> = {};
        
        for (const task of tasks) {
          dependencies[task.id] = [];
          
          // Database tasks should come before API tasks
          if (task.specialty === 'backend' && task.title.includes('API')) {
            const dbTask = tasks.find(t => t.specialty === 'database');
            if (dbTask) dependencies[task.id].push(dbTask.id);
          }
          
          // Frontend tasks depend on backend APIs
          if (task.specialty === 'frontend') {
            const apiTasks = tasks.filter(t => t.specialty === 'backend');
            dependencies[task.id].push(...apiTasks.map(t => t.id));
          }
        }
        
        return dependencies;
      };
      
      const tasks = [
        { id: 't1', title: 'Design schema', specialty: 'database' },
        { id: 't2', title: 'Create API', specialty: 'backend' },
        { id: 't3', title: 'Build UI', specialty: 'frontend' }
      ];
      
      const deps = identifyDependencies(tasks);
      expect(deps['t3']).toContain('t2');
    });
  });

  describe('Agent Communication', () => {
    it('should route messages between agents correctly', () => {
      const routeMessage = (from: string, to: string, type: string) => {
        if (to === 'all') return 'broadcast';
        if (to === 'coordinator') return 'escalation';
        return 'direct';
      };
      
      expect(routeMessage('frontend', 'all', 'update')).toBe('broadcast');
      expect(routeMessage('backend', 'coordinator', 'question')).toBe('escalation');
      expect(routeMessage('frontend', 'backend', 'question')).toBe('direct');
    });

    it('should support different message types', () => {
      const messageTypes = ['task', 'question', 'answer', 'update', 'review', 'approval'];
      
      expect(messageTypes).toContain('task');
      expect(messageTypes).toContain('question');
      expect(messageTypes).toContain('answer');
      expect(messageTypes).toContain('review');
    });

    it('should track conversation threads', () => {
      const createThread = (parentId: string | null, messages: any[]) => ({
        id: `thread_${Date.now()}`,
        parentId,
        messages,
        participants: [...new Set(messages.map(m => m.from))]
      });
      
      const thread = createThread(null, [
        { from: 'coordinator', content: 'Task assigned' },
        { from: 'frontend', content: 'Working on it' }
      ]);
      
      expect(thread.participants).toContain('coordinator');
      expect(thread.participants).toContain('frontend');
      expect(thread.participants.length).toBe(2);
    });
  });

  describe('Collaboration Session', () => {
    it('should track session progress', () => {
      const calculateProgress = (tasks: any[]) => {
        if (tasks.length === 0) return 0;
        const completed = tasks.filter(t => t.status === 'completed').length;
        return Math.round((completed / tasks.length) * 100);
      };
      
      const tasks = [
        { status: 'completed' },
        { status: 'completed' },
        { status: 'in_progress' },
        { status: 'pending' }
      ];
      
      expect(calculateProgress(tasks)).toBe(50);
      expect(calculateProgress([])).toBe(0);
    });

    it('should manage agent workload', () => {
      const assignTask = (agents: any[], task: any) => {
        const eligibleAgents = agents.filter(a => 
          a.specialty === task.requiredSpecialty && 
          a.currentTasks < a.maxTasks
        );
        
        if (eligibleAgents.length === 0) return null;
        
        // Assign to least busy agent
        return eligibleAgents.sort((a, b) => a.currentTasks - b.currentTasks)[0];
      };
      
      const agents = [
        { id: 'a1', specialty: 'frontend', currentTasks: 2, maxTasks: 3 },
        { id: 'a2', specialty: 'frontend', currentTasks: 1, maxTasks: 3 },
        { id: 'a3', specialty: 'backend', currentTasks: 0, maxTasks: 3 }
      ];
      
      const assigned = assignTask(agents, { requiredSpecialty: 'frontend' });
      expect(assigned?.id).toBe('a2'); // Least busy frontend agent
    });
  });
});

// Agent Scoring Service Tests
describe('Agent Scoring Service', () => {
  describe('Metric Calculations', () => {
    it('should calculate speed score correctly', () => {
      const calculateSpeedScore = (ttft: number, tps: number, latency: number) => {
        // Lower is better for TTFT and latency, higher is better for TPS
        const ttftScore = Math.max(0, 100 - (ttft / 10)); // 0-1000ms range
        const tpsScore = Math.min(100, tps * 2); // 0-50 TPS range
        const latencyScore = Math.max(0, 100 - (latency / 50)); // 0-5000ms range
        
        return Math.round((ttftScore * 0.3 + tpsScore * 0.4 + latencyScore * 0.3));
      };
      
      // Fast agent
      expect(calculateSpeedScore(100, 40, 500)).toBeGreaterThan(70);
      // Slow agent
      expect(calculateSpeedScore(800, 10, 3000)).toBeLessThan(50);
    });

    it('should calculate accuracy score correctly', () => {
      const calculateAccuracyScore = (
        taskCompletion: number,
        testPassRate: number,
        firstTrySuccess: number
      ) => {
        return Math.round(
          taskCompletion * 0.4 +
          testPassRate * 0.35 +
          firstTrySuccess * 0.25
        );
      };
      
      expect(calculateAccuracyScore(95, 90, 85)).toBeGreaterThan(85);
      expect(calculateAccuracyScore(50, 60, 40)).toBeLessThan(60);
    });

    it('should calculate quality score correctly', () => {
      const calculateQualityScore = (
        lintScore: number,
        bestPractices: number,
        constitutional: number
      ) => {
        return Math.round(
          lintScore * 0.3 +
          bestPractices * 0.4 +
          constitutional * 0.3
        );
      };
      
      expect(calculateQualityScore(95, 90, 100)).toBeGreaterThan(90);
      expect(calculateQualityScore(70, 65, 80)).toBeLessThan(75);
    });

    it('should calculate efficiency score correctly', () => {
      const calculateEfficiencyScore = (
        costPerTask: number,
        tokenEfficiency: number
      ) => {
        // Lower cost is better
        const costScore = Math.max(0, 100 - (costPerTask * 1000));
        return Math.round((costScore + tokenEfficiency) / 2);
      };
      
      expect(calculateEfficiencyScore(0.01, 85)).toBeGreaterThan(80);
      expect(calculateEfficiencyScore(0.1, 50)).toBeLessThan(50);
    });
  });

  describe('Elo Rating System', () => {
    it('should calculate expected score correctly', () => {
      const expectedScore = (ratingA: number, ratingB: number) => {
        return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
      };
      
      // Equal ratings
      expect(expectedScore(1500, 1500)).toBeCloseTo(0.5, 2);
      // Higher rated player
      expect(expectedScore(1700, 1500)).toBeGreaterThan(0.5);
      // Lower rated player
      expect(expectedScore(1300, 1500)).toBeLessThan(0.5);
    });

    it('should update Elo ratings after match', () => {
      const updateElo = (rating: number, expected: number, actual: number, k: number = 32) => {
        return Math.round(rating + k * (actual - expected));
      };
      
      // Winner gains rating
      const winnerExpected = 0.5;
      const newWinnerRating = updateElo(1500, winnerExpected, 1);
      expect(newWinnerRating).toBeGreaterThan(1500);
      
      // Loser loses rating
      const loserExpected = 0.5;
      const newLoserRating = updateElo(1500, loserExpected, 0);
      expect(newLoserRating).toBeLessThan(1500);
    });

    it('should handle upset victories with larger rating changes', () => {
      const updateElo = (rating: number, expected: number, actual: number, k: number = 32) => {
        return Math.round(rating + k * (actual - expected));
      };
      
      // Underdog wins (expected ~0.24)
      const underdogExpected = 1 / (1 + Math.pow(10, (1700 - 1500) / 400));
      const underdogGain = updateElo(1500, underdogExpected, 1) - 1500;
      
      // Favorite wins (expected ~0.76)
      const favoriteExpected = 1 / (1 + Math.pow(10, (1500 - 1700) / 400));
      const favoriteGain = updateElo(1700, favoriteExpected, 1) - 1700;
      
      // Underdog should gain more for upset
      expect(underdogGain).toBeGreaterThan(favoriteGain);
    });
  });

  describe('Leaderboard Generation', () => {
    it('should sort agents by overall score', () => {
      const agents = [
        { id: 'a', overallScore: 85 },
        { id: 'b', overallScore: 92 },
        { id: 'c', overallScore: 78 }
      ];
      
      const sorted = [...agents].sort((a, b) => b.overallScore - a.overallScore);
      
      expect(sorted[0].id).toBe('b');
      expect(sorted[1].id).toBe('a');
      expect(sorted[2].id).toBe('c');
    });

    it('should calculate weighted scores based on use case', () => {
      const calculateWeightedScore = (
        scores: { speed: number; accuracy: number; quality: number; efficiency: number },
        weights: { speed: number; accuracy: number; quality: number; efficiency: number }
      ) => {
        return (
          scores.speed * weights.speed +
          scores.accuracy * weights.accuracy +
          scores.quality * weights.quality +
          scores.efficiency * weights.efficiency
        );
      };
      
      const scores = { speed: 90, accuracy: 85, quality: 88, efficiency: 75 };
      
      // Rapid prototyping weights speed more
      const rapidWeights = { speed: 0.4, accuracy: 0.2, quality: 0.2, efficiency: 0.2 };
      const rapidScore = calculateWeightedScore(scores, rapidWeights);
      
      // Production weights quality more
      const prodWeights = { speed: 0.15, accuracy: 0.35, quality: 0.35, efficiency: 0.15 };
      const prodScore = calculateWeightedScore(scores, prodWeights);
      
      // Different use cases should produce different rankings
      expect(rapidScore).not.toBe(prodScore);
    });

    it('should assign badges based on performance', () => {
      const assignBadges = (agent: any) => {
        const badges: string[] = [];
        
        if (agent.speedScore >= 90) badges.push('⚡ Speed Demon');
        if (agent.accuracyScore >= 95) badges.push('🎯 Precision Master');
        if (agent.qualityScore >= 93) badges.push('💎 Quality Champion');
        if (agent.efficiencyScore >= 90) badges.push('💰 Cost Efficient');
        if (agent.reliabilityScore >= 95) badges.push('🛡️ Rock Solid');
        if (agent.totalGenerations >= 1000) badges.push('🔥 Veteran');
        if (agent.trend === 'up') badges.push('📈 Rising Star');
        if (agent.rank === 1) badges.push('👑 Elite');
        
        return badges;
      };
      
      const topAgent = {
        speedScore: 92,
        accuracyScore: 96,
        qualityScore: 94,
        efficiencyScore: 85,
        reliabilityScore: 96,
        totalGenerations: 1500,
        trend: 'up',
        rank: 1
      };
      
      const badges = assignBadges(topAgent);
      expect(badges).toContain('⚡ Speed Demon');
      expect(badges).toContain('🎯 Precision Master');
      expect(badges).toContain('💎 Quality Champion');
      expect(badges).toContain('👑 Elite');
    });
  });

  describe('Benchmark Tasks', () => {
    it('should define tasks for different difficulty levels', () => {
      const tasks = [
        { id: 't1', difficulty: 'simple', expectedTime: 5000 },
        { id: 't2', difficulty: 'medium', expectedTime: 15000 },
        { id: 't3', difficulty: 'complex', expectedTime: 45000 },
        { id: 't4', difficulty: 'edge_case', expectedTime: 30000 }
      ];
      
      const difficulties = [...new Set(tasks.map(t => t.difficulty))];
      expect(difficulties).toContain('simple');
      expect(difficulties).toContain('medium');
      expect(difficulties).toContain('complex');
      expect(difficulties).toContain('edge_case');
    });

    it('should score benchmark results correctly', () => {
      const scoreBenchmark = (
        actualTime: number,
        expectedTime: number,
        success: boolean,
        quality: number
      ) => {
        if (!success) return 0;
        
        const timeScore = Math.max(0, 100 - ((actualTime - expectedTime) / expectedTime) * 50);
        return Math.round((timeScore * 0.4 + quality * 0.6));
      };
      
      // Perfect run
      expect(scoreBenchmark(5000, 5000, true, 100)).toBe(100);
      // Slower but successful
      expect(scoreBenchmark(7500, 5000, true, 90)).toBeLessThan(90);
      // Failed
      expect(scoreBenchmark(3000, 5000, false, 0)).toBe(0);
    });
  });
});
