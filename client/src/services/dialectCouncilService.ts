/**
 * Dialect Council Service
 * Adapts Council of Five for Hassania dialect validation and quality control
 */

// ============================================================================
// TYPES
// ============================================================================

export type CouncilMemberId = 'al-hakim' | 'al-naqid' | 'al-bani' | 'al-haris' | 'al-muhami';

export type ValidationDecision = 'authentic' | 'contaminated' | 'uncertain' | 'regional_variant' | 'reject';

export type DebateRound = 1 | 2 | 3;

export interface CouncilMember {
  id: CouncilMemberId;
  name: string;
  nameArabic: string;
  role: string;
  roleArabic: string;
  description: string;
  avatar: string;
  expertise: string[];
  validationFocus: string;
  color: string;
}

export interface CouncilVote {
  memberId: CouncilMemberId;
  decision: ValidationDecision;
  confidence: number;
  reasoning: string;
  reasoningArabic?: string;
  markers: string[];
  concerns: string[];
  timestamp: Date;
}

export interface DebateArgument {
  memberId: CouncilMemberId;
  round: DebateRound;
  position: string;
  evidence: string[];
  counterTo?: CouncilMemberId;
  timestamp: Date;
}

export interface CouncilSession {
  id: string;
  entryId: string;
  entryText: string;
  dialectId: string;
  status: 'pending' | 'debating' | 'voting' | 'complete';
  currentRound: DebateRound;
  arguments: DebateArgument[];
  votes: CouncilVote[];
  finalDecision?: ValidationDecision;
  consensusScore?: number;
  createdAt: Date;
  completedAt?: Date;
}

export interface ValidationResult {
  sessionId: string;
  entryId: string;
  decision: ValidationDecision;
  consensusScore: number;
  isAuthentic: boolean;
  confidence: number;
  memberVotes: CouncilVote[];
  recommendations: string[];
  suggestedCorrections?: string[];
}

export interface SyntheticGenerationRequest {
  originalText: string;
  dialectId: string;
  variationType: 'paraphrase' | 'formality_shift' | 'context_expansion' | 'question_answer';
  count: number;
}

export interface SyntheticGenerationResult {
  id: string;
  originalText: string;
  variations: Array<{
    text: string;
    type: string;
    confidence: number;
    councilApproved: boolean;
  }>;
  generatedBy: CouncilMemberId;
  reviewedBy: CouncilMemberId[];
  timestamp: Date;
}

// ============================================================================
// COUNCIL MEMBERS
// ============================================================================

export const DIALECT_COUNCIL_MEMBERS: CouncilMember[] = [
  {
    id: 'al-hakim',
    name: 'Al-Hakim',
    nameArabic: 'الحكيم',
    role: 'The Sage',
    roleArabic: 'الحكيم',
    description: 'Validates linguistic authenticity and historical accuracy of Hassania text',
    avatar: '🧙‍♂️',
    expertise: ['Historical linguistics', 'Classical Arabic roots', 'Bedouin heritage'],
    validationFocus: 'Authenticity and historical accuracy',
    color: '#8B5CF6', // Purple
  },
  {
    id: 'al-naqid',
    name: 'Al-Naqid',
    nameArabic: 'الناقد',
    role: 'The Critic',
    roleArabic: 'الناقد',
    description: 'Identifies MSA contamination and non-Hassania patterns',
    avatar: '🔍',
    expertise: ['MSA detection', 'Dialect boundaries', 'Code-switching patterns'],
    validationFocus: 'Purity and contamination detection',
    color: '#EF4444', // Red
  },
  {
    id: 'al-bani',
    name: 'Al-Bani',
    nameArabic: 'الباني',
    role: 'The Builder',
    roleArabic: 'الباني',
    description: 'Generates high-quality synthetic variations while preserving dialect markers',
    avatar: '🏗️',
    expertise: ['Synthetic generation', 'Variation creation', 'Style preservation'],
    validationFocus: 'Quality synthetic data generation',
    color: '#10B981', // Green
  },
  {
    id: 'al-haris',
    name: 'Al-Haris',
    nameArabic: 'الحارس',
    role: 'The Guard',
    roleArabic: 'الحارس',
    description: 'Enforces dialect purity rules like Constitutional Gatekeeper for language',
    avatar: '🛡️',
    expertise: ['Rule enforcement', 'Quality gates', 'Standard compliance'],
    validationFocus: 'Dialect purity and rule compliance',
    color: '#F59E0B', // Amber
  },
  {
    id: 'al-muhami',
    name: 'Al-Muhami',
    nameArabic: 'المحامي',
    role: 'The Advocate',
    roleArabic: 'المحامي',
    description: 'Preserves regional variations and accepts valid edge cases',
    avatar: '⚖️',
    expertise: ['Regional variations', 'Edge cases', 'Inclusive validation'],
    validationFocus: 'Regional diversity and edge case acceptance',
    color: '#3B82F6', // Blue
  },
];

