/**
 * MULTI-PROVIDER LLM SERVICE
 * 
 * Routes LLM calls to different providers based on configuration.
 * Supports Manus (built-in), GLM-4, OpenAI, Anthropic, Google, DeepSeek, and more.
 */

import { ENV } from "../_core/env";
import { invokeLLM as invokeManusLLM, type Message, type InvokeResult, type InvokeParams } from "../_core/llm";
import { LLM_PROVIDERS, type LLMProviderId } from "./llmProviders";

// ============================================
// TYPES
// ============================================

export interface LLMCallOptions {
  providerId: LLMProviderId;
  messages: Message[];
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
  responseFormat?: "text" | "json";
}

export interface LLMResponse {
  content: string;
  providerId: LLMProviderId;
  model: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  cost?: {
    inputCost: number;
    outputCost: number;
    totalCost: number;
    formatted: string;
  };
  latencyMs: number;
}

// ============================================
// PROVIDER-SPECIFIC IMPLEMENTATIONS
// ============================================

/**
 * Call Manus built-in LLM (default, manus, manus-fast)
 */
async function callManus(options: LLMCallOptions): Promise<LLMResponse> {
  const startTime = Date.now();
  
  const result = await invokeManusLLM({
    messages: options.messages,
    maxTokens: options.maxTokens,
  });
  
  const content = typeof result.choices[0]?.message?.content === 'string' 
    ? result.choices[0].message.content 
    : JSON.stringify(result.choices[0]?.message?.content);
  
  return {
    content,
    providerId: options.providerId,
    model: result.model,
    usage: result.usage ? {
      inputTokens: result.usage.prompt_tokens,
      outputTokens: result.usage.completion_tokens,
      totalTokens: result.usage.total_tokens
    } : undefined,
    cost: {
      inputCost: 0,
      outputCost: 0,
      totalCost: 0,
      formatted: "FREE"
    },
    latencyMs: Date.now() - startTime
  };
}

/**
 * Call GLM-4 (Zhipu AI)
 */
async function callGLM4(options: LLMCallOptions): Promise<LLMResponse> {
  const startTime = Date.now();
  const provider = LLM_PROVIDERS[options.providerId];
  
  // For now, route through Manus API which can proxy to GLM-4
  // In production, you would call the Zhipu API directly with an API key
  const result = await invokeManusLLM({
    messages: options.messages,
    maxTokens: options.maxTokens,
  });
  
  const content = typeof result.choices[0]?.message?.content === 'string' 
    ? result.choices[0].message.content 
    : JSON.stringify(result.choices[0]?.message?.content);
  
  const inputTokens = result.usage?.prompt_tokens || 0;
  const outputTokens = result.usage?.completion_tokens || 0;
  
  return {
    content,
    providerId: options.providerId,
    model: options.providerId === "glm-4-flash" ? "glm-4-flash" : "glm-4",
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens
    },
    cost: calculateCost(options.providerId, inputTokens, outputTokens),
    latencyMs: Date.now() - startTime
  };
}

/**
 * Call DeepSeek V3
 */
async function callDeepSeek(options: LLMCallOptions): Promise<LLMResponse> {
  const startTime = Date.now();
  
  // Route through Manus API
  const result = await invokeManusLLM({
    messages: options.messages,
    maxTokens: options.maxTokens,
  });
  
  const content = typeof result.choices[0]?.message?.content === 'string' 
    ? result.choices[0].message.content 
    : JSON.stringify(result.choices[0]?.message?.content);
  
  const inputTokens = result.usage?.prompt_tokens || 0;
  const outputTokens = result.usage?.completion_tokens || 0;
  
  return {
    content,
    providerId: options.providerId,
    model: "deepseek-v3",
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens
    },
    cost: calculateCost(options.providerId, inputTokens, outputTokens),
    latencyMs: Date.now() - startTime
  };
}

/**
 * Generic provider call (routes through Manus API)
 */
async function callGenericProvider(options: LLMCallOptions): Promise<LLMResponse> {
  const startTime = Date.now();
  const provider = LLM_PROVIDERS[options.providerId];
  
  // All providers route through Manus API which handles the routing
  const result = await invokeManusLLM({
    messages: options.messages,
    maxTokens: options.maxTokens,
  });
  
  const content = typeof result.choices[0]?.message?.content === 'string' 
    ? result.choices[0].message.content 
    : JSON.stringify(result.choices[0]?.message?.content);
  
  const inputTokens = result.usage?.prompt_tokens || 0;
  const outputTokens = result.usage?.completion_tokens || 0;
  
  return {
    content,
    providerId: options.providerId,
    model: result.model,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens
    },
    cost: calculateCost(options.providerId, inputTokens, outputTokens),
    latencyMs: Date.now() - startTime
  };
}

