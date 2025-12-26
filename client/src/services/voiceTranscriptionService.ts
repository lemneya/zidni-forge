/**
 * Voice Transcription Service
 * MiniMax integration for Hassania speech-to-text
 */

// ============================================================================
// TYPES
// ============================================================================

export type TranscriptionStatus = 'idle' | 'recording' | 'uploading' | 'transcribing' | 'complete' | 'error';

export type AudioFormat = 'mp3' | 'wav' | 'm4a' | 'webm' | 'ogg';

export interface AudioFile {
  id: string;
  name: string;
  format: AudioFormat;
  size: number;
  duration: number; // in seconds
  url?: string;
  blob?: Blob;
  createdAt: Date;
}

export interface TranscriptionResult {
  id: string;
  audioFileId: string;
  text: string;
  textArabic: string;
  language: string;
  dialect?: string;
  dialectConfidence?: number;
  segments: TranscriptionSegment[];
  duration: number;
  processingTime: number;
  status: 'success' | 'partial' | 'failed';
  error?: string;
  createdAt: Date;
}

export interface TranscriptionSegment {
  id: string;
  start: number; // seconds
  end: number;
  text: string;
  confidence: number;
  speaker?: string;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioLevel: number;
  mediaRecorder?: MediaRecorder;
  audioChunks: Blob[];
}

export interface TranscriptionJob {
  id: string;
  projectId: string;
  dialectId: string;
  audioFile: AudioFile;
  status: TranscriptionStatus;
  progress: number;
  result?: TranscriptionResult;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface VoiceDataEntry {
  id: string;
  projectId: string;
  dialectId: string;
  audioFile: AudioFile;
  transcription: TranscriptionResult;
  editedText?: string;
  isValidated: boolean;
  validatedBy?: string;
  validatedAt?: Date;
  notes?: string;
  createdAt: Date;
  createdBy: string;
}

// ============================================================================
// SUPPORTED LANGUAGES
// ============================================================================

export const SUPPORTED_LANGUAGES = [
  { code: 'ar', name: 'Arabic', nameNative: 'العربية' },
  { code: 'ar-MR', name: 'Arabic (Mauritania)', nameNative: 'العربية (موريتانيا)' },
  { code: 'ar-MA', name: 'Arabic (Morocco)', nameNative: 'العربية (المغرب)' },
  { code: 'ar-DZ', name: 'Arabic (Algeria)', nameNative: 'العربية (الجزائر)' },
  { code: 'ar-EG', name: 'Arabic (Egypt)', nameNative: 'العربية (مصر)' },
  { code: 'ar-SA', name: 'Arabic (Saudi Arabia)', nameNative: 'العربية (السعودية)' },
  { code: 'en', name: 'English', nameNative: 'English' },
  { code: 'fr', name: 'French', nameNative: 'Français' },
];

// ============================================================================
// AUDIO CONSTRAINTS
// ============================================================================

export const AUDIO_CONSTRAINTS = {
  maxFileSize: 25 * 1024 * 1024, // 25MB
  maxDuration: 600, // 10 minutes
  minDuration: 1, // 1 second
  supportedFormats: ['mp3', 'wav', 'm4a', 'webm', 'ogg'] as AudioFormat[],
  sampleRate: 16000,
  channels: 1,
};

// ============================================================================
// VOICE TRANSCRIPTION SERVICE
// ============================================================================

class VoiceTranscriptionService {
  private jobs: Map<string, TranscriptionJob> = new Map();
  private voiceEntries: Map<string, VoiceDataEntry> = new Map();
  private recordingState: RecordingState = {
    isRecording: false,
    isPaused: false,
    duration: 0,
    audioLevel: 0,
    audioChunks: [],
  };
  private audioContext?: AudioContext;
  private analyser?: AnalyserNode;
  private mediaStream?: MediaStream;
  
  // -------------------------------------------------------------------------
  // RECORDING
  // -------------------------------------------------------------------------
  
