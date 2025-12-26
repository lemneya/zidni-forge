/**
 * Voice Cloning Service
 * Integrates with MiniMax for custom voice creation and management
 */

export interface VoiceSample {
  id: string;
  name: string;
  audioUrl: string;
  duration: number; // seconds
  uploadedAt: number;
  status: 'uploading' | 'processing' | 'ready' | 'failed';
  errorMessage?: string;
}

export interface ClonedVoice {
  id: string;
  name: string;
  description: string;
  
  // Voice characteristics
  gender: 'male' | 'female' | 'neutral';
  ageRange: 'child' | 'young' | 'adult' | 'senior';
  accent: string;
  language: string;
  
  // Source samples
  samples: VoiceSample[];
  totalSampleDuration: number;
  
  // MiniMax voice ID (after cloning)
  minimaxVoiceId: string | null;
  
  // Status
  status: 'draft' | 'cloning' | 'ready' | 'failed';
  cloningProgress: number; // 0-100
  errorMessage?: string;
  
  // Usage
  createdAt: number;
  lastUsedAt: number | null;
  usageCount: number;
  
  // Assignment
  assignedAgents: string[];
  isDefault: boolean;
}

export interface VoicePreview {
  voiceId: string;
  text: string;
  audioUrl: string;
  generatedAt: number;
}

export interface VoiceCloningProgress {
  voiceId: string;
  stage: 'uploading' | 'analyzing' | 'training' | 'validating' | 'finalizing';
  progress: number;
  estimatedTimeRemaining: number | null; // seconds
  message: string;
}

// Supported languages for voice cloning
export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', accents: ['American', 'British', 'Australian', 'Indian'] },
  { code: 'ar', name: 'Arabic', accents: ['Gulf', 'Egyptian', 'Levantine', 'Maghrebi'] },
  { code: 'zh', name: 'Chinese', accents: ['Mandarin', 'Cantonese'] },
  { code: 'es', name: 'Spanish', accents: ['Castilian', 'Latin American'] },
  { code: 'fr', name: 'French', accents: ['Parisian', 'Canadian'] },
  { code: 'de', name: 'German', accents: ['Standard', 'Austrian', 'Swiss'] },
  { code: 'ja', name: 'Japanese', accents: ['Standard'] },
  { code: 'ko', name: 'Korean', accents: ['Standard'] },
  { code: 'pt', name: 'Portuguese', accents: ['Brazilian', 'European'] },
  { code: 'ru', name: 'Russian', accents: ['Standard'] },
  { code: 'hi', name: 'Hindi', accents: ['Standard'] },
  { code: 'it', name: 'Italian', accents: ['Standard'] },
];

// Minimum sample requirements
export const SAMPLE_REQUIREMENTS = {
  minDuration: 10, // seconds
  maxDuration: 300, // 5 minutes
  recommendedDuration: 60, // 1 minute
  maxSamples: 10,
  supportedFormats: ['mp3', 'wav', 'ogg', 'm4a', 'webm'],
  maxFileSize: 50 * 1024 * 1024, // 50MB
};

class VoiceCloningService {
  private voices: ClonedVoice[] = [];
  private previews: Map<string, VoicePreview[]> = new Map();
  private storageKey = 'zidni_cloned_voices';
  private progressListeners: Set<(progress: VoiceCloningProgress) => void> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Create a new voice profile
   */
  createVoice(params: {
    name: string;
    description: string;
    gender: ClonedVoice['gender'];
    ageRange: ClonedVoice['ageRange'];
    accent: string;
    language: string;
  }): ClonedVoice {
    const voice: ClonedVoice = {
      id: `voice_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: params.name,
      description: params.description,
      gender: params.gender,
      ageRange: params.ageRange,
      accent: params.accent,
      language: params.language,
      samples: [],
      totalSampleDuration: 0,
      minimaxVoiceId: null,
      status: 'draft',
      cloningProgress: 0,
      createdAt: Date.now(),
      lastUsedAt: null,
      usageCount: 0,
      assignedAgents: [],
      isDefault: false
    };

    this.voices.push(voice);
    this.saveToStorage();
    return voice;
  }

  /**
   * Add a sample to a voice profile
   */
  async addSample(voiceId: string, file: File): Promise<VoiceSample | null> {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return null;

    // Validate file
    const validation = this.validateSampleFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const sample: VoiceSample = {
      id: `sample_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: file.name,
      audioUrl: '', // Will be set after upload
      duration: 0, // Will be calculated
      uploadedAt: Date.now(),
      status: 'uploading'
    };

    voice.samples.push(sample);
    this.saveToStorage();

    try {
      // Simulate upload and processing
      // In production, this would upload to MiniMax
      sample.audioUrl = URL.createObjectURL(file);
      sample.duration = await this.getAudioDuration(file);
      sample.status = 'ready';
      
      voice.totalSampleDuration = voice.samples
        .filter(s => s.status === 'ready')
        .reduce((sum, s) => sum + s.duration, 0);
      
      this.saveToStorage();
      return sample;
    } catch (error) {
      sample.status = 'failed';
      sample.errorMessage = error instanceof Error ? error.message : 'Upload failed';
      this.saveToStorage();
      return sample;
    }
  }

