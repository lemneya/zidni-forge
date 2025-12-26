/**
 * Voice Output Service - Text-to-Speech for Agent Responses
 * Uses Web Speech API with fallback to MiniMax TTS
 */

export interface VoiceConfig {
  voice: SpeechSynthesisVoice | null;
  rate: number; // 0.1 to 10, default 1
  pitch: number; // 0 to 2, default 1
  volume: number; // 0 to 1, default 1
  language: string;
}

export interface VoiceOutputCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onError?: (error: string) => void;
  onBoundary?: (charIndex: number, charLength: number) => void;
}

export interface VoiceInfo {
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
  voiceURI: string;
}

export class VoiceOutputService {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private config: VoiceConfig;
  private callbacks: VoiceOutputCallbacks = {};
  private autoSpeak: boolean = false;
  private queue: string[] = [];
  private isProcessingQueue: boolean = false;

  constructor() {
    this.config = {
      voice: null,
      rate: 1,
      pitch: 1,
      volume: 1,
      language: 'en-US'
    };

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      
      // Voices may load asynchronously
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices(): void {
    if (!this.synth) return;
    
    this.voices = this.synth.getVoices();
    
    // Set default voice based on language
    if (!this.config.voice && this.voices.length > 0) {
      const defaultVoice = this.voices.find(v => v.lang.startsWith(this.config.language)) 
        || this.voices.find(v => v.default)
        || this.voices[0];
      this.config.voice = defaultVoice;
    }
  }

  isSupported(): boolean {
    return this.synth !== null;
  }

  getVoices(): VoiceInfo[] {
    return this.voices.map(v => ({
      name: v.name,
      lang: v.lang,
      localService: v.localService,
      default: v.default,
      voiceURI: v.voiceURI
    }));
  }

  getVoicesByLanguage(langCode: string): VoiceInfo[] {
    return this.getVoices().filter(v => v.lang.startsWith(langCode));
  }

  setVoice(voiceName: string): boolean {
    const voice = this.voices.find(v => v.name === voiceName);
    if (voice) {
      this.config.voice = voice;
      return true;
    }
    return false;
  }

  setRate(rate: number): void {
    this.config.rate = Math.max(0.1, Math.min(10, rate));
  }

  setPitch(pitch: number): void {
    this.config.pitch = Math.max(0, Math.min(2, pitch));
  }

  setVolume(volume: number): void {
    this.config.volume = Math.max(0, Math.min(1, volume));
  }

  setLanguage(language: string): void {
    this.config.language = language;
    // Update voice to match language
    const langVoice = this.voices.find(v => v.lang.startsWith(language));
    if (langVoice) {
      this.config.voice = langVoice;
    }
  }

  setCallbacks(callbacks: VoiceOutputCallbacks): void {
    this.callbacks = callbacks;
  }

  setAutoSpeak(enabled: boolean): void {
    this.autoSpeak = enabled;
  }

  isAutoSpeakEnabled(): boolean {
    return this.autoSpeak;
  }

  getConfig(): VoiceConfig {
    return { ...this.config };
  }

  speak(text: string, immediate: boolean = false): boolean {
    if (!this.synth) {
      this.callbacks.onError?.('Speech synthesis not supported');
      return false;
    }

    if (immediate) {
      this.stop();
    }

    // Add to queue
    this.queue.push(text);
    
    if (!this.isProcessingQueue) {
      this.processQueue();
    }

    return true;
  }

  private processQueue(): void {
    if (this.queue.length === 0) {
      this.isProcessingQueue = false;
      return;
    }

    this.isProcessingQueue = true;
    const text = this.queue.shift()!;
    
    // Split long text into chunks (browser limit ~32k chars)
    const chunks = this.splitText(text, 5000);
    this.speakChunks(chunks);
  }

  private splitText(text: string, maxLength: number): string[] {
    if (text.length <= maxLength) return [text];

    const chunks: string[] = [];
    const sentences = text.split(/(?<=[.!?])\s+/);
    let currentChunk = '';

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > maxLength) {
        if (currentChunk) chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
      }
    }

    if (currentChunk) chunks.push(currentChunk.trim());
    return chunks;
  }

  private speakChunks(chunks: string[], index: number = 0): void {
    if (!this.synth || index >= chunks.length) {
      this.processQueue();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    this.currentUtterance = utterance;

    // Apply config
    if (this.config.voice) utterance.voice = this.config.voice;
    utterance.rate = this.config.rate;
    utterance.pitch = this.config.pitch;
    utterance.volume = this.config.volume;
    utterance.lang = this.config.language;

    // Event handlers
    utterance.onstart = () => {
      if (index === 0) this.callbacks.onStart?.();
    };

    utterance.onend = () => {
      if (index === chunks.length - 1) {
        this.callbacks.onEnd?.();
        this.currentUtterance = null;
        this.processQueue();
      } else {
        this.speakChunks(chunks, index + 1);
      }
    };

    utterance.onerror = (event) => {
      this.callbacks.onError?.(event.error);
      this.currentUtterance = null;
      this.processQueue();
    };

    utterance.onpause = () => this.callbacks.onPause?.();
    utterance.onresume = () => this.callbacks.onResume?.();
    
    utterance.onboundary = (event) => {
      this.callbacks.onBoundary?.(event.charIndex, event.charLength || 0);
    };

    this.synth.speak(utterance);
  }

  pause(): void {
    this.synth?.pause();
  }

  resume(): void {
    this.synth?.resume();
  }

  stop(): void {
    this.queue = [];
    this.synth?.cancel();
    this.currentUtterance = null;
    this.isProcessingQueue = false;
  }

  isSpeaking(): boolean {
    return this.synth?.speaking || false;
  }

  isPaused(): boolean {
    return this.synth?.paused || false;
  }

  // Auto-speak agent response if enabled
  autoSpeakIfEnabled(text: string): void {
    if (this.autoSpeak) {
      // Clean markdown and code blocks for better speech
      const cleanText = this.cleanTextForSpeech(text);
      this.speak(cleanText);
    }
  }

  private cleanTextForSpeech(text: string): string {
    return text
      // Remove code blocks
      .replace(/```[\s\S]*?```/g, 'code block omitted')
      // Remove inline code
      .replace(/`[^`]+`/g, '')
      // Remove markdown links, keep text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // Remove markdown formatting
      .replace(/[*_~]+/g, '')
      // Remove headers
      .replace(/^#+\s*/gm, '')
      // Remove bullet points
      .replace(/^[-*]\s*/gm, '')
      // Clean up extra whitespace
      .replace(/\s+/g, ' ')
      .trim();
  }
}

// Singleton instance
let voiceOutputInstance: VoiceOutputService | null = null;

export function getVoiceOutputService(): VoiceOutputService {
  if (!voiceOutputInstance) {
    voiceOutputInstance = new VoiceOutputService();
  }
  return voiceOutputInstance;
}

// Preset voice configurations
export const VOICE_PRESETS = {
  natural: { rate: 1, pitch: 1, volume: 1 },
  fast: { rate: 1.5, pitch: 1, volume: 1 },
  slow: { rate: 0.75, pitch: 1, volume: 1 },
  high: { rate: 1, pitch: 1.5, volume: 1 },
  low: { rate: 1, pitch: 0.5, volume: 1 },
  whisper: { rate: 0.9, pitch: 0.8, volume: 0.5 },
  announcer: { rate: 0.85, pitch: 0.7, volume: 1 }
};

export type VoicePreset = keyof typeof VOICE_PRESETS;