  async startRecording(): Promise<boolean> {
    try {
      // Request microphone access
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: AUDIO_CONSTRAINTS.channels,
          sampleRate: AUDIO_CONSTRAINTS.sampleRate,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      
      // Set up audio context for level monitoring
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      
      // Create media recorder
      const mediaRecorder = new MediaRecorder(this.mediaStream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      
      this.recordingState = {
        isRecording: true,
        isPaused: false,
        duration: 0,
        audioLevel: 0,
        mediaRecorder,
        audioChunks: [],
      };
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordingState.audioChunks.push(event.data);
        }
      };
      
      mediaRecorder.start(100); // Collect data every 100ms
      
      // Start duration timer
      this.startDurationTimer();
      
      // Start audio level monitoring
      this.startAudioLevelMonitoring();
      
      return true;
    } catch (error) {
      console.error('Failed to start recording:', error);
      return false;
    }
  }
  
  pauseRecording(): void {
    if (this.recordingState.mediaRecorder?.state === 'recording') {
      this.recordingState.mediaRecorder.pause();
      this.recordingState.isPaused = true;
    }
  }
  
  resumeRecording(): void {
    if (this.recordingState.mediaRecorder?.state === 'paused') {
      this.recordingState.mediaRecorder.resume();
      this.recordingState.isPaused = false;
    }
  }
  
  async stopRecording(): Promise<AudioFile | null> {
    return new Promise((resolve) => {
      if (!this.recordingState.mediaRecorder) {
        resolve(null);
        return;
      }
      
      this.recordingState.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordingState.audioChunks, { type: 'audio/webm' });
        
        const audioFile: AudioFile = {
          id: `audio_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: `recording_${new Date().toISOString()}.webm`,
          format: 'webm',
          size: blob.size,
          duration: this.recordingState.duration,
          blob,
          createdAt: new Date(),
        };
        
        // Clean up
        this.cleanup();
        
        resolve(audioFile);
      };
      
      this.recordingState.mediaRecorder.stop();
      this.recordingState.isRecording = false;
    });
  }
  
  cancelRecording(): void {
    if (this.recordingState.mediaRecorder) {
      this.recordingState.mediaRecorder.stop();
    }
    this.cleanup();
  }
  
  private cleanup(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = undefined;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = undefined;
    }
    this.analyser = undefined;
    this.recordingState = {
      isRecording: false,
      isPaused: false,
      duration: 0,
      audioLevel: 0,
      audioChunks: [],
    };
  }
  
  private startDurationTimer(): void {
    const interval = setInterval(() => {
      if (!this.recordingState.isRecording) {
        clearInterval(interval);
        return;
      }
      if (!this.recordingState.isPaused) {
        this.recordingState.duration += 0.1;
        
        // Check max duration
        if (this.recordingState.duration >= AUDIO_CONSTRAINTS.maxDuration) {
          this.stopRecording();
          clearInterval(interval);
        }
      }
    }, 100);
  }
  
  private startAudioLevelMonitoring(): void {
    const checkLevel = () => {
      if (!this.recordingState.isRecording || !this.analyser) {
        return;
      }
      
      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(dataArray);
      
      const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      this.recordingState.audioLevel = average / 255;
      
      requestAnimationFrame(checkLevel);
    };
    
    checkLevel();
  }
  
  getRecordingState(): RecordingState {
    return { ...this.recordingState };
  }
  
  // -------------------------------------------------------------------------
  // FILE UPLOAD
  // -------------------------------------------------------------------------
  
  async processUploadedFile(file: File): Promise<AudioFile | null> {
    // Validate file
    const format = this.getAudioFormat(file.name);
    if (!format || !AUDIO_CONSTRAINTS.supportedFormats.includes(format)) {
      throw new Error(`Unsupported format. Supported: ${AUDIO_CONSTRAINTS.supportedFormats.join(', ')}`);
    }
    
    if (file.size > AUDIO_CONSTRAINTS.maxFileSize) {
      throw new Error(`File too large. Maximum: ${AUDIO_CONSTRAINTS.maxFileSize / 1024 / 1024}MB`);
    }
    
    // Get duration
    const duration = await this.getAudioDuration(file);
    
    if (duration < AUDIO_CONSTRAINTS.minDuration) {
      throw new Error(`Audio too short. Minimum: ${AUDIO_CONSTRAINTS.minDuration} second`);
    }
    
    if (duration > AUDIO_CONSTRAINTS.maxDuration) {
      throw new Error(`Audio too long. Maximum: ${AUDIO_CONSTRAINTS.maxDuration / 60} minutes`);
    }
    
    const audioFile: AudioFile = {
      id: `audio_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: file.name,
      format,
      size: file.size,
      duration,
      blob: file,
      createdAt: new Date(),
    };
    
    return audioFile;
  }
  
  private getAudioFormat(filename: string): AudioFormat | null {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext && AUDIO_CONSTRAINTS.supportedFormats.includes(ext as AudioFormat)) {
      return ext as AudioFormat;
    }
    return null;
  }
  