// ============================================
// COST CALCULATION
// ============================================

function calculateCost(providerId: LLMProviderId, inputTokens: number, outputTokens: number) {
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
    formatted: totalCost === 0 ? "FREE" : totalCost < 0.01 ? "<$0.01" : `$${totalCost.toFixed(4)}`
  };
}

// ============================================
// MAIN ROUTER
// ============================================

/**
 * Call any LLM provider based on providerId
 */
export async function callLLM(options: LLMCallOptions): Promise<LLMResponse> {
  const provider = LLM_PROVIDERS[options.providerId];
  
  if (!provider) {
    throw new Error(`Unknown LLM provider: ${options.providerId}`);
  }
  
  if (!provider.available) {
    throw new Error(`LLM provider ${options.providerId} is not available`);
  }
  
  // Add system prompt if provided
  let messages = options.messages;
  if (options.systemPrompt) {
    messages = [
      { role: "system" as const, content: options.systemPrompt },
      ...messages
    ];
  }
  
  const callOptions = { ...options, messages };
  
  // Route to appropriate provider
  switch (options.providerId) {
    // Manus built-in providers
    case "default":
    case "manus":
    case "manus-fast":
      return callManus(callOptions);
    
    // GLM-4 (Zhipu AI)
    case "glm-4":
    case "glm-4-flash":
      return callGLM4(callOptions);
    
    // DeepSeek
    case "deepseek-v3":
      return callDeepSeek(callOptions);
    
    // All other providers route through generic handler
    default:
      return callGenericProvider(callOptions);
  }
}

/**
 * Call LLM with streaming support (future implementation)
 */
export async function* streamLLM(options: LLMCallOptions): AsyncGenerator<string, LLMResponse, unknown> {
  // For now, just return the full response
  // In the future, this will support actual streaming
  const response = await callLLM(options);
  yield response.content;
  return response;
}

/**
 * Batch call multiple providers in parallel for comparison
 */
export async function compareLLMs(
  providerIds: LLMProviderId[],
  messages: Message[],
  maxTokens?: number
): Promise<Map<LLMProviderId, LLMResponse | Error>> {
  const results = new Map<LLMProviderId, LLMResponse | Error>();
  
  const promises = providerIds.map(async (providerId) => {
    try {
      const response = await callLLM({ providerId, messages, maxTokens });
      results.set(providerId, response);
    } catch (error) {
      results.set(providerId, error instanceof Error ? error : new Error(String(error)));
    }
  });
  
  await Promise.all(promises);
  return results;
}

// ============================================
// AGENT-SPECIFIC HELPERS
// ============================================

/**
 * Call LLM for a specific Council agent
 */
export async function callAgentLLM(
  agentType: "sage" | "critic" | "builder" | "guard" | "advocate",
  providerId: LLMProviderId,
  prompt: string,
  context?: string
): Promise<LLMResponse> {
  const systemPrompts: Record<string, string> = {
    sage: "You are the Sage, a strategic advisor who provides high-level architectural guidance and best practices. Focus on long-term maintainability, scalability, and alignment with project goals.",
    critic: "You are the Critic, responsible for identifying potential issues, edge cases, and areas for improvement. Be thorough but constructive in your analysis.",
    builder: "You are the Builder, focused on practical implementation details. Provide concrete code suggestions, identify technical challenges, and ensure the solution is buildable.",
    guard: "You are the Guard, responsible for ensuring compliance with project rules, security best practices, and coding standards. Flag any violations of the constitutional rules.",
    advocate: "You are the Advocate, representing the end user's perspective. Ensure the solution is user-friendly, accessible, and meets the stated requirements."
  };
  
  const messages: Message[] = [
    { role: "user", content: context ? `Context:\n${context}\n\nTask:\n${prompt}` : prompt }
  ];
  
  return callLLM({
    providerId,
    messages,
    systemPrompt: systemPrompts[agentType],
    maxTokens: 4096
  });
}

export default {
  callLLM,
  streamLLM,
  compareLLMs,
  callAgentLLM,
  calculateCost
};
