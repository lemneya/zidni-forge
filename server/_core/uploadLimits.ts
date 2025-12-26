/**
 * Upload Limits Middleware for Zidni Forge
 * 
 * Implements file size limits and accepted file type validation.
 * Server-side enforcement to prevent abuse and ensure security.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Allowed file types by category
 */
export const ALLOWED_FILE_TYPES = {
  // Images
  images: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ],
  // Audio
  audio: [
    'audio/mpeg',      // mp3
    'audio/wav',
    'audio/ogg',
    'audio/webm',
    'audio/mp4',       // m4a
    'audio/x-m4a',
  ],
  // Video
  video: [
    'video/mp4',
    'video/webm',
    'video/ogg',
  ],
  // Documents
  documents: [
    'application/pdf',
    'application/json',
    'text/plain',
    'text/markdown',
    'text/csv',
  ],
  // Code files
  code: [
    'text/javascript',
    'application/javascript',
    'text/typescript',
    'text/html',
    'text/css',
    'application/xml',
    'text/xml',
  ],
} as const;

/**
 * All allowed MIME types (flattened)
 */
export const ALL_ALLOWED_TYPES = [
  ...ALLOWED_FILE_TYPES.images,
  ...ALLOWED_FILE_TYPES.audio,
  ...ALLOWED_FILE_TYPES.video,
  ...ALLOWED_FILE_TYPES.documents,
  ...ALLOWED_FILE_TYPES.code,
];

/**
 * File size limits by category (in bytes)
 */
export const FILE_SIZE_LIMITS = {
  // Images: 10MB max
  images: 10 * 1024 * 1024,
  // Audio: 16MB max (for voice transcription)
  audio: 16 * 1024 * 1024,
  // Video: 50MB max
  video: 50 * 1024 * 1024,
  // Documents: 5MB max
  documents: 5 * 1024 * 1024,
  // Code files: 1MB max
  code: 1 * 1024 * 1024,
  // Default: 10MB
  default: 10 * 1024 * 1024,
} as const;

/**
 * Maximum total upload size per request: 50MB
 */
export const MAX_TOTAL_UPLOAD_SIZE = 50 * 1024 * 1024;

/**
 * Get file category from MIME type
 */
export function getFileCategory(mimeType: string): keyof typeof FILE_SIZE_LIMITS | null {
  if (ALLOWED_FILE_TYPES.images.includes(mimeType as any)) return 'images';
  if (ALLOWED_FILE_TYPES.audio.includes(mimeType as any)) return 'audio';
  if (ALLOWED_FILE_TYPES.video.includes(mimeType as any)) return 'video';
  if (ALLOWED_FILE_TYPES.documents.includes(mimeType as any)) return 'documents';
  if (ALLOWED_FILE_TYPES.code.includes(mimeType as any)) return 'code';
  return null;
}

/**
 * Get size limit for a file based on its MIME type
 */
export function getSizeLimit(mimeType: string): number {
  const category = getFileCategory(mimeType);
  if (category && category in FILE_SIZE_LIMITS) {
    return FILE_SIZE_LIMITS[category];
  }
  return FILE_SIZE_LIMITS.default;
}

/**
 * Validate file type
 */
export function isAllowedFileType(mimeType: string): boolean {
  return ALL_ALLOWED_TYPES.includes(mimeType as any);
}

/**
 * Validate file size for a given MIME type
 */
export function isWithinSizeLimit(mimeType: string, size: number): boolean {
  const limit = getSizeLimit(mimeType);
  return size <= limit;
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Upload validation result
 */
export interface UploadValidationResult {
  valid: boolean;
  error?: string;
  details?: {
    mimeType: string;
    size: number;
    maxSize: number;
    category: string | null;
  };
}

/**
 * Validate an upload
 */
export function validateUpload(mimeType: string, size: number): UploadValidationResult {
  const category = getFileCategory(mimeType);
  const maxSize = getSizeLimit(mimeType);
  
  // Check file type
  if (!isAllowedFileType(mimeType)) {
    return {
      valid: false,
      error: `File type '${mimeType}' is not allowed. Allowed types: images, audio, video, documents, code files.`,
      details: { mimeType, size, maxSize, category },
    };
  }
  
  // Check file size
  if (!isWithinSizeLimit(mimeType, size)) {
    return {
      valid: false,
      error: `File size (${formatBytes(size)}) exceeds the limit of ${formatBytes(maxSize)} for ${category || 'this file type'}.`,
      details: { mimeType, size, maxSize, category },
    };
  }
  
  return {
    valid: true,
    details: { mimeType, size, maxSize, category },
  };
}

/**
 * Express middleware for upload validation
 * 
 * This middleware checks Content-Type and Content-Length headers
 * before the body is fully parsed, rejecting invalid uploads early.
 */
export function uploadLimitsMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Skip non-upload requests
  if (req.method !== 'POST' && req.method !== 'PUT') {
    next();
    return;
  }
  
  // Check Content-Length header
  const contentLength = parseInt(req.headers['content-length'] || '0', 10);
  
  // Reject if total size exceeds maximum
  if (contentLength > MAX_TOTAL_UPLOAD_SIZE) {
    res.status(413).json({
      error: 'PAYLOAD_TOO_LARGE',
      message: `Request body too large. Maximum allowed: ${formatBytes(MAX_TOTAL_UPLOAD_SIZE)}`,
      maxSize: MAX_TOTAL_UPLOAD_SIZE,
    });
    return;
  }
  
  // For multipart uploads, detailed validation happens in the route handler
  // This middleware provides early rejection for obviously too-large requests
  
  next();
}

/**
 * Validate file upload in route handler
 * 
 * Call this function in your route handler after parsing the file
 */
export function validateFileUpload(
  file: { mimetype: string; size: number; originalname?: string }
): UploadValidationResult {
  return validateUpload(file.mimetype, file.size);
}

/**
 * Get upload limits configuration (for client-side reference)
 */
export function getUploadLimitsConfig() {
  return {
    allowedTypes: ALLOWED_FILE_TYPES,
    sizeLimits: FILE_SIZE_LIMITS,
    maxTotalSize: MAX_TOTAL_UPLOAD_SIZE,
    formattedLimits: {
      images: formatBytes(FILE_SIZE_LIMITS.images),
      audio: formatBytes(FILE_SIZE_LIMITS.audio),
      video: formatBytes(FILE_SIZE_LIMITS.video),
      documents: formatBytes(FILE_SIZE_LIMITS.documents),
      code: formatBytes(FILE_SIZE_LIMITS.code),
      total: formatBytes(MAX_TOTAL_UPLOAD_SIZE),
    },
  };
}
