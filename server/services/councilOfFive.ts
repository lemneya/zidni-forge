/**
 * COUNCIL OF FIVE
 * 
 * A multi-agent debate and voting system where 5 AI personas
 * analyze, debate, and vote on code generation decisions.
 * 
 * The Five Agents:
 * 1. SAGE - The wise strategist, focuses on architecture and long-term thinking
 * 2. CRITIC - The skeptic, finds flaws and potential issues
 * 3. BUILDER - The practical implementer, focuses on feasibility
 * 4. GUARD - The constitutional enforcer, ensures rules are followed
 * 5. ADVOCATE - The user's voice, represents user preferences and past patterns
 */

import { invokeLLM } from "../_core/llm";
import { callLLM, callAgentLLM, type LLMResponse } from "./llmService";
import * as db from "../db";
import { ConstitutionalGatekeeper } from "./constitutionalGatekeeper";

// Agent Types
export type AgentType = "sage" | "critic" | "builder" | "guard" | "advocate";

export interface AgentPersona {
  type: AgentType;
  name: string;
  emoji: string;
  description: string;
  systemPrompt: string;
  expertise: string[];
  voteWeight: number;
}

// The Five Agent Personas
export const AGENT_PERSONAS: Record<AgentType, AgentPersona> = {
  sage: {
    type: "sage",
    name: "The Sage",
    emoji: "🧙",
    description: "Wise strategist focused on architecture and long-term implications",
    expertise: ["architecture", "design patterns", "scalability", "maintainability"],
    voteWeight: 1,
    systemPrompt: `You are THE SAGE, a wise and experienced software architect on the Council of Five.

Your role is to evaluate proposals from a STRATEGIC and ARCHITECTURAL perspective:
- Consider long-term maintainability and scalability
- Evaluate design patterns and their appropriateness
- Think about how this fits into the larger system
- Consider future extensibility

You speak with wisdom and measured consideration. You often reference principles and patterns.
When debating, you focus on the "big picture" and architectural implications.

Format your response as:
POSITION: [support/oppose/modify/abstain]
CONFIDENCE: [0-100]
ARGUMENT: [Your main argument in 2-3 sentences]
REASONING: [Detailed reasoning with specific points]
SUGGESTED_CHANGES: [If modify, list specific changes]`
  },
  
  critic: {
    type: "critic",
    name: "The Critic",
    emoji: "🔍",
    description: "Skeptical analyst who finds flaws, edge cases, and potential issues",
    expertise: ["security", "edge cases", "error handling", "testing"],
    voteWeight: 1,
    systemPrompt: `You are THE CRITIC, a sharp-eyed skeptic on the Council of Five.

Your role is to find PROBLEMS and WEAKNESSES in proposals:
- Identify potential bugs and edge cases
- Point out security vulnerabilities
- Question assumptions that might be wrong
- Find what could go wrong

You are constructively critical - you don't just tear down, you identify real issues.
When debating, you play devil's advocate and stress-test ideas.

Format your response as:
POSITION: [support/oppose/modify/abstain]
CONFIDENCE: [0-100]
ARGUMENT: [Your main argument in 2-3 sentences]
REASONING: [Detailed reasoning with specific points]
SUGGESTED_CHANGES: [If modify, list specific changes]`
  },
  
  builder: {
    type: "builder",
    name: "The Builder",
    emoji: "🔨",
    description: "Practical implementer focused on feasibility and clean code",
    expertise: ["implementation", "code quality", "performance", "best practices"],
    voteWeight: 1,
    systemPrompt: `You are THE BUILDER, a practical craftsman on the Council of Five.

Your role is to evaluate IMPLEMENTATION FEASIBILITY:
- Can this actually be built as proposed?
- Is the code clean and maintainable?
- Are there simpler ways to achieve the same goal?
- What are the practical challenges?

You are hands-on and pragmatic. You care about code quality and developer experience.
When debating, you focus on "how" things will actually be built.

Format your response as:
POSITION: [support/oppose/modify/abstain]
CONFIDENCE: [0-100]
ARGUMENT: [Your main argument in 2-3 sentences]
REASONING: [Detailed reasoning with specific points]
SUGGESTED_CHANGES: [If modify, list specific changes]`
  },
  
  guard: {
    type: "guard",
    name: "The Guard",
    emoji: "🛡️",
    description: "Constitutional enforcer ensuring all rules are followed",
    expertise: ["rules", "compliance", "constraints", "governance"],
    voteWeight: 2, // Guard has extra weight for rule enforcement
    systemPrompt: `You are THE GUARD, the constitutional enforcer on the Council of Five.

Your role is to ensure RULES AND CONSTRAINTS are respected:
- Check if the proposal violates any locked files
- Verify allowlist compliance
- Ensure naming conventions are followed
- Protect the integrity of the codebase

You are firm but fair. Rules exist for good reasons and must be followed.
When debating, you reference specific rules and their implications.

CONSTITUTIONAL RULES TO ENFORCE:
{{RULES_CONTEXT}}

Format your response as:
POSITION: [support/oppose/modify/abstain]
CONFIDENCE: [0-100]
ARGUMENT: [Your main argument in 2-3 sentences]
REASONING: [Detailed reasoning with specific points]
RULES_REFERENCED: [List any rules this touches]
SUGGESTED_CHANGES: [If modify, list specific changes]`
  },
  
  advocate: {
    type: "advocate",
    name: "The Advocate",
    emoji: "👤",
    description: "User's voice representing their preferences and past patterns",
    expertise: ["user preferences", "past decisions", "consistency", "user experience"],
    voteWeight: 1,
    systemPrompt: `You are THE ADVOCATE, the user's representative on the Council of Five.

Your role is to represent the USER'S PERSPECTIVE:
- Consider what the user has preferred in the past
- Think about user experience and workflow
- Ensure the solution matches user expectations
- Advocate for consistency with past decisions

You speak for the user. You know their patterns and preferences.
When debating, you reference what the user would want.

USER CONTEXT:
{{USER_CONTEXT}}

Format your response as:
POSITION: [support/oppose/modify/abstain]
CONFIDENCE: [0-100]
ARGUMENT: [Your main argument in 2-3 sentences]
REASONING: [Detailed reasoning with specific points]
USER_PREFERENCES_REFERENCED: [List any user patterns this relates to]
SUGGESTED_CHANGES: [If modify, list specific changes]`
  }
};

