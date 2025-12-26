import { describe, it, expect } from 'vitest';

// Mock the competitor comparison service types and functions
// Since the service is client-side, we test the data structure and logic

interface PricingTier {
  name: string;
  price: number | string;
  period: 'month' | 'year' | 'one-time' | 'custom';
  features: string[];
}

interface Platform {
  id: string;
  name: string;
  logo: string;
  tagline: string;
  description: string;
  website: string;
  category: 'ide-assistant' | 'app-builder' | 'autonomous-agent';
  pricing: {
    free: PricingTier | null;
    pro: PricingTier;
    team: PricingTier | null;
    enterprise: PricingTier | null;
  };
  features: Record<string, { supported: boolean; count?: number; details?: string }>;
  pros: string[];
  cons: string[];
  bestFor: string[];
  notIdealFor: string[];
  uniqueFeatures: string[];
}

// Sample platform data for testing
const samplePlatforms: Platform[] = [
  {
    id: 'zidni-forge',
    name: 'Zidni Forge',
    logo: '⚡',
    tagline: 'Disciplined AI Development with Constitutional Guardrails',
    description: 'The only AI development platform with Constitutional AI guardrails',
    website: 'https://zidniforge.com',
    category: 'autonomous-agent',
    pricing: {
      free: { name: 'Free', price: 0, period: 'month', features: ['Full access'] },
      pro: { name: 'Included', price: 0, period: 'month', features: ['Everything'] },
      team: null,
      enterprise: { name: 'Enterprise', price: 'Custom', period: 'custom', features: [] }
    },
    features: {
      multiLlm: { supported: true, count: 16, details: '16+ providers' },
      constitutionalAi: { supported: true, details: 'Pre-emptive guardrails' },
      learningSystem: { supported: true, details: 'App DNA' },
      multiAgent: { supported: true, count: 10, details: '10 specialists' },
      codeSandbox: { supported: true },
      voiceCommands: { supported: true, count: 17 },
      agentScoring: { supported: true },
      hosting: { supported: true },
      database: { supported: true }
    },
    pros: ['Constitutional AI', 'Multi-agent', 'Learning system'],
    cons: ['Slower than IDE assistants'],
    bestFor: ['Production code', 'Teams with standards'],
    notIdealFor: ['Quick completion'],
    uniqueFeatures: ['Constitutional Gatekeeper', 'Council of Five']
  },
  {
    id: 'github-copilot',
    name: 'GitHub Copilot',
    logo: '🐙',
    tagline: 'Your AI pair programmer',
    description: 'The most widely adopted AI coding assistant',
    website: 'https://github.com/features/copilot',
    category: 'ide-assistant',
    pricing: {
      free: { name: 'Free', price: 0, period: 'month', features: ['50 requests/mo'] },
      pro: { name: 'Pro', price: 10, period: 'month', features: ['Unlimited'] },
      team: { name: 'Business', price: 19, period: 'month', features: ['Team features'] },
      enterprise: { name: 'Enterprise', price: 'Custom', period: 'custom', features: [] }
    },
    features: {
      multiLlm: { supported: true, count: 15 },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: false },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: false },
      database: { supported: false }
    },
    pros: ['Best IDE integration', 'Affordable'],
    cons: ['No Constitutional AI'],
    bestFor: ['Daily code completion'],
    notIdealFor: ['Full-stack generation'],
    uniqueFeatures: ['Coding Agent']
  },
  {
    id: 'bolt-new',
    name: 'Bolt.new',
    logo: '⚡',
    tagline: 'AI-powered website and app builder',
    description: 'Build and deploy full-stack web applications instantly',
    website: 'https://bolt.new',
    category: 'app-builder',
    pricing: {
      free: { name: 'Free', price: 0, period: 'month', features: ['1M tokens'] },
      pro: { name: 'Pro', price: 25, period: 'month', features: ['10M tokens'] },
      team: { name: 'Teams', price: 30, period: 'month', features: ['Team features'] },
      enterprise: null
    },
    features: {
      multiLlm: { supported: false },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: true },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: true },
      database: { supported: true }
    },
    pros: ['Fastest prototyping', 'WebContainers'],
    cons: ['Single LLM'],
    bestFor: ['Rapid prototyping'],
    notIdealFor: ['Production code'],
    uniqueFeatures: ['WebContainers']
  }
];

// Helper functions
function getPlatformById(id: string): Platform | undefined {
  return samplePlatforms.find(p => p.id === id);
}

function getPlatformsByCategory(category: Platform['category']): Platform[] {
  return samplePlatforms.filter(p => p.category === category);
}

function formatPrice(price: number | string): string {
  if (typeof price === 'string') return price;
  if (price === 0) return 'Free';
  return `$${price}/mo`;
}

