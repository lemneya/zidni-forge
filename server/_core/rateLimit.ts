/**
 * Rate Limiting Middleware for Zidni Forge
 * 
 * Implements per-user request caps to prevent abuse.
 * This is a simple in-memory rate limiter suitable for single-instance deployments.
 * For multi-instance deployments, consider Redis-based rate limiting.
 */

import { Request, Response, NextFunction } from 'express';

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

interface RateLimitConfig {
  windowMs: number;      // Time window in milliseconds
  maxRequests: number;   // Max requests per window
  message: string;       // Error message when limit exceeded
}

// In-memory store for rate limit tracking
const rateLimitStore = new Map<string, RateLimitEntry>();

// Default configurations for different endpoints
export const RATE_LIMIT_CONFIGS = {
  // General API requests: 100 requests per minute
  api: {
    windowMs: 60 * 1000,
    maxRequests: 100,
    message: 'Too many requests. Please wait before trying again.',
  },
  // Generation requests: 20 per minute (expensive LLM calls)
  generation: {
    windowMs: 60 * 1000,
    maxRequests: 20,
    message: 'Generation rate limit exceeded. Please wait before generating more.',
  },
  // File uploads: 10 per minute
  upload: {
    windowMs: 60 * 1000,
    maxRequests: 10,
    message: 'Upload rate limit exceeded. Please wait before uploading more files.',
  },
  // Authentication: 5 per minute (prevent brute force)
  auth: {
    windowMs: 60 * 1000,
    maxRequests: 5,
    message: 'Too many authentication attempts. Please wait.',
  },
} as const;

/**
 * Extract user identifier from request
 * Uses session user ID if authenticated, otherwise falls back to IP
 */
function getUserIdentifier(req: Request): string {
  // Try to get user ID from session (set by context.ts)
  const userId = (req as any).userId;
  if (userId) {
    return `user:${userId}`;
  }
  
  // Fall back to IP address
  const ip = req.ip || 
    req.headers['x-forwarded-for']?.toString().split(',')[0] || 
    req.socket.remoteAddress || 
    'unknown';
  return `ip:${ip}`;
}

/**
 * Clean up expired entries periodically
 */
function cleanupExpiredEntries(): void {
  const now = Date.now();
  const entries = Array.from(rateLimitStore.entries());
  for (const [key, entry] of entries) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}

// Run cleanup every minute
setInterval(cleanupExpiredEntries, 60 * 1000);

/**
 * Create rate limiting middleware with specified configuration
 */
export function createRateLimiter(config: RateLimitConfig) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const identifier = getUserIdentifier(req);
    const key = `${identifier}:${req.path}`;
    const now = Date.now();
    
    let entry = rateLimitStore.get(key);
    
    // Create new entry if doesn't exist or window has expired
    if (!entry || now > entry.resetTime) {
      entry = {
        count: 0,
        resetTime: now + config.windowMs,
      };
      rateLimitStore.set(key, entry);
    }
    
    entry.count++;
    
    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', config.maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, config.maxRequests - entry.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetTime / 1000));
    
    // Check if limit exceeded
    if (entry.count > config.maxRequests) {
      res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: config.message,
        retryAfter: Math.ceil((entry.resetTime - now) / 1000),
      });
      return;
    }
    
    next();
  };
}

/**
 * Pre-configured rate limiters
 */
export const apiRateLimiter = createRateLimiter(RATE_LIMIT_CONFIGS.api);
export const generationRateLimiter = createRateLimiter(RATE_LIMIT_CONFIGS.generation);
export const uploadRateLimiter = createRateLimiter(RATE_LIMIT_CONFIGS.upload);
export const authRateLimiter = createRateLimiter(RATE_LIMIT_CONFIGS.auth);

/**
 * Get current rate limit status for a user (for debugging/monitoring)
 */
export function getRateLimitStatus(identifier: string): Record<string, { remaining: number; resetIn: number }> {
  const now = Date.now();
  const status: Record<string, { remaining: number; resetIn: number }> = {};
  
  const entries = Array.from(rateLimitStore.entries());
  for (const [key, entry] of entries) {
    if (key.startsWith(identifier)) {
      const endpoint = key.replace(`${identifier}:`, '');
      status[endpoint] = {
        remaining: Math.max(0, RATE_LIMIT_CONFIGS.api.maxRequests - entry.count),
        resetIn: Math.max(0, Math.ceil((entry.resetTime - now) / 1000)),
      };
    }
  }
  
  return status;
}
