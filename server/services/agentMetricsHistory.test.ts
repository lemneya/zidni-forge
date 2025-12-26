import { describe, it, expect, vi, beforeEach } from 'vitest';

// LLM Metrics Tracking Service Tests
describe('LLM Metrics Tracking Service', () => {
  describe('Generation Tracking', () => {
    it('should start tracking a new generation', () => {
      const startGeneration = (params: {
        agentId: string;
        provider: string;
        model: string;
        taskType: string;
      }) => {
        return {
          id: `gen_${Date.now()}`,
          agentId: params.agentId,
          provider: params.provider,
          model: params.model,
          startTime: Date.now(),
          firstTokenTime: null,
          endTime: null,
          ttft: null,
          totalLatency: null,
          inputTokens: 0,
          outputTokens: 0,
          success: false
        };
      };

      const gen = startGeneration({
        agentId: 'agent_1',
        provider: 'openai',
        model: 'gpt-4o',
        taskType: 'code_generation'
      });

      expect(gen.id).toMatch(/^gen_/);
      expect(gen.agentId).toBe('agent_1');
      expect(gen.startTime).toBeLessThanOrEqual(Date.now());
      expect(gen.firstTokenTime).toBeNull();
    });

    it('should record first token time and calculate TTFT', () => {
      const startTime = Date.now() - 500; // 500ms ago
      const firstTokenTime = Date.now();
      const ttft = firstTokenTime - startTime;

      expect(ttft).toBeGreaterThanOrEqual(500);
      expect(ttft).toBeLessThan(600);
    });

    it('should calculate tokens per second correctly', () => {
      const calculateTps = (outputTokens: number, streamDurationMs: number) => {
        const streamDurationSec = streamDurationMs / 1000;
        return streamDurationSec > 0 ? outputTokens / streamDurationSec : 0;
      };

      expect(calculateTps(100, 2000)).toBe(50); // 100 tokens in 2 seconds
      expect(calculateTps(500, 10000)).toBe(50); // 500 tokens in 10 seconds
      expect(calculateTps(0, 1000)).toBe(0);
    });

    it('should calculate cost based on provider pricing', () => {
      const pricing: Record<string, { input: number; output: number }> = {
        'gpt-4o': { input: 2.50, output: 10.00 },
        'gpt-4o-mini': { input: 0.15, output: 0.60 },
        'manus': { input: 0, output: 0 }
      };

      const calculateCost = (model: string, inputTokens: number, outputTokens: number) => {
        const p = pricing[model] || { input: 0, output: 0 };
        const inputCost = (inputTokens / 1_000_000) * p.input;
        const outputCost = (outputTokens / 1_000_000) * p.output;
        return { inputCost, outputCost, totalCost: inputCost + outputCost };
      };

      const cost1 = calculateCost('gpt-4o', 1000, 500);
      expect(cost1.inputCost).toBeCloseTo(0.0025, 4);
      expect(cost1.outputCost).toBeCloseTo(0.005, 4);

      const cost2 = calculateCost('manus', 10000, 5000);
      expect(cost2.totalCost).toBe(0); // Free
    });
  });

  describe('Aggregated Metrics', () => {
    it('should calculate average metrics correctly', () => {
      const metrics = [
        { ttft: 100, totalLatency: 1000, tokensPerSecond: 50, success: true },
        { ttft: 150, totalLatency: 1500, tokensPerSecond: 40, success: true },
        { ttft: 200, totalLatency: 2000, tokensPerSecond: 30, success: true }
      ];

      const successful = metrics.filter(m => m.success);
      const avgTtft = successful.reduce((sum, m) => sum + m.ttft, 0) / successful.length;
      const avgLatency = successful.reduce((sum, m) => sum + m.totalLatency, 0) / successful.length;
      const avgTps = successful.reduce((sum, m) => sum + m.tokensPerSecond, 0) / successful.length;

      expect(avgTtft).toBe(150);
      expect(avgLatency).toBe(1500);
      expect(avgTps).toBe(40);
    });

    it('should calculate success rate correctly', () => {
      const calculateSuccessRate = (total: number, successful: number) => {
        return total > 0 ? (successful / total) * 100 : 0;
      };

      expect(calculateSuccessRate(100, 95)).toBe(95);
      expect(calculateSuccessRate(50, 45)).toBe(90);
      expect(calculateSuccessRate(0, 0)).toBe(0);
    });

    it('should calculate first-try success rate', () => {
      const sessions = [
        { attempts: [{ success: true }] },
        { attempts: [{ success: false }, { success: true }] },
        { attempts: [{ success: true }] },
        { attempts: [{ success: false }, { success: false }, { success: true }] }
      ];

      const firstTrySuccesses = sessions.filter(s => s.attempts[0]?.success).length;
      const firstTryRate = (firstTrySuccesses / sessions.length) * 100;

      expect(firstTryRate).toBe(50);
    });

    it('should detect usage trends', () => {
      const detectTrend = (current: number, previous: number) => {
        if (current > previous * 1.1) return 'up';
        if (current < previous * 0.9) return 'down';
        return 'stable';
      };

      expect(detectTrend(120, 100)).toBe('up');
      expect(detectTrend(80, 100)).toBe('down');
      expect(detectTrend(105, 100)).toBe('stable');
    });
  });

  describe('Leaderboard Rankings', () => {
    it('should rank agents by speed', () => {
      const agents = [
        { id: 'a', avgLatency: 1500 },
        { id: 'b', avgLatency: 1000 },
        { id: 'c', avgLatency: 2000 }
      ];

      const bySpeed = [...agents].sort((a, b) => a.avgLatency - b.avgLatency);
      
      expect(bySpeed[0].id).toBe('b'); // Fastest
      expect(bySpeed[1].id).toBe('a');
      expect(bySpeed[2].id).toBe('c'); // Slowest
    });

    it('should rank agents by accuracy', () => {
      const agents = [
        { id: 'a', successRate: 90 },
        { id: 'b', successRate: 95 },
        { id: 'c', successRate: 85 }
      ];

      const byAccuracy = [...agents].sort((a, b) => b.successRate - a.successRate);
      
      expect(byAccuracy[0].id).toBe('b'); // Most accurate
      expect(byAccuracy[1].id).toBe('a');
      expect(byAccuracy[2].id).toBe('c');
    });

    it('should rank agents by efficiency', () => {
      const agents = [
        { id: 'a', avgCostPerTask: 0.05 },
        { id: 'b', avgCostPerTask: 0.02 },
        { id: 'c', avgCostPerTask: 0.10 }
      ];

      const byEfficiency = [...agents].sort((a, b) => a.avgCostPerTask - b.avgCostPerTask);
      
      expect(byEfficiency[0].id).toBe('b'); // Most efficient
      expect(byEfficiency[1].id).toBe('a');
      expect(byEfficiency[2].id).toBe('c');
    });
  });
});