// ============================================================================
// HASSANIA VALIDATION RULES
// ============================================================================

export const HASSANIA_VALIDATION_RULES = {
  // MSA contamination markers (should NOT appear in pure Hassania)
  msaContamination: [
    'الذي', 'التي', 'اللذان', 'اللتان', // Relative pronouns
    'إن', 'أن', 'لأن', // Formal conjunctions
    'سوف', 'لن', // Future particles
    'ليس', 'ليست', // Formal negation
  ],
  
  // Required Hassania markers (at least one should appear)
  hassaniaMarkers: {
    interrogatives: ['اشنهو', 'وشنهو', 'كيفاش', 'علاش', 'فين', 'منين', 'شكون'],
    temporals: ['ذرك', 'دابا', 'غدوة', 'البارح', 'توا'],
    verbs: ['نبغي', 'نحب', 'نمشي', 'نجي', 'راني', 'راك'],
    particles: ['لاباس', 'واخا', 'يلاه', 'برك', 'غير'],
    negation: ['ما...ش', 'ماشي', 'والو'],
  },
  
  // Regional variations (all valid)
  regionalVariations: {
    nouakchott: ['ذرك', 'اشنهو'],
    atar: ['توا', 'وشنهو'],
    nema: ['دابا', 'شنو'],
    kiffa: ['ذرك', 'اشنو'],
  },
  
  // Quality thresholds
  thresholds: {
    minConfidence: 0.7,
    minConsensus: 0.6,
    minMarkers: 1,
    maxMsaContamination: 0,
  },
};

// ============================================================================
// DIALECT COUNCIL SERVICE
// ============================================================================

class DialectCouncilService {
  private sessions: Map<string, CouncilSession> = new Map();
  private validationResults: Map<string, ValidationResult> = new Map();
  private syntheticResults: Map<string, SyntheticGenerationResult> = new Map();
  
  // -------------------------------------------------------------------------
  // SESSION MANAGEMENT
  // -------------------------------------------------------------------------
  
