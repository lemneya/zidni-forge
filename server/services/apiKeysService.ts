import crypto from "crypto";

// Provider configurations
export interface ProviderConfig {
  id: string;
  name: string;
  icon: string;
  description: string;
  website: string;
  docsUrl: string;
  keyFormat: string;  // Regex pattern for validation
  keyPrefix: string;  // Expected prefix (e.g., "sk-")
  testEndpoint?: string;  // Endpoint to test key validity
  capabilities: string[];
  category: "llm" | "voice" | "image" | "video" | "music" | "multi";
}

export const PROVIDER_CONFIGS: Record<string, ProviderConfig> = {
  openai: {
    id: "openai",
    name: "OpenAI",
    icon: "🤖",
    description: "GPT-4, DALL-E 3, Whisper, TTS",
    website: "https://platform.openai.com",
    docsUrl: "https://platform.openai.com/api-keys",
    keyFormat: "^sk-[a-zA-Z0-9]{48,}$",
    keyPrefix: "sk-",
    testEndpoint: "https://api.openai.com/v1/models",
    capabilities: ["chat", "image", "voice", "transcription"],
    category: "multi"
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    icon: "🎭",
    description: "Claude 3 Opus, Sonnet, Haiku",
    website: "https://console.anthropic.com",
    docsUrl: "https://console.anthropic.com/settings/keys",
    keyFormat: "^sk-ant-[a-zA-Z0-9-]{90,}$",
    keyPrefix: "sk-ant-",
    testEndpoint: "https://api.anthropic.com/v1/messages",
    capabilities: ["chat", "analysis", "coding"],
    category: "llm"
  },
  google: {
    id: "google",
    name: "Google AI",
    icon: "🔷",
    description: "Gemini Pro, Gemini Flash",
    website: "https://aistudio.google.com",
    docsUrl: "https://aistudio.google.com/app/apikey",
    keyFormat: "^AIza[a-zA-Z0-9_-]{35}$",
    keyPrefix: "AIza",
    capabilities: ["chat", "vision", "long-context"],
    category: "llm"
  },
  elevenlabs: {
    id: "elevenlabs",
    name: "ElevenLabs",
    icon: "🎙️",
    description: "Voice cloning, multilingual TTS, sound effects",
    website: "https://elevenlabs.io",
    docsUrl: "https://elevenlabs.io/app/settings/api-keys",
    keyFormat: "^[a-f0-9]{32}$",
    keyPrefix: "",
    testEndpoint: "https://api.elevenlabs.io/v1/voices",
    capabilities: ["tts", "voice-cloning", "sound-effects"],
    category: "voice"
  },
  stability: {
    id: "stability",
    name: "Stability AI",
    icon: "🎨",
    description: "Stable Diffusion 3, SDXL, image editing",
    website: "https://platform.stability.ai",
    docsUrl: "https://platform.stability.ai/account/keys",
    keyFormat: "^sk-[a-zA-Z0-9]{48,}$",
    keyPrefix: "sk-",
    testEndpoint: "https://api.stability.ai/v1/user/account",
    capabilities: ["text-to-image", "image-to-image", "upscaling"],
    category: "image"
  },
  replicate: {
    id: "replicate",
    name: "Replicate",
    icon: "🔄",
    description: "Open-source models, custom deployments",
    website: "https://replicate.com",
    docsUrl: "https://replicate.com/account/api-tokens",
    keyFormat: "^r8_[a-zA-Z0-9]{37}$",
    keyPrefix: "r8_",
    testEndpoint: "https://api.replicate.com/v1/models",
    capabilities: ["image", "video", "audio", "text"],
    category: "multi"
  },
  suno: {
    id: "suno",
    name: "Suno",
    icon: "🎵",
    description: "AI music composition, lyrics generation",
    website: "https://suno.ai",
    docsUrl: "https://suno.ai/account",
    keyFormat: "^[a-zA-Z0-9]{32,}$",
    keyPrefix: "",
    capabilities: ["music-generation", "lyrics"],
    category: "music"
  },
  runway: {
    id: "runway",
    name: "Runway",
    icon: "🎬",
    description: "Gen-2 video, motion brush, inpainting",
    website: "https://runwayml.com",
    docsUrl: "https://runwayml.com/dashboard/settings/api-keys",
    keyFormat: "^[a-zA-Z0-9]{32,}$",
    keyPrefix: "",
    capabilities: ["text-to-video", "image-to-video", "inpainting"],
    category: "video"
  },
  pika: {
    id: "pika",
    name: "Pika Labs",
    icon: "⚡",
    description: "Video generation, animation",
    website: "https://pika.art",
    docsUrl: "https://pika.art/settings",
    keyFormat: "^[a-zA-Z0-9]{32,}$",
    keyPrefix: "",
    capabilities: ["text-to-video", "image-to-video"],
    category: "video"
  },
  zhipu: {
    id: "zhipu",
    name: "Zhipu AI (GLM)",
    icon: "🔮",
    description: "GLM-4, cost-effective reasoning",
    website: "https://open.bigmodel.cn",
    docsUrl: "https://open.bigmodel.cn/usercenter/apikeys",
    keyFormat: "^[a-zA-Z0-9]{32,}$",
    keyPrefix: "",
    capabilities: ["chat", "coding", "reasoning"],
    category: "llm"
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    icon: "🌊",
    description: "DeepSeek V3, ultra-low cost",
    website: "https://platform.deepseek.com",
    docsUrl: "https://platform.deepseek.com/api_keys",
    keyFormat: "^sk-[a-zA-Z0-9]{32,}$",
    keyPrefix: "sk-",
    capabilities: ["chat", "coding", "math"],
    category: "llm"
  },
  mistral: {
    id: "mistral",
    name: "Mistral AI",
    icon: "🌀",
    description: "Mistral Large, Codestral",
    website: "https://console.mistral.ai",
    docsUrl: "https://console.mistral.ai/api-keys",
    keyFormat: "^[a-zA-Z0-9]{32,}$",
    keyPrefix: "",
    capabilities: ["chat", "coding", "function-calling"],
    category: "llm"
  },
  groq: {
    id: "groq",
    name: "Groq",
    icon: "⚡",
    description: "Ultra-fast inference, Llama, Mixtral",
    website: "https://console.groq.com",
    docsUrl: "https://console.groq.com/keys",
    keyFormat: "^gsk_[a-zA-Z0-9]{52}$",
    keyPrefix: "gsk_",
    testEndpoint: "https://api.groq.com/openai/v1/models",
    capabilities: ["chat", "fast-inference"],
    category: "llm"
  },
  together: {
    id: "together",
    name: "Together AI",
    icon: "🤝",
    description: "Open-source models, fine-tuning",
    website: "https://api.together.xyz",
    docsUrl: "https://api.together.xyz/settings/api-keys",
    keyFormat: "^[a-f0-9]{64}$",
    keyPrefix: "",
    testEndpoint: "https://api.together.xyz/v1/models",
    capabilities: ["chat", "image", "fine-tuning"],
    category: "multi"
  },
  minimax: {
    id: "minimax",
    name: "MiniMax",
    icon: "🔥",
    description: "Voice, image, video, music (MCP integrated)",
    website: "https://www.minimax.chat",
    docsUrl: "https://www.minimax.chat/platform",
    keyFormat: "^[a-zA-Z0-9]{32,}$",
    keyPrefix: "",
    capabilities: ["voice", "image", "video", "music"],
    category: "multi"
  }
};