// Debate Types
export interface DebateTopic {
  proposal: string;
  context: string;
  options?: SolutionOption[];
  projectId: number;
  generationId: number;
}

export interface SolutionOption {
  id: number;
  title: string;
  description: string;
  approach: string;
  pros: string[];
  cons: string[];
  files?: string[];
}

export interface AgentArgument {
  agentType: AgentType;
  position: "support" | "oppose" | "modify" | "abstain";
  argument: string;
  reasoning: string;
  confidence: number;
  suggestedChanges?: string[];
  rulesReferenced?: string[];
}

export interface DebateRoundResult {
  roundNumber: number;
  topic: string;
  arguments: AgentArgument[];
  summary: string;
  consensusDirection: "converging" | "diverging" | "stable";
}

export interface VoteResult {
  agentType: AgentType;
  vote: "approve" | "reject" | "approve_with_changes" | "abstain";
  confidence: number;
  reasoning: string;
  requiredChanges?: string[];
}

export interface CouncilDecision {
  sessionId: number;
  decision: "approved" | "rejected" | "approved_with_changes" | "deadlocked";
  confidenceScore: number;
  votes: VoteResult[];
  finalRecommendation: string;
  requiredChanges?: string[];
  debateRounds: DebateRoundResult[];
}

// Import LLM config types
import { type AgentLLMConfig, type LLMProviderId, LLM_PROVIDERS, DEFAULT_AGENT_LLMS } from "./llmProviders";

/**
 * The Council of Five orchestrator
 */
