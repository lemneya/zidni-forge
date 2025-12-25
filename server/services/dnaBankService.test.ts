import { describe, expect, it } from "vitest";
import { createDNABankService, PERFECT_10_DNA, DNABankService } from "./dnaBankService";

describe("DNABankService", () => {
  describe("PERFECT_10_DNA", () => {
    it("should have exactly 10 DNA templates", () => {
      expect(PERFECT_10_DNA).toHaveLength(10);
    });

    it("should have unique ranks from 1 to 10", () => {
      const ranks = PERFECT_10_DNA.map(dna => dna.rank);
      expect(ranks.sort((a, b) => (a || 0) - (b || 0))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it("should have unique slugs", () => {
      const slugs = PERFECT_10_DNA.map(dna => dna.slug);
      const uniqueSlugs = new Set(slugs);
      expect(uniqueSlugs.size).toBe(10);
    });

    it("should include Firebase Auth as rank 1", () => {
      const authDna = PERFECT_10_DNA.find(dna => dna.rank === 1);
      expect(authDna).toBeDefined();
      expect(authDna?.slug).toBe("firebase-auth");
      expect(authDna?.category).toBe("identity");
    });

    it("should include Arabic RTL as rank 2", () => {
      const rtlDna = PERFECT_10_DNA.find(dna => dna.rank === 2);
      expect(rtlDna).toBeDefined();
      expect(rtlDna?.slug).toBe("arabic-rtl-i18n");
      expect(rtlDna?.category).toBe("foundation");
    });

    it("should include Super-app Shell as rank 3", () => {
      const shellDna = PERFECT_10_DNA.find(dna => dna.rank === 3);
      expect(shellDna).toBeDefined();
      expect(shellDna?.slug).toBe("superapp-shell");
      expect(shellDna?.category).toBe("foundation");
    });

    it("should include Firestore CRUD as rank 4", () => {
      const firestoreDna = PERFECT_10_DNA.find(dna => dna.rank === 4);
      expect(firestoreDna).toBeDefined();
      expect(firestoreDna?.slug).toBe("firestore-crud");
      expect(firestoreDna?.category).toBe("data");
    });

    it("should include AI Plumbing as rank 5", () => {
      const aiDna = PERFECT_10_DNA.find(dna => dna.rank === 5);
      expect(aiDna).toBeDefined();
      expect(aiDna?.slug).toBe("ai-plumbing");
      expect(aiDna?.category).toBe("ai");
    });

    it("should include Chatbot UI as rank 6", () => {
      const chatbotDna = PERFECT_10_DNA.find(dna => dna.rank === 6);
      expect(chatbotDna).toBeDefined();
      expect(chatbotDna?.slug).toBe("chatbot-ui");
      expect(chatbotDna?.category).toBe("ai");
    });

    it("should include Agentic Access as rank 7", () => {
      const agenticDna = PERFECT_10_DNA.find(dna => dna.rank === 7);
      expect(agenticDna).toBeDefined();
      expect(agenticDna?.slug).toBe("agentic-access");
      expect(agenticDna?.category).toBe("ai");
    });

    it("should include CodeWithAndrea Architecture as rank 8", () => {
      const archDna = PERFECT_10_DNA.find(dna => dna.rank === 8);
      expect(archDna).toBeDefined();
      expect(archDna?.slug).toBe("clean-architecture");
      expect(archDna?.category).toBe("architecture");
    });

    it("should include Code Generation as rank 9", () => {
      const codeGenDna = PERFECT_10_DNA.find(dna => dna.rank === 9);
      expect(codeGenDna).toBeDefined();
      expect(codeGenDna?.slug).toBe("code-generation");
      expect(codeGenDna?.category).toBe("tooling");
    });

    it("should include Guardrails as rank 10", () => {
      const guardrailsDna = PERFECT_10_DNA.find(dna => dna.rank === 10);
      expect(guardrailsDna).toBeDefined();
      expect(guardrailsDna?.slug).toBe("guardrails");
      expect(guardrailsDna?.category).toBe("tooling");
    });

    it("should have all required fields for each DNA template", () => {
      for (const dna of PERFECT_10_DNA) {
        expect(dna.name).toBeTruthy();
        expect(dna.slug).toBeTruthy();
        expect(dna.description).toBeTruthy();
        expect(dna.longDescription).toBeTruthy();
        expect(dna.category).toBeTruthy();
        expect(dna.framework).toBeTruthy();
        expect(dna.rank).toBeGreaterThanOrEqual(1);
        expect(dna.rank).toBeLessThanOrEqual(10);
        expect(dna.icon).toBeTruthy();
        expect(dna.color).toBeTruthy();
      }
    });

    it("should have valid categories", () => {
      const validCategories = ["identity", "foundation", "data", "ai", "architecture", "tooling"];
      for (const dna of PERFECT_10_DNA) {
        expect(validCategories).toContain(dna.category);
      }
    });

    it("should have dependencies as JSON strings", () => {
      for (const dna of PERFECT_10_DNA) {
        if (dna.dependencies) {
          // Should be a valid JSON string
          expect(() => JSON.parse(dna.dependencies as string)).not.toThrow();
          const parsed = JSON.parse(dna.dependencies as string);
          expect(Array.isArray(parsed)).toBe(true);
        }
      }
    });

    it("should have variables as JSON strings", () => {
      for (const dna of PERFECT_10_DNA) {
        if (dna.variables) {
          // Should be a valid JSON string
          expect(() => JSON.parse(dna.variables as string)).not.toThrow();
          const parsed = JSON.parse(dna.variables as string);
          expect(Array.isArray(parsed)).toBe(true);
        }
      }
    });

    it("should have compatibleWith as JSON strings", () => {
      for (const dna of PERFECT_10_DNA) {
        if (dna.compatibleWith) {
          // Should be a valid JSON string
          expect(() => JSON.parse(dna.compatibleWith as string)).not.toThrow();
          const parsed = JSON.parse(dna.compatibleWith as string);
          expect(Array.isArray(parsed)).toBe(true);
        }
      }
    });

    it("should have files as JSON strings with valid structure", () => {
      for (const dna of PERFECT_10_DNA) {
        if (dna.files) {
          // Should be a valid JSON string
          expect(() => JSON.parse(dna.files as string)).not.toThrow();
          const parsed = JSON.parse(dna.files as string);
          expect(Array.isArray(parsed)).toBe(true);
          
          // Each file should have path and content
          for (const file of parsed) {
            expect(file.path).toBeTruthy();
            expect(file.content).toBeTruthy();
          }
        }
      }
    });
  });

  describe("createDNABankService", () => {
    it("should create a service instance with user ID", () => {
      const service = createDNABankService(1);
      expect(service).toBeInstanceOf(DNABankService);
    });

    it("should create different instances for different users", () => {
      const service1 = createDNABankService(1);
      const service2 = createDNABankService(2);
      expect(service1).not.toBe(service2);
    });
  });

  describe("DNA Template Categories", () => {
    it("should have at least 1 identity template", () => {
      const identityTemplates = PERFECT_10_DNA.filter(dna => dna.category === "identity");
      expect(identityTemplates.length).toBeGreaterThanOrEqual(1);
    });

    it("should have at least 2 foundation templates", () => {
      const foundationTemplates = PERFECT_10_DNA.filter(dna => dna.category === "foundation");
      expect(foundationTemplates.length).toBeGreaterThanOrEqual(2);
    });

    it("should have 3 AI templates", () => {
      const aiTemplates = PERFECT_10_DNA.filter(dna => dna.category === "ai");
      expect(aiTemplates.length).toBe(3);
    });

    it("should have at least 1 architecture template", () => {
      const archTemplates = PERFECT_10_DNA.filter(dna => dna.category === "architecture");
      expect(archTemplates.length).toBeGreaterThanOrEqual(1);
    });

    it("should have 2 tooling templates (Code Generation and Guardrails)", () => {
      const toolingTemplates = PERFECT_10_DNA.filter(dna => dna.category === "tooling");
      expect(toolingTemplates.length).toBe(2);
    });
  });

  describe("DNA Template Source Repos", () => {
    it("should have source repos for most templates", () => {
      const withSourceRepo = PERFECT_10_DNA.filter(dna => dna.sourceRepo);
      expect(withSourceRepo.length).toBeGreaterThanOrEqual(5);
    });
  });
});
