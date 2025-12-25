import { describe, expect, it, vi, beforeEach } from "vitest";
import { AppDNAService } from "./appDnaService";

// Mock the database module with correct function names
vi.mock("../db", () => ({
  getAppDnaByUser: vi.fn().mockResolvedValue([]),
  getAppDnaPatternsByUser: vi.fn().mockResolvedValue([]),
  getAppDnaConventionsByUser: vi.fn().mockResolvedValue([]),
  getAppDnaLearningHistoryByUser: vi.fn().mockResolvedValue([]),
  getAppDnaStats: vi.fn().mockResolvedValue({
    totalGenerations: 10,
    successfulGenerations: 8,
    patternsLearned: 5,
    conventionsLearned: 3,
    lastUpdated: new Date()
  }),
  createAppDnaPattern: vi.fn().mockResolvedValue(1),
  createAppDnaConvention: vi.fn().mockResolvedValue(1),
  upsertAppDna: vi.fn().mockResolvedValue(undefined),
  deleteAppDnaPattern: vi.fn().mockResolvedValue(undefined),
  deleteAppDnaConvention: vi.fn().mockResolvedValue(undefined),
  createAppDnaLearningHistory: vi.fn().mockResolvedValue(1),
  getAppDnaLearningHistory: vi.fn().mockResolvedValue([])
}));

// Mock the LLM module
vi.mock("../_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          namingChanges: [],
          structuralChanges: [],
          patternPreferences: [],
          stylePreferences: []
        })
      }
    }]
  })
}));

describe("AppDNAService", () => {
  let service: AppDNAService;
  const testUserId = 1;

  beforeEach(() => {
    service = new AppDNAService(testUserId);
    vi.clearAllMocks();
  });

  describe("getProfile", () => {
    it("should return a complete App DNA profile", async () => {
      const profile = await service.getProfile();

      expect(profile).toHaveProperty("userId", testUserId);
      expect(profile).toHaveProperty("preferences");
      expect(profile).toHaveProperty("patterns");
      expect(profile).toHaveProperty("conventions");
      expect(profile).toHaveProperty("stats");
    });

    it("should include stats in the profile", async () => {
      const profile = await service.getProfile();

      expect(profile.stats).toHaveProperty("totalGenerations");
      expect(profile.stats).toHaveProperty("successfulGenerations");
      expect(profile.stats).toHaveProperty("patternsLearned");
      expect(profile.stats).toHaveProperty("conventionsLearned");
    });
  });

  describe("addPattern", () => {
    it("should add a new pattern", async () => {
      const db = await import("../db");
      
      await service.addPattern({
        name: "Firebase Auth",
        description: "Firebase authentication pattern",
        category: "authentication",
        framework: "flutter",
        codeTemplate: "// Firebase auth code",
        variables: ["apiKey"]
      });

      expect(db.createAppDnaPattern).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: testUserId,
          name: "Firebase Auth",
          category: "authentication"
        })
      );
    });
  });

  describe("addConvention", () => {
    it("should add a new convention", async () => {
      const db = await import("../db");
      
      await service.addConvention({
        type: "naming",
        key: "variable_naming",
        value: "camelCase",
        examples: ["userName", "isActive"]
      });

      expect(db.createAppDnaConvention).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: testUserId,
          conventionType: "naming",
          key: "variable_naming"
        })
      );
    });
  });

  describe("setPreference", () => {
    it("should set a preference", async () => {
      const db = await import("../db");
      
      await service.setPreference(
        "stack_preference",
        "auth_provider",
        "firebase",
        90
      );

      expect(db.upsertAppDna).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: testUserId,
          category: "stack_preference",
          key: "auth_provider",
          value: "firebase"
        })
      );
    });
  });

  describe("buildGenerationContext", () => {
    it("should build generation context with relevant patterns", async () => {
      const context = await service.buildGenerationContext({
        prompt: "Add user authentication with login",
        projectStack: "flutter",
        projectName: "Test App"
      });

      expect(context).toHaveProperty("enhancedPrompt");
      expect(context).toHaveProperty("relevantPatterns");
      expect(context).toHaveProperty("conventions");
      expect(context).toHaveProperty("preferences");
    });

    it("should include enhanced prompt with context", async () => {
      const context = await service.buildGenerationContext({
        prompt: "Create a button component",
        projectStack: "react",
        projectName: "Test App"
      });

      expect(typeof context.enhancedPrompt).toBe("string");
      expect(context.enhancedPrompt.length).toBeGreaterThan(0);
    });
  });

  describe("exportProfile", () => {
    it("should export profile as JSON string", async () => {
      const exported = await service.exportProfile();
      
      expect(typeof exported).toBe("string");
      
      const parsed = JSON.parse(exported);
      // The export returns the profile directly
      expect(parsed).toHaveProperty("userId");
      expect(parsed).toHaveProperty("preferences");
      expect(parsed).toHaveProperty("patterns");
    });
  });
});
