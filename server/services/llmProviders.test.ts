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
    
    // Medium models
    expect(LLM_PROVIDERS["gpt-4o"].speed).toBe("medium");
    expect(LLM_PROVIDERS["claude-3-sonnet"].speed).toBe("medium");
    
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
  });
});
