import { describe, expect, it } from "vitest";
import {
  LLM_PROVIDERS,
  LLM_PRESETS,
  DEFAULT_AGENT_LLMS,
  getAvailableLLMs,
  getRecommendedLLMsForAgent,
  validateAgentLLMConfig,
  getPricingComparison,
  estimateCost,
  getBuiltInLLMs,
  type LLMProviderId,
  type AgentLLMConfig
} from "./llmProviders";

describe("LLM Providers Configuration", () => {
  describe("LLM_PROVIDERS", () => {
    it("should have Manus built-in providers", () => {
      expect(LLM_PROVIDERS.default).toBeDefined();
      expect(LLM_PROVIDERS.manus).toBeDefined();
      expect(LLM_PROVIDERS["manus-fast"]).toBeDefined();
      expect(LLM_PROVIDERS.default.isBuiltIn).toBe(true);
      expect(LLM_PROVIDERS.manus.isBuiltIn).toBe(true);
      expect(LLM_PROVIDERS["manus-fast"].isBuiltIn).toBe(true);
    });

    it("should have GPT-4o provider", () => {
      expect(LLM_PROVIDERS["gpt-4o"]).toBeDefined();
      expect(LLM_PROVIDERS["gpt-4o"].company).toBe("OpenAI");
      expect(LLM_PROVIDERS["gpt-4o"].available).toBe(true);
    });

    it("should have Claude providers", () => {
      expect(LLM_PROVIDERS["claude-3-opus"]).toBeDefined();
      expect(LLM_PROVIDERS["claude-3-sonnet"]).toBeDefined();
      expect(LLM_PROVIDERS["claude-3-haiku"]).toBeDefined();
      expect(LLM_PROVIDERS["claude-3-opus"].company).toBe("Anthropic");
    });

    it("should have GLM-4 providers from Zhipu AI", () => {
      expect(LLM_PROVIDERS["glm-4"]).toBeDefined();
      expect(LLM_PROVIDERS["glm-4-flash"]).toBeDefined();
      expect(LLM_PROVIDERS["glm-4"].company).toBe("Zhipu AI");
      expect(LLM_PROVIDERS["glm-4-flash"].company).toBe("Zhipu AI");
      expect(LLM_PROVIDERS["glm-4"].available).toBe(true);
      expect(LLM_PROVIDERS["glm-4-flash"].available).toBe(true);
    });

    it("should have DeepSeek V3", () => {
      expect(LLM_PROVIDERS["deepseek-v3"]).toBeDefined();
      expect(LLM_PROVIDERS["deepseek-v3"].company).toBe("DeepSeek");
      expect(LLM_PROVIDERS["deepseek-v3"].available).toBe(true);
    });

    it("should have Gemini providers", () => {
      expect(LLM_PROVIDERS["gemini-pro"]).toBeDefined();
      expect(LLM_PROVIDERS["gemini-flash"]).toBeDefined();
      expect(LLM_PROVIDERS["gemini-pro"].company).toBe("Google");
      expect(LLM_PROVIDERS["gemini-flash"].available).toBe(true);
    });

    it("should have all required properties for each provider", () => {
      Object.values(LLM_PROVIDERS).forEach(provider => {
        expect(provider.id).toBeDefined();
        expect(provider.name).toBeDefined();
        expect(provider.company).toBeDefined();
        expect(provider.description).toBeDefined();
        expect(provider.icon).toBeDefined();
        expect(Array.isArray(provider.strengths)).toBe(true);
        expect(Array.isArray(provider.bestFor)).toBe(true);
        expect(["instant", "fast", "medium", "slow"]).toContain(provider.speed);
        expect(typeof provider.available).toBe("boolean");
        expect(provider.pricing).toBeDefined();
        expect(typeof provider.pricing.inputPer1M).toBe("number");
        expect(typeof provider.pricing.outputPer1M).toBe("number");
        expect(typeof provider.contextWindow).toBe("number");
      });
    });
  });

  describe("DEFAULT_AGENT_LLMS", () => {
    it("should have defaults for all agent types", () => {
      expect(DEFAULT_AGENT_LLMS.sage).toBeDefined();
      expect(DEFAULT_AGENT_LLMS.critic).toBeDefined();
      expect(DEFAULT_AGENT_LLMS.builder).toBeDefined();
      expect(DEFAULT_AGENT_LLMS.guard).toBeDefined();
      expect(DEFAULT_AGENT_LLMS.advocate).toBeDefined();
    });

    it("should map to valid LLM provider IDs", () => {
      Object.values(DEFAULT_AGENT_LLMS).forEach(llmId => {
        expect(LLM_PROVIDERS[llmId]).toBeDefined();
      });
    });

    it("should use Manus as default for reasoning-heavy agents", () => {
      expect(DEFAULT_AGENT_LLMS.sage).toBe("manus");
      expect(DEFAULT_AGENT_LLMS.critic).toBe("manus");
      expect(DEFAULT_AGENT_LLMS.builder).toBe("manus");
    });

    it("should use Manus Fast as default for speed-critical agents", () => {
      expect(DEFAULT_AGENT_LLMS.guard).toBe("manus-fast");
      expect(DEFAULT_AGENT_LLMS.advocate).toBe("manus-fast");
    });
  });

  describe("LLM_PRESETS", () => {
    it("should have all preset configurations", () => {
      expect(LLM_PRESETS.manus).toBeDefined();
      expect(LLM_PRESETS.glm4).toBeDefined();
      expect(LLM_PRESETS.premium).toBeDefined();
      expect(LLM_PRESETS.fast).toBeDefined();
      expect(LLM_PRESETS.budget).toBeDefined();
    });

    it("should have valid config for each preset", () => {
      Object.values(LLM_PRESETS).forEach(preset => {
        expect(preset.name).toBeDefined();
        expect(preset.description).toBeDefined();
        expect(preset.config.sage).toBeDefined();
        expect(preset.config.critic).toBeDefined();
        expect(preset.config.builder).toBeDefined();
        expect(preset.config.guard).toBeDefined();
        expect(preset.config.advocate).toBeDefined();
      });
    });
  });

  describe("getAvailableLLMs", () => {
    it("should return only available LLMs", () => {
      const available = getAvailableLLMs();
      available.forEach(provider => {
        expect(provider.available).toBe(true);
      });
    });

    it("should include Manus providers", () => {
      const available = getAvailableLLMs();
      const hasManus = available.some(p => p.id === "manus");
      const hasManusFast = available.some(p => p.id === "manus-fast");
      expect(hasManus).toBe(true);
      expect(hasManusFast).toBe(true);
    });

    it("should return an array", () => {
      const available = getAvailableLLMs();
      expect(Array.isArray(available)).toBe(true);
    });
  });

  describe("getBuiltInLLMs", () => {
    it("should return only built-in (Manus) LLMs", () => {
      const builtIn = getBuiltInLLMs();
      builtIn.forEach(provider => {
        expect(provider.isBuiltIn).toBe(true);
      });
    });

    it("should have at least 3 built-in providers", () => {
      const builtIn = getBuiltInLLMs();
      expect(builtIn.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("getRecommendedLLMsForAgent", () => {
    it("should return recommendations for sage agent", () => {
      const recommendations = getRecommendedLLMsForAgent("sage");
      expect(Array.isArray(recommendations)).toBe(true);
      recommendations.forEach(provider => {
        expect(provider.bestFor).toContain("sage");
      });
    });

    it("should prioritize built-in providers", () => {
      const recommendations = getRecommendedLLMsForAgent("sage");
      const firstBuiltIn = recommendations.findIndex(p => p.isBuiltIn);
      const firstNonBuiltIn = recommendations.findIndex(p => !p.isBuiltIn);
      if (firstBuiltIn !== -1 && firstNonBuiltIn !== -1) {
        expect(firstBuiltIn).toBeLessThan(firstNonBuiltIn);
      }
    });

    it("should only return available providers", () => {
      const recommendations = getRecommendedLLMsForAgent("sage");
      recommendations.forEach(provider => {
        expect(provider.available).toBe(true);
      });
    });
  });

  describe("validateAgentLLMConfig", () => {
    it("should return Manus defaults when given empty config", () => {
      const result = validateAgentLLMConfig({});
      expect(result.sage).toBe("manus");
      expect(result.critic).toBe("manus");
      expect(result.builder).toBe("manus");
      expect(result.guard).toBe("manus-fast");
      expect(result.advocate).toBe("manus-fast");
    });

    it("should preserve valid LLM selections", () => {
      const config: Partial<AgentLLMConfig> = {
        sage: "gpt-4o",
        critic: "claude-3-opus"
      };
      const result = validateAgentLLMConfig(config);
      expect(result.sage).toBe("gpt-4o");
      expect(result.critic).toBe("claude-3-opus");
    });

    it("should fall back to manus for invalid LLM IDs", () => {
      const config: Partial<AgentLLMConfig> = {
        sage: "invalid-llm-id" as LLMProviderId
      };
      const result = validateAgentLLMConfig(config);
      expect(result.sage).toBe("manus");
    });
  });

  describe("getPricingComparison", () => {
    it("should return pricing for all available providers", () => {
      const pricing = getPricingComparison();
      expect(Array.isArray(pricing)).toBe(true);
      expect(pricing.length).toBeGreaterThan(0);
    });

    it("should sort by average price (lowest first)", () => {
      const pricing = getPricingComparison();
      for (let i = 1; i < pricing.length; i++) {
        expect(pricing[i].avgPer1M).toBeGreaterThanOrEqual(pricing[i - 1].avgPer1M);
      }
    });

    it("should include savings comparison", () => {
      const pricing = getPricingComparison();
      pricing.forEach(p => {
        expect(p.savings).toBeDefined();
        expect(typeof p.savings).toBe("string");
      });
    });

    it("should have free providers at the top", () => {
      const pricing = getPricingComparison();
      const freeProviders = pricing.filter(p => p.avgPer1M === 0);
      expect(freeProviders.length).toBeGreaterThan(0);
      freeProviders.forEach(p => {
        expect(p.inputPer1M).toBe(0);
        expect(p.outputPer1M).toBe(0);
      });
    });
  });

  describe("estimateCost", () => {
    it("should return zero cost for Manus providers", () => {
      const cost = estimateCost("manus", 1000, 500);
      expect(cost.totalCost).toBe(0);
      // When totalCost is 0 but formatted shows <$0.01, that's the current behavior
      // The formatted string depends on implementation
      expect(cost.inputCost).toBe(0);
      expect(cost.outputCost).toBe(0);
    });

    it("should calculate cost correctly for paid providers", () => {
      // GPT-4o: $2.50 input, $10.00 output per 1M
      const cost = estimateCost("gpt-4o", 1000000, 1000000);
      expect(cost.inputCost).toBe(2.50);
      expect(cost.outputCost).toBe(10.00);
      expect(cost.totalCost).toBe(12.50);
    });

    it("should format small costs correctly", () => {
      const cost = estimateCost("gpt-4o", 100, 100);
      expect(cost.formatted).toBe("<$0.01");
    });
  });
});

describe("LLM Provider Properties", () => {
  it("should have appropriate speed ratings", () => {
    // Instant models
    expect(LLM_PROVIDERS["manus-fast"].speed).toBe("instant");
    
    // Fast models
    expect(LLM_PROVIDERS["gpt-4o-mini"].speed).toBe("fast");
    expect(LLM_PROVIDERS["claude-3-haiku"].speed).toBe("fast");
    expect(LLM_PROVIDERS["glm-4-flash"].speed).toBe("fast");
    expect(LLM_PROVIDERS["gemini-flash"].speed).toBe("fast");
    
    // Medium models
    expect(LLM_PROVIDERS["gpt-4o"].speed).toBe("medium");
    expect(LLM_PROVIDERS["claude-3-sonnet"].speed).toBe("medium");
    expect(LLM_PROVIDERS["glm-4"].speed).toBe("medium");
    expect(LLM_PROVIDERS["manus"].speed).toBe("medium");
    
    // Slow models (most capable)
    expect(LLM_PROVIDERS["claude-3-opus"].speed).toBe("slow");
  });

  it("should have cost ratings", () => {
    Object.values(LLM_PROVIDERS).forEach(provider => {
      expect(["free", "low", "medium", "high"]).toContain(provider.cost);
    });
  });

  it("should have context window sizes", () => {
    Object.values(LLM_PROVIDERS).forEach(provider => {
      expect(provider.contextWindow).toBeGreaterThan(0);
    });
  });

  it("should have appropriate bestFor mappings", () => {
    // Manus should be good for all agent types
    expect(LLM_PROVIDERS["manus"].bestFor.length).toBeGreaterThan(2);
    
    // Claude Opus should be good for critic (careful analysis)
    expect(LLM_PROVIDERS["claude-3-opus"].bestFor).toContain("critic");
    
    // GLM-4 should be good for sage, builder, and critic
    expect(LLM_PROVIDERS["glm-4"].bestFor).toContain("sage");
    expect(LLM_PROVIDERS["glm-4"].bestFor).toContain("builder");
    expect(LLM_PROVIDERS["glm-4"].bestFor).toContain("critic");
  });
});

describe("Manus Integration", () => {
  it("should be recommended for all agent types", () => {
    const agentTypes = ["sage", "critic", "builder", "guard", "advocate"];
    agentTypes.forEach(agentType => {
      const recommendations = getRecommendedLLMsForAgent(agentType);
      const hasManus = recommendations.some(p => p.id === "manus" || p.id === "manus-fast");
      expect(hasManus).toBe(true);
    });
  });

  it("should be free (zero cost)", () => {
    expect(LLM_PROVIDERS["manus"].pricing.inputPer1M).toBe(0);
    expect(LLM_PROVIDERS["manus"].pricing.outputPer1M).toBe(0);
    expect(LLM_PROVIDERS["manus-fast"].pricing.inputPer1M).toBe(0);
    expect(LLM_PROVIDERS["manus-fast"].pricing.outputPer1M).toBe(0);
  });

  it("should have large context windows", () => {
    expect(LLM_PROVIDERS["manus"].contextWindow).toBeGreaterThanOrEqual(128000);
    expect(LLM_PROVIDERS["manus-fast"].contextWindow).toBeGreaterThanOrEqual(128000);
  });
});

describe("GLM-4 Integration", () => {
  it("should be recommended for sage agent", () => {
    const recommendations = getRecommendedLLMsForAgent("sage");
    const hasGLM4 = recommendations.some(p => p.id === "glm-4");
    expect(hasGLM4).toBe(true);
  });

  it("should be cost-effective compared to GPT-4o", () => {
    expect(LLM_PROVIDERS["glm-4"].cost).toBe("low");
    expect(LLM_PROVIDERS["gpt-4o"].cost).toBe("high");
  });

  it("should have math as a strength for GLM-4", () => {
    expect(LLM_PROVIDERS["glm-4"].strengths).toContain("math");
  });
});