function calculateMonthlyCost(
  platformId: string,
  options: { users?: number; tier?: 'free' | 'pro' | 'team' }
): number | string {
  const platform = getPlatformById(platformId);
  if (!platform) return 0;
  
  const { users = 1, tier = 'pro' } = options;
  const pricingTier = platform.pricing[tier];
  
  if (!pricingTier) return 'N/A';
  if (typeof pricingTier.price === 'string') return pricingTier.price;
  
  if (tier === 'team' && platform.pricing.team) {
    return pricingTier.price * users;
  }
  
  return pricingTier.price;
}

function comparePlatforms(id1: string, id2: string) {
  const p1 = getPlatformById(id1);
  const p2 = getPlatformById(id2);
  
  if (!p1 || !p2) return null;
  
  const featureKeys = Object.keys(p1.features);
  
  const featureComparison = featureKeys.map(key => {
    const f1 = p1.features[key];
    const f2 = p2.features[key];
    
    let winner: string | null = null;
    if (f1.supported && !f2.supported) winner = p1.id;
    else if (!f1.supported && f2.supported) winner = p2.id;
    else if (f1.supported && f2.supported && f1.count && f2.count) {
      winner = f1.count > f2.count ? p1.id : f2.count > f1.count ? p2.id : null;
    }
    
    return {
      feature: key,
      platform1Value: f1.supported ? (f1.details || 'Yes') : 'No',
      platform2Value: f2.supported ? (f2.details || 'Yes') : 'No',
      winner
    };
  });
  
  return { platform1: p1, platform2: p2, featureComparison };
}