  createSession(entryId: string, entryText: string, dialectId: string = 'hassania'): CouncilSession {
    const session: CouncilSession = {
      id: `council_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      entryId,
      entryText,
      dialectId,
      status: 'pending',
      currentRound: 1,
      arguments: [],
      votes: [],
      createdAt: new Date(),
    };
    
    this.sessions.set(session.id, session);
    return session;
  }
  
  getSession(sessionId: string): CouncilSession | undefined {
    return this.sessions.get(sessionId);
  }
  
  getSessionsByEntry(entryId: string): CouncilSession[] {
    return Array.from(this.sessions.values())
      .filter(s => s.entryId === entryId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  
  // -------------------------------------------------------------------------
  // VALIDATION
  // -------------------------------------------------------------------------
  
  async validateEntry(entryId: string, entryText: string): Promise<ValidationResult> {
    const session = this.createSession(entryId, entryText);
    session.status = 'debating';
    
    // Run debate rounds
    for (let round = 1; round <= 3; round++) {
      session.currentRound = round as DebateRound;
      await this.runDebateRound(session);
    }
    
    // Collect votes
    session.status = 'voting';
    const votes = await this.collectVotes(session);
    session.votes = votes;
    
    // Calculate consensus
    const result = this.calculateConsensus(session);
    session.finalDecision = result.decision;
    session.consensusScore = result.consensusScore;
    session.status = 'complete';
    session.completedAt = new Date();
    
    this.validationResults.set(entryId, result);
    return result;
  }
  
  private async runDebateRound(session: CouncilSession): Promise<void> {
    const round = session.currentRound;
    
    for (const member of DIALECT_COUNCIL_MEMBERS) {
      const argument = this.generateArgument(member, session, round);
      session.arguments.push(argument);
    }
  }
  
  private generateArgument(
    member: CouncilMember,
    session: CouncilSession,
    round: DebateRound
  ): DebateArgument {
    const text = session.entryText;
    let position = '';
    const evidence: string[] = [];
    
    switch (member.id) {
      case 'al-hakim':
        // Check for authentic Hassania patterns
        const hasAuthenticMarkers = this.checkAuthenticMarkers(text);
        position = hasAuthenticMarkers
          ? `This text shows authentic Hassania patterns from the Bedouin tradition.`
          : `I see limited evidence of traditional Hassania markers.`;
        if (hasAuthenticMarkers) evidence.push('Contains traditional vocabulary');
        break;
        
      case 'al-naqid':
        // Check for MSA contamination
        const contamination = this.detectMsaContamination(text);
        position = contamination.length > 0
          ? `I detect MSA contamination: ${contamination.join(', ')}`
          : `No MSA contamination detected. Text appears pure.`;
        evidence.push(...contamination.map(c => `MSA marker: ${c}`));
        break;
        
      case 'al-bani':
        // Assess generation potential
        position = `This text ${this.checkAuthenticMarkers(text) ? 'can' : 'may not'} serve as a good base for synthetic variations.`;
        evidence.push('Variation potential assessed');
        break;
        
      case 'al-haris':
        // Check rule compliance
        const violations = this.checkRuleCompliance(text);
        position = violations.length === 0
          ? `Text passes all dialect purity rules.`
          : `Rule violations detected: ${violations.length} issues.`;
        evidence.push(...violations);
        break;
        
      case 'al-muhami':
        // Check for valid regional variations
        const regional = this.detectRegionalVariation(text);
        position = regional
          ? `This appears to be a valid ${regional} regional variation.`
          : `Text follows standard Hassania patterns.`;
        if (regional) evidence.push(`Regional: ${regional}`);
        break;
    }
    
    return {
      memberId: member.id,
      round,
      position,
      evidence,
      timestamp: new Date(),
    };
  }
  
  private async collectVotes(session: CouncilSession): Promise<CouncilVote[]> {
    const votes: CouncilVote[] = [];
    const text = session.entryText;
    
    for (const member of DIALECT_COUNCIL_MEMBERS) {
      const vote = this.generateVote(member, text);
      votes.push(vote);
    }
    
    return votes;
  }
  
  private generateVote(member: CouncilMember, text: string): CouncilVote {
    const hasMarkers = this.checkAuthenticMarkers(text);
    const contamination = this.detectMsaContamination(text);
    const violations = this.checkRuleCompliance(text);
    const regional = this.detectRegionalVariation(text);
    
    let decision: ValidationDecision;
    let confidence: number;
    let reasoning: string;
    const markers: string[] = [];
    const concerns: string[] = [];
    
    switch (member.id) {
      case 'al-hakim':
        decision = hasMarkers ? 'authentic' : 'uncertain';
        confidence = hasMarkers ? 0.85 : 0.5;
        reasoning = hasMarkers
          ? 'Text demonstrates authentic Hassania linguistic patterns'
          : 'Limited evidence of traditional Hassania markers';
        if (hasMarkers) markers.push('authentic_patterns');
        break;
        
      case 'al-naqid':
        decision = contamination.length > 0 ? 'contaminated' : 'authentic';
        confidence = contamination.length > 0 ? 0.9 : 0.8;
        reasoning = contamination.length > 0
          ? `MSA contamination detected: ${contamination.join(', ')}`
          : 'No MSA contamination found';
        concerns.push(...contamination);
        break;
        
      case 'al-bani':
        decision = hasMarkers && contamination.length === 0 ? 'authentic' : 'uncertain';
        confidence = 0.75;
        reasoning = 'Assessed for synthetic generation potential';
        break;
        
      case 'al-haris':
        decision = violations.length === 0 ? 'authentic' : 'reject';
        confidence = violations.length === 0 ? 0.9 : 0.85;
        reasoning = violations.length === 0
          ? 'Passes all dialect purity rules'
          : `Rule violations: ${violations.join(', ')}`;
        concerns.push(...violations);
        break;
        
      case 'al-muhami':
        decision = regional ? 'regional_variant' : (hasMarkers ? 'authentic' : 'uncertain');
        confidence = 0.8;
        reasoning = regional
          ? `Valid ${regional} regional variation`
          : 'Standard Hassania patterns';
        if (regional) markers.push(`regional_${regional}`);
        break;
        
      default:
        decision = 'uncertain';
        confidence = 0.5;
        reasoning = 'Unable to determine';
    }
    
    return {
      memberId: member.id,
      decision,
      confidence,
      reasoning,
      markers,
      concerns,
      timestamp: new Date(),
    };
  }
  
  private calculateConsensus(session: CouncilSession): ValidationResult {
    const votes = session.votes;
    const decisionCounts = new Map<ValidationDecision, number>();
    let totalConfidence = 0;
    
    votes.forEach(vote => {
      const count = decisionCounts.get(vote.decision) || 0;
      decisionCounts.set(vote.decision, count + 1);
      totalConfidence += vote.confidence;
    });
    
    // Find majority decision
    let maxCount = 0;
    let majorityDecision: ValidationDecision = 'uncertain';
    
    decisionCounts.forEach((count, decision) => {
      if (count > maxCount) {
        maxCount = count;
        majorityDecision = decision;
      }
    });
    
    const consensusScore = maxCount / votes.length;
    const avgConfidence = totalConfidence / votes.length;
    
    // Generate recommendations
    const recommendations: string[] = [];
    const suggestedCorrections: string[] = [];
    const decision = majorityDecision as ValidationDecision;
    
    if (decision === 'contaminated') {
      recommendations.push('Review and remove MSA elements');
      const criticVote = votes.find(v => v.memberId === 'al-naqid');
      if (criticVote?.concerns.length) {
        suggestedCorrections.push(...criticVote.concerns.map(c => `Remove: ${c}`));
      }
    }
    
    if (decision === 'uncertain') {
      recommendations.push('Add more Hassania markers for clarity');
      recommendations.push('Consider native speaker review');
    }
    
    if (decision === 'regional_variant') {
      recommendations.push('Tag with regional variation metadata');
    }
    
    return {
      sessionId: session.id,
      entryId: session.entryId,
      decision,
      consensusScore,
      isAuthentic: decision === 'authentic' || decision === 'regional_variant',
      confidence: avgConfidence,
      memberVotes: votes,
      recommendations,
      suggestedCorrections: suggestedCorrections.length > 0 ? suggestedCorrections : undefined,
    };
  }
  
  // -------------------------------------------------------------------------
  // HELPER METHODS
  // -------------------------------------------------------------------------
  
  private checkAuthenticMarkers(text: string): boolean {
    const allMarkers = [
      ...HASSANIA_VALIDATION_RULES.hassaniaMarkers.interrogatives,
      ...HASSANIA_VALIDATION_RULES.hassaniaMarkers.temporals,
      ...HASSANIA_VALIDATION_RULES.hassaniaMarkers.verbs,
      ...HASSANIA_VALIDATION_RULES.hassaniaMarkers.particles,
      ...HASSANIA_VALIDATION_RULES.hassaniaMarkers.negation,
    ];
    
    return allMarkers.some(marker => text.includes(marker));
  }
  
  private detectMsaContamination(text: string): string[] {
    return HASSANIA_VALIDATION_RULES.msaContamination.filter(marker => text.includes(marker));
  }
  
  private checkRuleCompliance(text: string): string[] {
    const violations: string[] = [];
    const contamination = this.detectMsaContamination(text);
    
    if (contamination.length > HASSANIA_VALIDATION_RULES.thresholds.maxMsaContamination) {
      violations.push(`MSA contamination: ${contamination.length} markers`);
    }
    
    return violations;
  }
  
  private detectRegionalVariation(text: string): string | null {
    for (const [region, markers] of Object.entries(HASSANIA_VALIDATION_RULES.regionalVariations)) {
      if (markers.some(marker => text.includes(marker))) {
        return region;
      }
    }
    return null;
  }
  
  // -------------------------------------------------------------------------
  // SYNTHETIC GENERATION
  // -------------------------------------------------------------------------
  
  async generateSynthetic(request: SyntheticGenerationRequest): Promise<SyntheticGenerationResult> {
    const result: SyntheticGenerationResult = {
      id: `synth_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      originalText: request.originalText,
      variations: [],
      generatedBy: 'al-bani',
      reviewedBy: [],
      timestamp: new Date(),
    };
    
    // Generate variations
    for (let i = 0; i < request.count; i++) {
      const variation = this.createVariation(request.originalText, request.variationType);
      
      // Council review of synthetic data
      const validationResult = await this.validateEntry(`synth_${i}`, variation.text);
      variation.councilApproved = validationResult.isAuthentic;
      
      result.variations.push(variation);
      result.reviewedBy.push('al-naqid', 'al-haris');
    }
    
    this.syntheticResults.set(result.id, result);
    return result;
  }
  
