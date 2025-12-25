/**
 * AI Provider Registry Service
 * 
 * Manages all AI providers for media generation, organized by specialty.
 * Each provider has detailed capabilities, pricing tiers, and tooltip descriptions.
 */

// Provider Categories
export type ProviderCategory = 'voice' | 'image' | 'video' | 'music' | '3d' | 'multi-modal';

// Provider Status
export type ProviderStatus = 'active' | 'coming_soon' | 'beta' | 'deprecated';

// Quality Tier
export type QualityTier = 'standard' | 'professional' | 'enterprise';

// Speed Rating
export type SpeedRating = 'instant' | 'fast' | 'medium' | 'slow';

// Capability Definition
export interface ProviderCapability {
  id: string;
  name: string;
  description: string;
  inputTypes: string[];
  outputTypes: string[];
  maxDuration?: number; // For audio/video in seconds
  maxResolution?: string; // For images/video
  languages?: string[]; // For voice/text
}

// AI Provider Definition
export interface AIProvider {
  id: string;
  name: string;
  logo: string; // Icon name or URL
  category: ProviderCategory;
  categories: ProviderCategory[]; // Can belong to multiple
  status: ProviderStatus;
  
  // Tooltip content
  tagline: string;
  description: string;
  bestFor: string[];
  limitations: string[];
  
  // Capabilities
  capabilities: ProviderCapability[];
  
  // Performance
  speedRating: SpeedRating;
  qualityTier: QualityTier;
  
  // Pricing (indicative)
  pricingModel: 'per_request' | 'per_minute' | 'per_character' | 'per_image' | 'subscription';
  priceRange: string; // e.g., "$0.001-0.01 per request"
  
  // Integration
  apiEndpoint?: string;
  requiresApiKey: boolean;
  mcpServer?: string; // MCP server name if available
  
  // Metadata
  website: string;
  documentation: string;
}

// ============================================
// AI PROVIDER REGISTRY - ALL PROVIDERS
// ============================================

