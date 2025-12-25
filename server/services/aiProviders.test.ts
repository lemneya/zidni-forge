import { describe, it, expect } from 'vitest';
import {
  getAllProviders,
  getProvidersByCategory,
  getActiveProviders,
  getProviderById,
  getMCPProviders,
  getProvidersByQuality,
  getProvidersBySpeed,
  getProvidersByCapability,
  getRecommendedProvider,
  getProviderTooltip,
  getCategoriesWithCounts,
  AI_PROVIDERS
} from './aiProviders.service';

describe('AI Providers Service', () => {
  describe('getAllProviders', () => {
    it('should return all providers', () => {
      const providers = getAllProviders();
      expect(providers.length).toBeGreaterThan(0);
      expect(providers).toEqual(AI_PROVIDERS);
    });

    it('should have required fields for each provider', () => {
      const providers = getAllProviders();
      providers.forEach(provider => {
        expect(provider.id).toBeDefined();
        expect(provider.name).toBeDefined();
        expect(provider.category).toBeDefined();
        expect(provider.categories).toBeDefined();
        expect(provider.status).toBeDefined();
        expect(provider.tagline).toBeDefined();
        expect(provider.description).toBeDefined();
        expect(provider.bestFor).toBeDefined();
        expect(provider.limitations).toBeDefined();
        expect(provider.capabilities).toBeDefined();
        expect(provider.speedRating).toBeDefined();
        expect(provider.qualityTier).toBeDefined();
      });
    });
  });

  describe('getProvidersByCategory', () => {
    it('should return voice providers', () => {
      const voiceProviders = getProvidersByCategory('voice');
      expect(voiceProviders.length).toBeGreaterThan(0);
      voiceProviders.forEach(p => {
        expect(p.categories).toContain('voice');
      });
    });

    it('should return image providers', () => {
      const imageProviders = getProvidersByCategory('image');
      expect(imageProviders.length).toBeGreaterThan(0);
      imageProviders.forEach(p => {
        expect(p.categories).toContain('image');
      });
    });

    it('should return video providers', () => {
      const videoProviders = getProvidersByCategory('video');
      expect(videoProviders.length).toBeGreaterThan(0);
      videoProviders.forEach(p => {
        expect(p.categories).toContain('video');
      });
    });

    it('should return music providers', () => {
      const musicProviders = getProvidersByCategory('music');
      expect(musicProviders.length).toBeGreaterThan(0);
      musicProviders.forEach(p => {
        expect(p.categories).toContain('music');
      });
    });

    it('should return multi-modal providers', () => {
      const multiModalProviders = getProvidersByCategory('multi-modal');
      expect(multiModalProviders.length).toBeGreaterThan(0);
      multiModalProviders.forEach(p => {
        expect(p.categories).toContain('multi-modal');
      });
    });
  });

  describe('getActiveProviders', () => {
    it('should return only active providers', () => {
      const activeProviders = getActiveProviders();
      activeProviders.forEach(p => {
        expect(p.status).toBe('active');
      });
    });

    it('should not include coming_soon providers', () => {
      const activeProviders = getActiveProviders();
      const comingSoonIds = AI_PROVIDERS.filter(p => p.status === 'coming_soon').map(p => p.id);
      activeProviders.forEach(p => {
        expect(comingSoonIds).not.toContain(p.id);
      });
    });
  });

  describe('getProviderById', () => {
    it('should return a provider by ID', () => {
      const provider = getProviderById('minimax-voice');
      expect(provider).toBeDefined();
      expect(provider?.name).toBe('MiniMax Voice');
    });

    it('should return undefined for non-existent ID', () => {
      const provider = getProviderById('non-existent');
      expect(provider).toBeUndefined();
    });
  });

  describe('getMCPProviders', () => {
    it('should return providers with MCP integration', () => {
      const mcpProviders = getMCPProviders();
      expect(mcpProviders.length).toBeGreaterThan(0);
      mcpProviders.forEach(p => {
        expect(p.mcpServer).toBeDefined();
      });
    });

    it('should include MiniMax providers', () => {
      const mcpProviders = getMCPProviders();
      const minimaxProviders = mcpProviders.filter(p => p.mcpServer === 'minimax');
      expect(minimaxProviders.length).toBeGreaterThan(0);
    });
  });

  describe('getProvidersByQuality', () => {
    it('should return enterprise tier providers', () => {
      const enterpriseProviders = getProvidersByQuality('enterprise');
      expect(enterpriseProviders.length).toBeGreaterThan(0);
      enterpriseProviders.forEach(p => {
        expect(p.qualityTier).toBe('enterprise');
      });
    });

    it('should return professional tier providers', () => {
      const professionalProviders = getProvidersByQuality('professional');
      expect(professionalProviders.length).toBeGreaterThan(0);
      professionalProviders.forEach(p => {
        expect(p.qualityTier).toBe('professional');
      });
    });
  });

  describe('getProvidersBySpeed', () => {
    it('should return instant speed providers', () => {
      const instantProviders = getProvidersBySpeed('instant');
      instantProviders.forEach(p => {
        expect(p.speedRating).toBe('instant');
      });
    });

    it('should return fast speed providers', () => {
      const fastProviders = getProvidersBySpeed('fast');
      expect(fastProviders.length).toBeGreaterThan(0);
      fastProviders.forEach(p => {
        expect(p.speedRating).toBe('fast');
      });
    });
  });

  describe('getProvidersByCapability', () => {
    it('should return providers with text-to-speech capability', () => {
      const ttsProviders = getProvidersByCapability('tts');
      expect(ttsProviders.length).toBeGreaterThan(0);
      ttsProviders.forEach(p => {
        const hasTTS = p.capabilities.some(c => c.id === 'tts');
        expect(hasTTS).toBe(true);
      });
    });

    it('should return providers with text-to-image capability', () => {
      const t2iProviders = getProvidersByCapability('text-to-image');
      expect(t2iProviders.length).toBeGreaterThan(0);
      t2iProviders.forEach(p => {
        const hasT2I = p.capabilities.some(c => c.id === 'text-to-image');
        expect(hasT2I).toBe(true);
      });
    });

    it('should return providers with voice cloning capability', () => {
      const voiceCloneProviders = getProvidersByCapability('voice-clone');
      expect(voiceCloneProviders.length).toBeGreaterThan(0);
    });
  });

  describe('getRecommendedProvider', () => {
    it('should return a provider for voice category', () => {
      const provider = getRecommendedProvider('voice');
      expect(provider).toBeDefined();
      expect(provider?.categories).toContain('voice');
    });

    it('should return a provider for image category', () => {
      const provider = getRecommendedProvider('image');
      expect(provider).toBeDefined();
      expect(provider?.categories).toContain('image');
    });

    it('should prioritize speed when requested', () => {
      const provider = getRecommendedProvider('voice', 'speed');
      expect(provider).toBeDefined();
      // Should be one of the faster providers
      expect(['instant', 'fast']).toContain(provider?.speedRating);
    });

    it('should prioritize quality when requested', () => {
      const provider = getRecommendedProvider('image', 'quality');
      expect(provider).toBeDefined();
      expect(provider?.qualityTier).toBe('enterprise');
    });

    it('should prioritize cost (MCP providers) when requested', () => {
      const provider = getRecommendedProvider('voice', 'cost');
      expect(provider).toBeDefined();
      // Should prefer MCP provider if available
      if (provider?.mcpServer) {
        expect(provider.mcpServer).toBeDefined();
      }
    });
  });

  describe('getProviderTooltip', () => {
    it('should return tooltip content for a provider', () => {
      const tooltip = getProviderTooltip('minimax-voice');
      expect(tooltip).toBeDefined();
      expect(tooltip?.title).toBe('MiniMax Voice');
      expect(tooltip?.tagline).toBeDefined();
      expect(tooltip?.description).toBeDefined();
      expect(tooltip?.bestFor).toBeDefined();
      expect(tooltip?.limitations).toBeDefined();
      expect(tooltip?.speed).toBeDefined();
      expect(tooltip?.quality).toBeDefined();
    });

    it('should return undefined for non-existent provider', () => {
      const tooltip = getProviderTooltip('non-existent');
      expect(tooltip).toBeUndefined();
    });
  });

  describe('getCategoriesWithCounts', () => {
    it('should return all categories with counts', () => {
      const categories = getCategoriesWithCounts();
      expect(categories.length).toBeGreaterThan(0);
      
      const categoryNames = categories.map(c => c.category);
      expect(categoryNames).toContain('voice');
      expect(categoryNames).toContain('image');
      expect(categoryNames).toContain('video');
      expect(categoryNames).toContain('music');
    });

    it('should have count and activeCount for each category', () => {
      const categories = getCategoriesWithCounts();
      categories.forEach(cat => {
        expect(cat.count).toBeGreaterThanOrEqual(0);
        expect(cat.activeCount).toBeGreaterThanOrEqual(0);
        expect(cat.activeCount).toBeLessThanOrEqual(cat.count);
      });
    });
  });

  describe('Provider Data Integrity', () => {
    it('should have unique IDs for all providers', () => {
      const ids = AI_PROVIDERS.map(p => p.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have at least one capability per provider', () => {
      AI_PROVIDERS.forEach(provider => {
        expect(provider.capabilities.length).toBeGreaterThan(0);
      });
    });

    it('should have valid category references', () => {
      const validCategories = ['voice', 'image', 'video', 'music', '3d', 'multi-modal'];
      AI_PROVIDERS.forEach(provider => {
        expect(validCategories).toContain(provider.category);
        provider.categories.forEach(cat => {
          expect(validCategories).toContain(cat);
        });
      });
    });

    it('should have valid status values', () => {
      const validStatuses = ['active', 'coming_soon', 'beta', 'deprecated'];
      AI_PROVIDERS.forEach(provider => {
        expect(validStatuses).toContain(provider.status);
      });
    });

    it('should have valid speed ratings', () => {
      const validSpeeds = ['instant', 'fast', 'medium', 'slow'];
      AI_PROVIDERS.forEach(provider => {
        expect(validSpeeds).toContain(provider.speedRating);
      });
    });

    it('should have valid quality tiers', () => {
      const validTiers = ['standard', 'professional', 'enterprise'];
      AI_PROVIDERS.forEach(provider => {
        expect(validTiers).toContain(provider.qualityTier);
      });
    });
  });

  describe('Specific Provider Tests', () => {
    it('should have MiniMax voice provider with correct capabilities', () => {
      const provider = getProviderById('minimax-voice');
      expect(provider).toBeDefined();
      expect(provider?.mcpServer).toBe('minimax');
      expect(provider?.capabilities.map(c => c.id)).toContain('tts');
      expect(provider?.capabilities.map(c => c.id)).toContain('voice-clone');
    });

    it('should have ElevenLabs provider with sound effects capability', () => {
      const provider = getProviderById('elevenlabs');
      expect(provider).toBeDefined();
      expect(provider?.capabilities.map(c => c.id)).toContain('sound-effects');
    });

    it('should have Stability AI provider with inpainting capability', () => {
      const provider = getProviderById('stability-ai');
      expect(provider).toBeDefined();
      expect(provider?.capabilities.map(c => c.id)).toContain('inpainting');
    });

    it('should have Suno provider with lyrics-to-song capability', () => {
      const provider = getProviderById('suno');
      expect(provider).toBeDefined();
      expect(provider?.capabilities.map(c => c.id)).toContain('lyrics-to-song');
    });

    it('should have Runway provider with motion-brush capability', () => {
      const provider = getProviderById('runway');
      expect(provider).toBeDefined();
      expect(provider?.capabilities.map(c => c.id)).toContain('motion-brush');
    });
  });
});