  /**
   * Remove a sample from a voice profile
   */
  removeSample(voiceId: string, sampleId: string): boolean {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return false;

    const index = voice.samples.findIndex(s => s.id === sampleId);
    if (index === -1) return false;

    voice.samples.splice(index, 1);
    voice.totalSampleDuration = voice.samples
      .filter(s => s.status === 'ready')
      .reduce((sum, s) => sum + s.duration, 0);
    
    this.saveToStorage();
    return true;
  }

  /**
   * Start voice cloning process
   */
  async startCloning(voiceId: string): Promise<boolean> {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return false;

    // Check requirements
    if (voice.totalSampleDuration < SAMPLE_REQUIREMENTS.minDuration) {
      throw new Error(`Need at least ${SAMPLE_REQUIREMENTS.minDuration} seconds of audio samples`);
    }

    voice.status = 'cloning';
    voice.cloningProgress = 0;
    this.saveToStorage();

    // Simulate cloning process with progress updates
    const stages: VoiceCloningProgress['stage'][] = [
      'uploading', 'analyzing', 'training', 'validating', 'finalizing'
    ];

    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      const baseProgress = (i / stages.length) * 100;
      const stageProgress = 100 / stages.length;

      // Simulate stage progress
      for (let p = 0; p <= 100; p += 10) {
        await this.delay(200);
        const progress = baseProgress + (p / 100) * stageProgress;
        voice.cloningProgress = Math.round(progress);
        
        this.notifyProgress({
          voiceId,
          stage,
          progress: voice.cloningProgress,
          estimatedTimeRemaining: Math.round((100 - progress) * 0.5),
          message: this.getStageMessage(stage, p)
        });
        
        this.saveToStorage();
      }
    }

    // Complete cloning
    voice.status = 'ready';
    voice.cloningProgress = 100;
    voice.minimaxVoiceId = `minimax_${voiceId}`;
    this.saveToStorage();

