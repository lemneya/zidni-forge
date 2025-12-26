import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { validateAccess, logAccessAttempt } from "./allowlist";
import { getRequestId } from "./requestId";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  requestId: string;  // Gate 3: Correlation ID for tracing
  accessDenied?: boolean;
  accessDeniedReason?: string;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  // Allowlist enforcement: If user is authenticated, verify they are on the allowlist
  if (user && user.openId) {
    const accessCheck = validateAccess(user.openId);
    
    // Log the access attempt (include reason for denials)
    // Gate 3: Pass req and userId for audit logging
    logAccessAttempt(
      user.openId,
      accessCheck.allowed,
      opts.req.path,
      accessCheck.reason,
      opts.req,
      accessCheck.allowed ? user.id : undefined
    );
    
    if (!accessCheck.allowed) {
      // User authenticated via OAuth but NOT on allowlist
      // Return context with accessDenied flag - protectedProcedure will handle 403
      return {
        req: opts.req,
        res: opts.res,
        user: null, // Clear user so protectedProcedure denies access
        requestId: getRequestId(),
        accessDenied: true,
        accessDeniedReason: accessCheck.reason,
      };
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    requestId: getRequestId(),
  };
}