export const AI_PROVIDERS: AIProvider[] = [
  // ==========================================
  // VOICE PROVIDERS
  // ==========================================
  {
    id: 'minimax-voice',
    name: 'MiniMax Voice',
    logo: 'minimax',
    category: 'voice',
    categories: ['voice'],
    status: 'active',
    tagline: 'Ultra-realistic multilingual voice synthesis',
    description: 'MiniMax offers state-of-the-art text-to-speech with natural prosody, emotion control, and support for 17+ languages including Arabic, Chinese, and English. Features voice cloning from just 10 seconds of audio.',
    bestFor: [
      'Multilingual content (Arabic, Chinese, English)',
      'Emotional voice acting',
      'Quick voice cloning',
      'Long-form narration'
    ],
    limitations: [
      'Voice cloning requires clear audio samples',
      'Some accents may need fine-tuning'
    ],
    capabilities: [
      {
        id: 'tts',
        name: 'Text-to-Speech',
        description: 'Convert text to natural speech with emotion control',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3', 'audio/wav'],
        maxDuration: 300,
        languages: ['en', 'ar', 'zh', 'ja', 'ko', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'hi', 'th', 'vi', 'id', 'ms', 'tl']
      },
      {
        id: 'voice-clone',
        name: 'Voice Cloning',
        description: 'Clone any voice from a 10-second audio sample',
        inputTypes: ['audio', 'text'],
        outputTypes: ['audio/mp3'],
        maxDuration: 300
      }
    ],
    speedRating: 'fast',
    qualityTier: 'professional',
    pricingModel: 'per_character',
    priceRange: '$0.00001 per character',
    requiresApiKey: false,
    mcpServer: 'minimax',
    website: 'https://minimax.io',
    documentation: 'https://docs.minimax.io'
  },
  
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    logo: 'elevenlabs',
    category: 'voice',
    categories: ['voice'],
    status: 'active',
    tagline: 'The most realistic AI voice generator',
    description: 'ElevenLabs is the industry leader in AI voice synthesis, known for incredibly natural-sounding voices with perfect emotional range. Features instant voice cloning, voice design, and professional dubbing tools.',
    bestFor: [
      'Highest quality voice output',
      'Professional audiobook narration',
      'Character voice acting',
      'Real-time voice conversion'
    ],
    limitations: [
      'Higher cost than alternatives',
      'API rate limits on free tier',
      'Voice cloning requires consent verification'
    ],
    capabilities: [
      {
        id: 'tts',
        name: 'Text-to-Speech',
        description: 'Industry-leading natural speech synthesis',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3', 'audio/wav', 'audio/ogg'],
        maxDuration: 600,
        languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'pl', 'hi', 'ar', 'zh', 'ja', 'ko']
      },
      {
        id: 'voice-clone',
        name: 'Instant Voice Cloning',
        description: 'Clone voices from short audio samples',
        inputTypes: ['audio', 'text'],
        outputTypes: ['audio/mp3'],
        maxDuration: 600
      },
      {
        id: 'voice-design',
        name: 'Voice Design',
        description: 'Create unique synthetic voices from scratch',
        inputTypes: ['parameters'],
        outputTypes: ['voice_model']
      },
      {
        id: 'sound-effects',
        name: 'Sound Effects',
        description: 'Generate sound effects from text descriptions',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3'],
        maxDuration: 22
      }
    ],
    speedRating: 'fast',
    qualityTier: 'enterprise',
    pricingModel: 'per_character',
    priceRange: '$0.00003 per character',
    requiresApiKey: true,
    website: 'https://elevenlabs.io',
    documentation: 'https://docs.elevenlabs.io'
  },
  
  {
    id: 'openai-tts',
    name: 'OpenAI TTS',
    logo: 'openai',
    category: 'voice',
    categories: ['voice'],
    status: 'active',
    tagline: 'Simple, reliable text-to-speech from OpenAI',
    description: 'OpenAI\'s TTS offers 6 distinct voices with two quality levels (standard and HD). Great for straightforward narration with consistent quality and easy API integration.',
    bestFor: [
      'Quick integration with OpenAI ecosystem',
      'Consistent, reliable output',
      'Simple narration tasks',
      'Cost-effective at scale'
    ],
    limitations: [
      'Limited voice variety (6 voices)',
      'No voice cloning',
      'Less emotional range than competitors'
    ],
    capabilities: [
      {
        id: 'tts',
        name: 'Text-to-Speech',
        description: 'Convert text to speech with 6 voice options',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3', 'audio/opus', 'audio/aac', 'audio/flac'],
        maxDuration: 600,
        languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'pl', 'ru', 'ja', 'ko', 'zh', 'ar', 'hi']
      }
    ],
    speedRating: 'instant',
    qualityTier: 'professional',
    pricingModel: 'per_character',
    priceRange: '$0.000015-0.00003 per character',
    requiresApiKey: true,
    website: 'https://openai.com',
    documentation: 'https://platform.openai.com/docs/guides/text-to-speech'
  },

  // ==========================================
  // IMAGE PROVIDERS
  // ==========================================
  {
    id: 'minimax-image',
    name: 'MiniMax Image',
    logo: 'minimax',
    category: 'image',
    categories: ['image'],
    status: 'active',
    tagline: 'Fast, high-quality image generation',
    description: 'MiniMax Image generates stunning visuals from text prompts with excellent understanding of complex scenes, characters, and artistic styles. Optimized for speed without sacrificing quality.',
    bestFor: [
      'Quick concept visualization',
      'Character design',
      'Marketing materials',
      'Social media content'
    ],
    limitations: [
      'Limited image editing capabilities',
      'No inpainting/outpainting'
    ],
    capabilities: [
      {
        id: 'text-to-image',
        name: 'Text to Image',
        description: 'Generate images from text descriptions',
        inputTypes: ['text'],
        outputTypes: ['image/png', 'image/jpeg'],
        maxResolution: '1024x1024'
      }
    ],
    speedRating: 'fast',
    qualityTier: 'professional',
    pricingModel: 'per_image',
    priceRange: '$0.02 per image',
    requiresApiKey: false,
    mcpServer: 'minimax',
    website: 'https://minimax.io',
    documentation: 'https://docs.minimax.io'
  },
  
  {
    id: 'stability-ai',
    name: 'Stability AI',
    logo: 'stability',
    category: 'image',
    categories: ['image'],
    status: 'active',
    tagline: 'Open-source image generation powerhouse',
    description: 'Stability AI powers Stable Diffusion, the most versatile open-source image model. Offers SDXL for photorealistic images, inpainting, outpainting, image-to-image, and upscaling. Highly customizable with LoRA support.',
    bestFor: [
      'Photorealistic imagery',
      'Image editing (inpainting/outpainting)',
      'Style transfer',
      'Custom model fine-tuning',
      'Batch processing'
    ],
    limitations: [
      'Requires more prompt engineering',
      'Can be slower than proprietary alternatives',
      'NSFW filter can be overly aggressive'
    ],
    capabilities: [
      {
        id: 'text-to-image',
        name: 'Text to Image (SDXL)',
        description: 'Generate photorealistic images with SDXL',
        inputTypes: ['text'],
        outputTypes: ['image/png', 'image/webp'],
        maxResolution: '1024x1024'
      },
      {
        id: 'image-to-image',
        name: 'Image to Image',
        description: 'Transform existing images with text guidance',
        inputTypes: ['image', 'text'],
        outputTypes: ['image/png'],
        maxResolution: '1024x1024'
      },
      {
        id: 'inpainting',
        name: 'Inpainting',
        description: 'Edit specific regions of an image',
        inputTypes: ['image', 'mask', 'text'],
        outputTypes: ['image/png'],
        maxResolution: '1024x1024'
      },
      {
        id: 'upscale',
        name: 'Upscaling',
        description: 'Enhance image resolution up to 4x',
        inputTypes: ['image'],
        outputTypes: ['image/png'],
        maxResolution: '4096x4096'
      }
    ],
    speedRating: 'medium',
    qualityTier: 'enterprise',
    pricingModel: 'per_image',
    priceRange: '$0.002-0.04 per image',
    requiresApiKey: true,
    website: 'https://stability.ai',
    documentation: 'https://platform.stability.ai/docs'
  },
  
  {
    id: 'openai-dalle',
    name: 'DALL-E 3',
    logo: 'openai',
    category: 'image',
    categories: ['image'],
    status: 'active',
    tagline: 'Best-in-class prompt understanding',
    description: 'DALL-E 3 excels at understanding complex, nuanced prompts and generating images that accurately match descriptions. Integrated with ChatGPT for iterative refinement. Best for detailed scenes and accurate text rendering.',
    bestFor: [
      'Complex scene composition',
      'Text in images',
      'Following detailed instructions',
      'Iterative refinement via chat'
    ],
    limitations: [
      'No image editing (inpainting)',
      'Higher cost per image',
      'Strict content policy'
    ],
    capabilities: [
      {
        id: 'text-to-image',
        name: 'Text to Image',
        description: 'Generate images with superior prompt understanding',
        inputTypes: ['text'],
        outputTypes: ['image/png'],
        maxResolution: '1024x1792'
      }
    ],
    speedRating: 'medium',
    qualityTier: 'enterprise',
    pricingModel: 'per_image',
    priceRange: '$0.04-0.12 per image',
    requiresApiKey: true,
    website: 'https://openai.com',
    documentation: 'https://platform.openai.com/docs/guides/images'
  },
  
  {
    id: 'midjourney',
    name: 'Midjourney',
    logo: 'midjourney',
    category: 'image',
    categories: ['image'],
    status: 'coming_soon',
    tagline: 'Artistic excellence and aesthetic mastery',
    description: 'Midjourney is renowned for its distinctive artistic style and ability to create stunning, aesthetically pleasing images. Excels at fantasy, concept art, and stylized imagery. Currently Discord-only but API coming soon.',
    bestFor: [
      'Artistic and stylized imagery',
      'Fantasy and concept art',
      'Aesthetic compositions',
      'Creative exploration'
    ],
    limitations: [
      'Discord-only interface (API coming)',
      'Less control over exact output',
      'Subscription required'
    ],
    capabilities: [
      {
        id: 'text-to-image',
        name: 'Text to Image',
        description: 'Generate artistic images with distinctive style',
        inputTypes: ['text'],
        outputTypes: ['image/png'],
        maxResolution: '2048x2048'
      }
    ],
    speedRating: 'medium',
    qualityTier: 'enterprise',
    pricingModel: 'subscription',
    priceRange: '$10-120/month',
    requiresApiKey: true,
    website: 'https://midjourney.com',
    documentation: 'https://docs.midjourney.com'
  },

  // ==========================================
  // VIDEO PROVIDERS
  // ==========================================
  {
    id: 'minimax-video',
    name: 'MiniMax Video',
    logo: 'minimax',
    category: 'video',
    categories: ['video'],
    status: 'active',
    tagline: 'AI video generation with natural motion',
    description: 'MiniMax Video creates short video clips from text or images with smooth, natural motion. Great for social media content, product demos, and creative projects. Supports various aspect ratios and styles.',
    bestFor: [
      'Social media video content',
      'Product visualization',
      'Animated illustrations',
      'Quick video prototypes'
    ],
    limitations: [
      'Limited to short clips (5-10 seconds)',
      'Complex motion can be inconsistent',
      'No audio generation included'
    ],
    capabilities: [
      {
        id: 'text-to-video',
        name: 'Text to Video',
        description: 'Generate video clips from text descriptions',
        inputTypes: ['text'],
        outputTypes: ['video/mp4'],
        maxDuration: 10,
        maxResolution: '1280x720'
      },
      {
        id: 'image-to-video',
        name: 'Image to Video',
        description: 'Animate static images into video',
        inputTypes: ['image', 'text'],
        outputTypes: ['video/mp4'],
        maxDuration: 10,
        maxResolution: '1280x720'
      }
    ],
    speedRating: 'slow',
    qualityTier: 'professional',
    pricingModel: 'per_request',
    priceRange: '$0.10-0.50 per video',
    requiresApiKey: false,
    mcpServer: 'minimax',
    website: 'https://minimax.io',
    documentation: 'https://docs.minimax.io'
  },
  
  {
    id: 'runway',
    name: 'Runway Gen-3',
    logo: 'runway',
    category: 'video',
    categories: ['video', 'image'],
    status: 'active',
    tagline: 'Professional-grade AI video creation',
    description: 'Runway is the industry leader in AI video generation with Gen-3 Alpha. Offers text-to-video, image-to-video, motion brush for precise control, and advanced editing tools. Used by Hollywood studios and creative professionals.',
    bestFor: [
      'Professional video production',
      'Precise motion control',
      'Video editing and effects',
      'High-quality output'
    ],
    limitations: [
      'Higher cost than alternatives',
      'Longer generation times',
      'Credit-based pricing'
    ],
    capabilities: [
      {
        id: 'text-to-video',
        name: 'Text to Video (Gen-3)',
        description: 'Generate cinematic video from text',
        inputTypes: ['text'],
        outputTypes: ['video/mp4'],
        maxDuration: 10,
        maxResolution: '1280x768'
      },
      {
        id: 'image-to-video',
        name: 'Image to Video',
        description: 'Animate images with natural motion',
        inputTypes: ['image', 'text'],
        outputTypes: ['video/mp4'],
        maxDuration: 10,
        maxResolution: '1280x768'
      },
      {
        id: 'motion-brush',
        name: 'Motion Brush',
        description: 'Paint motion onto specific areas',
        inputTypes: ['image', 'brush_strokes'],
        outputTypes: ['video/mp4'],
        maxDuration: 4
      }
    ],
    speedRating: 'slow',
    qualityTier: 'enterprise',
    pricingModel: 'per_request',
    priceRange: '$0.05 per second',
    requiresApiKey: true,
    website: 'https://runway.ml',
    documentation: 'https://docs.runway.ml'
  },
  
  {
    id: 'pika',
    name: 'Pika Labs',
    logo: 'pika',
    category: 'video',
    categories: ['video'],
    status: 'active',
    tagline: 'Creative video generation for everyone',
    description: 'Pika makes AI video creation accessible with an intuitive interface. Great for quick video generation, lip-sync, and creative experiments. Offers both web and API access with generous free tier.',
    bestFor: [
      'Quick video experiments',
      'Lip-sync videos',
      'Creative exploration',
      'Accessible pricing'
    ],
    limitations: [
      'Lower resolution than Runway',
      'Less precise control',
      'Newer platform, evolving features'
    ],
    capabilities: [
      {
        id: 'text-to-video',
        name: 'Text to Video',
        description: 'Generate videos from text prompts',
        inputTypes: ['text'],
        outputTypes: ['video/mp4'],
        maxDuration: 4,
        maxResolution: '1024x576'
      },
      {
        id: 'image-to-video',
        name: 'Image to Video',
        description: 'Bring images to life',
        inputTypes: ['image', 'text'],
        outputTypes: ['video/mp4'],
        maxDuration: 4,
        maxResolution: '1024x576'
      },
      {
        id: 'lip-sync',
        name: 'Lip Sync',
        description: 'Animate faces to match audio',
        inputTypes: ['image', 'audio'],
        outputTypes: ['video/mp4'],
        maxDuration: 30
      }
    ],
    speedRating: 'medium',
    qualityTier: 'professional',
    pricingModel: 'per_request',
    priceRange: '$0.02-0.10 per video',
    requiresApiKey: true,
    website: 'https://pika.art',
    documentation: 'https://docs.pika.art'
  },

  // ==========================================
  // MUSIC PROVIDERS
  // ==========================================
  {
    id: 'minimax-music',
    name: 'MiniMax Music',
    logo: 'minimax',
    category: 'music',
    categories: ['music'],
    status: 'active',
    tagline: 'AI music composition and generation',
    description: 'MiniMax Music creates original compositions from text descriptions. Supports various genres, moods, and instruments. Great for background music, jingles, and creative projects.',
    bestFor: [
      'Background music for videos',
      'Quick music prototypes',
      'Genre-specific compositions',
      'Mood-based generation'
    ],
    limitations: [
      'No vocal generation',
      'Limited fine-tuning options',
      'Shorter track lengths'
    ],
    capabilities: [
      {
        id: 'text-to-music',
        name: 'Text to Music',
        description: 'Generate music from text descriptions',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3', 'audio/wav'],
        maxDuration: 120
      }
    ],
    speedRating: 'medium',
    qualityTier: 'professional',
    pricingModel: 'per_request',
    priceRange: '$0.05 per track',
    requiresApiKey: false,
    mcpServer: 'minimax',
    website: 'https://minimax.io',
    documentation: 'https://docs.minimax.io'
  },
  
  {
    id: 'suno',
    name: 'Suno',
    logo: 'suno',
    category: 'music',
    categories: ['music'],
    status: 'active',
    tagline: 'Full songs with vocals in seconds',
    description: 'Suno is the leading AI music generator that creates complete songs with vocals, lyrics, and instrumentals. Supports any genre from pop to classical, with remarkably human-like singing voices.',
    bestFor: [
      'Complete songs with vocals',
      'Original lyrics generation',
      'Any music genre',
      'Quick song prototyping'
    ],
    limitations: [
      'Limited control over arrangement',
      'Vocals can occasionally be unclear',
      'No stem separation'
    ],
    capabilities: [
      {
        id: 'text-to-song',
        name: 'Text to Song',
        description: 'Generate complete songs with vocals and lyrics',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3'],
        maxDuration: 240
      },
      {
        id: 'lyrics-to-song',
        name: 'Lyrics to Song',
        description: 'Create music from provided lyrics',
        inputTypes: ['text', 'lyrics'],
        outputTypes: ['audio/mp3'],
        maxDuration: 240
      }
    ],
    speedRating: 'fast',
    qualityTier: 'enterprise',
    pricingModel: 'per_request',
    priceRange: '$0.05-0.10 per song',
    requiresApiKey: true,
    website: 'https://suno.ai',
    documentation: 'https://docs.suno.ai'
  },
  
  {
    id: 'udio',
    name: 'Udio',
    logo: 'udio',
    category: 'music',
    categories: ['music'],
    status: 'active',
    tagline: 'Studio-quality AI music production',
    description: 'Udio creates professional-quality music with exceptional audio fidelity. Known for cleaner vocals and more polished production than competitors. Great for commercial use and professional projects.',
    bestFor: [
      'Professional music production',
      'Commercial use',
      'High audio fidelity',
      'Complex arrangements'
    ],
    limitations: [
      'Newer platform',
      'API access limited',
      'Higher pricing tier'
    ],
    capabilities: [
      {
        id: 'text-to-music',
        name: 'Text to Music',
        description: 'Generate studio-quality music',
        inputTypes: ['text'],
        outputTypes: ['audio/mp3', 'audio/wav'],
        maxDuration: 180
      }
    ],
    speedRating: 'medium',
    qualityTier: 'enterprise',
    pricingModel: 'per_request',
    priceRange: '$0.08-0.15 per track',
    requiresApiKey: true,
    website: 'https://udio.com',
    documentation: 'https://docs.udio.com'
  },

  // ==========================================
  // MULTI-MODAL PROVIDERS
  // ==========================================
  {
    id: 'replicate',
    name: 'Replicate',
    logo: 'replicate',
    category: 'multi-modal',
    categories: ['image', 'video', 'voice', 'multi-modal'],
    status: 'active',
    tagline: 'Run any open-source AI model via API',
    description: 'Replicate hosts thousands of open-source AI models including Stable Diffusion, LLaMA, Whisper, and more. Pay only for what you use with no infrastructure management. Perfect for accessing cutting-edge research models.',
    bestFor: [
      'Access to latest open-source models',
      'Custom model deployment',
      'Research and experimentation',
      'Cost-effective scaling'
    ],
    limitations: [
      'Cold start times for some models',
      'Variable quality across models',
      'Requires model selection knowledge'
    ],
    capabilities: [
      {
        id: 'model-inference',
        name: 'Model Inference',
        description: 'Run any hosted model via API',
        inputTypes: ['varies'],
        outputTypes: ['varies']
      }
    ],
    speedRating: 'medium',
    qualityTier: 'professional',
    pricingModel: 'per_request',
    priceRange: 'Varies by model',
    requiresApiKey: true,
    website: 'https://replicate.com',
    documentation: 'https://replicate.com/docs'
  },
  
  {
    id: 'fal-ai',
    name: 'fal.ai',
    logo: 'fal',
    category: 'multi-modal',
    categories: ['image', 'video', 'multi-modal'],
    status: 'active',
    tagline: 'Fastest inference for generative AI',
    description: 'fal.ai provides the fastest inference times for popular AI models. Optimized infrastructure means sub-second generation for many models. Great for real-time applications and high-volume use cases.',
    bestFor: [
      'Real-time applications',
      'High-volume generation',
      'Speed-critical workflows',
      'Interactive experiences'
    ],
    limitations: [
      'Smaller model selection than Replicate',
      'Focused on speed over customization'
    ],
    capabilities: [
      {
        id: 'fast-inference',
        name: 'Fast Model Inference',
        description: 'Ultra-fast generation with optimized models',
        inputTypes: ['varies'],
        outputTypes: ['varies']
      }
    ],
    speedRating: 'instant',
    qualityTier: 'professional',
    pricingModel: 'per_request',
    priceRange: '$0.001-0.05 per request',
    requiresApiKey: true,
    website: 'https://fal.ai',
    documentation: 'https://fal.ai/docs'
  }
];

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get all providers
 */