  private createVariation(
    text: string,
    type: SyntheticGenerationRequest['variationType']
  ): { text: string; type: string; confidence: number; councilApproved: boolean } {
    // Simulate variation generation
    let variedText = text;
    let confidence = 0.8;
    
    switch (type) {
      case 'paraphrase':
        // Simple word substitution simulation
        variedText = text.replace('اشنهو', 'وشنهو').replace('ذرك', 'توا');
        confidence = 0.85;
        break;
        
      case 'formality_shift':
        // Add/remove formal markers
        variedText = text + ' لاباس';
        confidence = 0.75;
        break;
        
      case 'context_expansion':
        // Add context
        variedText = 'والله ' + text;
        confidence = 0.7;
        break;
        
      case 'question_answer':
        // Generate Q&A pair
        variedText = text.endsWith('؟') ? text : text + '؟';
        confidence = 0.8;
        break;
    }
    
    return {
      text: variedText,
      type,
      confidence,
      councilApproved: false, // Will be set after review
    };
  }
  
  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------
  
  getStats(): {
    totalSessions: number;
    authenticCount: number;
    contaminatedCount: number;
    uncertainCount: number;
    averageConsensus: number;
    memberStats: Record<CouncilMemberId, { votes: number; avgConfidence: number }>;
  } {
    const sessions = Array.from(this.sessions.values()).filter(s => s.status === 'complete');
    
    let authenticCount = 0;
    let contaminatedCount = 0;
    let uncertainCount = 0;
    let totalConsensus = 0;
    
    const memberStats: Record<CouncilMemberId, { votes: number; totalConfidence: number }> = {
      'al-hakim': { votes: 0, totalConfidence: 0 },
      'al-naqid': { votes: 0, totalConfidence: 0 },
      'al-bani': { votes: 0, totalConfidence: 0 },
      'al-haris': { votes: 0, totalConfidence: 0 },
      'al-muhami': { votes: 0, totalConfidence: 0 },
    };
    
    sessions.forEach(session => {
      if (session.finalDecision === 'authentic' || session.finalDecision === 'regional_variant') {
        authenticCount++;
      } else if (session.finalDecision === 'contaminated') {
        contaminatedCount++;
      } else {
        uncertainCount++;
      }
      
      totalConsensus += session.consensusScore || 0;
      
      session.votes.forEach(vote => {
        memberStats[vote.memberId].votes++;
        memberStats[vote.memberId].totalConfidence += vote.confidence;
      });
    });
    
    const memberStatsResult: Record<CouncilMemberId, { votes: number; avgConfidence: number }> = {} as any;
    for (const [id, stats] of Object.entries(memberStats)) {
      memberStatsResult[id as CouncilMemberId] = {
        votes: stats.votes,
        avgConfidence: stats.votes > 0 ? stats.totalConfidence / stats.votes : 0,
      };
    }
    
    return {
      totalSessions: sessions.length,
      authenticCount,
      contaminatedCount,
      uncertainCount,
      averageConsensus: sessions.length > 0 ? totalConsensus / sessions.length : 0,
      memberStats: memberStatsResult,
    };
  }
}

// Export singleton instance
export const dialectCouncilService = new DialectCouncilService();

// Export types
export type { DialectCouncilService };
