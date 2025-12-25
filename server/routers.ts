import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { createGatekeeper, validateChanges, analyzePrompt } from "./services/constitutionalGatekeeper";
import { createBlockAssembler, BLOCK_TEMPLATES } from "./services/blockAssembler";
import { createGenerationPipeline, generateCode, getSolutionOptions } from "./services/generationPipeline";
import { CouncilOfFive, AGENT_PERSONAS, runCouncilReview } from "./services/councilOfFive";
import { LLM_PROVIDERS, getAvailableLLMs, getRecommendedLLMsForAgent, validateAgentLLMConfig, type AgentLLMConfig, type LLMProviderId } from "./services/llmProviders";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============================================
  // PROJECT MANAGEMENT
  // ============================================
  projects: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getProjectsByUser(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return db.getProjectById(input.id, ctx.user.id);
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        stack: z.enum(["flutter", "react", "nextjs", "node", "python"])
      }))
      .mutation(async ({ ctx, input }) => {
        const projectId = await db.createProject({
          userId: ctx.user.id,
          name: input.name,
          description: input.description || null,
          stack: input.stack,
          status: "active"
        });
        return { id: projectId };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        status: z.enum(["active", "archived", "completed"]).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        await db.updateProject(id, ctx.user.id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteProject(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // ============================================
  // CONSTITUTIONAL RULES
  // ============================================
  rules: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        // Verify project ownership
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");
        
        return db.getRulesByProject(input.projectId);
      }),

    create: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        ruleType: z.enum([
          "locklist",
          "allowlist", 
          "pollution_pattern",
          "no_new_files",
          "naming_convention",
          "import_restriction"
        ]),
        ruleValue: z.string().min(1),
        reason: z.string().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        // Verify project ownership
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        const ruleId = await db.createRule({
          projectId: input.projectId,
          ruleType: input.ruleType,
          ruleValue: input.ruleValue,
          reason: input.reason || null,
          isActive: true,
          violationsCount: 0
        });
        return { id: ruleId };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        ruleValue: z.string().optional(),
        reason: z.string().optional(),
        isActive: z.boolean().optional()
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateRule(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteRule(input.id);
        return { success: true };
      }),

    getViolations: protectedProcedure
      .input(z.object({ projectId: z.number(), limit: z.number().optional() }))
      .query(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");
        
        return db.getViolationsByProject(input.projectId, input.limit);
      }),

    analyzePrompt: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        prompt: z.string()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        return analyzePrompt(input.projectId, input.prompt);
      }),
  }),

  // ============================================
  // SOLUTION BLOCKS
  // ============================================
  blocks: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getBlocksByUser(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return db.getBlockById(input.id, ctx.user.id);
      }),

    byCategory: protectedProcedure
      .input(z.object({
        category: z.enum([
          "auth", "crud", "ui_layout", "ui_widget", "service",
          "model", "util", "config", "navigation", "state", "api", "media", "storage"
        ])
      }))
      .query(async ({ ctx, input }) => {
        return db.getBlocksByCategory(ctx.user.id, input.category);
      }),

    byStack: protectedProcedure
      .input(z.object({
        stack: z.enum(["flutter", "react", "nextjs", "node", "python", "universal"])
      }))
      .query(async ({ ctx, input }) => {
        return db.getBlocksByStack(ctx.user.id, input.stack);
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        category: z.enum([
          "auth", "crud", "ui_layout", "ui_widget", "service",
          "model", "util", "config", "navigation", "state", "api", "media", "storage"
        ]),
        stack: z.enum(["flutter", "react", "nextjs", "node", "python", "universal"]),
        files: z.array(z.object({
          path: z.string(),
          content: z.string(),
          language: z.string()
        })),
        dependencies: z.array(z.object({
          name: z.string(),
          version: z.string(),
          dev: z.boolean().optional()
        })).optional(),
        tags: z.array(z.string()).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const blockId = await db.createBlock({
          userId: ctx.user.id,
          name: input.name,
          description: input.description || null,
          category: input.category,
          stack: input.stack,
          files: input.files as any,
          dependencies: input.dependencies as any,
          tags: input.tags as any,
          isLocked: false,
          testedCount: 0,
          successRate: 100
        });
        return { id: blockId };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        files: z.array(z.object({
          path: z.string(),
          content: z.string(),
          language: z.string()
        })).optional(),
        isLocked: z.boolean().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        await db.updateBlock(id, ctx.user.id, data as any);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteBlock(input.id, ctx.user.id);
        return { success: true };
      }),

    getTemplates: protectedProcedure
      .input(z.object({ stack: z.enum(["flutter", "react"]) }))
      .query(({ input }) => {
        return BLOCK_TEMPLATES[input.stack] || {};
      }),

    createFromTemplate: protectedProcedure
      .input(z.object({
        stack: z.enum(["flutter", "react"]),
        templateKey: z.string()
      }))
      .mutation(async ({ ctx, input }) => {
        const templates = BLOCK_TEMPLATES[input.stack] as Record<string, any>;
        const template = templates?.[input.templateKey];
        
        if (!template) {
          throw new Error("Template not found");
        }

        const blockId = await db.createBlock({
          userId: ctx.user.id,
          name: template.name,
          description: template.description,
          category: template.category,
          stack: input.stack,
          files: template.files,
          dependencies: template.dependencies || [],
          tags: template.tags || [],
          isLocked: false,
          testedCount: 0,
          successRate: 100
        });

        return { id: blockId };
      }),

    findRelevant: protectedProcedure
      .input(z.object({
        prompt: z.string(),
        stack: z.enum(["flutter", "react", "nextjs", "node", "python", "universal"])
      }))
      .query(async ({ ctx, input }) => {
        const assembler = await createBlockAssembler(ctx.user.id);
        return assembler.findRelevantBlocks(input.prompt, input.stack);
      }),
  }),

  // ============================================
  // CODE GENERATION
  // ============================================
  generation: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");
        
        return db.getGenerationsByProject(input.projectId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getGenerationById(input.id);
      }),

    getOptions: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        prompt: z.string()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        return getSolutionOptions({
          projectId: input.projectId,
          userId: ctx.user.id,
          prompt: input.prompt
        });
      }),

    generate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        prompt: z.string(),
        options: z.object({
          useBlocks: z.boolean().optional(),
          strictMode: z.boolean().optional(),
          includeTests: z.boolean().optional(),
          targetFiles: z.array(z.string()).optional()
        }).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        return generateCode({
          projectId: input.projectId,
          userId: ctx.user.id,
          prompt: input.prompt,
          options: input.options
        });
      }),

    validate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        files: z.array(z.object({
          path: z.string(),
          action: z.enum(["create", "modify", "delete"]),
          content: z.string().optional()
        }))
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        return validateChanges(input.projectId, input.files);
      }),
  }),

  // ============================================
  // LEARNING & MISTAKES
  // ============================================
  learning: router({
    getMistakes: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ ctx, input }) => {
        return db.getMistakesByUser(ctx.user.id, input.limit);
      }),

    getGlobalMistakes: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ input }) => {
        return db.getGlobalMistakes(input.limit);
      }),

    logMistake: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
        mistakeType: z.string(),
        attemptedAction: z.string(),
        correctAction: z.string().optional(),
        learnedRule: z.string().optional(),
        isGlobal: z.boolean().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const mistakeId = await db.logMistake({
          userId: ctx.user.id,
          projectId: input.projectId || null,
          mistakeType: input.mistakeType,
          attemptedAction: input.attemptedAction,
          correctAction: input.correctAction || null,
          learnedRule: input.learnedRule || null,
          isGlobal: input.isGlobal || false
        });
        return { id: mistakeId };
      }),
  }),

  // ============================================
  // DASHBOARD STATS
  // ============================================
  stats: router({
    overview: protectedProcedure.query(async ({ ctx }) => {
      const projects = await db.getProjectsByUser(ctx.user.id);
      const blocks = await db.getBlocksByUser(ctx.user.id);
      const mistakes = await db.getMistakesByUser(ctx.user.id, 100);

      // Calculate stats
      const activeProjects = projects.filter(p => p.status === "active").length;
      const totalBlocks = blocks.length;
      const lockedBlocks = blocks.filter(b => b.isLocked).length;
      const totalMistakes = mistakes.length;

      // Get recent generations count
      let recentGenerations = 0;
      for (const project of projects) {
        const gens = await db.getGenerationsByProject(project.id);
        recentGenerations += gens.filter(g => {
          const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
          return g.createdAt > dayAgo;
        }).length;
      }

      return {
        activeProjects,
        totalBlocks,
        lockedBlocks,
        totalMistakes,
        recentGenerations,
        projectsCount: projects.length,
        blocksCount: blocks.length
      };
    }),
  }),

  // ============================================
  // COUNCIL OF FIVE
  // ============================================
  council: router({
    // Get all agent personas
    getAgents: protectedProcedure.query(() => {
      return Object.values(AGENT_PERSONAS);
    }),

    // Get all available LLM providers
    getLLMProviders: protectedProcedure.query(() => {
      return getAvailableLLMs();
    }),

    // Get all LLM providers (including unavailable)
    getAllLLMProviders: protectedProcedure.query(() => {
      return Object.values(LLM_PROVIDERS);
    }),

    // Get recommended LLMs for a specific agent
    getRecommendedLLMs: protectedProcedure
      .input(z.object({ agentType: z.string() }))
      .query(({ input }) => {
        return getRecommendedLLMsForAgent(input.agentType);
      }),

    // Start a new council session
    startSession: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        generationId: z.number(),
        topic: z.string(),
        context: z.string().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        const council = new CouncilOfFive(input.projectId);
        await council.initialize();
        
        const sessionId = await council.startSession({
          projectId: input.projectId,
          generationId: input.generationId,
          proposal: input.topic,
          context: input.context || ""
        });

        return { sessionId };
      }),

    // Run a full council review (debate + vote)
    runFullReview: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        generationId: z.number(),
        proposal: z.string(),
        context: z.string().optional(),
        maxRounds: z.number().optional(),
        llmConfig: z.object({
          sage: z.string().optional(),
          critic: z.string().optional(),
          builder: z.string().optional(),
          guard: z.string().optional(),
          advocate: z.string().optional()
        }).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        // Validate and apply LLM configuration
        const validatedLLMConfig = input.llmConfig 
          ? validateAgentLLMConfig(input.llmConfig as Partial<AgentLLMConfig>)
          : undefined;

        const council = new CouncilOfFive(input.projectId, validatedLLMConfig);
        const decision = await council.runFullSession(
          {
            projectId: input.projectId,
            generationId: input.generationId,
            proposal: input.proposal,
            context: input.context || ""
          },
          input.maxRounds || 2
        );

        return decision;
      }),

    // Get a specific council session
    getSession: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .query(async ({ input }) => {
        return db.getFullCouncilSession(input.sessionId);
      }),

    // Get all sessions for a project
    getSessionsByProject: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        return db.getCouncilSessionsByProject(input.projectId);
      }),

    // Get sessions for a specific generation
    getSessionsByGeneration: protectedProcedure
      .input(z.object({ generationId: z.number() }))
      .query(async ({ input }) => {
        return db.getCouncilSessionsByGeneration(input.generationId);
      }),

    // Run a single debate round
    runDebateRound: protectedProcedure
      .input(z.object({
        sessionId: z.number(),
        roundNumber: z.number(),
        topic: z.string()
      }))
      .mutation(async ({ input }) => {
        const session = await db.getCouncilSession(input.sessionId);
        if (!session) throw new Error("Session not found");

        const council = new CouncilOfFive(session.projectId);
        await council.initialize();

        // Get previous arguments if this isn't the first round
        let previousArguments;
        if (input.roundNumber > 1) {
          const allArgs = await db.getArgumentsBySession(input.sessionId);
          previousArguments = allArgs.map(arg => ({
            agentType: arg.agentType as any,
            position: arg.position as any,
            argument: arg.argument,
            reasoning: arg.reasoning || "",
            confidence: arg.confidence
          }));
        }

        return council.runDebateRound(
          input.sessionId,
          input.roundNumber,
          input.topic,
          previousArguments
        );
      }),

    // Get debate rounds for a session
    getDebateRounds: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .query(async ({ input }) => {
        return db.getDebateRoundsBySession(input.sessionId);
      }),

    // Get arguments for a round
    getArguments: protectedProcedure
      .input(z.object({ roundId: z.number() }))
      .query(async ({ input }) => {
        return db.getArgumentsByRound(input.roundId);
      }),

    // Get votes for a session
    getVotes: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .query(async ({ input }) => {
        return db.getVotesBySession(input.sessionId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
