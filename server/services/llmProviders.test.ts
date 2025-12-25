import { describe, expect, it } from "vitest";
import {
  LLM_PROVIDERS,
  DEFAULT_AGENT_LLMS,
  getAvailableLLMs,
  getRecommendedLLMsForAgent,
  validateAgentLLMConfig,
  type LLMProviderId,
  type AgentLLMConfig
} from "./llmProviders";

describe("LLM Providers Configuration", () => {
  describe("LLM_PROVIDERS", () => {
    it("should have a default provider", () => {
      expect(LLM_PROVIDERS.default).toBeDefined();
      expect(LLM_PROVIDERS.default.name).toBe("Default (Built-in)");
      expect(LLM_PROVIDERS.default.available).toBe(true);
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

    it("should have GLM-4 with strong reasoning and coding strengths", () => {
      const glm4 = LLM_PROVIDERS["glm-4"];
      expect(glm4.strengths).toContain("reasoning");
      expect(glm4.strengths).toContain("coding");
      expect(glm4.strengths).toContain("cost-effective");
      expect(glm4.cost).toBe("low");
    });

    it("should have GLM-4 Flash optimized for speed", () => {
      const glm4Flash = LLM_PROVIDERS["glm-4-flash"];
      expect(glm4Flash.speed).toBe("fast");
      expect(glm4Flash.cost).toBe("low");
      expect(glm4Flash.strengths).toContain("speed");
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
        expect(["fast", "medium", "slow"]).toContain(provider.speed);
        expect(typeof provider.available).toBe("boolean");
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

    it("should use GLM-4 as default for reasoning-heavy agents", () => {
      expect(DEFAULT_AGENT_LLMS.sage).toBe("glm-4");
      expect(DEFAULT_AGENT_LLMS.critic).toBe("glm-4");
      expect(DEFAULT_AGENT_LLMS.builder).toBe("glm-4");
    });

    it("should use GLM-4 Flash as default for speed-critical agents", () => {
      expect(DEFAULT_AGENT_LLMS.guard).toBe("glm-4-flash");
      expect(DEFAULT_AGENT_LLMS.advocate).toBe("glm-4-flash");
    });
  });

  describe("getAvailableLLMs", () => {
    it("should return only available LLMs", () => {
      const available = getAvailableLLMs();
      available.forEach(provider => {
        expect(provider.available).toBe(true);
      });
    });

    it("should include the default provider", () => {
      const available = getAvailableLLMs();
      const hasDefault = available.some(p => p.id === "default");
      expect(hasDefault).toBe(true);
    });

    it("should return an array", () => {
      const available = getAvailableLLMs();
      expect(Array.isArray(available)).toBe(true);
    });
  });

  describe("getRecommendedLLMsForAgent", () => {
    it("should return recommendations for sage agent", () => {
      const recommendations = getRecommendedLLMsForAgent("sage");
      expect(Array.isArray(recommendations)).toBe(true);
      // Sage should have strategic thinking LLMs recommended
      recommendations.forEach(provider => {
        expect(provider.bestFor).toContain("sage");
      });
    });

    it("should return recommendations for critic agent", () => {
      const recommendations = getRecommendedLLMsForAgent("critic");
      expect(Array.isArray(recommendations)).toBe(true);
      recommendations.forEach(provider => {
        expect(provider.bestFor).toContain("critic");
      });
    });

    it("should return recommendations for builder agent", () => {
      const recommendations = getRecommendedLLMsForAgent("builder");
      expect(Array.isArray(recommendations)).toBe(true);
      recommendations.forEach(provider => {
        expect(provider.bestFor).toContain("builder");
      });
    });

    it("should only return available providers", () => {
      const recommendations = getRecommendedLLMsForAgent("sage");
      recommendations.forEach(provider => {
        expect(provider.available).toBe(true);
      });
    });
  });

  describe("validateAgentLLMConfig", () => {
    it("should return defaults when given empty config", () => {
      const result = validateAgentLLMConfig({});
      expect(result.sage).toBe("default");
      expect(result.critic).toBe("default");
      expect(result.builder).toBe("default");
      expect(result.guard).toBe("default");
      expect(result.advocate).toBe("default");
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

    it("should fall back to default for invalid LLM IDs", () => {
      const config: Partial<AgentLLMConfig> = {
        sage: "invalid-llm-id" as LLMProviderId
      };
      const result = validateAgentLLMConfig(config);
      expect(result.sage).toBe("default");
    });

    it("should fill in missing agent configs with defaults", () => {
      const config: Partial<AgentLLMConfig> = {
        sage: "gpt-4o"
      };
      const result = validateAgentLLMConfig(config);
      expect(result.sage).toBe("gpt-4o");
      expect(result.critic).toBe("default");
      expect(result.builder).toBe("default");
      expect(result.guard).toBe("default");
      expect(result.advocate).toBe("default");
    });

    it("should handle full valid config", () => {
      const config: AgentLLMConfig = {
        sage: "gpt-4o",
        critic: "claude-3-opus",
        builder: "gpt-4o-mini",
        guard: "claude-3-sonnet",
        advocate: "gpt-4o"
      };
      const result = validateAgentLLMConfig(config);
      expect(result).toEqual(config);
    });
  });
});

describe("LLM Provider Properties", () => {
  it("should have appropriate speed ratings", () => {
    // Fast models
    expect(LLM_PROVIDERS["gpt-4o-mini"].speed).toBe("fast");
    expect(LLM_PROVIDERS["claude-3-haiku"].speed).toBe("fast");
    expect(LLM_PROVIDERS["glm-4-flash"].speed).toBe("fast");
    
    // Medium models
    expect(LLM_PROVIDERS["gpt-4o"].speed).toBe("medium");
    expect(LLM_PROVIDERS["claude-3-sonnet"].speed).toBe("medium");
    expect(LLM_PROVIDERS["glm-4"].speed).toBe("medium");
    
    // Slow models (most capable)
    expect(LLM_PROVIDERS["claude-3-opus"].speed).toBe("slow");
  });

  it("should have cost ratings", () => {
    Object.values(LLM_PROVIDERS).forEach(provider => {
      expect(["free", "low", "medium", "high", "$", "$$", "$$$"]).toContain(provider.cost);
    });
  });

  it("should have appropriate bestFor mappings", () => {
    // GPT-4o should be good for multiple agent types
    expect(LLM_PROVIDERS["gpt-4o"].bestFor.length).toBeGreaterThan(0);
    
    // Claude Opus should be good for critic (careful analysis)
    expect(LLM_PROVIDERS["claude-3-opus"].bestFor).toContain("critic");
    
    // GLM-4 should be good for sage, builder, and critic
    expect(LLM_PROVIDERS["glm-4"].bestFor).toContain("sage");
    expect(LLM_PROVIDERS["glm-4"].bestFor).toContain("builder");
    expect(LLM_PROVIDERS["glm-4"].bestFor).toContain("critic");
    
    // GLM-4 Flash should be good for builder, advocate, and guard
    expect(LLM_PROVIDERS["glm-4-flash"].bestFor).toContain("builder");
    expect(LLM_PROVIDERS["glm-4-flash"].bestFor).toContain("advocate");
    expect(LLM_PROVIDERS["glm-4-flash"].bestFor).toContain("guard");
  });
});

describe("GLM-4 Integration", () => {
  it("should be recommended for sage agent", () => {
    const recommendations = getRecommendedLLMsForAgent("sage");
    const hasGLM4 = recommendations.some(p => p.id === "glm-4");
    expect(hasGLM4).toBe(true);
  });

  it("should be recommended for builder agent", () => {
    const recommendations = getRecommendedLLMsForAgent("builder");
    const hasGLM4 = recommendations.some(p => p.id === "glm-4");
    const hasGLM4Flash = recommendations.some(p => p.id === "glm-4-flash");
    expect(hasGLM4).toBe(true);
    expect(hasGLM4Flash).toBe(true);
  });

  it("should be recommended for critic agent", () => {
    const recommendations = getRecommendedLLMsForAgent("critic");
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

  it("should support long context for GLM-4", () => {
    expect(LLM_PROVIDERS["glm-4"].strengths).toContain("long-context");
  });
});
