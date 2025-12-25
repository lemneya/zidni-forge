/**
 * LLM PROVIDERS CONFIGURATION
 * 
 * Defines available LLM providers and their characteristics
 * for use in the Council of Five agent selection.
 * 
 * Includes pricing information, API endpoints, and capabilities.
 */

export type LLMProviderId = 
  | "manus"
  | "manus-fast"
  | "gpt-4o"
  | "gpt-4o-mini"
  | "claude-3-opus"
  | "claude-3-sonnet"
  | "claude-3-haiku"
  | "gemini-pro"
  | "gemini-flash"
  | "llama-3-70b"
  | "mistral-large"
  | "glm-4"
  | "glm-4-flash"
  | "deepseek-v3"
  | "qwen-2.5"
  | "default";

export interface LLMPricing {
  inputPer1M: number;  // USD per 1M input tokens
  outputPer1M: number; // USD per 1M output tokens
  currency: "USD";
  notes?: string;
}

export interface LLMProvider {
  id: LLMProviderId;
  name: string;
  company: string;
  description: string;
  strengths: string[];
  bestFor: string[]; // Which agent roles this LLM excels at
  speed: "instant" | "fast" | "medium" | "slow";
  cost: "free" | "low" | "medium" | "high";
  available: boolean;
  icon: string;
  pricing: LLMPricing;
  contextWindow: number; // in tokens
  apiEndpoint?: string;
  isBuiltIn?: boolean; // Uses Manus built-in API
}

