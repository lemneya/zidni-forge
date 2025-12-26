import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

// Access denied message for non-allowlisted users
const ACCESS_DENIED_MSG = "Access denied. Zidni Forge is a private internal tool. Contact the owner if you believe you should have access.";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  // Check if access was denied by allowlist (user authenticated but not on allowlist)
  if (ctx.accessDenied) {
    throw new TRPCError({ 
      code: "FORBIDDEN", 
      message: ctx.accessDeniedReason || ACCESS_DENIED_MSG 
    });
  }

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    // Check if access was denied by allowlist first
    if (ctx.accessDenied) {
      throw new TRPCError({ 
        code: "FORBIDDEN", 
        message: ctx.accessDeniedReason || ACCESS_DENIED_MSG 
      });
    }

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
