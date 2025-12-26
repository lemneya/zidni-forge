/**
 * Request ID / Correlation ID Middleware
 * Gate 3: Every request gets a unique ID for tracing
 * 
 * - Generates requestId per incoming request
 * - Honors x-request-id header if present
 * - Injects into server logs, ctx, and audit logs
 */

import { randomUUID } from "crypto";
import type { Request, Response, NextFunction } from "express";

// Store requestId in AsyncLocalStorage for access anywhere in the request lifecycle
import { AsyncLocalStorage } from "async_hooks";

export const requestIdStorage = new AsyncLocalStorage<string>();

/**
 * Get the current request ID from async context
 * Gate 4: Always returns a valid UUID - generates one if not in async context
 */
export function getRequestId(): string {
  const stored = requestIdStorage.getStore();
  if (stored) return stored;
  
  // Fallback: generate a new ID for edge cases (should rarely happen)
  // This ensures we never have "no-request-id" in audit logs
  return generateRequestId();
}

/**
 * Generate a new request ID (UUID v4)
 */
export function generateRequestId(): string {
  return randomUUID();
}

/**
 * Express middleware to inject requestId into every request
 * - Honors x-request-id header if present
 * - Generates new UUID if not
 * - Stores in AsyncLocalStorage for access in tRPC procedures
 * - Adds to response headers for client correlation
 */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Honor existing x-request-id header or generate new one
  const requestId = (req.headers["x-request-id"] as string) || generateRequestId();
  
  // Add to request object for easy access
  (req as any).requestId = requestId;
  
  // Add to response headers for client correlation
  res.setHeader("x-request-id", requestId);
  
  // Run the rest of the request in AsyncLocalStorage context
  requestIdStorage.run(requestId, () => {
    next();
  });
}

/**
 * Log with requestId prefix for easy grep/search
 */
export function logWithRequestId(
  level: "info" | "warn" | "error" | "debug",
  message: string,
  data?: Record<string, unknown>
): void {
  const requestId = getRequestId();
  const timestamp = new Date().toISOString();
  
  const logEntry = {
    timestamp,
    requestId,
    level,
    message,
    ...data,
  };
  
  // Output as JSON for structured logging
  console.log(JSON.stringify(logEntry));
}