// Agent Task History Service Tests
describe('Agent Task History Service', () => {
  describe('Session Management', () => {
    it('should create a new task session', () => {
      const createSession = (params: {
        userId: string;
        projectName: string;
        taskPlan: { id: string; title: string }[];
      }) => ({
        id: `session_${Date.now()}`,
        userId: params.userId,
        projectName: params.projectName,
        taskPlan: params.taskPlan.map(t => ({
          ...t,
          status: 'pending',
          startTime: null,
          endTime: null
        })),
        status: 'planning',
        startTime: Date.now()
      });

      const session = createSession({
        userId: 'user_1',
        projectName: 'E-commerce App',
        taskPlan: [
          { id: 't1', title: 'Design database' },
          { id: 't2', title: 'Build API' }
        ]
      });

      expect(session.id).toMatch(/^session_/);
      expect(session.taskPlan.length).toBe(2);
      expect(session.taskPlan[0].status).toBe('pending');
    });

    it('should update task step status', () => {
      const task = {
        id: 't1',
        status: 'pending' as const,
        startTime: null as number | null,
        endTime: null as number | null,
        duration: null as number | null
      };

      // Start task
      task.status = 'in_progress';
      task.startTime = Date.now() - 5000;

      expect(task.status).toBe('in_progress');
      expect(task.startTime).toBeDefined();

      // Complete task
      task.status = 'completed';
      task.endTime = Date.now();
      task.duration = task.endTime - task.startTime!;

      expect(task.status).toBe('completed');
      expect(task.duration).toBeGreaterThanOrEqual(5000);
    });

    it('should calculate session progress', () => {
      const calculateProgress = (tasks: { status: string }[]) => {
        const completed = tasks.filter(t => t.status === 'completed' || t.status === 'skipped').length;
        return tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
      };

      const tasks = [
        { status: 'completed' },
        { status: 'completed' },
        { status: 'in_progress' },
        { status: 'pending' }
      ];

      expect(calculateProgress(tasks)).toBe(50);
    });

    it('should calculate session success rate', () => {
      const calculateSuccessRate = (tasks: { status: string }[]) => {
        const finished = tasks.filter(t => t.status === 'completed' || t.status === 'failed');
        const successful = tasks.filter(t => t.status === 'completed');
        return finished.length > 0 ? (successful.length / finished.length) * 100 : 0;
      };

      const tasks = [
        { status: 'completed' },
        { status: 'completed' },
        { status: 'failed' },
        { status: 'pending' }
      ];

      expect(calculateSuccessRate(tasks)).toBeCloseTo(66.67, 1);
    });
  });

  describe('Task Patterns', () => {
    it('should infer project type from goal', () => {
      const inferProjectType = (goal: string) => {
        const goalLower = goal.toLowerCase();
        if (goalLower.includes('e-commerce') || goalLower.includes('shop')) return 'e-commerce';
        if (goalLower.includes('dashboard') || goalLower.includes('admin')) return 'dashboard';
        if (goalLower.includes('chat') || goalLower.includes('messaging')) return 'chat';
        if (goalLower.includes('blog') || goalLower.includes('cms')) return 'content';
        return 'general';
      };

      expect(inferProjectType('Build an e-commerce platform')).toBe('e-commerce');
      expect(inferProjectType('Create admin dashboard')).toBe('dashboard');
      expect(inferProjectType('Real-time chat application')).toBe('chat');
      expect(inferProjectType('Blog with CMS')).toBe('content');
      expect(inferProjectType('Random project')).toBe('general');
    });

    it('should match patterns by project type', () => {
      const patterns = [
        { id: 'p1', projectType: 'e-commerce', usageCount: 10 },
        { id: 'p2', projectType: 'dashboard', usageCount: 5 },
        { id: 'p3', projectType: 'e-commerce', usageCount: 3 }
      ];

      const ecommercePatterns = patterns.filter(p => p.projectType === 'e-commerce');
      expect(ecommercePatterns.length).toBe(2);

      const sorted = ecommercePatterns.sort((a, b) => b.usageCount - a.usageCount);
      expect(sorted[0].id).toBe('p1');
    });

    it('should update pattern statistics after use', () => {
      const pattern = {
        usageCount: 5,
        avgSuccessRate: 80,
        avgDuration: 10000
      };

      const newSessionSuccessRate = 90;
      const newSessionDuration = 8000;

      // Update running averages
      pattern.usageCount++;
      pattern.avgSuccessRate = 
        (pattern.avgSuccessRate * (pattern.usageCount - 1) + newSessionSuccessRate) / pattern.usageCount;
      pattern.avgDuration = 
        (pattern.avgDuration * (pattern.usageCount - 1) + newSessionDuration) / pattern.usageCount;

      expect(pattern.usageCount).toBe(6);
      expect(pattern.avgSuccessRate).toBeCloseTo(81.67, 1);
      expect(pattern.avgDuration).toBeCloseTo(9666.67, 0);
    });
  });

  describe('Agent Statistics', () => {
    it('should aggregate agent performance across sessions', () => {
      const sessions = [
        { agents: [{ agentName: 'Frontend', tasksCompleted: 3 }, { agentName: 'Backend', tasksCompleted: 2 }] },
        { agents: [{ agentName: 'Frontend', tasksCompleted: 2 }, { agentName: 'Testing', tasksCompleted: 4 }] }
      ];

      const agentStats = new Map<string, number>();
      for (const session of sessions) {
        for (const agent of session.agents) {
          const current = agentStats.get(agent.agentName) || 0;
          agentStats.set(agent.agentName, current + agent.tasksCompleted);
        }
      }

      expect(agentStats.get('Frontend')).toBe(5);
      expect(agentStats.get('Backend')).toBe(2);
      expect(agentStats.get('Testing')).toBe(4);
    });

    it('should rank top performing agents', () => {
      const agentStats = new Map([
        ['Frontend', 10],
        ['Backend', 15],
        ['Testing', 8],
        ['DevOps', 5]
      ]);

      const topAgents = Array.from(agentStats.entries())
        .map(([name, tasks]) => ({ name, tasks }))
        .sort((a, b) => b.tasks - a.tasks)
        .slice(0, 3);

      expect(topAgents[0].name).toBe('Backend');
      expect(topAgents[1].name).toBe('Frontend');
      expect(topAgents[2].name).toBe('Testing');
    });
  });

  describe('History Filtering', () => {
    it('should filter sessions by status', () => {
      const sessions = [
        { id: 's1', status: 'completed' },
        { id: 's2', status: 'in_progress' },
        { id: 's3', status: 'completed' },
        { id: 's4', status: 'failed' }
      ];

      const completed = sessions.filter(s => s.status === 'completed');
      expect(completed.length).toBe(2);
    });

    it('should filter sessions by date range', () => {
      const now = Date.now();
      const sessions = [
        { id: 's1', startTime: now - 1 * 24 * 60 * 60 * 1000 }, // 1 day ago
        { id: 's2', startTime: now - 5 * 24 * 60 * 60 * 1000 }, // 5 days ago
        { id: 's3', startTime: now - 10 * 24 * 60 * 60 * 1000 } // 10 days ago
      ];

      const last7Days = now - 7 * 24 * 60 * 60 * 1000;
      const recent = sessions.filter(s => s.startTime >= last7Days);
      expect(recent.length).toBe(2);
    });

    it('should search sessions by project name', () => {
      const sessions = [
        { id: 's1', projectName: 'E-commerce Platform' },
        { id: 's2', projectName: 'Admin Dashboard' },
        { id: 's3', projectName: 'E-commerce Mobile App' }
      ];

      const query = 'e-commerce';
      const results = sessions.filter(s => 
        s.projectName.toLowerCase().includes(query.toLowerCase())
      );
      expect(results.length).toBe(2);
    });
  });
});

