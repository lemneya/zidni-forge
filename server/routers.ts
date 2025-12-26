import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import {
  logProjectCreate,
  logProjectUpdate,
  logProjectDelete,
  logProjectGet,
  logProjectUpdateFailed,
  logProjectDeleteFailed,
  logGenerationRequest,
  logGenerationResult,
  logGenerationFailed,
  logSettingsUpdate,
  logAllowlistChange,
  logApiKeyChange,
  logAuditExport,
  logAuditExportDenied,
  type AuditRole
} from "./_core/auditLog";
import { getAccessLevel, isOwner, hasAdminAccess } from "./_core/allowlist";
import { alertGenerationFailed, alertApiKeyChange, alertAllowlistChange } from "./_core/auditAlert";
import { exportAuditLogs, auditLogsToCSV, getAuditStats, getAuditLogsForViewer, getCorrelationChain, getAuditActionTypes } from "./_core/auditExport";
import { createGatekeeper, validateChanges, analyzePrompt } from "./services/constitutionalGatekeeper";
import { createBlockAssembler, BLOCK_TEMPLATES } from "./services/blockAssembler";
import { createGenerationPipeline, generateCode, getSolutionOptions } from "./services/generationPipeline";
import { CouncilOfFive, AGENT_PERSONAS, runCouncilReview } from "./services/councilOfFive";
import { LLM_PROVIDERS, LLM_PRESETS, getAvailableLLMs, getRecommendedLLMsForAgent, validateAgentLLMConfig, getPricingComparison, estimateCost, getBuiltInLLMs, type AgentLLMConfig, type LLMProviderId } from "./services/llmProviders";
import { createAppDNAService } from "./services/appDnaService";
import { githubImporter } from "./services/githubImporter";
import { createDNABankService, PERFECT_10_DNA } from "./services/dnaBankService";
import { aiProvidersRouter } from "./api/routers/ai-providers";
import { 
  PROVIDER_CONFIGS, 
  encryptApiKey, 
  decryptApiKey, 
  getKeyPrefix, 
  validateKeyFormat, 
  testApiKey,
  getAllProviders,
  getProvidersByCategory,
  getProviderConfig
} from "./services/apiKeysService";
import {
  executeCode,
  executeTypeScript,
  parseErrors,
  type SandboxFile,
  type ExecutionResult,
  type ParsedError
} from "./services/sandboxService";
import {
  createAutoFixSession,
  runAutoFix,
  quickFix,
  getFixStats,
  type AutoFixSession
} from "./services/autoFixService";
import {
  createAgentSession,
  getAgentSession,
  processCommand,
  executeNextStep,
  getKnowledgeBase,
  listUserSessions,
  endAgentSession,
  type UserCommand,
  type AgentState
} from "./services/autonomousAgentService";
import {
  searchWeb,
  readPage,
  conductResearch,
  findCodeExamples,
  compareSolutions
} from "./services/webBrowsingService";
import {
  requestCouncilReview,
  conductCouncilReview,
  requiresCouncilApproval,
  getPendingReviews,
  getCompletedReviews,
  overrideCouncilDecision,
  getReviewStatistics
} from "./services/agentCouncilIntegration";
import {
  createGenerationHistory,
  createIteration,
  updateGenerationStatus,
  getGenerationHistory,
  getGenerationWithIterations,
  getGenerationStats,
  toggleBookmark,
  addTags,
  addNotes,
  restoreFromIteration,
  compareIterations,
  deleteGeneration,
  exportHistory
} from "./services/generationHistoryService";
import {
  createPreviewSession,
  getPreviewSession,
  updatePreviewStatus,
  setErrorOverlay,
  clearErrorOverlay,
  recordReload,
  changeDeviceFrame,
  getActivePreviewSessions,
  stopPreviewSession,
  getFrameworkTemplate,
  getDeviceFrames,
  getDeviceFramesByType,
  generatePreviewWrapper,
  DEVICE_FRAMES
} from "./services/livePreviewService";
import {
  listVoices,
  textToSpeech,
  cloneVoice,
  designVoice,
  textToImage,
  textToVideo,
  imageToVideo,
  queryVideoStatus,
  generateMusic,
  playAudio,
  getGeneratedFiles,
  deleteGeneratedFile,
  getFileInfo
} from "./services/minimaxService";
import {
  getAllTemplates,
  getTemplateById,
  getTemplatesByCategory,
  getTemplatesByStack,
  getTemplatesByDifficulty,
  searchTemplates,
  getTemplateCategories,
  getPopularTemplates,
  getRecentTemplates,
  cloneTemplate,
  getTemplateStats
} from "./services/templatesService";
import {
  createScaffoldedProject,
  getUserProjects,
  getProjectById,
  updateProjectStatus,
  markProjectOpened,
  deleteProject as deleteScaffoldedProject,
  getProjectStats as getScaffoldedProjectStats,
  getRecentProjects
} from "./services/scaffoldedProjectsService";
import {
  trackUsage,
  getUserUsageStats,
  getDailyUsageStats,
  getSpendingBreakdown,
  getCurrentMonthSpending,
  exportUsageData,
  type ProviderType
} from "./services/usageAnalyticsService";
import {
  scaffoldProject,
  listProjects,
  getProject,
  deleteProject,
  getProjectFiles,
  getScaffoldingStats
} from "./services/projectScaffoldingService";