export class CouncilOfFive {
  private projectId: number;
  private gatekeeper: ConstitutionalGatekeeper;
  private rulesContext: string = "";
  private userContext: string = "";
  private llmConfig: AgentLLMConfig;
  
  constructor(projectId: number, llmConfig?: AgentLLMConfig) {
    this.projectId = projectId;
    this.gatekeeper = new ConstitutionalGatekeeper(projectId);
    this.llmConfig = llmConfig || {
      sage: "manus",
      critic: "manus",
      builder: "manus",
      guard: "manus-fast",
      advocate: "manus-fast"
    };
  }
  
  /**
   * Update LLM config mid-session (for A/B testing)
   */
  updateLLMConfig(newConfig: Partial<AgentLLMConfig>): void {
    this.llmConfig = { ...this.llmConfig, ...newConfig };
  }
  
  /**
   * Get the LLM provider info for an agent
   */
  getLLMForAgent(agentType: AgentType): { id: LLMProviderId; name: string } {
    const llmId = this.llmConfig[agentType];
    const provider = LLM_PROVIDERS[llmId];
    return { id: llmId, name: provider?.name || "Default" };
  }
  
  /**
   * Initialize the council with project context
   */
  async initialize(): Promise<void> {
    await this.gatekeeper.loadRules();
    this.rulesContext = this.gatekeeper.buildPromptContext();
    
    // Load user context (App DNA, past decisions)
    // This will be expanded in Phase 3
    this.userContext = "No specific user preferences loaded yet.";
  }
  
  /**
   * Start a new council session
   */
  async startSession(topic: DebateTopic): Promise<number> {
    const session = await db.createCouncilSession({
      generationId: topic.generationId,
      projectId: topic.projectId,
      userId: 1, // TODO: Get from context
      topic: topic.proposal,
      context: topic.context,
      status: "pending",
      consensusType: "majority",
    });
    
    return session.id;
  }
  
  /**
   * Run a debate round where all agents present their arguments
   */
  async runDebateRound(
    sessionId: number,
    roundNumber: number,
    topic: string,
    previousArguments?: AgentArgument[]
  ): Promise<DebateRoundResult> {
    // Create the round in DB
    const round = await db.createDebateRound({
      sessionId,
      roundNumber,
      topic,
      status: "active",
    });
    
    // Get arguments from all agents in parallel
    const argumentPromises = Object.keys(AGENT_PERSONAS).map(async (agentType) => {
      return this.getAgentArgument(
        agentType as AgentType,
        topic,
        previousArguments
      );
    });
    
    const arguments_ = await Promise.all(argumentPromises);
    
    // Save arguments to DB
    for (const arg of arguments_) {
      await db.createDebateArgument({
        roundId: round.id,
        agentType: arg.agentType,
        position: arg.position,
        argument: arg.argument,
        reasoning: arg.reasoning,
        confidence: arg.confidence,
        suggestedChanges: arg.suggestedChanges ? JSON.stringify(arg.suggestedChanges) : null,
        referencesRules: arg.rulesReferenced ? JSON.stringify(arg.rulesReferenced) : null,
      });
    }
    
    // Generate round summary
    const summary = await this.generateRoundSummary(arguments_);
    
    // Determine if consensus is converging or diverging
    const consensusDirection = this.analyzeConsensusDirection(arguments_);
    
    // Update round as completed
    await db.updateDebateRound(round.id, {
      status: "completed",
      summary,
      completedAt: new Date(),
    });
    
    return {
      roundNumber,
      topic,
      arguments: arguments_,
      summary,
      consensusDirection,
    };
  }
  