export function getAllProviders(): AIProvider[] {
  return AI_PROVIDERS;
}

/**
 * Get providers by category
 */
export function getProvidersByCategory(category: ProviderCategory): AIProvider[] {
  return AI_PROVIDERS.filter(p => p.categories.includes(category));
}

/**
 * Get active providers only
 */
export function getActiveProviders(): AIProvider[] {
  return AI_PROVIDERS.filter(p => p.status === 'active');
}

/**
 * Get provider by ID
 */
export function getProviderById(id: string): AIProvider | undefined {
  return AI_PROVIDERS.find(p => p.id === id);
}

/**
 * Get providers with MCP integration (no API key needed)
 */
export function getMCPProviders(): AIProvider[] {
  return AI_PROVIDERS.filter(p => p.mcpServer !== undefined);
}

/**
 * Get providers by quality tier
 */
export function getProvidersByQuality(tier: QualityTier): AIProvider[] {
  return AI_PROVIDERS.filter(p => p.qualityTier === tier);
}

/**
 * Get providers by speed rating
 */
export function getProvidersBySpeed(rating: SpeedRating): AIProvider[] {
  return AI_PROVIDERS.filter(p => p.speedRating === rating);
}

/**
 * Search providers by capability
 */
export function getProvidersByCapability(capabilityId: string): AIProvider[] {
  return AI_PROVIDERS.filter(p => 
    p.capabilities.some(c => c.id === capabilityId)
  );
}

