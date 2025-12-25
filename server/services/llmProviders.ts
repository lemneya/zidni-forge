/**
 * LLM PROVIDERS CONFIGURATION
 * 
 * Defines available LLM providers and their characteristics
 * for use in the Council of Five agent selection.
 */

export type LLMProviderId = 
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
  | "default";

export interface LLMProvider {
  id: LLMProviderId;
  name: string;
  company: string;
  description: string;
  strengths: string[];
  bestFor: string[]; // Which agent roles this LLM excels at
  speed: "fast" | "medium" | "slow";
  cost: "low" | "medium" | "high";
  available: boolean;
  icon: string;
}

export const LLM_PROVIDERS: Record<LLMProviderId, LLMProvider> = {
  "default": {
    id: "default",
    name: "Default (Built-in)",
    company: "Manus",
    description: "The default LLM provided by the platform",
    strengths: ["balanced", "reliable", "cost-effective"],
    bestFor: ["sage", "builder", "advocate"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "🤖"
  },
  
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    company: "OpenAI",
    description: "Most capable OpenAI model with strong reasoning and coding abilities",
    strengths: ["reasoning", "coding", "analysis", "creativity", "instruction-following"],
    bestFor: ["sage", "builder"],
    speed: "medium",
    cost: "high",
    available: true,
    icon: "🧠"
  },
  
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    company: "OpenAI",
    description: "Faster, more affordable version of GPT-4o",
    strengths: ["speed", "cost-effective", "good reasoning"],
    bestFor: ["advocate", "builder"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "⚡"
  },
  
  "claude-3-opus": {
    id: "claude-3-opus",
    name: "Claude 3 Opus",
    company: "Anthropic",
    description: "Most capable Claude model, excels at nuanced analysis and careful reasoning",
    strengths: ["nuanced analysis", "safety", "careful reasoning", "long context", "critique"],
    bestFor: ["critic", "guard"],
    speed: "slow",
    cost: "high",
    available: true,
    icon: "🎭"
  },
  
  "claude-3-sonnet": {
    id: "claude-3-sonnet",
    name: "Claude 3 Sonnet",
    company: "Anthropic",
    description: "Balanced Claude model with strong analysis capabilities",
    strengths: ["analysis", "writing", "reasoning", "balanced"],
    bestFor: ["critic", "sage", "advocate"],
    speed: "medium",
    cost: "medium",
    available: true,
    icon: "📝"
  },
  
  "claude-3-haiku": {
    id: "claude-3-haiku",
    name: "Claude 3 Haiku",
    company: "Anthropic",
    description: "Fast and efficient Claude model for quick tasks",
    strengths: ["speed", "efficiency", "concise responses"],
    bestFor: ["guard", "advocate"],
    speed: "fast",
    cost: "low",
    available: true,
    icon: "🌸"
  },
  
  "gemini-pro": {
    id: "gemini-pro",
    name: "Gemini Pro",
    company: "Google",
    description: "Google's advanced model with strong multimodal capabilities",
    strengths: ["multimodal", "reasoning", "knowledge", "coding"],
    bestFor: ["sage", "builder"],
    speed: "medium",
    cost: "medium",
    available: false, // Not yet integrated
    icon: "💎"
  },
  
  "gemini-flash": {
    id: "gemini-flash",
    name: "Gemini Flash",
    company: "Google",
    description: "Fast and efficient Gemini model",
    strengths: ["speed", "efficiency", "good reasoning"],
    bestFor: ["advocate", "builder"],
    speed: "fast",
    cost: "low",
    available: false, // Not yet integrated
    icon: "⚡"
  },
  
  "llama-3-70b": {
    id: "llama-3-70b",
    name: "Llama 3 70B",
    company: "Meta",
    description: "Open-source model with strong general capabilities",
    strengths: ["open-source", "coding", "reasoning", "customizable"],
    bestFor: ["builder", "advocate"],
    speed: "medium",
    cost: "low",
    available: false, // Not yet integrated
    icon: "🦙"
  },
  
  "mistral-large": {
    id: "mistral-large",
    name: "Mistral Large",
    company: "Mistral AI",
    description: "European AI model with strong reasoning capabilities",
    strengths: ["reasoning", "multilingual", "coding", "efficiency"],
    bestFor: ["sage", "critic"],
    speed: "medium",
    cost: "medium",
    available: false, // Not yet integrated
    icon: "🌬️"
  },
  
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
    icon: "🔮"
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
    icon: "⚡"
  }
};

// Get recommended LLMs for a specific agent type
export function getRecommendedLLMsForAgent(agentType: string): LLMProvider[] {
  return Object.values(LLM_PROVIDERS)
    .filter(llm => llm.available && llm.bestFor.includes(agentType))
    .sort((a, b) => {
      // Sort by how well suited they are (position in bestFor array)
      const aIndex = a.bestFor.indexOf(agentType);
      const bIndex = b.bestFor.indexOf(agentType);
      return aIndex - bIndex;
    });
}

// Get all available LLMs
export function getAvailableLLMs(): LLMProvider[] {
  return Object.values(LLM_PROVIDERS).filter(llm => llm.available);
}

// Default LLM assignments for each agent
// GLM-4 is used as the primary default due to its excellent reasoning/coding at low cost
// GLM-4 Flash is used for speed-critical roles
export const DEFAULT_AGENT_LLMS: Record<string, LLMProviderId> = {
  sage: "glm-4",        // GLM-4 excels at reasoning and analysis
  critic: "glm-4",      // GLM-4 provides thorough critique capabilities
  builder: "glm-4",     // GLM-4 has strong coding abilities
  guard: "glm-4-flash", // GLM-4 Flash for fast rule validation
  advocate: "glm-4-flash" // GLM-4 Flash for quick user advocacy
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
    sage: config.sage && LLM_PROVIDERS[config.sage]?.available ? config.sage : "default",
    critic: config.critic && LLM_PROVIDERS[config.critic]?.available ? config.critic : "default",
    builder: config.builder && LLM_PROVIDERS[config.builder]?.available ? config.builder : "default",
    guard: config.guard && LLM_PROVIDERS[config.guard]?.available ? config.guard : "default",
    advocate: config.advocate && LLM_PROVIDERS[config.advocate]?.available ? config.advocate : "default"
  };
}