// Simple encryption for API keys (in production, use a proper KMS)
const ENCRYPTION_KEY = process.env.JWT_SECRET || "default-encryption-key-change-me";

export function encryptApiKey(apiKey: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(apiKey, "utf8", "hex");
  encrypted += cipher.final("hex");
  return iv.toString("hex") + ":" + encrypted;
}

export function decryptApiKey(encryptedKey: string): string {
  const [ivHex, encrypted] = encryptedKey.split(":");
  const iv = Buffer.from(ivHex, "hex");
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export function getKeyPrefix(apiKey: string, length: number = 8): string {
  if (apiKey.length <= length * 2) {
    return apiKey.substring(0, 4) + "..." + apiKey.substring(apiKey.length - 4);
  }
  return apiKey.substring(0, length) + "..." + apiKey.substring(apiKey.length - 4);
}

export function validateKeyFormat(provider: string, apiKey: string): { valid: boolean; error?: string } {
  const config = PROVIDER_CONFIGS[provider];
  if (!config) {
    return { valid: false, error: `Unknown provider: ${provider}` };
  }
  
  const regex = new RegExp(config.keyFormat);
  if (!regex.test(apiKey)) {
    return { 
      valid: false, 
      error: `Invalid key format for ${config.name}. Expected format: ${config.keyPrefix}...` 
    };
  }
  
  return { valid: true };
}

export async function testApiKey(provider: string, apiKey: string): Promise<{ valid: boolean; error?: string }> {
  const config = PROVIDER_CONFIGS[provider];
  if (!config || !config.testEndpoint) {
    // If no test endpoint, just validate format
    return validateKeyFormat(provider, apiKey);
  }
  
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json"
    };
    
    // Set appropriate auth header based on provider
    switch (provider) {
      case "openai":
      case "groq":
      case "together":
      case "deepseek":
        headers["Authorization"] = `Bearer ${apiKey}`;
        break;
      case "anthropic":
        headers["x-api-key"] = apiKey;
        headers["anthropic-version"] = "2023-06-01";
        break;
      case "elevenlabs":
        headers["xi-api-key"] = apiKey;
        break;
      case "stability":
        headers["Authorization"] = `Bearer ${apiKey}`;
        break;
      case "replicate":
        headers["Authorization"] = `Token ${apiKey}`;
        break;
      default:
        headers["Authorization"] = `Bearer ${apiKey}`;
    }
    
    const response = await fetch(config.testEndpoint, {
      method: "GET",
      headers
    });
    
    if (response.ok || response.status === 200) {
      return { valid: true };
    } else if (response.status === 401 || response.status === 403) {
      return { valid: false, error: "Invalid API key" };
    } else {
      return { valid: false, error: `API returned status ${response.status}` };
    }
  } catch (error: any) {
    return { valid: false, error: error.message || "Failed to validate key" };
  }
}

export function getProvidersByCategory(category: string): ProviderConfig[] {
  return Object.values(PROVIDER_CONFIGS).filter(p => p.category === category);
}

export function getAllProviders(): ProviderConfig[] {
  return Object.values(PROVIDER_CONFIGS);
}

export function getProviderConfig(providerId: string): ProviderConfig | undefined {
  return PROVIDER_CONFIGS[providerId];
}