export const appRouter = router({
  system: systemRouter,
  aiProviders: aiProvidersRouter,
  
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
        const project = await db.getProjectById(input.id, ctx.user.id);
        
        // Gate 4: Audit log project get (success or fail)
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        logProjectGet(
          ctx.user.id,
          ctx.user.openId,
          role,
          input.id,
          ctx.requestId,
          !!project
        ).catch(err => console.error('Audit log error:', err));
        
        return project;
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
        
        // Gate 3: Audit log project creation
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        logProjectCreate(
          ctx.user.id,
          ctx.user.openId,
          role,
          projectId,
          input.name,
          ctx.requestId
        ).catch(err => console.error('Audit log error:', err));
        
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
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        
        try {
          await db.updateProject(id, ctx.user.id, data);
          
          // Gate 4: Audit log project update success
          logProjectUpdate(
            ctx.user.id,
            ctx.user.openId,
            role,
            id,
            data,
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          
          return { success: true };
        } catch (error) {
          // Gate 4: Audit log project update failure
          logProjectUpdateFailed(
            ctx.user.id,
            ctx.user.openId,
            role,
            id,
            'UPDATE_FAILED',
            error instanceof Error ? error.message : 'Unknown error',
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          throw error;
        }
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        
        try {
          await db.deleteProject(input.id, ctx.user.id);
          
          // Gate 4: Audit log project deletion success
          logProjectDelete(
            ctx.user.id,
            ctx.user.openId,
            role,
            input.id,
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          
          return { success: true };
        } catch (error) {
          // Gate 4: Audit log project deletion failure
          logProjectDeleteFailed(
            ctx.user.id,
            ctx.user.openId,
            role,
            input.id,
            'DELETE_FAILED',
            error instanceof Error ? error.message : 'Unknown error',
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          throw error;
        }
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
        
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        const startTime = Date.now();
        
        // Gate 3: Audit log generation request
        // Note: We create a placeholder generationId since actual ID comes from generateCode
        logGenerationRequest(
          ctx.user.id,
          ctx.user.openId,
          role,
          0, // Placeholder - actual ID created inside generateCode
          input.projectId,
          input.prompt.length,
          ctx.requestId
        ).catch(err => console.error('Audit log error:', err));

        try {
          const result = await generateCode({
            projectId: input.projectId,
            userId: ctx.user.id,
            prompt: input.prompt,
            options: input.options
          });
          
          // Gate 3: Audit log generation success
          const duration = Date.now() - startTime;
          const outputSize = JSON.stringify(result).length;
          logGenerationResult(
            ctx.user.id,
            ctx.user.openId,
            role,
            result.generationId || 0,
            outputSize,
            duration,
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          
          return result;
        } catch (error) {
          // Gate 3: Audit log generation failure
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          logGenerationFailed(
            ctx.user.id,
            ctx.user.openId,
            role,
            0,
            'GENERATION_ERROR',
            errorMessage,
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          
          // Gate 5: Send real-time alert for generation failure
          alertGenerationFailed({
            requestId: ctx.requestId,
            userId: ctx.user.id,
            openIdMasked: ctx.user.openId.substring(0, 8) + '...',
            errorCode: 'GENERATION_ERROR',
            errorMessage,
            metadata: { projectId: input.projectId },
          }).catch(err => console.error('Alert error:', err));
          
          throw error;
        }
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

    // Get pricing comparison for all providers
    getPricingComparison: protectedProcedure.query(() => {
      return getPricingComparison();
    }),

    // Estimate cost for a generation
    estimateCost: protectedProcedure
      .input(z.object({
        providerId: z.string(),
        inputTokens: z.number(),
        outputTokens: z.number()
      }))
      .query(({ input }) => {
        return estimateCost(input.providerId as LLMProviderId, input.inputTokens, input.outputTokens);
      }),

    // Get built-in (Manus) LLMs
    getBuiltInLLMs: protectedProcedure.query(() => {
      return getBuiltInLLMs();
    }),

    // Get LLM presets
    getLLMPresets: protectedProcedure.query(() => {
      return LLM_PRESETS;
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

  // ============================================
  // APP DNA - Learning System
  // ============================================
  appDna: router({
    // Get full App DNA profile
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      const service = createAppDNAService(ctx.user.id);
      return service.getProfile();
    }),

    // Get preferences
    getPreferences: protectedProcedure.query(async ({ ctx }) => {
      const service = createAppDNAService(ctx.user.id);
      return service.getPreferences();
    }),

    // Get patterns
    getPatterns: protectedProcedure.query(async ({ ctx }) => {
      const service = createAppDNAService(ctx.user.id);
      return service.getPatterns();
    }),

    // Get conventions
    getConventions: protectedProcedure.query(async ({ ctx }) => {
      const service = createAppDNAService(ctx.user.id);
      return service.getConventions();
    }),

    // Set a preference
    setPreference: protectedProcedure
      .input(z.object({
        category: z.enum(["stack_preference", "pattern_preference", "decision_preference", "naming_preference", "structure_preference"]),
        key: z.string(),
        value: z.string(),
        confidence: z.number().min(0).max(100).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        await service.setPreference(input.category, input.key, input.value, input.confidence);
        return { success: true };
      }),

    // Add a pattern
    addPattern: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        category: z.enum(["authentication", "state_management", "api_calls", "ui_components", "navigation", "data_models", "error_handling", "testing", "other"]),
        framework: z.string().optional(),
        codeTemplate: z.string(),
        variables: z.array(z.string()).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        const id = await service.addPattern(input);
        return { id };
      }),

    // Delete a pattern
    deletePattern: protectedProcedure
      .input(z.object({ patternId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        await service.deletePattern(input.patternId);
        return { success: true };
      }),

    // Add a convention
    addConvention: protectedProcedure
      .input(z.object({
        type: z.enum(["naming", "file_structure", "imports", "comments", "formatting", "architecture"]),
        key: z.string(),
        value: z.string(),
        examples: z.array(z.string()).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        const id = await service.addConvention(input);
        return { id };
      }),

    // Delete a convention
    deleteConvention: protectedProcedure
      .input(z.object({ conventionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        await service.deleteConvention(input.conventionId);
        return { success: true };
      }),

    // Build generation context with App DNA
    buildContext: protectedProcedure
      .input(z.object({
        projectStack: z.string(),
        projectName: z.string(),
        prompt: z.string()
      }))
      .query(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        return service.buildGenerationContext(input);
      }),

    // Export profile as JSON
    exportProfile: protectedProcedure.query(async ({ ctx }) => {
      const service = createAppDNAService(ctx.user.id);
      return service.exportProfile();
    }),

    // Import profile from JSON
    importProfile: protectedProcedure
      .input(z.object({ jsonData: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const service = createAppDNAService(ctx.user.id);
        return service.importProfile(input.jsonData);
      }),

    // Get learning history
    getLearningHistory: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ ctx, input }) => {
        return db.getAppDnaLearningHistoryByUser(ctx.user.id, input.limit);
      }),
  }),

  // ============================================
  // GITHUB IMPORTS
  // ============================================
  github: router({
    // Preview import without actually importing
    previewImport: protectedProcedure
      .input(z.object({ repoUrl: z.string() }))
      .query(async ({ input }) => {
        return githubImporter.previewImport(input.repoUrl);
      }),

    // Import templates from GitHub
    importFromGitHub: protectedProcedure
      .input(z.object({
        repoUrl: z.string(),
        branch: z.string().optional(),
        subPath: z.string().optional(),
        targetCategory: z.string().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        // Create import record
        const repo = githubImporter.parseGitHubUrl(input.repoUrl);
        if (!repo) throw new Error("Invalid GitHub URL");

        const importId = await db.createGithubImport({
          userId: ctx.user.id,
          repoOwner: repo.owner,
          repoName: repo.name,
          branch: input.branch || null,
          subPath: input.subPath || null,
          status: "importing"
        });

        try {
          // Perform import
          const result = await githubImporter.importFromGitHub(input.repoUrl, {
            branch: input.branch,
            subPath: input.subPath,
            targetCategory: input.targetCategory
          });

          // Save imported templates
          for (const template of result.templates) {
            const templateId = await db.createImportedTemplate({
              importId,
              userId: ctx.user.id,
              name: template.name,
              description: template.description,
              category: template.category,
              framework: template.framework,
              filesCount: template.files.length,
              variables: template.variables
            });

            // Save template files
            for (const file of template.files) {
              await db.createTemplateFile({
                templateId,
                path: file.path,
                content: file.content,
                isTemplate: file.isTemplate,
                variables: file.variables
              });
            }
          }

          // Update import status
          await db.updateGithubImport(importId, {
            status: "completed",
            filesImported: result.stats.filesImported,
            variablesDetected: result.stats.variablesDetected,
            framework: result.stats.framework,
            completedAt: new Date()
          });

          return {
            importId,
            ...result
          };

        } catch (error) {
          await db.updateGithubImport(importId, {
            status: "failed",
            errorMessage: error instanceof Error ? error.message : String(error)
          });
          throw error;
        }
      }),

    // Get import history
    getImports: protectedProcedure.query(async ({ ctx }) => {
      return db.getGithubImportsByUser(ctx.user.id);
    }),

    // Get imported templates
    getTemplates: protectedProcedure.query(async ({ ctx }) => {
      return db.getImportedTemplatesByUser(ctx.user.id);
    }),

    // Get template files
    getTemplateFiles: protectedProcedure
      .input(z.object({ templateId: z.number() }))
      .query(async ({ input }) => {
        return db.getTemplateFilesByTemplate(input.templateId);
      }),
  }),

  // ============================================
  // DNA BANK - Perfect 10 Templates
  // ============================================
  dnaBank: router({
    // Initialize Perfect 10 templates
    initialize: protectedProcedure.mutation(async ({ ctx }) => {
      const service = createDNABankService(ctx.user.id);
      await service.initializePerfect10();
      return { success: true };
    }),

    // Get all DNA templates
    getAll: protectedProcedure.query(async ({ ctx }) => {
      const service = createDNABankService(ctx.user.id);
      return service.getAllTemplates();
    }),

    // Get Perfect 10 templates
    getPerfect10: protectedProcedure.query(async ({ ctx }) => {
      const service = createDNABankService(ctx.user.id);
      return service.getPerfect10();
    }),

    // Get template by slug
    getBySlug: protectedProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ ctx, input }) => {
        const service = createDNABankService(ctx.user.id);
        return service.getBySlug(input.slug);
      }),

    // Get templates by category
    getByCategory: protectedProcedure
      .input(z.object({ category: z.string() }))
      .query(async ({ ctx, input }) => {
        const service = createDNABankService(ctx.user.id);
        return service.getByCategory(input.category);
      }),

    // Install DNA to project
    install: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        dnaTemplateId: z.number(),
        customizations: z.record(z.string(), z.any()).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        const service = createDNABankService(ctx.user.id);
        return service.installToProject(
          input.projectId,
          input.dnaTemplateId,
          input.customizations
        );
      }),

    // Uninstall DNA from project
    uninstall: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        dnaTemplateId: z.number()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        const service = createDNABankService(ctx.user.id);
        return service.uninstallFromProject(input.projectId, input.dnaTemplateId);
      }),

    // Get DNA installed on a project
    getProjectDna: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        const project = await db.getProjectById(input.projectId, ctx.user.id);
        if (!project) throw new Error("Project not found");

        const service = createDNABankService(ctx.user.id);
        return service.getProjectDna(input.projectId);
      }),

    // Check DNA compatibility
    checkCompatibility: protectedProcedure
      .input(z.object({
        dnaTemplateId: z.number(),
        existingDnaIds: z.array(z.number())
      }))
      .query(async ({ ctx, input }) => {
        const service = createDNABankService(ctx.user.id);
        return service.checkCompatibility(input.dnaTemplateId, input.existingDnaIds);
      }),

    // Get DNA files for generation
    getDnaFiles: protectedProcedure
      .input(z.object({ dnaTemplateId: z.number() }))
      .query(async ({ ctx, input }) => {
        const service = createDNABankService(ctx.user.id);
        return service.getDnaFiles(input.dnaTemplateId);
      }),

    // Get static Perfect 10 definitions (for UI display before DB init)
    getStaticPerfect10: publicProcedure.query(() => {
      return PERFECT_10_DNA.map(dna => ({
        name: dna.name,
        slug: dna.slug,
        description: dna.description,
        longDescription: dna.longDescription,
        category: dna.category,
        framework: dna.framework,
        rank: dna.rank,
        icon: dna.icon,
        color: dna.color,
        sourceRepo: dna.sourceRepo,
        dependencies: dna.dependencies,
        variables: dna.variables,
        compatibleWith: dna.compatibleWith
      }));
    }),
  }),

  // ============================================
  // API KEYS - User API Key Management
  // ============================================
  apiKeys: router({
    // Get all provider configurations
    getProviders: publicProcedure.query(() => {
      return getAllProviders();
    }),

    // Get providers by category
    getProvidersByCategory: publicProcedure
      .input(z.object({ category: z.enum(["llm", "voice", "image", "video", "music", "multi"]) }))
      .query(({ input }) => {
        return getProvidersByCategory(input.category);
      }),

    // Get single provider config
    getProviderConfig: publicProcedure
      .input(z.object({ providerId: z.string() }))
      .query(({ input }) => {
        return getProviderConfig(input.providerId);
      }),

    // Get user's saved API keys (without actual key values)
    list: protectedProcedure.query(async ({ ctx }) => {
      const keys = await db.getUserApiKeys(ctx.user.id);
      return keys.map(key => ({
        id: key.id,
        provider: key.provider,
        keyName: key.keyName,
        keyPrefix: key.keyPrefix,
        isValid: key.isValid,
        lastValidatedAt: key.lastValidatedAt,
        lastUsedAt: key.lastUsedAt,
        usageCount: key.usageCount,
        createdAt: key.createdAt
      }));
    }),

    // Add a new API key
    add: protectedProcedure
      .input(z.object({
        provider: z.string(),
        keyName: z.string().min(1).max(128),
        apiKey: z.string().min(1)
      }))
      .mutation(async ({ ctx, input }) => {
        // Validate key format
        const formatValidation = validateKeyFormat(input.provider, input.apiKey);
        if (!formatValidation.valid) {
          throw new Error(formatValidation.error);
        }

        // Test the key
        const testResult = await testApiKey(input.provider, input.apiKey);
        
        // Encrypt and store
        const encryptedKey = encryptApiKey(input.apiKey);
        const keyPrefix = getKeyPrefix(input.apiKey);

        const keyId = await db.createUserApiKey({
          userId: ctx.user.id,
          provider: input.provider as any,
          keyName: input.keyName,
          encryptedKey,
          keyPrefix,
          isValid: testResult.valid,
          lastValidatedAt: new Date()
        });

        // Gate 3: Audit log API key addition (never log the key value)
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        logApiKeyChange(
          ctx.user.id,
          ctx.user.openId,
          role,
          input.provider,
          'add',
          ctx.requestId
        ).catch(err => console.error('Audit log error:', err));
        
        // Gate 5: Send real-time alert for API key change
        alertApiKeyChange({
          requestId: ctx.requestId,
          userId: ctx.user.id,
          openIdMasked: ctx.user.openId.substring(0, 8) + '...',
          metadata: { changeType: 'add', provider: input.provider },
        }).catch(err => console.error('Alert error:', err));
        
        return {
          id: keyId,
          isValid: testResult.valid,
          error: testResult.error
        };
      }),

    // Update an API key
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        keyName: z.string().min(1).max(128).optional(),
        apiKey: z.string().min(1).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const existingKey = await db.getUserApiKeyById(input.id, ctx.user.id);
        if (!existingKey) {
          throw new Error("API key not found");
        }

        const updates: any = {};
        
        if (input.keyName) {
          updates.keyName = input.keyName;
        }

        if (input.apiKey) {
          // Validate new key format
          const formatValidation = validateKeyFormat(existingKey.provider, input.apiKey);
          if (!formatValidation.valid) {
            throw new Error(formatValidation.error);
          }

          // Test the new key
          const testResult = await testApiKey(existingKey.provider, input.apiKey);
          
          updates.encryptedKey = encryptApiKey(input.apiKey);
          updates.keyPrefix = getKeyPrefix(input.apiKey);
          updates.isValid = testResult.valid;
          updates.lastValidatedAt = new Date();
        }

        await db.updateUserApiKey(input.id, ctx.user.id, updates);
        
        // Gate 3: Audit log API key update (never log the key value)
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        logApiKeyChange(
          ctx.user.id,
          ctx.user.openId,
          role,
          existingKey.provider,
          'update',
          ctx.requestId
        ).catch(err => console.error('Audit log error:', err));
        
        // Gate 5: Send real-time alert for API key change
        alertApiKeyChange({
          requestId: ctx.requestId,
          userId: ctx.user.id,
          openIdMasked: ctx.user.openId.substring(0, 8) + '...',
          metadata: { changeType: 'update', provider: existingKey.provider },
        }).catch(err => console.error('Alert error:', err));
        
        return { success: true };
      }),

    // Delete an API key
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        // Get key info before deletion for audit
        const existingKey = await db.getUserApiKeyById(input.id, ctx.user.id);
        
        await db.deleteUserApiKey(input.id, ctx.user.id);
        
        // Gate 3: Audit log API key deletion (never log the key value)
        if (existingKey) {
          const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
          logApiKeyChange(
            ctx.user.id,
            ctx.user.openId,
            role,
            existingKey.provider,
            'delete',
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          
          // Gate 5: Send real-time alert for API key change
          alertApiKeyChange({
            requestId: ctx.requestId,
            userId: ctx.user.id,
            openIdMasked: ctx.user.openId.substring(0, 8) + '...',
            metadata: { changeType: 'delete', provider: existingKey.provider },
          }).catch(err => console.error('Alert error:', err));
        }
        
        return { success: true };
      }),

    // Validate an existing key
    validate: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const key = await db.getUserApiKeyById(input.id, ctx.user.id);
        if (!key) {
          throw new Error("API key not found");
        }

        const decryptedKey = decryptApiKey(key.encryptedKey);
        const testResult = await testApiKey(key.provider, decryptedKey);

        await db.updateUserApiKey(input.id, ctx.user.id, {
          isValid: testResult.valid,
          lastValidatedAt: new Date()
        });

        return {
          isValid: testResult.valid,
          error: testResult.error
        };
      }),

    // Get decrypted key for use (internal only, logs usage)
    getKeyForUse: protectedProcedure
      .input(z.object({ provider: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const keys = await db.getUserApiKeys(ctx.user.id);
        const key = keys.find(k => k.provider === input.provider && k.isValid);
        
        if (!key) {
          return { hasKey: false, apiKey: null };
        }

        // Log usage
        await db.updateUserApiKey(key.id, ctx.user.id, {
          lastUsedAt: new Date(),
          usageCount: key.usageCount + 1
        });

        return {
          hasKey: true,
          apiKey: decryptApiKey(key.encryptedKey)
        };
      }),
  }),

  // ============================================
  // CODE EXECUTION SANDBOX
  // ============================================
  sandbox: router({
    // Execute code in sandbox
    execute: protectedProcedure
      .input(z.object({
        files: z.array(z.object({
          path: z.string(),
          content: z.string(),
          isEntryPoint: z.boolean().optional()
        })),
        entryFile: z.string(),
        runtime: z.enum(["node", "python", "browser"]),
        timeout: z.number().optional()
      }))
      .mutation(async ({ input }): Promise<ExecutionResult> => {
        return executeCode({
          runtime: input.runtime,
          entryFile: input.entryFile,
          files: input.files,
          timeout: input.timeout
        });
      }),

    // Execute TypeScript with type checking
    executeTypeScript: protectedProcedure
      .input(z.object({
        files: z.array(z.object({
          path: z.string(),
          content: z.string(),
          isEntryPoint: z.boolean().optional()
        })),
        entryFile: z.string(),
        timeout: z.number().optional()
      }))
      .mutation(async ({ input }): Promise<ExecutionResult> => {
        return executeTypeScript({
          runtime: "node",
          entryFile: input.entryFile,
          files: input.files,
          timeout: input.timeout
        });
      }),

    // Quick fix a single error
    quickFix: protectedProcedure
      .input(z.object({
        code: z.string(),
        error: z.object({
          type: z.enum(["syntax", "type", "runtime", "logic", "import", "build"]),
          severity: z.enum(["fatal", "error", "warning", "info"]),
          code: z.string().optional(),
          message: z.string(),
          file: z.string().optional(),
          line: z.number().optional(),
          column: z.number().optional(),
          snippet: z.string().optional(),
          stack: z.string().optional()
        }),
        llmProvider: z.string().optional()
      }))
      .mutation(async ({ input }) => {
        return quickFix(input.code, input.error as ParsedError, input.llmProvider);
      }),

    // Run auto-fix loop
    autoFix: protectedProcedure
      .input(z.object({
        files: z.array(z.object({
          path: z.string(),
          content: z.string(),
          isEntryPoint: z.boolean().optional()
        })),
        entryFile: z.string(),
        runtime: z.enum(["node", "python", "browser"]),
        config: z.object({
          maxAttempts: z.number().optional(),
          maxTotalIterations: z.number().optional(),
          llmProvider: z.string().optional(),
          projectId: z.number().optional(),
          useCouncil: z.boolean().optional(),
          timeout: z.number().optional()
        }).optional()
      }))
      .mutation(async ({ input }) => {
        const session = createAutoFixSession(
          input.files,
          input.entryFile,
          input.runtime,
          input.config
        );
        
        const result = await runAutoFix(session);
        const stats = getFixStats(result);
        
        return {
          files: result.files,
          originalErrors: result.originalErrors,
          fixedErrors: result.fixedErrors,
          remainingErrors: result.remainingErrors,
          attempts: result.attempts,
          stats
        };
      }),

    // Parse errors from output (utility endpoint)
    parseErrors: publicProcedure
      .input(z.object({
        stderr: z.string(),
        stdout: z.string(),
        runtime: z.enum(["node", "python", "browser"])
      }))
      .query(({ input }) => {
        return parseErrors(input.stderr, input.stdout, input.runtime);
      }),
  }),

  // ============================================
  // GENERATION HISTORY
  // ============================================
  history: router({
    // Get generation history with filters
    list: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
        status: z.string().optional(),
        hasErrors: z.boolean().optional(),
        isBookmarked: z.boolean().optional(),
        limit: z.number().optional(),
        offset: z.number().optional()
      }).optional())
      .query(async ({ ctx, input }) => {
        return getGenerationHistory({
          userId: ctx.user.id,
          ...input
        });
      }),

    // Get single generation with iterations
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const result = await getGenerationWithIterations(input.id);
        if (!result || result.history.userId !== ctx.user.id) {
          throw new Error("Generation not found");
        }
        return result;
      }),

    // Get generation statistics
    stats: protectedProcedure.query(async ({ ctx }) => {
      return getGenerationStats(ctx.user.id);
    }),

    // Toggle bookmark
    toggleBookmark: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const isBookmarked = await toggleBookmark(input.id, ctx.user.id);
        return { isBookmarked };
      }),

    // Add tags
    addTags: protectedProcedure
      .input(z.object({
        id: z.number(),
        tags: z.array(z.string())
      }))
      .mutation(async ({ ctx, input }) => {
        await addTags(input.id, ctx.user.id, input.tags);
        return { success: true };
      }),

    // Add notes
    addNotes: protectedProcedure
      .input(z.object({
        id: z.number(),
        notes: z.string()
      }))
      .mutation(async ({ ctx, input }) => {
        await addNotes(input.id, ctx.user.id, input.notes);
        return { success: true };
      }),

    // Restore from iteration
    restore: protectedProcedure
      .input(z.object({
        historyId: z.number(),
        iterationNumber: z.number()
      }))
      .mutation(async ({ ctx, input }) => {
        const files = await restoreFromIteration(
          input.historyId,
          input.iterationNumber,
          ctx.user.id
        );
        return { files };
      }),

    // Compare iterations
    compare: protectedProcedure
      .input(z.object({
        historyId: z.number(),
        iteration1: z.number(),
        iteration2: z.number()
      }))
      .query(async ({ input }) => {
        return compareIterations(
          input.historyId,
          input.iteration1,
          input.iteration2
        );
      }),

    // Delete generation
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteGeneration(input.id, ctx.user.id);
        return { success: true };
      }),

    // Export all history as JSON
    export: protectedProcedure.query(async ({ ctx }) => {
      return exportHistory(ctx.user.id);
    }),
  }),

  // ============================================
  // LIVE PREVIEW
  // ============================================
  preview: router({
    // Get device frames
    getDeviceFrames: publicProcedure.query(() => {
      return DEVICE_FRAMES;
    }),

    // Get device frames by type
    getDeviceFramesByType: publicProcedure
      .input(z.object({ type: z.enum(["desktop", "tablet", "mobile"]) }))
      .query(({ input }) => {
        return getDeviceFramesByType(input.type);
      }),

    // Get framework template
    getFrameworkTemplate: publicProcedure
      .input(z.object({ framework: z.string() }))
      .query(({ input }) => {
        return getFrameworkTemplate(input.framework);
      }),

    // Create preview session
    create: protectedProcedure
      .input(z.object({
        framework: z.enum(["react", "vue", "vanilla", "nextjs"]),
        deviceType: z.enum(["desktop", "tablet", "mobile"]),
        viewportWidth: z.number().optional(),
        viewportHeight: z.number().optional(),
        historyId: z.number().optional(),
        sessionId: z.number().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await createPreviewSession(
          ctx.user.id,
          {
            framework: input.framework,
            deviceType: input.deviceType,
            viewportWidth: input.viewportWidth,
            viewportHeight: input.viewportHeight
          },
          input.historyId,
          input.sessionId
        );
        return { id };
      }),

    // Get preview session
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return getPreviewSession(input.id);
      }),

    // Update preview status
    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["initializing", "installing", "building", "running", "error", "stopped"]),
        containerUrl: z.string().optional(),
        containerId: z.string().optional()
      }))
      .mutation(async ({ input }) => {
        await updatePreviewStatus(
          input.id,
          input.status,
          input.containerUrl,
          input.containerId
        );
        return { success: true };
      }),

    // Set error overlay
    setErrors: protectedProcedure
      .input(z.object({
        id: z.number(),
        errors: z.array(z.object({
          message: z.string(),
          file: z.string().optional(),
          line: z.number().optional()
        }))
      }))
      .mutation(async ({ input }) => {
        await setErrorOverlay(input.id, input.errors);
        return { success: true };
      }),

    // Clear error overlay
    clearErrors: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await clearErrorOverlay(input.id);
        return { success: true };
      }),

    // Record reload
    recordReload: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await recordReload(input.id);
        return { success: true };
      }),

    // Change device frame
    changeDevice: protectedProcedure
      .input(z.object({
        id: z.number(),
        deviceName: z.string()
      }))
      .mutation(async ({ input }) => {
        const device = await changeDeviceFrame(input.id, input.deviceName);
        return { device };
      }),

    // Get active sessions
    getActive: protectedProcedure.query(async ({ ctx }) => {
      return getActivePreviewSessions(ctx.user.id);
    }),

    // Stop preview session
    stop: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await stopPreviewSession(input.id);
        return { success: true };
      }),

    // Generate preview wrapper HTML
    generateWrapper: publicProcedure
      .input(z.object({
        previewUrl: z.string(),
        deviceName: z.string(),
        showFrame: z.boolean().optional()
      }))
      .query(({ input }) => {
        const device = DEVICE_FRAMES.find(d => d.name === input.deviceName) || DEVICE_FRAMES[0];
        return generatePreviewWrapper(input.previewUrl, device, input.showFrame);
      }),
  }),

  // ============================================
  // MINIMAX MEDIA GENERATION
  // ============================================
  minimax: router({
    // List available voices
    listVoices: protectedProcedure
      .input(z.object({
        type: z.enum(["all", "system", "voice_cloning"]).optional()
      }).optional())
      .query(async ({ input }) => {
        return listVoices(input?.type || "all");
      }),

    // Text to speech
    textToSpeech: protectedProcedure
      .input(z.object({
        text: z.string().min(1).max(5000),
        voiceId: z.string().optional(),
        speed: z.number().min(0.5).max(2).optional(),
        volume: z.number().min(0).max(10).optional(),
        pitch: z.number().min(-12).max(12).optional(),
        emotion: z.enum(["happy", "sad", "angry", "fearful", "disgusted", "surprised", "neutral"]).optional(),
        language: z.string().optional(),
        format: z.enum(["mp3", "wav", "pcm", "flac"]).optional()
      }))
      .mutation(async ({ input }) => {
        return textToSpeech(input.text, {
          voiceId: input.voiceId,
          speed: input.speed,
          volume: input.volume,
          pitch: input.pitch,
          emotion: input.emotion,
          language: input.language,
          format: input.format
        });
      }),

    // Clone voice
    cloneVoice: protectedProcedure
      .input(z.object({
        voiceId: z.string(),
        audioFile: z.string(),
        previewText: z.string(),
        isUrl: z.boolean().optional()
      }))
      .mutation(async ({ input }) => {
        return cloneVoice(input.voiceId, input.audioFile, input.previewText, input.isUrl);
      }),

    // Design voice
    designVoice: protectedProcedure
      .input(z.object({
        prompt: z.string(),
        previewText: z.string(),
        voiceId: z.string().optional()
      }))
      .mutation(async ({ input }) => {
        return designVoice(input.prompt, input.previewText, input.voiceId);
      }),

    // Text to image
    textToImage: protectedProcedure
      .input(z.object({
        prompt: z.string().min(1).max(2000),
        aspectRatio: z.enum(["1:1", "16:9", "4:3", "3:2", "2:3", "3:4", "9:16", "21:9"]).optional(),
        count: z.number().min(1).max(9).optional(),
        optimizePrompt: z.boolean().optional()
      }))
      .mutation(async ({ input }) => {
        return textToImage(input.prompt, {
          aspectRatio: input.aspectRatio,
          count: input.count,
          optimizePrompt: input.optimizePrompt
        });
      }),

    // Text to video
    textToVideo: protectedProcedure
      .input(z.object({
        prompt: z.string().min(1).max(2000),
        model: z.enum(["T2V-01", "T2V-01-Director", "I2V-01", "I2V-01-Director", "I2V-01-live", "MiniMax-Hailuo-02"]).optional(),
        duration: z.union([z.literal(6), z.literal(10)]).optional(),
        resolution: z.enum(["768P", "1080P"]).optional(),
        async: z.boolean().optional()
      }))
      .mutation(async ({ input }) => {
        return textToVideo(input.prompt, {
          model: input.model,
          duration: input.duration,
          resolution: input.resolution,
          async: input.async
        });
      }),

    // Image to video
    imageToVideo: protectedProcedure
      .input(z.object({
        imagePath: z.string(),
        prompt: z.string(),
        model: z.enum(["I2V-01", "I2V-01-Director", "I2V-01-live"]).optional(),
        async: z.boolean().optional()
      }))
      .mutation(async ({ input }) => {
        return imageToVideo(input.imagePath, input.prompt, {
          model: input.model,
          async: input.async
        });
      }),

    // Query video status
    queryVideoStatus: protectedProcedure
      .input(z.object({ taskId: z.string() }))
      .query(async ({ input }) => {
        return queryVideoStatus(input.taskId);
      }),

    // Generate music
    generateMusic: protectedProcedure
      .input(z.object({
        prompt: z.string().min(10).max(300),
        lyrics: z.string().min(10).max(600),
        format: z.enum(["mp3", "wav", "pcm"]).optional(),
        sampleRate: z.number().optional(),
        bitrate: z.number().optional()
      }))
      .mutation(async ({ input }) => {
        return generateMusic(input.prompt, input.lyrics, {
          format: input.format,
          sampleRate: input.sampleRate,
          bitrate: input.bitrate
        });
      }),

    // Play audio
    playAudio: protectedProcedure
      .input(z.object({
        filePath: z.string(),
        isUrl: z.boolean().optional()
      }))
      .mutation(async ({ input }) => {
        return playAudio(input.filePath, input.isUrl);
      }),

    // Get generated files
    getGeneratedFiles: protectedProcedure.query(async () => {
      return getGeneratedFiles();
    }),

    // Delete generated file
    deleteFile: protectedProcedure
      .input(z.object({ filePath: z.string() }))
      .mutation(async ({ input }) => {
        const deleted = await deleteGeneratedFile(input.filePath);
        return { success: deleted };
      }),

    // Get file info
    getFileInfo: protectedProcedure
      .input(z.object({ filePath: z.string() }))
      .query(({ input }) => {
        return getFileInfo(input.filePath);
      }),
  }),

  // ============================================
  // PROJECT TEMPLATES
  // ============================================
  templates: router({
    // Get all templates
    getAll: publicProcedure.query(() => {
      return getAllTemplates();
    }),

    // Get template by ID
    getById: publicProcedure
      .input(z.object({ id: z.string() }))
      .query(({ input }) => {
        return getTemplateById(input.id);
      }),

    // Get templates by category
    getByCategory: publicProcedure
      .input(z.object({ category: z.string() }))
      .query(({ input }) => {
        return getTemplatesByCategory(input.category);
      }),

    // Get templates by stack
    getByStack: publicProcedure
      .input(z.object({ stack: z.string() }))
      .query(({ input }) => {
        return getTemplatesByStack(input.stack);
      }),

    // Get templates by difficulty
    getByDifficulty: publicProcedure
      .input(z.object({ difficulty: z.enum(["beginner", "intermediate", "advanced"]) }))
      .query(({ input }) => {
        return getTemplatesByDifficulty(input.difficulty);
      }),

    // Search templates
    search: publicProcedure
      .input(z.object({ query: z.string() }))
      .query(({ input }) => {
        return searchTemplates(input.query);
      }),

    // Get categories
    getCategories: publicProcedure.query(() => {
      return getTemplateCategories();
    }),

    // Get popular templates
    getPopular: publicProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(({ input }) => {
        return getPopularTemplates(input?.limit);
      }),

    // Get recent templates
    getRecent: publicProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(({ input }) => {
        return getRecentTemplates(input?.limit);
      }),

    // Clone template
    clone: protectedProcedure
      .input(z.object({ templateId: z.string() }))
      .mutation(({ input }) => {
        const files = cloneTemplate(input.templateId);
        if (!files) {
          throw new Error("Template not found");
        }
        return { files };
      }),

    // Get stats
    getStats: publicProcedure.query(() => {
      return getTemplateStats();
    }),
  }),

  // ============================================
  // PROJECT SCAFFOLDING
  // ============================================
  scaffolding: router({
    // Scaffold a new project from template
    create: protectedProcedure
      .input(z.object({
        templateId: z.string(),
        name: z.string(),
        description: z.string().optional(),
        author: z.string().optional(),
        license: z.string().optional(),
        dnaTemplates: z.array(z.string()).optional(),
        customizations: z.record(z.string(), z.string()).optional()
      }))
      .mutation(async ({ input }) => {
        return scaffoldProject(input.templateId, {
          name: input.name,
          description: input.description,
          author: input.author,
          license: input.license,
          customizations: input.customizations
        }, input.dnaTemplates || []);
      }),

    // List all scaffolded projects
    list: protectedProcedure.query(() => {
      return listProjects();
    }),

    // Get project by ID
    get: protectedProcedure
      .input(z.object({ projectId: z.string() }))
      .query(({ input }) => {
        return getProject(input.projectId);
      }),

    // Delete a project
    delete: protectedProcedure
      .input(z.object({ projectId: z.string() }))
      .mutation(async ({ input }) => {
        const success = await deleteProject(input.projectId);
        if (!success) {
          throw new Error("Failed to delete project");
        }
        return { success: true };
      }),

    // Get project files
    getFiles: protectedProcedure
      .input(z.object({ projectId: z.string() }))
      .query(({ input }) => {
        const files = getProjectFiles(input.projectId);
        if (!files) {
          throw new Error("Project not found");
        }
        return files;
      }),

    // Get scaffolding statistics
    getStats: protectedProcedure.query(() => {
      return getScaffoldingStats();
    }),
  }),

  // ============================================
  // MY PROJECTS (Database-backed)
  // ============================================
  myProjects: router({
    // Create a new project from template
    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        templateId: z.string(),
        templateName: z.string(),
        files: z.array(z.object({
          path: z.string(),
          content: z.string(),
          language: z.string()
        })),
        dnaTemplates: z.array(z.string()).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        return createScaffoldedProject({
          userId: ctx.user.id,
          name: input.name,
          description: input.description,
          templateId: input.templateId,
          templateName: input.templateName,
          files: input.files,
          dnaTemplates: input.dnaTemplates
        });
      }),

    // List all projects for current user
    list: protectedProcedure
      .input(z.object({
        status: z.string().optional(),
        search: z.string().optional(),
        limit: z.number().optional(),
        offset: z.number().optional()
      }).optional())
      .query(async ({ ctx, input }) => {
        return getUserProjects(ctx.user.id, input);
      }),

    // Get a single project
    get: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        const project = await getProjectById(input.projectId, ctx.user.id);
        if (!project) {
          throw new Error("Project not found");
        }
        return project;
      }),

    // Update project status
    updateStatus: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        status: z.enum(['created', 'in_progress', 'completed', 'archived', 'deleted'])
      }))
      .mutation(async ({ ctx, input }) => {
        const success = await updateProjectStatus(input.projectId, ctx.user.id, input.status);
        if (!success) {
          throw new Error("Failed to update project status");
        }
        return { success: true };
      }),

    // Mark project as opened (for Sandbox)
    markOpened: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        sandboxSessionId: z.number().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const success = await markProjectOpened(input.projectId, ctx.user.id, input.sandboxSessionId);
        if (!success) {
          throw new Error("Failed to mark project as opened");
        }
        return { success: true };
      }),

    // Delete a project
    delete: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const success = await deleteScaffoldedProject(input.projectId, ctx.user.id);
        if (!success) {
          throw new Error("Failed to delete project");
        }
        return { success: true };
      }),

    // Get project statistics
    getStats: protectedProcedure.query(async ({ ctx }) => {
      return getScaffoldedProjectStats(ctx.user.id);
    }),

    // Get recent projects for dashboard
    getRecent: protectedProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(async ({ ctx, input }) => {
        return getRecentProjects(ctx.user.id, input?.limit);
      }),
  }),

  // ============================================
  // USAGE ANALYTICS
  // ============================================
  analytics: router({
    // Track a usage event
    track: protectedProcedure
      .input(z.object({
        providerType: z.enum(['llm', 'voice', 'image', 'video', 'music', 'execution']),
        providerId: z.string(),
        providerName: z.string(),
        operation: z.string(),
        inputTokens: z.number().optional(),
        outputTokens: z.number().optional(),
        durationMs: z.number().optional(),
        costUsd: z.number(),
        projectId: z.number().optional(),
        generationId: z.number().optional(),
        status: z.enum(['success', 'error', 'pending']).optional(),
        errorMessage: z.string().optional(),
        metadata: z.record(z.string(), z.any()).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        return trackUsage({
          userId: ctx.user.id,
          ...input
        });
      }),

    // Get usage statistics
    getStats: protectedProcedure
      .input(z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        providerType: z.enum(['llm', 'voice', 'image', 'video', 'music', 'execution']).optional()
      }).optional())
      .query(async ({ ctx, input }) => {
        return getUserUsageStats(ctx.user.id, input);
      }),

    // Get daily stats for charts
    getDailyStats: protectedProcedure
      .input(z.object({ days: z.number().optional() }).optional())
      .query(async ({ ctx, input }) => {
        return getDailyUsageStats(ctx.user.id, input?.days);
      }),

    // Get spending breakdown
    getSpendingBreakdown: protectedProcedure
      .input(z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional()
      }).optional())
      .query(async ({ ctx, input }) => {
        return getSpendingBreakdown(ctx.user.id, input?.startDate, input?.endDate);
      }),

    // Get current month spending
    getCurrentMonthSpending: protectedProcedure.query(async ({ ctx }) => {
      return getCurrentMonthSpending(ctx.user.id);
    }),

    // Export usage data
    export: protectedProcedure
      .input(z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional()
      }).optional())
      .query(async ({ ctx, input }) => {
        return exportUsageData(ctx.user.id, input?.startDate, input?.endDate);
      }),
  }),

  // ============================================
  // AUTONOMOUS AGENT (ZIDNI AGENT)
  // ============================================
  agent: router({
    // Create a new agent session
    createSession: protectedProcedure.mutation(async ({ ctx }) => {
      return createAgentSession(String(ctx.user.id));
    }),

    // Get an existing session
    getSession: protectedProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async ({ input }) => {
        return getAgentSession(input.sessionId);
      }),

    // Process a command
    processCommand: protectedProcedure
      .input(z.object({
        sessionId: z.string(),
        command: z.object({
          type: z.enum(['build', 'research', 'fix', 'explain', 'stop', 'approve', 'reject', 'status', 'help']),
          target: z.string().optional(),
          parameters: z.record(z.string(), z.unknown()).optional(),
          priority: z.enum(['low', 'normal', 'high', 'urgent']).optional()
        })
      }))
      .mutation(async ({ input }) => {
        return processCommand(input.sessionId, input.command as UserCommand);
      }),

    // Execute next step in plan
    executeStep: protectedProcedure
      .input(z.object({ sessionId: z.string() }))
      .mutation(async ({ input }) => {
        return executeNextStep(input.sessionId);
      }),

    // Get knowledge base
    getKnowledge: publicProcedure.query(async () => {
      return getKnowledgeBase();
    }),

    // List user sessions
    listSessions: protectedProcedure.query(async ({ ctx }) => {
      return listUserSessions(String(ctx.user.id));
    }),

    // End a session
    endSession: protectedProcedure
      .input(z.object({ sessionId: z.string() }))
      .mutation(async ({ input }) => {
        return endAgentSession(input.sessionId);
      }),

    // Web browsing capabilities
    search: protectedProcedure
      .input(z.object({
        query: z.string(),
        maxResults: z.number().optional()
      }))
      .query(async ({ input }) => {
        return searchWeb(input.query, input.maxResults);
      }),

    readPage: protectedProcedure
      .input(z.object({ url: z.string() }))
      .query(async ({ input }) => {
        return readPage(input.url);
      }),

    research: protectedProcedure
      .input(z.object({
        query: z.string(),
        depth: z.enum(['quick', 'standard', 'deep']).optional()
      }))
      .mutation(async ({ input }) => {
        return conductResearch(input.query, input.depth);
      }),

    findCodeExamples: protectedProcedure
      .input(z.object({
        query: z.string(),
        language: z.string()
      }))
      .query(async ({ input }) => {
        return findCodeExamples(input.query, input.language);
      }),

    compareSolutions: protectedProcedure
      .input(z.object({
        topic: z.string(),
        options: z.array(z.string())
      }))
      .mutation(async ({ input }) => {
        return compareSolutions(input.topic, input.options);
      }),

    // Council integration
    getPendingReviews: protectedProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async ({ input }) => {
        return getPendingReviews(input.sessionId);
      }),

    getCompletedReviews: protectedProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async ({ input }) => {
        return getCompletedReviews(input.sessionId);
      }),

    overrideDecision: protectedProcedure
      .input(z.object({
        requestId: z.string(),
        override: z.enum(['approve', 'reject']),
        reason: z.string()
      }))
      .mutation(async ({ input }) => {
        return overrideCouncilDecision(input.requestId, input.override, input.reason);
      }),

    getReviewStats: protectedProcedure.query(async () => {
      return getReviewStatistics();
    }),
  }),

  // ============================================
  // AUDIT LOGS - Admin-only audit trail export
  // Gate 3: Forensic recovery and tracing
  // ============================================
  audit: router({
    // Export audit logs (admin-only)
    export: protectedProcedure
      .input(z.object({
        days: z.number().min(1).max(365).optional(),
        userId: z.number().optional(),
        action: z.string().optional(),
        status: z.enum(["success", "fail"]).optional(),
        from: z.string().datetime().optional(),
        to: z.string().datetime().optional(),
        format: z.enum(["json", "csv"]).default("json")
      }))
      .query(async ({ ctx, input }) => {
        const role = (getAccessLevel(ctx.user.openId) || 'none') as AuditRole;
        
        // Admin-only check
        if (!isOwner(ctx.user.openId) && !hasAdminAccess(ctx.user.openId)) {
          // Gate 4: Audit log export denial
          logAuditExportDenied(
            ctx.user.id,
            ctx.user.openId,
            "Admin access required for audit export",
            ctx.requestId
          ).catch(err => console.error('Audit log error:', err));
          throw new Error("Admin access required for audit export");
        }
        
        const result = await exportAuditLogs(ctx.user.openId, {
          days: input.days,
          userId: input.userId,
          action: input.action,
          status: input.status,
          from: input.from ? new Date(input.from) : undefined,
          to: input.to ? new Date(input.to) : undefined,
        });
        
        if (!result.success) {
          throw new Error(result.error || "Export failed");
        }
        
        // Gate 4: Audit log export access (audit the auditors)
        logAuditExport(
          ctx.user.id,
          ctx.user.openId,
          role,
          { days: input.days, userId: input.userId, action: input.action, status: input.status, format: input.format },
          result.count,
          ctx.requestId
        ).catch(err => console.error('Audit log error:', err));
        
        // Return CSV or JSON based on format
        if (input.format === "csv") {
          return {
            format: "csv",
            data: auditLogsToCSV(result.data),
            count: result.count,
            exportedAt: result.exportedAt,
          };
        }
        
        return {
          format: "json",
          data: result.data,
          count: result.count,
          exportedAt: result.exportedAt,
        };
      }),

    // Get audit statistics (admin-only)
    stats: protectedProcedure
      .input(z.object({
        days: z.number().min(1).max(365).default(7)
      }))
      .query(async ({ ctx, input }) => {
        // Admin-only check
        if (!isOwner(ctx.user.openId) && !hasAdminAccess(ctx.user.openId)) {
          throw new Error("Admin access required for audit stats");
        }
        
        const result = await getAuditStats(ctx.user.openId, input.days);
        
        if (!result.success) {
          throw new Error(result.error || "Stats retrieval failed");
        }
        
        return result.stats;
      }),

    // Gate 7: Audit Viewer - list logs with pagination and filters
    list: protectedProcedure
      .input(z.object({
        action: z.string().optional(),
        status: z.enum(["success", "fail"]).optional(),
        userId: z.number().optional(),
        openIdMasked: z.string().optional(),
        requestId: z.string().optional(),
        from: z.string().datetime().optional(),
        to: z.string().datetime().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ ctx, input }) => {
        // Admin-only check
        if (!isOwner(ctx.user.openId) && !hasAdminAccess(ctx.user.openId)) {
          throw new Error("Admin access required for audit viewer");
        }

        const result = await getAuditLogsForViewer(ctx.user.openId, {
          action: input.action,
          status: input.status,
          userId: input.userId,
          openIdMasked: input.openIdMasked,
          requestId: input.requestId,
          from: input.from ? new Date(input.from) : undefined,
          to: input.to ? new Date(input.to) : undefined,
          page: input.page,
          limit: input.limit,
        });

        if (!result.success) {
          throw new Error(result.error || "Failed to fetch audit logs");
        }

        return result;
      }),

    // Gate 7: Get correlation chain by requestId
    correlationChain: protectedProcedure
      .input(z.object({
        requestId: z.string().min(1),
      }))
      .query(async ({ ctx, input }) => {
        // Admin-only check
        if (!isOwner(ctx.user.openId) && !hasAdminAccess(ctx.user.openId)) {
          throw new Error("Admin access required for correlation chain");
        }

        const result = await getCorrelationChain(ctx.user.openId, input.requestId);

        if (!result.success) {
          throw new Error(result.error || "Failed to fetch correlation chain");
        }

        return result;
      }),

    // Gate 7: Get available action types for filter dropdown
    actionTypes: protectedProcedure
      .query(async ({ ctx }) => {
        // Admin-only check
        if (!isOwner(ctx.user.openId) && !hasAdminAccess(ctx.user.openId)) {
          throw new Error("Admin access required");
        }

        return getAuditActionTypes();
      }),
  }),
});

export type AppRouter = typeof appRouter;