/**
 * Get recommended provider for a task
 */
export function getRecommendedProvider(
  category: ProviderCategory,
  prioritize: 'speed' | 'quality' | 'cost' = 'quality'
): AIProvider | undefined {
  const providers = getProvidersByCategory(category).filter(p => p.status === 'active');
  
  if (providers.length === 0) return undefined;
  
  // Sort by priority
  if (prioritize === 'speed') {
    const speedOrder: SpeedRating[] = ['instant', 'fast', 'medium', 'slow'];
    return providers.sort((a, b) => 
      speedOrder.indexOf(a.speedRating) - speedOrder.indexOf(b.speedRating)
    )[0];
  }
  
  if (prioritize === 'quality') {
    const qualityOrder: QualityTier[] = ['enterprise', 'professional', 'standard'];
    return providers.sort((a, b) => 
      qualityOrder.indexOf(a.qualityTier) - qualityOrder.indexOf(b.qualityTier)
    )[0];
  }
  
  // Cost - prefer MCP providers (no API key = free/included)
  const mcpProviders = providers.filter(p => p.mcpServer);
  if (mcpProviders.length > 0) return mcpProviders[0];
  
  return providers[0];
}

/**
 * Get provider tooltip content
 */
export function getProviderTooltip(providerId: string): {
  title: string;
  tagline: string;
  description: string;
  bestFor: string[];
  limitations: string[];
  speed: string;
  quality: string;
} | undefined {
  const provider = getProviderById(providerId);
  if (!provider) return undefined;
  
  return {
    title: provider.name,
    tagline: provider.tagline,
    description: provider.description,
    bestFor: provider.bestFor,
    limitations: provider.limitations,
    speed: provider.speedRating,
    quality: provider.qualityTier
  };
}

/**
 * Get all categories with provider counts
 */
export function getCategoriesWithCounts(): { category: ProviderCategory; count: number; activeCount: number }[] {
  const categories: ProviderCategory[] = ['voice', 'image', 'video', 'music', '3d', 'multi-modal'];
  
  return categories.map(category => ({
    category,
    count: AI_PROVIDERS.filter(p => p.categories.includes(category)).length,
    activeCount: AI_PROVIDERS.filter(p => p.categories.includes(category) && p.status === 'active').length
  }));
}