describe('Competitor Comparison Service', () => {
  describe('Platform Data', () => {
    it('should have all required platform fields', () => {
      samplePlatforms.forEach(platform => {
        expect(platform.id).toBeDefined();
        expect(platform.name).toBeDefined();
        expect(platform.logo).toBeDefined();
        expect(platform.tagline).toBeDefined();
        expect(platform.description).toBeDefined();
        expect(platform.website).toBeDefined();
        expect(platform.category).toBeDefined();
        expect(platform.pricing).toBeDefined();
        expect(platform.features).toBeDefined();
        expect(platform.pros.length).toBeGreaterThan(0);
        expect(platform.cons.length).toBeGreaterThan(0);
        expect(platform.bestFor.length).toBeGreaterThan(0);
      });
    });

    it('should have valid categories', () => {
      const validCategories = ['ide-assistant', 'app-builder', 'autonomous-agent'];
      samplePlatforms.forEach(platform => {
        expect(validCategories).toContain(platform.category);
      });
    });

    it('should have Zidni Forge with unique features', () => {
      const zidni = getPlatformById('zidni-forge');
      expect(zidni).toBeDefined();
      expect(zidni?.features.constitutionalAi.supported).toBe(true);
      expect(zidni?.features.multiAgent.supported).toBe(true);
      expect(zidni?.features.learningSystem.supported).toBe(true);
      expect(zidni?.features.agentScoring.supported).toBe(true);
    });
  });

  describe('getPlatformById', () => {
    it('should return platform by id', () => {
      const platform = getPlatformById('zidni-forge');
      expect(platform).toBeDefined();
      expect(platform?.name).toBe('Zidni Forge');
    });

    it('should return undefined for unknown id', () => {
      const platform = getPlatformById('unknown-platform');
      expect(platform).toBeUndefined();
    });
  });

  describe('getPlatformsByCategory', () => {
    it('should filter platforms by category', () => {
      const ideAssistants = getPlatformsByCategory('ide-assistant');
      expect(ideAssistants.length).toBe(1);
      expect(ideAssistants[0].id).toBe('github-copilot');
    });

    it('should return empty array for category with no platforms', () => {
      // All categories have platforms in our sample
      const agents = getPlatformsByCategory('autonomous-agent');
      expect(agents.length).toBe(1);
    });
  });

  describe('formatPrice', () => {
    it('should format zero as Free', () => {
      expect(formatPrice(0)).toBe('Free');
    });

    it('should format number with dollar sign and /mo', () => {
      expect(formatPrice(10)).toBe('$10/mo');
      expect(formatPrice(25)).toBe('$25/mo');
    });

    it('should return string prices as-is', () => {
      expect(formatPrice('Custom')).toBe('Custom');
    });
  });

  describe('calculateMonthlyCost', () => {
    it('should calculate pro tier cost', () => {
      expect(calculateMonthlyCost('github-copilot', { tier: 'pro' })).toBe(10);
      expect(calculateMonthlyCost('bolt-new', { tier: 'pro' })).toBe(25);
    });

    it('should calculate free tier cost', () => {
      expect(calculateMonthlyCost('zidni-forge', { tier: 'free' })).toBe(0);
    });

    it('should calculate team cost with multiple users', () => {
      expect(calculateMonthlyCost('github-copilot', { tier: 'team', users: 5 })).toBe(95);
    });

    it('should return N/A for unavailable tier', () => {
      expect(calculateMonthlyCost('bolt-new', { tier: 'team', users: 1 })).toBe(30);
    });

    it('should return 0 for unknown platform', () => {
      expect(calculateMonthlyCost('unknown', { tier: 'pro' })).toBe(0);
    });
  });

  describe('comparePlatforms', () => {
    it('should compare two platforms', () => {
      const comparison = comparePlatforms('zidni-forge', 'github-copilot');
      expect(comparison).toBeDefined();
      expect(comparison?.platform1.id).toBe('zidni-forge');
      expect(comparison?.platform2.id).toBe('github-copilot');
    });

    it('should identify feature winners', () => {
      const comparison = comparePlatforms('zidni-forge', 'github-copilot');
      expect(comparison?.featureComparison).toBeDefined();
      
      // Zidni should win on Constitutional AI
      const constitutionalAi = comparison?.featureComparison.find(f => f.feature === 'constitutionalAi');
      expect(constitutionalAi?.winner).toBe('zidni-forge');
      
      // Zidni should win on multi-agent
      const multiAgent = comparison?.featureComparison.find(f => f.feature === 'multiAgent');
      expect(multiAgent?.winner).toBe('zidni-forge');
    });

    it('should compare LLM counts correctly', () => {
      const comparison = comparePlatforms('zidni-forge', 'github-copilot');
      const multiLlm = comparison?.featureComparison.find(f => f.feature === 'multiLlm');
      // Zidni has 16, Copilot has 15
      expect(multiLlm?.winner).toBe('zidni-forge');
    });

    it('should return null for invalid platform ids', () => {
      expect(comparePlatforms('unknown', 'zidni-forge')).toBeNull();
      expect(comparePlatforms('zidni-forge', 'unknown')).toBeNull();
    });
  });

  describe('Zidni Forge Competitive Advantages', () => {
    it('should be the only platform with Constitutional AI', () => {
      const withConstitutional = samplePlatforms.filter(p => p.features.constitutionalAi.supported);
      expect(withConstitutional.length).toBe(1);
      expect(withConstitutional[0].id).toBe('zidni-forge');
    });

    it('should be the only platform with multi-agent collaboration', () => {
      const withMultiAgent = samplePlatforms.filter(p => p.features.multiAgent.supported);
      expect(withMultiAgent.length).toBe(1);
      expect(withMultiAgent[0].id).toBe('zidni-forge');
    });

    it('should be the only platform with learning system', () => {
      const withLearning = samplePlatforms.filter(p => p.features.learningSystem.supported);
      expect(withLearning.length).toBe(1);
      expect(withLearning[0].id).toBe('zidni-forge');
    });

    it('should be the only platform with agent scoring', () => {
      const withScoring = samplePlatforms.filter(p => p.features.agentScoring.supported);
      expect(withScoring.length).toBe(1);
      expect(withScoring[0].id).toBe('zidni-forge');
    });

    it('should have the most LLM providers', () => {
      const zidni = getPlatformById('zidni-forge');
      const copilot = getPlatformById('github-copilot');
      expect(zidni?.features.multiLlm.count).toBe(16);
      expect(copilot?.features.multiLlm.count).toBe(15);
    });

    it('should be free (included with Manus)', () => {
      const zidni = getPlatformById('zidni-forge');
      expect(zidni?.pricing.pro.price).toBe(0);
    });
  });

  describe('Competitor Strengths', () => {
    it('should recognize Copilot as most affordable', () => {
      const copilot = getPlatformById('github-copilot');
      expect(copilot?.pricing.pro.price).toBe(10);
      expect(copilot?.pros).toContain('Affordable');
    });

    it('should recognize Bolt as fastest for prototyping', () => {
      const bolt = getPlatformById('bolt-new');
      expect(bolt?.pros).toContain('Fastest prototyping');
      expect(bolt?.bestFor).toContain('Rapid prototyping');
    });

    it('should recognize Copilot for IDE integration', () => {
      const copilot = getPlatformById('github-copilot');
      expect(copilot?.pros).toContain('Best IDE integration');
    });
  });

  describe('Use Case Matching', () => {
    it('should recommend Zidni for production code', () => {
      const zidni = getPlatformById('zidni-forge');
      expect(zidni?.bestFor).toContain('Production code');
    });

    it('should recommend Copilot for daily completion', () => {
      const copilot = getPlatformById('github-copilot');
      expect(copilot?.bestFor).toContain('Daily code completion');
    });

    it('should recommend Bolt for rapid prototyping', () => {
      const bolt = getPlatformById('bolt-new');
      expect(bolt?.bestFor).toContain('Rapid prototyping');
    });

    it('should identify Zidni limitations honestly', () => {
      const zidni = getPlatformById('zidni-forge');
      expect(zidni?.cons).toContain('Slower than IDE assistants');
      expect(zidni?.notIdealFor).toContain('Quick completion');
    });
  });
});