export const LLM_PROVIDERS: Record<LLMProviderId, LLMProvider> = {
  // ============================================
  // MANUS BUILT-IN (Recommended - No API Key Required)
  // ============================================
  "default": {
    id: "default",
    name: "Manus Default",
    company: "Manus",
    description: "The default LLM provided by Manus platform. Balanced performance with zero configuration required.",
    strengths: ["balanced", "reliable", "no-setup", "integrated"],
    bestFor: ["sage", "builder", "advocate", "critic", "guard"],
    speed: "fast",
    cost: "free",
    available: true,
    icon: "🤖",
    pricing: { inputPer1M: 0, outputPer1M: 0, currency: "USD", notes: "Included with Manus platform" },
    contextWindow: 128000,
    isBuiltIn: true
  },
  
  "manus": {
    id: "manus",
    name: "Manus Pro",
    company: "Manus",
    description: "Manus's most capable model. Excellent for complex reasoning, coding, and multi-step tasks. Uses the platform's built-in API with no additional setup.",
    strengths: ["reasoning", "coding", "analysis", "creativity", "tool-use", "agentic"],
    bestFor: ["sage", "builder", "critic"],
    speed: "medium",
    cost: "free",
    available: true,
    icon: "🔥",
    pricing: { inputPer1M: 0, outputPer1M: 0, currency: "USD", notes: "Included with Manus platform" },
    contextWindow: 200000,
    isBuiltIn: true
  },
  
  "manus-fast": {
    id: "manus-fast",
    name: "Manus Fast",
    company: "Manus",
    description: "Optimized for speed while maintaining high quality. Perfect for real-time interactions and quick iterations.",
    strengths: ["speed", "efficiency", "real-time", "low-latency"],
    bestFor: ["guard", "advocate", "builder"],
    speed: "instant",
    cost: "free",
    available: true,
    icon: "⚡",
    pricing: { inputPer1M: 0, outputPer1M: 0, currency: "USD", notes: "Included with Manus platform" },
    contextWindow: 128000,
    isBuiltIn: true
  },

  // ============================================
  // ZHIPU AI (GLM-4) - Best Value
  // ============================================
  "glm-4": {
    id: "glm-4",
    name: "GLM-4",
    company: "Zhipu AI",
    description: "Zhipu AI's flagship model with exceptional reasoning and coding capabilities at competitive pricing. Excels at complex problem-solving, code generation, and logical analysis.",
    strengths: ["reasoning", "coding", "analysis", "math", "cost-effective", "multilingual", "long-context"],
    bestFor: ["sage", "builder", "critic"],
    speed: "medium",
    cost: "low",
    available: true,
    icon: "🔮",
    pricing: { inputPer1M: 1.00, outputPer1M: 1.00, currency: "USD", notes: "128K context" },
    contextWindow: 128000,
    apiEndpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions"
  },
  
  "glm-4-flash": {
    id: "glm-4-flash",
    name: "GLM-4 Flash",
    company: "Zhipu AI",
    description: "Ultra-fast version of GLM-4 optimized for speed while maintaining strong reasoning. Ideal for real-time applications and high-volume tasks.",
    strengths: ["speed", "reasoning", "coding", "efficiency", "cost-effective"],
    bestFor: ["builder", "advocate", "guard"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "⚡",
    pricing: { inputPer1M: 0.10, outputPer1M: 0.10, currency: "USD", notes: "Best price/performance" },
    contextWindow: 128000,
    apiEndpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions"
  },

  // ============================================
  // OPENAI
  // ============================================
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    company: "OpenAI",
    description: "Most capable OpenAI model with strong reasoning and coding abilities. Excellent instruction following.",
    strengths: ["reasoning", "coding", "analysis", "creativity", "instruction-following"],
    bestFor: ["sage", "builder"],
    speed: "medium",
    cost: "high",
    available: true,
    icon: "🧠",
    pricing: { inputPer1M: 2.50, outputPer1M: 10.00, currency: "USD" },
    contextWindow: 128000,
    apiEndpoint: "https://api.openai.com/v1/chat/completions"
  },
  
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    company: "OpenAI",
    description: "Faster, more affordable version of GPT-4o. Great balance of capability and cost.",
    strengths: ["speed", "cost-effective", "good reasoning"],
    bestFor: ["advocate", "builder"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "💨",
    pricing: { inputPer1M: 0.15, outputPer1M: 0.60, currency: "USD" },
    contextWindow: 128000,
    apiEndpoint: "https://api.openai.com/v1/chat/completions"
  },

  // ============================================
  // ANTHROPIC (Claude)
  // ============================================
  "claude-3-opus": {
    id: "claude-3-opus",
    name: "Claude 3 Opus",
    company: "Anthropic",
    description: "Most capable Claude model, excels at nuanced analysis and careful reasoning. Best for complex critique.",
    strengths: ["nuanced analysis", "safety", "careful reasoning", "long context", "critique"],
    bestFor: ["critic", "guard"],
    speed: "slow",
    cost: "high",
    available: true,
    icon: "🎭",
    pricing: { inputPer1M: 15.00, outputPer1M: 75.00, currency: "USD" },
    contextWindow: 200000,
    apiEndpoint: "https://api.anthropic.com/v1/messages"
  },
  
  "claude-3-sonnet": {
    id: "claude-3-sonnet",
    name: "Claude 3.5 Sonnet",
    company: "Anthropic",
    description: "Balanced Claude model with strong analysis capabilities. Great for most tasks.",
    strengths: ["analysis", "writing", "reasoning", "balanced", "coding"],
    bestFor: ["critic", "sage", "advocate", "builder"],
    speed: "medium",
    cost: "medium",
    available: true,
    icon: "📝",
    pricing: { inputPer1M: 3.00, outputPer1M: 15.00, currency: "USD" },
    contextWindow: 200000,
    apiEndpoint: "https://api.anthropic.com/v1/messages"
  },
  
  "claude-3-haiku": {
    id: "claude-3-haiku",
    name: "Claude 3.5 Haiku",
    company: "Anthropic",
    description: "Fast and efficient Claude model for quick tasks. Great for validation and simple queries.",
    strengths: ["speed", "efficiency", "concise responses"],
    bestFor: ["guard", "advocate"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "🌸",
    pricing: { inputPer1M: 0.80, outputPer1M: 4.00, currency: "USD" },
    contextWindow: 200000,
    apiEndpoint: "https://api.anthropic.com/v1/messages"
  },

  // ============================================
  // GOOGLE (Gemini)
  // ============================================
  "gemini-pro": {
    id: "gemini-pro",
    name: "Gemini 2.0 Pro",
    company: "Google",
    description: "Google's advanced model with strong multimodal capabilities and reasoning.",
    strengths: ["multimodal", "reasoning", "knowledge", "coding"],
    bestFor: ["sage", "builder"],
    speed: "medium",
    cost: "medium",
    available: true,
    icon: "💎",
    pricing: { inputPer1M: 1.25, outputPer1M: 5.00, currency: "USD" },
    contextWindow: 2000000,
    apiEndpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent"
  },
  
  "gemini-flash": {
    id: "gemini-flash",
    name: "Gemini 2.0 Flash",
    company: "Google",
    description: "Fast and efficient Gemini model with excellent price/performance ratio.",
    strengths: ["speed", "efficiency", "good reasoning", "multimodal"],
    bestFor: ["advocate", "builder", "guard"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "✨",
    pricing: { inputPer1M: 0.075, outputPer1M: 0.30, currency: "USD", notes: "Best for high-volume" },
    contextWindow: 1000000,
    apiEndpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash:generateContent"
  },

  // ============================================
  // DEEPSEEK
  // ============================================
  "deepseek-v3": {
    id: "deepseek-v3",
    name: "DeepSeek V3",
    company: "DeepSeek",
    description: "Exceptional reasoning and coding at breakthrough pricing. 671B MoE model with state-of-the-art performance.",
    strengths: ["reasoning", "coding", "math", "cost-effective", "long-context"],
    bestFor: ["sage", "builder", "critic"],
    speed: "medium",
    cost: "low",
    available: true,
    icon: "🌊",
    pricing: { inputPer1M: 0.27, outputPer1M: 1.10, currency: "USD", notes: "Cache hits: $0.07/1M" },
    contextWindow: 128000,
    apiEndpoint: "https://api.deepseek.com/chat/completions"
  },

  // ============================================
  // ALIBABA (Qwen)
  // ============================================
  "qwen-2.5": {
    id: "qwen-2.5",
    name: "Qwen 2.5 72B",
    company: "Alibaba",
    description: "Alibaba's flagship model with strong multilingual and coding capabilities.",
    strengths: ["multilingual", "coding", "reasoning", "math"],
    bestFor: ["builder", "sage"],
    speed: "medium",
    cost: "low",
    available: true,
    icon: "🐼",
    pricing: { inputPer1M: 0.40, outputPer1M: 1.20, currency: "USD" },
    contextWindow: 128000,
    apiEndpoint: "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation"
  },

  // ============================================
  // META (Llama)
  // ============================================
  "llama-3-70b": {
    id: "llama-3-70b",
    name: "Llama 3.3 70B",
    company: "Meta",
    description: "Open-source model with strong general capabilities. Available through various providers.",
    strengths: ["open-source", "coding", "reasoning", "customizable"],
    bestFor: ["builder", "advocate"],
    speed: "medium",
    cost: "low",
    available: true,
    icon: "🦙",
    pricing: { inputPer1M: 0.20, outputPer1M: 0.20, currency: "USD", notes: "Via Groq/Together" },
    contextWindow: 128000,
    apiEndpoint: "https://api.groq.com/openai/v1/chat/completions"
  },

  // ============================================
  // MISTRAL
  // ============================================
  "mistral-large": {
    id: "mistral-large",
    name: "Mistral Large",
    company: "Mistral AI",
    description: "European AI model with strong reasoning capabilities and multilingual support.",
    strengths: ["reasoning", "multilingual", "coding", "efficiency"],
    bestFor: ["sage", "critic"],
    speed: "medium",
    cost: "medium",
    available: true,
    icon: "🌬️",
    pricing: { inputPer1M: 2.00, outputPer1M: 6.00, currency: "USD" },
    contextWindow: 128000,
    apiEndpoint: "https://api.mistral.ai/v1/chat/completions"
  }
};

// ============================================
// PRICING COMPARISON HELPERS
// ============================================

export interface PricingComparison {
  providerId: LLMProviderId;
  name: string;
  company: string;
  inputPer1M: number;
  outputPer1M: number;
  avgPer1M: number; // Average of input/output
  contextWindow: number;
  speed: string;
  costTier: string;
  savings: string; // Compared to GPT-4o
  available: boolean;
}

export function getPricingComparison(): PricingComparison[] {
  const gpt4oAvg = (LLM_PROVIDERS["gpt-4o"].pricing.inputPer1M + LLM_PROVIDERS["gpt-4o"].pricing.outputPer1M) / 2;
  
  return Object.values(LLM_PROVIDERS)
    .filter(p => p.available)
    .map(p => {
      const avgPer1M = (p.pricing.inputPer1M + p.pricing.outputPer1M) / 2;
      const savingsPercent = gpt4oAvg > 0 ? Math.round((1 - avgPer1M / gpt4oAvg) * 100) : 100;
      
      return {
        providerId: p.id,
        name: p.name,
        company: p.company,
        inputPer1M: p.pricing.inputPer1M,
        outputPer1M: p.pricing.outputPer1M,
        avgPer1M,
        contextWindow: p.contextWindow,
        speed: p.speed,
        costTier: p.cost,
        savings: savingsPercent >= 0 ? `${savingsPercent}% cheaper` : `${Math.abs(savingsPercent)}% more`,
        available: p.available
      };
    })
    .sort((a, b) => a.avgPer1M - b.avgPer1M);
}

export function estimateCost(
  providerId: LLMProviderId,
  inputTokens: number,
  outputTokens: number
): { inputCost: number; outputCost: number; totalCost: number; formatted: string } {
  const provider = LLM_PROVIDERS[providerId];
  if (!provider) {
    return { inputCost: 0, outputCost: 0, totalCost: 0, formatted: "$0.00" };
  }
  
  const inputCost = (inputTokens / 1_000_000) * provider.pricing.inputPer1M;
  const outputCost = (outputTokens / 1_000_000) * provider.pricing.outputPer1M;
  const totalCost = inputCost + outputCost;
  
  return {
    inputCost,
    outputCost,
    totalCost,
    formatted: totalCost < 0.01 ? "<$0.01" : `$${totalCost.toFixed(4)}`
  };
}

// ============================================
// AGENT RECOMMENDATIONS
// ============================================

// Get recommended LLMs for a specific agent type
export function getRecommendedLLMsForAgent(agentType: string): LLMProvider[] {
  return Object.values(LLM_PROVIDERS)
    .filter(llm => llm.available && llm.bestFor.includes(agentType))
    .sort((a, b) => {
      // Prioritize built-in providers first
      if (a.isBuiltIn && !b.isBuiltIn) return -1;
      if (!a.isBuiltIn && b.isBuiltIn) return 1;
      
      // Then sort by cost (lower is better)
      const aCost = (a.pricing.inputPer1M + a.pricing.outputPer1M) / 2;
      const bCost = (b.pricing.inputPer1M + b.pricing.outputPer1M) / 2;
      return aCost - bCost;
    });
}

// Get all available LLMs
export function getAvailableLLMs(): LLMProvider[] {
  return Object.values(LLM_PROVIDERS).filter(llm => llm.available);
}

// Get built-in (Manus) LLMs
export function getBuiltInLLMs(): LLMProvider[] {
  return Object.values(LLM_PROVIDERS).filter(llm => llm.available && llm.isBuiltIn);
}

// Get LLMs by cost tier
export function getLLMsByCostTier(tier: "free" | "low" | "medium" | "high"): LLMProvider[] {
  return Object.values(LLM_PROVIDERS).filter(llm => llm.available && llm.cost === tier);
}

// Default LLM assignments for each agent
// Manus built-in is used as primary, GLM-4 as fallback for cost-effective reasoning
export const DEFAULT_AGENT_LLMS: Record<string, LLMProviderId> = {
  sage: "manus",        // Manus Pro for complex reasoning
  critic: "manus",      // Manus Pro for thorough critique
  builder: "manus",     // Manus Pro for coding
  guard: "manus-fast",  // Manus Fast for quick validation
  advocate: "manus-fast" // Manus Fast for user advocacy
};

// Alternative presets
export const LLM_PRESETS = {
  manus: {
    name: "Manus (Built-in)",
    description: "Use Manus platform's built-in LLMs. No API keys required.",
    config: {
      sage: "manus" as LLMProviderId,
      critic: "manus" as LLMProviderId,
      builder: "manus" as LLMProviderId,
      guard: "manus-fast" as LLMProviderId,
      advocate: "manus-fast" as LLMProviderId
    }
  },
  glm4: {
    name: "GLM-4 (Best Value)",
    description: "Excellent reasoning at low cost. Great for budget-conscious usage.",
    config: {
      sage: "glm-4" as LLMProviderId,
      critic: "glm-4" as LLMProviderId,
      builder: "glm-4" as LLMProviderId,
      guard: "glm-4-flash" as LLMProviderId,
      advocate: "glm-4-flash" as LLMProviderId
    }
  },
  premium: {
    name: "Premium Mix",
    description: "Best models from each provider for maximum quality.",
    config: {
      sage: "gpt-4o" as LLMProviderId,
      critic: "claude-3-opus" as LLMProviderId,
      builder: "claude-3-sonnet" as LLMProviderId,
      guard: "claude-3-haiku" as LLMProviderId,
      advocate: "gpt-4o-mini" as LLMProviderId
    }
  },
  fast: {
    name: "Fast & Efficient",
    description: "Optimized for speed with good quality.",
    config: {
      sage: "gemini-flash" as LLMProviderId,
      critic: "claude-3-haiku" as LLMProviderId,
      builder: "gpt-4o-mini" as LLMProviderId,
      guard: "manus-fast" as LLMProviderId,
      advocate: "gemini-flash" as LLMProviderId
    }
  },
  budget: {
    name: "Budget Friendly",
    description: "Lowest cost while maintaining quality.",
    config: {
      sage: "deepseek-v3" as LLMProviderId,
      critic: "glm-4" as LLMProviderId,
      builder: "deepseek-v3" as LLMProviderId,
      guard: "glm-4-flash" as LLMProviderId,
      advocate: "gemini-flash" as LLMProviderId
    }
  }
};

// Agent LLM configuration for a council session
export interface AgentLLMConfig {
  sage: LLMProviderId;
  critic: LLMProviderId;
  builder: LLMProviderId;
  guard: LLMProviderId;
  advocate: LLMProviderId;
}

// Validate LLM config
export function validateAgentLLMConfig(config: Partial<AgentLLMConfig>): AgentLLMConfig {
  return {
    sage: config.sage && LLM_PROVIDERS[config.sage]?.available ? config.sage : "manus",
    critic: config.critic && LLM_PROVIDERS[config.critic]?.available ? config.critic : "manus",
    builder: config.builder && LLM_PROVIDERS[config.builder]?.available ? config.builder : "manus",
    guard: config.guard && LLM_PROVIDERS[config.guard]?.available ? config.guard : "manus-fast",
    advocate: config.advocate && LLM_PROVIDERS[config.advocate]?.available ? config.advocate : "manus-fast"
  };
}
