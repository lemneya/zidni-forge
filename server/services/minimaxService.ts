/**
 * MINIMAX MCP INTEGRATION SERVICE
 * 
 * Integrates with MiniMax MCP server for AI-powered media generation:
 * - Voice synthesis (text-to-speech)
 * - Voice cloning
 * - Image generation
 * - Video generation
 * - Music generation
 */

import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execAsync = promisify(exec);

// Types
export interface VoiceOptions {
  voiceId?: string;
  speed?: number;
  volume?: number;
  pitch?: number;
  emotion?: "happy" | "sad" | "angry" | "fearful" | "disgusted" | "surprised" | "neutral";
  language?: string;
  format?: "mp3" | "wav" | "pcm" | "flac";
  sampleRate?: number;
}

export interface ImageOptions {
  aspectRatio?: "1:1" | "16:9" | "4:3" | "3:2" | "2:3" | "3:4" | "9:16" | "21:9";
  count?: number;
  optimizePrompt?: boolean;
}

export interface VideoOptions {
  model?: "T2V-01" | "T2V-01-Director" | "I2V-01" | "I2V-01-Director" | "I2V-01-live" | "MiniMax-Hailuo-02";
  firstFrameImage?: string;
  duration?: 6 | 10;
  resolution?: "768P" | "1080P";
  async?: boolean;
}

export interface MusicOptions {
  sampleRate?: number;
  bitrate?: number;
  format?: "mp3" | "wav" | "pcm";
}

export interface Voice {
  id: string;
  name: string;
  type: "system" | "cloned";
  language?: string;
}

export interface GenerationResult {
  success: boolean;
  filePath?: string;
  taskId?: string;
  error?: string;
  duration?: number;
}

// Output directory for generated files
const OUTPUT_DIR = "/home/ubuntu/ai-creative-studio/generated";

// Ensure output directory exists
async function ensureOutputDir(): Promise<string> {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  return OUTPUT_DIR;
}

/**
 * Execute MCP CLI command
 */
async function executeMcpCommand(tool: string, args: Record<string, any>): Promise<string> {
  const jsonArgs = JSON.stringify(args);
  const command = `manus-mcp-cli tool call ${tool} --server minimax --input '${jsonArgs}'`;
  
  try {
    const { stdout, stderr } = await execAsync(command, { timeout: 300000 }); // 5 min timeout
    if (stderr && !stdout) {
      throw new Error(stderr);
    }
    return stdout;
  } catch (error: any) {
    throw new Error(`MCP command failed: ${error.message}`);
  }
}

/**
 * Parse MCP output to extract file path
 */
function parseFilePath(output: string): string | null {
  // Look for file paths in the output
  const patterns = [
    /saved to[:\s]+([^\s\n]+)/i,
    /output[:\s]+([^\s\n]+\.(mp3|wav|mp4|png|jpg|jpeg|webp|flac|pcm))/i,
    /file[:\s]+([^\s\n]+\.(mp3|wav|mp4|png|jpg|jpeg|webp|flac|pcm))/i,
    /path[:\s]+([^\s\n]+\.(mp3|wav|mp4|png|jpg|jpeg|webp|flac|pcm))/i,
    /(\/[^\s\n]+\.(mp3|wav|mp4|png|jpg|jpeg|webp|flac|pcm))/i
  ];

  for (const pattern of patterns) {
    const match = output.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return null;
}

/**
 * Parse task ID from async video generation
 */
function parseTaskId(output: string): string | null {
  const patterns = [
    /task_id[:\s]+([^\s\n]+)/i,
    /task[:\s]+([^\s\n]+)/i,
    /"task_id"[:\s]+"([^"]+)"/i
  ];

  for (const pattern of patterns) {
    const match = output.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return null;
}

// ============================================
// VOICE SYNTHESIS
// ============================================

/**
 * List available voices
 */
export async function listVoices(type: "all" | "system" | "voice_cloning" = "all"): Promise<Voice[]> {
  const output = await executeMcpCommand("list_voices", { voice_type: type });
  
  // Parse the output to extract voices
  const voices: Voice[] = [];
  const lines = output.split("\n");
  
  for (const line of lines) {
    // Try to parse voice entries
    const match = line.match(/(?:voice_id|id)[:\s]+["']?([^"'\s,]+)["']?/i);
    if (match) {
      voices.push({
        id: match[1],
        name: match[1].replace(/_/g, " ").replace(/-/g, " "),
        type: type === "voice_cloning" ? "cloned" : "system"
      });
    }
  }

  // If parsing failed, return some default voices
  if (voices.length === 0) {
    return [
      { id: "male-qn-qingse", name: "Male Qingse", type: "system" },
      { id: "audiobook_female_1", name: "Audiobook Female", type: "system" },
      { id: "cute_boy", name: "Cute Boy", type: "system" },
      { id: "Charming_Lady", name: "Charming Lady", type: "system" },
      { id: "narrator_male", name: "Narrator Male", type: "system" },
      { id: "narrator_female", name: "Narrator Female", type: "system" }
    ];
  }

  return voices;
}

/**
 * Generate speech from text
 */
