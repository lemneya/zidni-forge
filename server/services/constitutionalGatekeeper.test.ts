import { describe, expect, it, vi, beforeEach } from "vitest";
import { ConstitutionalGatekeeper, FileChange } from "./constitutionalGatekeeper";

// Mock the database functions
vi.mock("../db", () => ({
  getRulesByProject: vi.fn(),
  logViolation: vi.fn(),
}));

import * as db from "../db";

describe("ConstitutionalGatekeeper", () => {
  let gatekeeper: ConstitutionalGatekeeper;

  beforeEach(() => {
    gatekeeper = new ConstitutionalGatekeeper(1);
    vi.clearAllMocks();
  });

  describe("validate", () => {
    it("should pass validation when no rules are violated", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "lib/core/gul_control.dart",
          reason: "Core control file",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const fileChanges: FileChange[] = [
        { path: "lib/features/auth/login.dart", action: "create", content: "// Login code" },
        { path: "lib/widgets/button.dart", action: "modify", content: "// Button widget" },
      ];

      const result = await gatekeeper.validate(fileChanges);

      expect(result.valid).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    it("should block files in locklist", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "lib/core/gul_control.dart",
          reason: "Core control file - never modify",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      vi.mocked(db.logViolation).mockResolvedValue();
      await gatekeeper.loadRules();

      const fileChanges: FileChange[] = [
        { path: "lib/core/gul_control.dart", action: "modify", content: "// Modified code" },
      ];

      const result = await gatekeeper.validate(fileChanges);

      expect(result.valid).toBe(false);
      expect(result.violations).toHaveLength(1);
      expect(result.violations[0].ruleType).toBe("locklist");
      expect(result.violations[0].file).toBe("lib/core/gul_control.dart");
    });

    it("should detect pollution patterns", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "pollution_pattern" as const,
          ruleValue: "**/*.g.dart",  // Use ** to match any path
          reason: "Generated files should not be committed",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const fileChanges: FileChange[] = [
        { path: "lib/models/user.g.dart", action: "create", content: "// Generated code" },
      ];

      const result = await gatekeeper.validate(fileChanges);

      // Pollution patterns have medium severity, so valid is still true but violations are recorded
      expect(result.violations.length).toBeGreaterThan(0);
      expect(result.violations[0].ruleType).toBe("pollution_pattern");
      expect(result.violations[0].severity).toBe("medium");
      expect(result.blockedFiles).toContain("lib/models/user.g.dart");
    });

    it("should track blocked and allowed files", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "lib/core/locked.dart",
          reason: "Locked file",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      vi.mocked(db.logViolation).mockResolvedValue();
      await gatekeeper.loadRules();

      const fileChanges: FileChange[] = [
        { path: "lib/core/locked.dart", action: "modify", content: "// Blocked" },
        { path: "lib/features/safe.dart", action: "create", content: "// Allowed" },
      ];

      const result = await gatekeeper.validate(fileChanges);

      expect(result.blockedFiles).toContain("lib/core/locked.dart");
      expect(result.allowedFiles).toContain("lib/features/safe.dart");
    });
  });

  describe("analyzeRequest", () => {
    it("should detect potential risks in prompts mentioning locked files", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "lib/core/gul_control.dart",
          reason: "Core control file",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const prompt = "Modify the gul_control file to add new functionality";

      const result = await gatekeeper.analyzeRequest(prompt);

      expect(result.risks.length).toBeGreaterThan(0);
      expect(result.risks[0].type).toBe("potential_locklist_violation");
    });

    it("should detect risky patterns like refactoring", async () => {
      const mockRules: any[] = [];
      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const prompt = "Refactor the entire codebase to use new architecture";

      const result = await gatekeeper.analyzeRequest(prompt);

      expect(result.risks.some(r => r.type === "risky_pattern")).toBe(true);
    });

    it("should return no locklist risks for safe prompts", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "lib/core/gul_control.dart",
          reason: "Core control file",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const prompt = "Create a new login screen in the features folder";

      const result = await gatekeeper.analyzeRequest(prompt);

      // Safe prompt should have no locklist risks
      expect(result.risks.filter(r => r.type === "potential_locklist_violation")).toHaveLength(0);
    });
  });

  describe("buildPromptContext", () => {
    it("should build context string for LLM prompts", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "lib/core/gul_control.dart",
          reason: "Core control file",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 2,
          projectId: 1,
          ruleType: "allowlist" as const,
          ruleValue: "lib/features/**/*.dart",
          reason: "Feature files",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const context = gatekeeper.buildPromptContext();

      expect(context).toContain("LOCKED FILES");
      expect(context).toContain("gul_control.dart");
      expect(context).toContain("ALLOWED FILES");
      expect(context).toContain("lib/features/**/*.dart");
    });

    it("should include pollution patterns in context", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "pollution_pattern" as const,
          ruleValue: "*.g.dart",
          reason: "Generated files",
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const context = gatekeeper.buildPromptContext();

      expect(context).toContain("FORBIDDEN FILE PATTERNS");
      expect(context).toContain("*.g.dart");
    });
  });

  describe("getRulesByType", () => {
    it("should organize rules by type", async () => {
      const mockRules = [
        {
          id: 1,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "file1.dart",
          reason: null,
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 2,
          projectId: 1,
          ruleType: "locklist" as const,
          ruleValue: "file2.dart",
          reason: null,
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 3,
          projectId: 1,
          ruleType: "allowlist" as const,
          ruleValue: "lib/**/*",
          reason: null,
          isActive: true,
          violationsCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(db.getRulesByProject).mockResolvedValue(mockRules);
      await gatekeeper.loadRules();

      const byType = gatekeeper.getRulesByType();

      expect(byType["locklist"]).toHaveLength(2);
      expect(byType["allowlist"]).toHaveLength(1);
    });
  });
});