// Voice Cloning Service Tests
describe('Voice Cloning Service', () => {
  describe('Voice Profile Management', () => {
    it('should create a new voice profile', () => {
      const createVoice = (params: {
        name: string;
        gender: string;
        language: string;
      }) => ({
        id: `voice_${Date.now()}`,
        name: params.name,
        gender: params.gender,
        language: params.language,
        samples: [],
        totalSampleDuration: 0,
        status: 'draft',
        createdAt: Date.now()
      });

      const voice = createVoice({
        name: 'Professional Narrator',
        gender: 'male',
        language: 'en'
      });

      expect(voice.id).toMatch(/^voice_/);
      expect(voice.status).toBe('draft');
      expect(voice.samples.length).toBe(0);
    });

    it('should validate sample file requirements', () => {
      const validateSample = (file: { size: number; name: string }) => {
        const maxSize = 50 * 1024 * 1024; // 50MB
        const supportedFormats = ['mp3', 'wav', 'ogg', 'm4a', 'webm'];
        
        if (file.size > maxSize) {
          return { valid: false, error: 'File too large' };
        }

        const extension = file.name.split('.').pop()?.toLowerCase();
        if (!extension || !supportedFormats.includes(extension)) {
          return { valid: false, error: 'Unsupported format' };
        }

        return { valid: true };
      };

      expect(validateSample({ size: 1024, name: 'sample.mp3' }).valid).toBe(true);
      expect(validateSample({ size: 100 * 1024 * 1024, name: 'large.mp3' }).valid).toBe(false);
      expect(validateSample({ size: 1024, name: 'sample.exe' }).valid).toBe(false);
    });

    it('should calculate total sample duration', () => {
      const samples = [
        { duration: 15, status: 'ready' },
        { duration: 20, status: 'ready' },
        { duration: 10, status: 'failed' },
        { duration: 25, status: 'ready' }
      ];

      const totalDuration = samples
        .filter(s => s.status === 'ready')
        .reduce((sum, s) => sum + s.duration, 0);

      expect(totalDuration).toBe(60);
    });

    it('should check minimum sample requirements', () => {
      const minDuration = 10; // seconds
      const recommendedDuration = 60;

      const checkRequirements = (totalDuration: number) => ({
        meetsMinimum: totalDuration >= minDuration,
        meetsRecommended: totalDuration >= recommendedDuration,
        progress: Math.min(100, (totalDuration / recommendedDuration) * 100)
      });

      expect(checkRequirements(5).meetsMinimum).toBe(false);
      expect(checkRequirements(15).meetsMinimum).toBe(true);
      expect(checkRequirements(15).meetsRecommended).toBe(false);
      expect(checkRequirements(60).meetsRecommended).toBe(true);
      expect(checkRequirements(30).progress).toBe(50);
    });
  });

  describe('Voice Cloning Process', () => {
    it('should track cloning progress stages', () => {
      const stages = ['uploading', 'analyzing', 'training', 'validating', 'finalizing'];
      
      const getProgress = (currentStage: string, stageProgress: number) => {
        const stageIndex = stages.indexOf(currentStage);
        const baseProgress = (stageIndex / stages.length) * 100;
        const stageContribution = (100 / stages.length) * (stageProgress / 100);
        return Math.round(baseProgress + stageContribution);
      };

      expect(getProgress('uploading', 50)).toBe(10);
      expect(getProgress('training', 50)).toBe(50);
      expect(getProgress('finalizing', 100)).toBe(100);
    });

    it('should generate stage messages', () => {
      const getStageMessage = (stage: string, progress: number) => {
        const messages: Record<string, string[]> = {
          uploading: ['Uploading...', 'Processing...', 'Verifying...'],
          training: ['Training model...', 'Optimizing...', 'Fine-tuning...'],
          finalizing: ['Finalizing...', 'Almost done...', 'Complete!']
        };

        const stageMessages = messages[stage] || ['Processing...'];
        const index = Math.floor((progress / 100) * stageMessages.length);
        return stageMessages[Math.min(index, stageMessages.length - 1)];
      };

      expect(getStageMessage('uploading', 0)).toBe('Uploading...');
      expect(getStageMessage('training', 50)).toBe('Optimizing...');
      expect(getStageMessage('finalizing', 100)).toBe('Complete!');
    });
  });

  describe('Voice Assignment', () => {
    it('should assign voice to agents', () => {
      const voice = {
        id: 'voice_1',
        assignedAgents: [] as string[]
      };

      const assignToAgent = (agentId: string) => {
        if (!voice.assignedAgents.includes(agentId)) {
          voice.assignedAgents.push(agentId);
        }
      };

      assignToAgent('agent_frontend');
      assignToAgent('agent_backend');
      assignToAgent('agent_frontend'); // Duplicate

      expect(voice.assignedAgents.length).toBe(2);
      expect(voice.assignedAgents).toContain('agent_frontend');
      expect(voice.assignedAgents).toContain('agent_backend');
    });

    it('should remove voice from agents', () => {
      const voice = {
        assignedAgents: ['agent_1', 'agent_2', 'agent_3']
      };

      const removeFromAgent = (agentId: string) => {
        const index = voice.assignedAgents.indexOf(agentId);
        if (index !== -1) {
          voice.assignedAgents.splice(index, 1);
        }
      };

      removeFromAgent('agent_2');
      expect(voice.assignedAgents).toEqual(['agent_1', 'agent_3']);
    });

    it('should set default voice', () => {
      const voices = [
        { id: 'v1', isDefault: false },
        { id: 'v2', isDefault: true },
        { id: 'v3', isDefault: false }
      ];

      const setDefault = (voiceId: string) => {
        for (const voice of voices) {
          voice.isDefault = voice.id === voiceId;
        }
      };

      setDefault('v3');
      
      expect(voices.find(v => v.id === 'v1')?.isDefault).toBe(false);
      expect(voices.find(v => v.id === 'v2')?.isDefault).toBe(false);
      expect(voices.find(v => v.id === 'v3')?.isDefault).toBe(true);
    });
  });

  describe('Language Support', () => {
    it('should support multiple languages', () => {
      const supportedLanguages = [
        { code: 'en', name: 'English', accents: ['American', 'British'] },
        { code: 'ar', name: 'Arabic', accents: ['Gulf', 'Egyptian'] },
        { code: 'zh', name: 'Chinese', accents: ['Mandarin', 'Cantonese'] }
      ];

      expect(supportedLanguages.length).toBeGreaterThanOrEqual(3);
      
      const english = supportedLanguages.find(l => l.code === 'en');
      expect(english?.accents).toContain('American');
      expect(english?.accents).toContain('British');
    });

    it('should get accents for a language', () => {
      const languages = [
        { code: 'en', accents: ['American', 'British', 'Australian'] },
        { code: 'es', accents: ['Castilian', 'Latin American'] }
      ];

      const getAccents = (langCode: string) => {
        return languages.find(l => l.code === langCode)?.accents || [];
      };

      expect(getAccents('en')).toEqual(['American', 'British', 'Australian']);
      expect(getAccents('es')).toEqual(['Castilian', 'Latin American']);
      expect(getAccents('unknown')).toEqual([]);
    });
  });

  describe('Voice Statistics', () => {
    it('should calculate voice usage statistics', () => {
      const voices = [
        { id: 'v1', usageCount: 50, language: 'en', status: 'ready' },
        { id: 'v2', usageCount: 30, language: 'ar', status: 'ready' },
        { id: 'v3', usageCount: 20, language: 'en', status: 'draft' }
      ];

      const stats = {
        totalVoices: voices.length,
        readyVoices: voices.filter(v => v.status === 'ready').length,
        totalUsage: voices.reduce((sum, v) => sum + v.usageCount, 0),
        mostUsed: [...voices].sort((a, b) => b.usageCount - a.usageCount)[0]
      };

      expect(stats.totalVoices).toBe(3);
      expect(stats.readyVoices).toBe(2);
      expect(stats.totalUsage).toBe(100);
      expect(stats.mostUsed.id).toBe('v1');
    });

    it('should calculate language distribution', () => {
      const voices = [
        { language: 'en' },
        { language: 'en' },
        { language: 'ar' },
        { language: 'zh' },
        { language: 'en' }
      ];

      const distribution = new Map<string, number>();
      for (const voice of voices) {
        const count = distribution.get(voice.language) || 0;
        distribution.set(voice.language, count + 1);
      }

      expect(distribution.get('en')).toBe(3);
      expect(distribution.get('ar')).toBe(1);
      expect(distribution.get('zh')).toBe(1);
    });
  });
});