export async function textToSpeech(
  text: string,
  options: VoiceOptions = {}
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const args: Record<string, any> = {
      text,
      output_directory: outputDir
    };

    if (options.voiceId) args.voice_id = options.voiceId;
    if (options.speed) args.speed = options.speed;
    if (options.volume) args.vol = options.volume;
    if (options.pitch) args.pitch = options.pitch;
    if (options.emotion) args.emotion = options.emotion;
    if (options.language) args.language_boost = options.language;
    if (options.format) args.format = options.format;
    if (options.sampleRate) args.sample_rate = options.sampleRate;

    const output = await executeMcpCommand("text_to_audio", args);
    const filePath = parseFilePath(output);

    return {
      success: true,
      filePath: filePath || undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

/**
 * Clone a voice from audio file
 */
export async function cloneVoice(
  voiceId: string,
  audioFile: string,
  previewText: string,
  isUrl: boolean = false
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const output = await executeMcpCommand("voice_clone", {
      voice_id: voiceId,
      file: audioFile,
      text: previewText,
      is_url: isUrl,
      output_directory: outputDir
    });

    const filePath = parseFilePath(output);

    return {
      success: true,
      filePath: filePath || undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

/**
 * Design a new voice from description
 */
export async function designVoice(
  prompt: string,
  previewText: string,
  voiceId?: string
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const args: Record<string, any> = {
      prompt,
      preview_text: previewText,
      output_directory: outputDir
    };

    if (voiceId) args.voice_id = voiceId;

    const output = await executeMcpCommand("voice_design", args);
    const filePath = parseFilePath(output);

    return {
      success: true,
      filePath: filePath || undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

// ============================================
// IMAGE GENERATION
// ============================================

/**
 * Generate image from text prompt
 */
export async function textToImage(
  prompt: string,
  options: ImageOptions = {}
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const args: Record<string, any> = {
      prompt,
      output_directory: outputDir
    };

    if (options.aspectRatio) args.aspect_ratio = options.aspectRatio;
    if (options.count) args.n = options.count;
    if (options.optimizePrompt !== undefined) args.prompt_optimizer = options.optimizePrompt;

    const output = await executeMcpCommand("text_to_image", args);
    const filePath = parseFilePath(output);

    return {
      success: true,
      filePath: filePath || undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

// ============================================
// VIDEO GENERATION
// ============================================

/**
 * Generate video from text prompt
 */
export async function textToVideo(
  prompt: string,
  options: VideoOptions = {}
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const args: Record<string, any> = {
      prompt,
      output_directory: outputDir,
      async_mode: options.async || false
    };

    if (options.model) args.model = options.model;
    if (options.firstFrameImage) args.first_frame_image = options.firstFrameImage;
    if (options.duration) args.duration = options.duration;
    if (options.resolution) args.resolution = options.resolution;

    const output = await executeMcpCommand("generate_video", args);
    
    if (options.async) {
      const taskId = parseTaskId(output);
      return {
        success: true,
        taskId: taskId || undefined,
        duration: Date.now() - startTime
      };
    }

    const filePath = parseFilePath(output);
    return {
      success: true,
      filePath: filePath || undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

/**
 * Generate video from image (image-to-video)
 */
export async function imageToVideo(
  imagePath: string,
  prompt: string,
  options: Omit<VideoOptions, "firstFrameImage"> = {}
): Promise<GenerationResult> {
  return textToVideo(prompt, {
    ...options,
    model: options.model || "I2V-01",
    firstFrameImage: imagePath
  });
}

/**
 * Query video generation status
 */
export async function queryVideoStatus(
  taskId: string
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const output = await executeMcpCommand("query_video_generation", {
      task_id: taskId,
      output_directory: outputDir
    });

    const filePath = parseFilePath(output);
    const isComplete = filePath !== null || output.toLowerCase().includes("complete");
    const isPending = output.toLowerCase().includes("pending") || output.toLowerCase().includes("processing");

    return {
      success: isComplete,
      filePath: filePath || undefined,
      taskId: isPending ? taskId : undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

// ============================================
// MUSIC GENERATION
// ============================================

/**
 * Generate music from prompt and lyrics
 */
export async function generateMusic(
  prompt: string,
  lyrics: string,
  options: MusicOptions = {}
): Promise<GenerationResult> {
  const startTime = Date.now();
  const outputDir = await ensureOutputDir();

  try {
    const args: Record<string, any> = {
      prompt,
      lyrics,
      output_directory: outputDir
    };

    if (options.sampleRate) args.sample_rate = options.sampleRate;
    if (options.bitrate) args.bitrate = options.bitrate;
    if (options.format) args.format = options.format;

    const output = await executeMcpCommand("music_generation", args);
    const filePath = parseFilePath(output);

    return {
      success: true,
      filePath: filePath || undefined,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Play audio file (for testing)
 */
export async function playAudio(
  filePath: string,
  isUrl: boolean = false
): Promise<GenerationResult> {
  const startTime = Date.now();

  try {
    await executeMcpCommand("play_audio", {
      input_file_path: filePath,
      is_url: isUrl
    });

    return {
      success: true,
      filePath,
      duration: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      duration: Date.now() - startTime
    };
  }
}

/**
 * Get all generated files
 */
export async function getGeneratedFiles(): Promise<string[]> {
  const outputDir = await ensureOutputDir();
  
  try {
    const files = fs.readdirSync(outputDir);
    return files.map(f => path.join(outputDir, f));
  } catch {
    return [];
  }
}

/**
 * Delete generated file
 */
export async function deleteGeneratedFile(filePath: string): Promise<boolean> {
  try {
    if (fs.existsSync(filePath) && filePath.startsWith(OUTPUT_DIR)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Get file info
 */
export function getFileInfo(filePath: string): {
  exists: boolean;
  size?: number;
  type?: string;
  createdAt?: Date;
} {
  try {
    if (!fs.existsSync(filePath)) {
      return { exists: false };
    }

    const stats = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    
    let type = "unknown";
    if ([".mp3", ".wav", ".flac", ".pcm"].includes(ext)) type = "audio";
    else if ([".mp4", ".webm", ".mov"].includes(ext)) type = "video";
    else if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) type = "image";

    return {
      exists: true,
      size: stats.size,
      type,
      createdAt: stats.birthtime
    };
  } catch {
    return { exists: false };
  }
}