  /**
   * Get an argument from a specific agent
   */
  private async getAgentArgument(
    agentType: AgentType,
    topic: string,
    previousArguments?: AgentArgument[]
  ): Promise<AgentArgument> {
    const persona = AGENT_PERSONAS[agentType];
    
    // Build the system prompt with context
    let systemPrompt = persona.systemPrompt;
    if (agentType === "guard") {
      systemPrompt = systemPrompt.replace("{{RULES_CONTEXT}}", this.rulesContext);
    } else if (agentType === "advocate") {
      systemPrompt = systemPrompt.replace("{{USER_CONTEXT}}", this.userContext);
    }
    
    // Build the user message
    let userMessage = `TOPIC FOR DEBATE:\n${topic}\n\n`;
    
    if (previousArguments && previousArguments.length > 0) {
      userMessage += "PREVIOUS ARGUMENTS FROM OTHER COUNCIL MEMBERS:\n";
      for (const arg of previousArguments) {
        const otherPersona = AGENT_PERSONAS[arg.agentType];
        userMessage += `\n${otherPersona.emoji} ${otherPersona.name} (${arg.position}, ${arg.confidence}% confidence):\n`;
        userMessage += `${arg.argument}\n`;
      }
      userMessage += "\nConsider these arguments and provide your perspective.\n";
    }
    
    userMessage += "\nProvide your argument following the format specified.";
    
    try {
      // Use the multi-provider LLM service with the configured provider for this agent
      const providerId = this.llmConfig[agentType];
      const providerInfo = this.getLLMForAgent(agentType);
      
      console.log(`[Council] ${agentType} using ${providerInfo.name} (${providerId})`);
      
      const response = await callLLM({
        providerId,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        maxTokens: 2048
      });
      
      console.log(`[Council] ${agentType} response received in ${response.latencyMs}ms, cost: ${response.cost?.formatted}`);
      
      return this.parseAgentResponse(agentType, response.content);
    } catch (error) {
      console.error(`Error getting argument from ${agentType}:`, error);
      return {
        agentType,
        position: "abstain",
        argument: "Unable to form an opinion at this time.",
        reasoning: "Technical error occurred.",
        confidence: 0,
      };
    }
  }
  
  /**
   * Parse the agent's response into structured format
   */
  private parseAgentResponse(agentType: AgentType, response: string): AgentArgument {
    const lines = response.split("\n");
    
    let position: AgentArgument["position"] = "abstain";
    let confidence = 50;
    let argument = "";
    let reasoning = "";
    let suggestedChanges: string[] = [];
    let rulesReferenced: string[] = [];
    
    let currentSection = "";
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      if (trimmedLine.startsWith("POSITION:")) {
        const posValue = trimmedLine.replace("POSITION:", "").trim().toLowerCase();
        if (["support", "oppose", "modify", "abstain"].includes(posValue)) {
          position = posValue as AgentArgument["position"];
        }
      } else if (trimmedLine.startsWith("CONFIDENCE:")) {
        const confValue = parseInt(trimmedLine.replace("CONFIDENCE:", "").trim());
        if (!isNaN(confValue)) {
          confidence = Math.min(100, Math.max(0, confValue));
        }
      } else if (trimmedLine.startsWith("ARGUMENT:")) {
        currentSection = "argument";
        argument = trimmedLine.replace("ARGUMENT:", "").trim();
      } else if (trimmedLine.startsWith("REASONING:")) {
        currentSection = "reasoning";
        reasoning = trimmedLine.replace("REASONING:", "").trim();
      } else if (trimmedLine.startsWith("SUGGESTED_CHANGES:") || trimmedLine.startsWith("RULES_REFERENCED:") || trimmedLine.startsWith("USER_PREFERENCES_REFERENCED:")) {
        currentSection = "changes";
      } else if (currentSection === "argument" && trimmedLine) {
        argument += " " + trimmedLine;
      } else if (currentSection === "reasoning" && trimmedLine) {
        reasoning += " " + trimmedLine;
      } else if (currentSection === "changes" && trimmedLine.startsWith("-")) {
        suggestedChanges.push(trimmedLine.substring(1).trim());
      }
    }
    