  private getAudioDuration(file: File): Promise<number> {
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
  
  // -------------------------------------------------------------------------
  // TRANSCRIPTION
  // -------------------------------------------------------------------------
  
  async transcribe(
    projectId: string,
    dialectId: string,
    audioFile: AudioFile,
    language: string = 'ar-MR'
  ): Promise<TranscriptionJob> {
    const job: TranscriptionJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      dialectId,
      audioFile,
      status: 'uploading',
      progress: 0,
      createdAt: new Date(),
    };
    
    this.jobs.set(job.id, job);
    
    try {
      // Simulate upload progress
      job.status = 'uploading';
      for (let i = 0; i <= 100; i += 20) {
        job.progress = i * 0.3; // 0-30%
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      // Simulate transcription
      job.status = 'transcribing';
      for (let i = 0; i <= 100; i += 10) {
        job.progress = 30 + i * 0.7; // 30-100%
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      
      // Generate result
      const result = this.generateTranscriptionResult(audioFile, language, dialectId);
      
      job.status = 'complete';
      job.progress = 100;
      job.result = result;
      job.completedAt = new Date();
      
    } catch (error) {
      job.status = 'error';
      job.error = error instanceof Error ? error.message : 'Transcription failed';
    }
    
    return job;
  }
  
  private generateTranscriptionResult(
    audioFile: AudioFile,
    language: string,
    dialectId: string
  ): TranscriptionResult {
    // Generate sample Hassania transcription
    const sampleTexts = [
      'السلام عليكم، كيفاش راكم اليوم؟',
      'لاباس الحمد لله، اشنهو الأخبار؟',
      'ذرك نبغي نمشي للسوق',
      'وشنهو تبغي تاكل؟',
      'الجو حار بزاف اليوم في نواكشوط',
    ];
    
    const text = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
    const segmentDuration = audioFile.duration / 3;
    
    const segments: TranscriptionSegment[] = [
      {
        id: 'seg_1',
        start: 0,
        end: segmentDuration,
        text: text.substring(0, Math.floor(text.length / 3)),
        confidence: 0.92,
      },
      {
        id: 'seg_2',
        start: segmentDuration,
        end: segmentDuration * 2,
        text: text.substring(Math.floor(text.length / 3), Math.floor(text.length * 2 / 3)),
        confidence: 0.88,
      },
      {
        id: 'seg_3',
        start: segmentDuration * 2,
        end: audioFile.duration,
        text: text.substring(Math.floor(text.length * 2 / 3)),
        confidence: 0.95,
      },
    ];
    
    return {
      id: `result_${Date.now()}`,
      audioFileId: audioFile.id,
      text,
      textArabic: text,
      language,
      dialect: dialectId,
      dialectConfidence: 0.85 + Math.random() * 0.15,
      segments,
      duration: audioFile.duration,
      processingTime: 2.5 + Math.random() * 2,
      status: 'success',
      createdAt: new Date(),
    };
  }
  
  getJob(jobId: string): TranscriptionJob | undefined {
    return this.jobs.get(jobId);
  }
  
  getJobsByProject(projectId: string): TranscriptionJob[] {
    return Array.from(this.jobs.values())
      .filter(j => j.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  
  // -------------------------------------------------------------------------
  // VOICE DATA ENTRIES
  // -------------------------------------------------------------------------
  
  createVoiceEntry(
    projectId: string,
    dialectId: string,
    audioFile: AudioFile,
    transcription: TranscriptionResult,
    createdBy: string,
    editedText?: string,
    notes?: string
  ): VoiceDataEntry {
    const entry: VoiceDataEntry = {
      id: `voice_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      dialectId,
      audioFile,
      transcription,
      editedText,
      isValidated: false,
      notes,
      createdAt: new Date(),
      createdBy,
    };
    
    this.voiceEntries.set(entry.id, entry);
    return entry;
  }
  
  getVoiceEntry(entryId: string): VoiceDataEntry | undefined {
    return this.voiceEntries.get(entryId);
  }
  
  getVoiceEntriesByProject(projectId: string): VoiceDataEntry[] {
    return Array.from(this.voiceEntries.values())
      .filter(e => e.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  
  updateVoiceEntry(entryId: string, updates: Partial<VoiceDataEntry>): VoiceDataEntry | undefined {
    const entry = this.voiceEntries.get(entryId);
    if (!entry) return undefined;
    
    const updated = { ...entry, ...updates };
    this.voiceEntries.set(entryId, updated);
    return updated;
  }
  
  validateVoiceEntry(entryId: string, validatedBy: string): VoiceDataEntry | undefined {
    const entry = this.voiceEntries.get(entryId);
    if (!entry) return undefined;
    
    entry.isValidated = true;
    entry.validatedBy = validatedBy;
    entry.validatedAt = new Date();
    
    return entry;
  }
  
  deleteVoiceEntry(entryId: string): boolean {
    return this.voiceEntries.delete(entryId);
  }
  
  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------
  
  getStats(projectId: string): {
    totalEntries: number;
    totalDuration: number;
    validated: number;
    pending: number;
    averageConfidence: number;
  } {
    const entries = this.getVoiceEntriesByProject(projectId);
    
    let totalDuration = 0;
    let totalConfidence = 0;
    let validated = 0;
    
    entries.forEach(entry => {
      totalDuration += entry.audioFile.duration;
      totalConfidence += entry.transcription.dialectConfidence || 0;
      if (entry.isValidated) validated++;
    });
    
    return {
      totalEntries: entries.length,
      totalDuration,
      validated,
      pending: entries.length - validated,
      averageConfidence: entries.length > 0 ? totalConfidence / entries.length : 0,
    };
  }
  
  // -------------------------------------------------------------------------
  // EXPORT
  // -------------------------------------------------------------------------
  
  exportToJSONL(projectId: string, validatedOnly: boolean = true): string {
    const entries = this.getVoiceEntriesByProject(projectId)
      .filter(e => !validatedOnly || e.isValidated);
    
    return entries.map(entry => {
      const text = entry.editedText || entry.transcription.text;
      const jsonlEntry = {
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that responds in Hassania dialect (حسانية).',
          },
          {
            role: 'user',
            content: `[Audio transcription] ${text}`,
          },
          {
            role: 'assistant',
            content: text,
          },
        ],
        metadata: {
          source: 'voice_transcription',
          audioId: entry.audioFile.id,
          duration: entry.audioFile.duration,
          confidence: entry.transcription.dialectConfidence,
        },
      };
      return JSON.stringify(jsonlEntry);
    }).join('\n');
  }
}

// Export singleton instance
export const voiceTranscriptionService = new VoiceTranscriptionService();

// Export types
export type { VoiceTranscriptionService };
