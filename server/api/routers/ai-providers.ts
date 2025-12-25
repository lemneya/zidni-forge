/**
 * AI Providers Router
 * 
 * tRPC router for managing AI providers and media generation.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, publicProcedure, protectedProcedure } from '../../_core/trpc';
import {
  getAllProviders,
  getProvidersByCategory,
  getActiveProviders,
  getProviderById,
  getMCPProviders,
  getProvidersByQuality,
  getProvidersBySpeed,
  getProvidersByCapability,
  getRecommendedProvider,
  getProviderTooltip,
  getCategoriesWithCounts,
  type ProviderCategory,
  type QualityTier,
  type SpeedRating
} from '../../services/aiProviders.service';

export const aiProvidersRouter = router({
  /**
   * Get all AI providers
   */
  getAll: publicProcedure.query(() => {
    return getAllProviders();
  }),

  /**
   * Get active providers only
   */
  getActive: publicProcedure.query(() => {
    return getActiveProviders();
  }),

  /**
   * Get providers by category
   */
  getByCategory: publicProcedure
    .input(z.object({
      category: z.enum(['voice', 'image', 'video', 'music', '3d', 'multi-modal'])
    }))
    .query(({ input }) => {
      return getProvidersByCategory(input.category as ProviderCategory);
    }),

  /**
   * Get a single provider by ID
   */
  getById: publicProcedure
    .input(z.object({
      id: z.string()
    }))
    .query(({ input }) => {
      const provider = getProviderById(input.id);
      if (!provider) {
        throw new TRPCError({ code: 'NOT_FOUND', message: `Provider not found: ${input.id}` });
      }
      return provider;
    }),

  /**
   * Get providers with MCP integration (no API key needed)
   */
  getMCPProviders: publicProcedure.query(() => {
    return getMCPProviders();
  }),

  /**
   * Get providers by quality tier
   */
  getByQuality: publicProcedure
    .input(z.object({
      tier: z.enum(['standard', 'professional', 'enterprise'])
    }))
    .query(({ input }) => {
      return getProvidersByQuality(input.tier as QualityTier);
    }),

  /**
   * Get providers by speed rating
   */
  getBySpeed: publicProcedure
    .input(z.object({
      rating: z.enum(['instant', 'fast', 'medium', 'slow'])
    }))
    .query(({ input }) => {
      return getProvidersBySpeed(input.rating as SpeedRating);
    }),

  /**
   * Get providers by capability
   */
  getByCapability: publicProcedure
    .input(z.object({
      capabilityId: z.string()
    }))
    .query(({ input }) => {
      return getProvidersByCapability(input.capabilityId);
    }),

  /**
   * Get recommended provider for a task
   */
  getRecommended: publicProcedure
    .input(z.object({
      category: z.enum(['voice', 'image', 'video', 'music', '3d', 'multi-modal']),
      prioritize: z.enum(['speed', 'quality', 'cost']).optional().default('quality')
    }))
    .query(({ input }) => {
      return getRecommendedProvider(
        input.category as ProviderCategory,
        input.prioritize
      );
    }),

  /**
   * Get provider tooltip content
   */
  getTooltip: publicProcedure
    .input(z.object({
      providerId: z.string()
    }))
    .query(({ input }) => {
      const tooltip = getProviderTooltip(input.providerId);
      if (!tooltip) {
        throw new TRPCError({ code: 'NOT_FOUND', message: `Provider not found: ${input.providerId}` });
      }
      return tooltip;
    }),

  /**
   * Get all categories with provider counts
   */
  getCategories: publicProcedure.query(() => {
    return getCategoriesWithCounts();
  }),

  /**
   * Generate media using a provider
   */
  generate: protectedProcedure
    .input(z.object({
      providerId: z.string(),
      capabilityId: z.string(),
      prompt: z.string(),
      options: z.record(z.string(), z.unknown()).optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const provider = getProviderById(input.providerId);
      if (!provider) {
        throw new TRPCError({ code: 'NOT_FOUND', message: `Provider not found: ${input.providerId}` });
      }

      const capability = provider.capabilities.find(c => c.id === input.capabilityId);
      if (!capability) {
        throw new TRPCError({ code: 'NOT_FOUND', message: `Capability not found: ${input.capabilityId}` });
      }

      // Check if provider requires API key
      if (provider.requiresApiKey && !provider.mcpServer) {
        // Would check for API key in user settings
        // For now, return a placeholder
        return {
          success: false,
          error: `${provider.name} requires an API key. Please add it in Settings.`,
          provider: provider.name,
          capability: capability.name
        };
      }

      // If MCP provider, use MCP
      if (provider.mcpServer) {
        // This would call the MCP server
        // For now, return a placeholder indicating MCP would be used
        return {
          success: true,
          provider: provider.name,
          capability: capability.name,
          mcpServer: provider.mcpServer,
          message: `Would generate using MCP server: ${provider.mcpServer}`,
          prompt: input.prompt,
          options: input.options
        };
      }

      // External API call would go here
      return {
        success: true,
        provider: provider.name,
        capability: capability.name,
        message: `Would generate using ${provider.name} API`,
        prompt: input.prompt,
        options: input.options
      };
    }),

  /**
   * Get generation history for user
   */
  getHistory: protectedProcedure
    .input(z.object({
      limit: z.number().optional().default(20),
      category: z.enum(['voice', 'image', 'video', 'music', '3d', 'multi-modal']).optional()
    }))
    .query(async ({ input, ctx }) => {
      // Would fetch from database
      // For now, return empty array
      return [];
    })
});