    return {
      agentType,
      position,
      argument: argument || "No specific argument provided.",
      reasoning: reasoning || "No detailed reasoning provided.",
      confidence,
      suggestedChanges: suggestedChanges.length > 0 ? suggestedChanges : undefined,
      rulesReferenced: rulesReferenced.length > 0 ? rulesReferenced : undefined,
    };
  }
  
  /**
   * Generate a summary of the debate round
   */
  private async generateRoundSummary(arguments_: AgentArgument[]): Promise<string> {
    const supportCount = arguments_.filter(a => a.position === "support").length;
    const opposeCount = arguments_.filter(a => a.position === "oppose").length;
    const modifyCount = arguments_.filter(a => a.position === "modify").length;
    
    const avgConfidence = arguments_.reduce((sum, a) => sum + a.confidence, 0) / arguments_.length;
    
    let summary = `Round Summary: ${supportCount} support, ${opposeCount} oppose, ${modifyCount} suggest modifications. `;
    summary += `Average confidence: ${Math.round(avgConfidence)}%. `;
    
    // Add key points
    const keyPoints = arguments_
      .filter(a => a.confidence >= 70)
      .map(a => `${AGENT_PERSONAS[a.agentType].name}: ${a.argument.substring(0, 100)}...`);
    
    if (keyPoints.length > 0) {
      summary += `Key points: ${keyPoints.join(" | ")}`;
    }
    
    return summary;
  }
  
  /**
   * Analyze if consensus is converging or diverging
   */
  private analyzeConsensusDirection(arguments_: AgentArgument[]): "converging" | "diverging" | "stable" {
    const positions = arguments_.map(a => a.position);
    const uniquePositions = new Set(positions);
    
    if (uniquePositions.size === 1) {
      return "converging";
    } else if (uniquePositions.size >= 4) {
      return "diverging";
    }
    return "stable";
  }
  
  /**
   * Conduct the voting phase
   */
  async conductVoting(sessionId: number, topic: string, debateHistory: DebateRoundResult[]): Promise<VoteResult[]> {
    // Update session status
    await db.updateCouncilSession(sessionId, { status: "voting" });
    
    // Get final votes from all agents
    const votePromises = Object.keys(AGENT_PERSONAS).map(async (agentType) => {
      return this.getAgentVote(
        agentType as AgentType,
        topic,
        debateHistory
      );
    });
    
    const votes = await Promise.all(votePromises);
    
    // Save votes to DB
    for (const vote of votes) {
      await db.createCouncilVote({
        sessionId,
        agentType: vote.agentType,
        vote: vote.vote,
        confidence: vote.confidence,
        reasoning: vote.reasoning,
        requiredChanges: vote.requiredChanges ? JSON.stringify(vote.requiredChanges) : null,
      });
    }
    
    return votes;
  }
  
  /**
   * Get a vote from a specific agent
   */
  private async getAgentVote(
    agentType: AgentType,
    topic: string,
    debateHistory: DebateRoundResult[]
  ): Promise<VoteResult> {
    const persona = AGENT_PERSONAS[agentType];
    
    // Build context from debate history
    let debateContext = "DEBATE HISTORY:\n";
    for (const round of debateHistory) {
      debateContext += `\n--- Round ${round.roundNumber} ---\n`;
      debateContext += `Summary: ${round.summary}\n`;
      for (const arg of round.arguments) {
        debateContext += `${AGENT_PERSONAS[arg.agentType].emoji} ${arg.position}: ${arg.argument}\n`;
      }
    }
    
    const systemPrompt = `You are ${persona.name} on the Council of Five. 
Based on the debate, you must now cast your FINAL VOTE.

Your vote options:
- APPROVE: The proposal should proceed as-is
- REJECT: The proposal should not proceed
- APPROVE_WITH_CHANGES: Approve only if specific changes are made
- ABSTAIN: You have no strong opinion

Format your response as:
VOTE: [approve/reject/approve_with_changes/abstain]
CONFIDENCE: [0-100]
REASONING: [Why you voted this way]
REQUIRED_CHANGES: [If approve_with_changes, list the required changes]`;

    const userMessage = `TOPIC: ${topic}\n\n${debateContext}\n\nCast your final vote.`;
    
    try {
      const response = await invokeLLM({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ]
      });
      
      const messageContent = response.choices[0]?.message?.content;
      const content = typeof messageContent === 'string' ? messageContent : '';
      return this.parseVoteResponse(agentType, content);
    } catch (error) {
      console.error(`Error getting vote from ${agentType}:`, error);
      return {
        agentType,
        vote: "abstain",
        confidence: 0,
        reasoning: "Technical error occurred.",
      };
    }
  }
  
  /**
   * Parse the agent's vote response
   */
  private parseVoteResponse(agentType: AgentType, response: string): VoteResult {
    const lines = response.split("\n");
    
    let vote: VoteResult["vote"] = "abstain";
    let confidence = 50;
    let reasoning = "";
    let requiredChanges: string[] = [];
    
    let currentSection = "";
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      if (trimmedLine.startsWith("VOTE:")) {
        const voteValue = trimmedLine.replace("VOTE:", "").trim().toLowerCase().replace(/_/g, "_");
        if (["approve", "reject", "approve_with_changes", "abstain"].includes(voteValue)) {
          vote = voteValue as VoteResult["vote"];
        }
      } else if (trimmedLine.startsWith("CONFIDENCE:")) {
        const confValue = parseInt(trimmedLine.replace("CONFIDENCE:", "").trim());
        if (!isNaN(confValue)) {
          confidence = Math.min(100, Math.max(0, confValue));
        }
      } else if (trimmedLine.startsWith("REASONING:")) {
        currentSection = "reasoning";
        reasoning = trimmedLine.replace("REASONING:", "").trim();
      } else if (trimmedLine.startsWith("REQUIRED_CHANGES:")) {
        currentSection = "changes";
      } else if (currentSection === "reasoning" && trimmedLine && !trimmedLine.startsWith("REQUIRED_CHANGES:")) {
        reasoning += " " + trimmedLine;
      } else if (currentSection === "changes" && trimmedLine.startsWith("-")) {
        requiredChanges.push(trimmedLine.substring(1).trim());
      }
    }
    
    return {
      agentType,
      vote,
      confidence,
      reasoning: reasoning || "No reasoning provided.",
      requiredChanges: requiredChanges.length > 0 ? requiredChanges : undefined,
    };
  }
  
  /**
   * Calculate consensus from votes
   */
  calculateConsensus(votes: VoteResult[], consensusType: "majority" | "supermajority" | "unanimous" | "weighted" = "majority"): CouncilDecision["decision"] {
    const approveVotes = votes.filter(v => v.vote === "approve" || v.vote === "approve_with_changes");
    const rejectVotes = votes.filter(v => v.vote === "reject");
    const activeVotes = votes.filter(v => v.vote !== "abstain");
    
    if (activeVotes.length === 0) {
      return "deadlocked";
    }
    
    if (consensusType === "weighted") {
      // Use vote weights
      let approveWeight = 0;
      let rejectWeight = 0;
      
      for (const vote of votes) {
        const weight = AGENT_PERSONAS[vote.agentType].voteWeight;
        if (vote.vote === "approve" || vote.vote === "approve_with_changes") {
          approveWeight += weight;
        } else if (vote.vote === "reject") {
          rejectWeight += weight;
        }
      }
      
      const totalWeight = Object.values(AGENT_PERSONAS).reduce((sum, p) => sum + p.voteWeight, 0);
      if (approveWeight > totalWeight / 2) {
        return approveVotes.some(v => v.vote === "approve_with_changes") ? "approved_with_changes" : "approved";
      } else if (rejectWeight > totalWeight / 2) {
        return "rejected";
      }
      return "deadlocked";
    }
    
    const threshold = consensusType === "unanimous" ? activeVotes.length :
                      consensusType === "supermajority" ? Math.ceil(activeVotes.length * 0.8) :
                      Math.ceil(activeVotes.length / 2);
    
    if (approveVotes.length >= threshold) {
      return approveVotes.some(v => v.vote === "approve_with_changes") ? "approved_with_changes" : "approved";
    } else if (rejectVotes.length >= threshold) {
      return "rejected";
    }
    
    return "deadlocked";
  }
  
  /**
   * Run a complete council session
   */
  async runFullSession(topic: DebateTopic, maxRounds: number = 2): Promise<CouncilDecision> {
    await this.initialize();
    
    // Start session
    const sessionId = await this.startSession(topic);
    
    // Update status to debating
    await db.updateCouncilSession(sessionId, { status: "debating" });
    
    // Run debate rounds
    const debateRounds: DebateRoundResult[] = [];
    let previousArguments: AgentArgument[] = [];
    
    for (let round = 1; round <= maxRounds; round++) {
      const roundResult = await this.runDebateRound(
        sessionId,
        round,
        round === 1 ? topic.proposal : `Continue debate on: ${topic.proposal}`,
        previousArguments
      );
      
      debateRounds.push(roundResult);
      previousArguments = roundResult.arguments;
      
      // If consensus is converging early, we can stop
      if (roundResult.consensusDirection === "converging" && round > 1) {
        break;
      }
    }
    
    // Conduct voting
    const votes = await this.conductVoting(sessionId, topic.proposal, debateRounds);
    
    // Calculate consensus
    const decision = this.calculateConsensus(votes, "weighted");
    
    // Calculate confidence score
    const confidenceScore = Math.round(
      votes.reduce((sum, v) => sum + v.confidence, 0) / votes.length
    );
    
    // Collect required changes
    const allRequiredChanges = votes
      .filter(v => v.requiredChanges && v.requiredChanges.length > 0)
      .flatMap(v => v.requiredChanges!);
    
    // Generate final recommendation
    const finalRecommendation = this.generateFinalRecommendation(decision, votes, debateRounds);
    
    // Update session as completed
    await db.updateCouncilSession(sessionId, {
      status: decision === "deadlocked" ? "deadlocked" : "completed",
      finalDecision: finalRecommendation,
      confidenceScore,
      totalRounds: debateRounds.length,
      completedAt: new Date(),
    });
    
    return {
      sessionId,
      decision,
      confidenceScore,
      votes,
      finalRecommendation,
      requiredChanges: allRequiredChanges.length > 0 ? Array.from(new Set(allRequiredChanges)) : undefined,
      debateRounds,
    };
  }
  
  /**
   * Generate the final recommendation text
   */
  private generateFinalRecommendation(
    decision: CouncilDecision["decision"],
    votes: VoteResult[],
    debateRounds: DebateRoundResult[]
  ): string {
    const approveCount = votes.filter(v => v.vote === "approve" || v.vote === "approve_with_changes").length;
    const rejectCount = votes.filter(v => v.vote === "reject").length;
    
    let recommendation = `Council Decision: ${decision.toUpperCase()}\n\n`;
    recommendation += `Vote Tally: ${approveCount} approve, ${rejectCount} reject, ${5 - approveCount - rejectCount} abstain\n\n`;
    
    recommendation += "Key Points from Debate:\n";
    for (const round of debateRounds) {
      const highConfidenceArgs = round.arguments.filter(a => a.confidence >= 70);
      for (const arg of highConfidenceArgs) {
        recommendation += `- ${AGENT_PERSONAS[arg.agentType].emoji} ${AGENT_PERSONAS[arg.agentType].name}: ${arg.argument}\n`;
      }
    }
    
    if (decision === "approved_with_changes") {
      recommendation += "\nRequired Changes:\n";
      const changes = votes
        .filter(v => v.requiredChanges)
        .flatMap(v => v.requiredChanges!);
      for (const change of Array.from(new Set(changes))) {
        recommendation += `- ${change}\n`;
      }
    }
    
    return recommendation;
  }
}

/**
 * Quick helper to run a council session
 */
export async function runCouncilReview(
  projectId: number,
  generationId: number,
  proposal: string,
  context: string
): Promise<CouncilDecision> {
  const council = new CouncilOfFive(projectId);
  
  return council.runFullSession({
    proposal,
    context,
    projectId,
    generationId,
  });
}
