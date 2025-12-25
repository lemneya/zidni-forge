import { describe, expect, it } from "vitest";
import { 
  AGENT_PERSONAS, 
  CouncilOfFive,
  AgentType 
} from "./councilOfFive";

describe("Council of Five", () => {
  describe("Agent Personas", () => {
    it("should have exactly 5 agent personas", () => {
      const agentTypes = Object.keys(AGENT_PERSONAS);
      expect(agentTypes).toHaveLength(5);
    });

    it("should have all required agent types", () => {
      const requiredTypes: AgentType[] = ["sage", "critic", "builder", "guard", "advocate"];
      for (const type of requiredTypes) {
        expect(AGENT_PERSONAS[type]).toBeDefined();
      }
    });

    it("should have valid persona structure for each agent", () => {
      for (const [type, persona] of Object.entries(AGENT_PERSONAS)) {
        expect(persona.type).toBe(type);
        expect(persona.name).toBeTruthy();
        expect(persona.emoji).toBeTruthy();
        expect(persona.description).toBeTruthy();
        expect(persona.systemPrompt).toBeTruthy();
        expect(Array.isArray(persona.expertise)).toBe(true);
        expect(persona.expertise.length).toBeGreaterThan(0);
        expect(typeof persona.voteWeight).toBe("number");
        expect(persona.voteWeight).toBeGreaterThan(0);
      }
    });

    it("should give Guard extra vote weight for rule enforcement", () => {
      expect(AGENT_PERSONAS.guard.voteWeight).toBeGreaterThan(1);
    });
  });

  describe("Consensus Calculation", () => {
    // Create a minimal council instance for testing consensus
    const council = new CouncilOfFive(1);

    it("should calculate majority consensus correctly", () => {
      const votes = [
        { agentType: "sage" as AgentType, vote: "approve" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "approve" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "approve" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "reject" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "reject" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "majority");
      expect(decision).toBe("approved");
    });

    it("should return rejected when majority opposes", () => {
      const votes = [
        { agentType: "sage" as AgentType, vote: "reject" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "reject" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "reject" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "approve" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "approve" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "majority");
      expect(decision).toBe("rejected");
    });

    it("should return approved_with_changes when majority approves with changes", () => {
      const votes = [
        { agentType: "sage" as AgentType, vote: "approve_with_changes" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "approve_with_changes" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "approve" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "reject" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "reject" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "majority");
      expect(decision).toBe("approved_with_changes");
    });

    it("should return deadlocked when all abstain", () => {
      const votes = [
        { agentType: "sage" as AgentType, vote: "abstain" as const, confidence: 0, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "abstain" as const, confidence: 0, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "abstain" as const, confidence: 0, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "abstain" as const, confidence: 0, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "abstain" as const, confidence: 0, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "majority");
      expect(decision).toBe("deadlocked");
    });

    it("should use weighted voting when specified", () => {
      // Guard has weight 2, others have weight 1
      // Total weight: 6
      // Guard (reject, weight 2) + Critic (reject, weight 1) = 3 reject
      // Sage (approve, weight 1) + Builder (approve, weight 1) + Advocate (approve, weight 1) = 3 approve
      // This should be deadlocked with weighted voting
      const votes = [
        { agentType: "sage" as AgentType, vote: "approve" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "reject" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "approve" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "reject" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "approve" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "weighted");
      // 3 approve weight vs 3 reject weight = deadlocked
      expect(decision).toBe("deadlocked");
    });

    it("should approve with weighted voting when Guard approves", () => {
      // Guard (approve, weight 2) + Sage (approve, weight 1) = 3 approve
      // Critic (reject, weight 1) + Builder (reject, weight 1) + Advocate (reject, weight 1) = 3 reject
      // But with Guard's weight, approve should win
      const votes = [
        { agentType: "sage" as AgentType, vote: "approve" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "reject" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "approve" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "approve" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "reject" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "weighted");
      // 4 approve weight (guard 2 + sage 1 + builder 1) vs 2 reject weight
      expect(decision).toBe("approved");
    });

    it("should require unanimous approval for unanimous consensus type", () => {
      const votes = [
        { agentType: "sage" as AgentType, vote: "approve" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "approve" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "approve" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "approve" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "reject" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "unanimous");
      expect(decision).toBe("deadlocked"); // Not unanimous
    });

    it("should approve when all vote approve for unanimous", () => {
      const votes = [
        { agentType: "sage" as AgentType, vote: "approve" as const, confidence: 80, reasoning: "" },
        { agentType: "critic" as AgentType, vote: "approve" as const, confidence: 70, reasoning: "" },
        { agentType: "builder" as AgentType, vote: "approve" as const, confidence: 90, reasoning: "" },
        { agentType: "guard" as AgentType, vote: "approve" as const, confidence: 60, reasoning: "" },
        { agentType: "advocate" as AgentType, vote: "approve" as const, confidence: 50, reasoning: "" },
      ];

      const decision = council.calculateConsensus(votes, "unanimous");
      expect(decision).toBe("approved");
    });
  });

  describe("Consensus Direction Analysis", () => {
    const council = new CouncilOfFive(1);

    it("should detect converging consensus when all positions match", () => {
      const args = [
        { agentType: "sage" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 80 },
        { agentType: "critic" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 70 },
        { agentType: "builder" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 90 },
        { agentType: "guard" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 60 },
        { agentType: "advocate" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 50 },
      ];

      // Access private method through any cast for testing
      const direction = (council as any).analyzeConsensusDirection(args);
      expect(direction).toBe("converging");
    });

    it("should detect diverging consensus when positions are scattered", () => {
      const args = [
        { agentType: "sage" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 80 },
        { agentType: "critic" as AgentType, position: "oppose" as const, argument: "", reasoning: "", confidence: 70 },
        { agentType: "builder" as AgentType, position: "modify" as const, argument: "", reasoning: "", confidence: 90 },
        { agentType: "guard" as AgentType, position: "abstain" as const, argument: "", reasoning: "", confidence: 60 },
        { agentType: "advocate" as AgentType, position: "support" as const, argument: "", reasoning: "", confidence: 50 },
      ];

      const direction = (council as any).analyzeConsensusDirection(args);
      expect(direction).toBe("diverging");
    });
  });
});