    return true;
  }

  /**
   * Generate a preview with the cloned voice
   */
  async generatePreview(voiceId: string, text: string): Promise<VoicePreview | null> {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice || voice.status !== 'ready') return null;

    // In production, this would call MiniMax TTS API with the cloned voice
    // For now, simulate with Web Speech API
    const preview: VoicePreview = {
      voiceId,
      text,
      audioUrl: '', // Would be the generated audio URL
      generatedAt: Date.now()
    };

    // Store preview
    const voicePreviews = this.previews.get(voiceId) || [];
    voicePreviews.push(preview);
    this.previews.set(voiceId, voicePreviews.slice(-10)); // Keep last 10

    // Update usage
    voice.lastUsedAt = Date.now();
    voice.usageCount++;
    this.saveToStorage();

    return preview;
  }

  /**
   * Assign voice to an agent
   */
  assignToAgent(voiceId: string, agentId: string): boolean {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return false;

    if (!voice.assignedAgents.includes(agentId)) {
      voice.assignedAgents.push(agentId);
      this.saveToStorage();
    }
    return true;
  }

  /**
   * Remove voice from an agent
   */
  removeFromAgent(voiceId: string, agentId: string): boolean {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return false;

    const index = voice.assignedAgents.indexOf(agentId);
    if (index !== -1) {
      voice.assignedAgents.splice(index, 1);
      this.saveToStorage();
    }
    return true;
  }

  /**
   * Set default voice
   */
  setDefaultVoice(voiceId: string): void {
    for (const voice of this.voices) {
      voice.isDefault = voice.id === voiceId;
    }
    this.saveToStorage();
  }

  /**
   * Get voice by ID
   */
  getVoice(voiceId: string): ClonedVoice | null {
    return this.voices.find(v => v.id === voiceId) || null;
  }

  /**
   * Get all voices
   */
  getAllVoices(): ClonedVoice[] {
    return [...this.voices].sort((a, b) => b.createdAt - a.createdAt);
  }

  /**
   * Get voices assigned to an agent
   */
  getAgentVoices(agentId: string): ClonedVoice[] {
    return this.voices.filter(v => v.assignedAgents.includes(agentId));
  }

  /**
   * Get default voice
   */
  getDefaultVoice(): ClonedVoice | null {
    return this.voices.find(v => v.isDefault) || null;
  }

  /**
   * Delete a voice
   */
  deleteVoice(voiceId: string): boolean {
    const index = this.voices.findIndex(v => v.id === voiceId);
    if (index === -1) return false;

    this.voices.splice(index, 1);
    this.previews.delete(voiceId);
    this.saveToStorage();
    return true;
  }

  /**
   * Update voice details
   */
  updateVoice(voiceId: string, updates: Partial<Pick<ClonedVoice, 'name' | 'description' | 'gender' | 'ageRange' | 'accent' | 'language'>>): ClonedVoice | null {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return null;

    Object.assign(voice, updates);
    this.saveToStorage();
    return voice;
  }

  /**
   * Subscribe to cloning progress
   */
  onProgress(callback: (progress: VoiceCloningProgress) => void): () => void {
    this.progressListeners.add(callback);
    return () => this.progressListeners.delete(callback);
  }

  /**
   * Export voice profile
   */
  exportVoice(voiceId: string): string | null {
    const voice = this.voices.find(v => v.id === voiceId);
    if (!voice) return null;

    return JSON.stringify({
      exportedAt: Date.now(),
      version: '1.0.0',
      voice: {
        ...voice,
        samples: voice.samples.map(s => ({
          ...s,
          audioUrl: undefined // Don't export audio URLs
        }))
      }
    }, null, 2);
  }

  /**
   * Get voice statistics
   */
  getStatistics(): {
    totalVoices: number;
    readyVoices: number;
    totalUsage: number;
    mostUsedVoice: ClonedVoice | null;
    languageDistribution: { language: string; count: number }[];
  } {
    const readyVoices = this.voices.filter(v => v.status === 'ready');
    const totalUsage = this.voices.reduce((sum, v) => sum + v.usageCount, 0);
    
    const languageCount = new Map<string, number>();
    for (const voice of this.voices) {
      const count = languageCount.get(voice.language) || 0;
      languageCount.set(voice.language, count + 1);
    }

    return {
      totalVoices: this.voices.length,
      readyVoices: readyVoices.length,
      totalUsage,
      mostUsedVoice: this.voices.length > 0
        ? [...this.voices].sort((a, b) => b.usageCount - a.usageCount)[0]
        : null,
      languageDistribution: Array.from(languageCount.entries())
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count)
    };
  }

  private validateSampleFile(file: File): { valid: boolean; error?: string } {
    // Check file size
    if (file.size > SAMPLE_REQUIREMENTS.maxFileSize) {
      return { valid: false, error: `File too large. Maximum size is ${SAMPLE_REQUIREMENTS.maxFileSize / (1024 * 1024)}MB` };
    }

    // Check file format
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !SAMPLE_REQUIREMENTS.supportedFormats.includes(extension)) {
      return { valid: false, error: `Unsupported format. Supported: ${SAMPLE_REQUIREMENTS.supportedFormats.join(', ')}` };
    }

    return { valid: true };
  }

  private async getAudioDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        resolve(audio.duration);
      };
      audio.onerror = () => {
        reject(new Error('Failed to load audio file'));
      };
      audio.src = URL.createObjectURL(file);
    });
  }

  private getStageMessage(stage: VoiceCloningProgress['stage'], progress: number): string {
    const messages: Record<VoiceCloningProgress['stage'], string[]> = {
      uploading: ['Uploading audio samples...', 'Processing uploads...', 'Verifying files...'],
      analyzing: ['Analyzing voice characteristics...', 'Extracting features...', 'Building voice profile...'],
      training: ['Training voice model...', 'Optimizing parameters...', 'Fine-tuning...'],
      validating: ['Validating voice quality...', 'Running quality checks...', 'Verifying output...'],
      finalizing: ['Finalizing voice...', 'Preparing for use...', 'Almost done...']
    };

    const stageMessages = messages[stage];
    const index = Math.floor((progress / 100) * stageMessages.length);
    return stageMessages[Math.min(index, stageMessages.length - 1)];
  }

  private notifyProgress(progress: VoiceCloningProgress): void {
    this.progressListeners.forEach(listener => listener(progress));
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        this.voices = data.voices || [];
      }
    } catch (e) {
      console.error('Failed to load voices from storage:', e);
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        voices: this.voices
      }));
    } catch (e) {
      console.error('Failed to save voices to storage:', e);
    }
  }
}

// Singleton instance
let voiceCloningServiceInstance: VoiceCloningService | null = null;

export function getVoiceCloningService(): VoiceCloningService {
  if (!voiceCloningServiceInstance) {
    voiceCloningServiceInstance = new VoiceCloningService();
  }
  return voiceCloningServiceInstance;
}

export { VoiceCloningService };
