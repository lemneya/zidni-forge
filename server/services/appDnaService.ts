/**
 * App DNA Service
 * 
 * The learning system that remembers user preferences, patterns, and conventions.
 * This is the "80% repetitive structure" engine that makes generation fast.
 */

import * as db from '../db';
import { invokeLLM } from '../_core/llm';

// Types for App DNA
export interface AppDNAProfile {
  userId: number;
  preferences: Record<string, PreferenceValue>;
  patterns: PatternInfo[];
  conventions: ConventionInfo[];
  stats: {
    totalGenerations: number;
    successfulGenerations: number;
    patternsLearned: number;
    conventionsLearned: number;
    lastUpdated: Date | null;
  };
}

export interface PreferenceValue {
  value: string;
  confidence: number;
  learnedFrom: number;
  category: string;
}

export interface PatternInfo {
  id: number;
  name: string;
  description: string | null;
  category: string;
  framework: string | null;
  codeTemplate: string;
  variables: string[];
  usageCount: number;
  successRate: number;
}

export interface ConventionInfo {
  id: number;
  type: string;
  key: string;
  value: string;
  examples: string[];
  confidence: number;
}

export interface LearningInput {
  sourceType: 'generation' | 'modification' | 'import' | 'manual' | 'feedback';
  sourceId?: number;
  content: string;
  category?: string;
  framework?: string;
}

export interface GenerationContext {
  projectStack: string;
  projectName: string;
  prompt: string;
  existingFiles?: string[];
}

export class AppDNAService {
  private userId: number;

  constructor(userId: number) {
    this.userId = userId;
  }

  /**
   * Get the complete App DNA profile for a user
   */
  async getProfile(): Promise<AppDNAProfile> {
    const [preferences, patterns, conventions, stats] = await Promise.all([
      this.getPreferences(),
      this.getPatterns(),
      this.getConventions(),
      this.getStats(),
    ]);

    return {
      userId: this.userId,
      preferences,
      patterns,
      conventions,
      stats,
    };
  }

  /**
   * Get user preferences
   */
  async getPreferences(): Promise<Record<string, PreferenceValue>> {
    const prefs = await db.getAppDnaByUser(this.userId);
    const result: Record<string, PreferenceValue> = {};

    for (const pref of prefs) {
      result[pref.key] = {
        value: pref.value,
        confidence: pref.confidence,
        learnedFrom: pref.learnedFrom,
        category: pref.category,
      };
    }

    return result;
  }

  /**
   * Get user patterns
   */
  async getPatterns(): Promise<PatternInfo[]> {
    const patterns = await db.getAppDnaPatternsByUser(this.userId);
    return patterns.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      framework: p.framework,
      codeTemplate: p.codeTemplate,
      variables: (p.variables as string[]) || [],
      usageCount: p.usageCount,
      successRate: p.successRate,
    }));
  }

  /**
   * Get user conventions
   */
  async getConventions(): Promise<ConventionInfo[]> {
    const conventions = await db.getAppDnaConventionsByUser(this.userId);
    return conventions.map(c => ({
      id: c.id,
      type: c.conventionType,
      key: c.key,
      value: c.value,
      examples: (c.examples as string[]) || [],
      confidence: c.confidence,
    }));
  }

  /**
   * Get learning stats
   */
  async getStats(): Promise<AppDNAProfile['stats']> {
    const history = await db.getAppDnaLearningHistoryByUser(this.userId);
    const patterns = await db.getAppDnaPatternsByUser(this.userId);
    const conventions = await db.getAppDnaConventionsByUser(this.userId);

    const successfulLearnings = history.filter(h => h.wasSuccessful === true);
    const lastLearning = history.length > 0 ? history[0].createdAt : null;

    return {
      totalGenerations: history.filter(h => h.sourceType === 'generation').length,
      successfulGenerations: successfulLearnings.length,
      patternsLearned: patterns.length,
      conventionsLearned: conventions.length,
      lastUpdated: lastLearning,
    };
  }

  /**
   * Set a preference manually
   */
  async setPreference(
    category: 'stack_preference' | 'pattern_preference' | 'decision_preference' | 'naming_preference' | 'structure_preference',
    key: string,
    value: string,
    confidence: number = 100
  ): Promise<void> {
    await db.upsertAppDna({
      userId: this.userId,
      category,
      key,
      value,
      confidence,
      learnedFrom: 1,
    });

    // Log the learning
    await db.createAppDnaLearningHistory({
      userId: this.userId,
      sourceType: 'manual',
      learnedItem: `${category}: ${key} = ${value}`,
      category,
      confidence,
    });
  }

  /**
   * Add a code pattern
   */
  async addPattern(pattern: {
    name: string;
    description?: string;
    category: 'authentication' | 'state_management' | 'api_calls' | 'ui_components' | 'navigation' | 'data_models' | 'error_handling' | 'testing' | 'other';
    framework?: string;
    codeTemplate: string;
    variables?: string[];
  }): Promise<number> {
    const id = await db.createAppDnaPattern({
      userId: this.userId,
      name: pattern.name,
      description: pattern.description || null,
      category: pattern.category,
      framework: pattern.framework || null,
      codeTemplate: pattern.codeTemplate,
      variables: pattern.variables || [],
    });

    // Log the learning
    await db.createAppDnaLearningHistory({
      userId: this.userId,
      sourceType: 'manual',
      learnedItem: `Pattern: ${pattern.name}`,
      category: pattern.category,
      confidence: 100,
    });

    return id;
  }

  /**
   * Add a convention
   */
  async addConvention(convention: {
    type: 'naming' | 'file_structure' | 'imports' | 'comments' | 'formatting' | 'architecture';
    key: string;
    value: string;
    examples?: string[];
  }): Promise<number> {
    const id = await db.createAppDnaConvention({
      userId: this.userId,
      conventionType: convention.type,
      key: convention.key,
      value: convention.value,
      examples: convention.examples || [],
      confidence: 100,
    });

    return id;
  }

  /**
   * Learn from a generation result
   */
  async learnFromGeneration(
    generationId: number,
    generatedCode: string,
    wasSuccessful: boolean
  ): Promise<void> {
    // Analyze the generated code to extract patterns
    const analysis = await this.analyzeCode(generatedCode);

    // Update pattern usage counts
    for (const patternName of analysis.patternsUsed) {
      await db.incrementPatternUsage(this.userId, patternName, wasSuccessful);
    }

    // Log the learning
    await db.createAppDnaLearningHistory({
      userId: this.userId,
      sourceType: 'generation',
      sourceId: generationId,
      learnedItem: `Generated code with patterns: ${analysis.patternsUsed.join(', ')}`,
      category: 'generation',
      confidence: wasSuccessful ? 80 : 40,
      wasApplied: true,
      wasSuccessful,
    });

    // If successful, increase confidence in used preferences
    if (wasSuccessful) {
      for (const pref of analysis.preferencesApplied) {
        await db.increasePreferenceConfidence(this.userId, pref.key, 5);
      }
    }
  }

  /**
   * Learn from user modifications to generated code
   */
  async learnFromModification(
    originalCode: string,
    modifiedCode: string,
    framework?: string
  ): Promise<{ learned: string[]; suggestions: string[] }> {
    const learned: string[] = [];
    const suggestions: string[] = [];

    try {
      // Use LLM to analyze the differences
      const response = await invokeLLM({
        messages: [
          {
            role: 'system',
            content: `You are a code analysis expert. Analyze the differences between original and modified code to identify:
1. Naming convention changes
2. Structural changes
3. Pattern preferences
4. Style preferences

Return a JSON object with:
{
  "namingChanges": [{"from": "...", "to": "...", "pattern": "..."}],
  "structuralChanges": [{"description": "...", "preference": "..."}],
  "patternPreferences": [{"pattern": "...", "reason": "..."}],
  "stylePreferences": [{"key": "...", "value": "..."}]
}`
          },
          {
            role: 'user',
            content: `Original code:\n\`\`\`\n${originalCode}\n\`\`\`\n\nModified code:\n\`\`\`\n${modifiedCode}\n\`\`\``
          }
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'code_analysis',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                namingChanges: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      from: { type: 'string' },
                      to: { type: 'string' },
                      pattern: { type: 'string' }
                    },
                    required: ['from', 'to', 'pattern'],
                    additionalProperties: false
                  }
                },
                structuralChanges: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      description: { type: 'string' },
                      preference: { type: 'string' }
                    },
                    required: ['description', 'preference'],
                    additionalProperties: false
                  }
                },
                patternPreferences: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      pattern: { type: 'string' },
                      reason: { type: 'string' }
                    },
                    required: ['pattern', 'reason'],
                    additionalProperties: false
                  }
                },
                stylePreferences: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      key: { type: 'string' },
                      value: { type: 'string' }
                    },
                    required: ['key', 'value'],
                    additionalProperties: false
                  }
                }
              },
              required: ['namingChanges', 'structuralChanges', 'patternPreferences', 'stylePreferences'],
              additionalProperties: false
            }
          }
        }
      });

      const content = response.choices[0]?.message?.content;
      if (content && typeof content === 'string') {
        const analysis = JSON.parse(content);

        // Learn naming conventions
        for (const change of analysis.namingChanges || []) {
          await this.addConvention({
            type: 'naming',
            key: change.pattern,
            value: change.to,
            examples: [change.from + ' → ' + change.to],
          });
          learned.push(`Naming: ${change.pattern}`);
        }

        // Learn structural preferences
        for (const change of analysis.structuralChanges || []) {
          await this.setPreference(
            'structure_preference',
            change.description,
            change.preference,
            70
          );
          learned.push(`Structure: ${change.description}`);
        }

        // Learn pattern preferences
        for (const pref of analysis.patternPreferences || []) {
          suggestions.push(`Consider adding pattern: ${pref.pattern} - ${pref.reason}`);
        }

        // Learn style preferences
        for (const style of analysis.stylePreferences || []) {
          await this.addConvention({
            type: 'formatting',
            key: style.key,
            value: style.value,
          });
          learned.push(`Style: ${style.key}`);
        }
      }

      // Log the learning
      await db.createAppDnaLearningHistory({
        userId: this.userId,
        sourceType: 'modification',
        learnedItem: `Learned from modification: ${learned.join(', ')}`,
        category: 'modification',
        confidence: 70,
        wasApplied: true,
        wasSuccessful: true,
      });

    } catch (error) {
      console.error('Error learning from modification:', error);
    }

    return { learned, suggestions };
  }

  /**
   * Build generation context with App DNA
   */
  async buildGenerationContext(context: GenerationContext): Promise<{
    enhancedPrompt: string;
    relevantPatterns: PatternInfo[];
    conventions: ConventionInfo[];
    preferences: Record<string, string>;
  }> {
    const profile = await this.getProfile();

    // Find relevant patterns for this generation
    const relevantPatterns = profile.patterns.filter(p => {
      // Match by framework
      if (p.framework && p.framework !== context.projectStack) return false;
      
      // Match by prompt keywords
      const promptLower = context.prompt.toLowerCase();
      const categoryKeywords: Record<string, string[]> = {
        authentication: ['auth', 'login', 'signup', 'register', 'password', 'session'],
        state_management: ['state', 'provider', 'bloc', 'redux', 'store'],
        api_calls: ['api', 'http', 'fetch', 'request', 'endpoint'],
        ui_components: ['button', 'form', 'input', 'card', 'modal', 'dialog'],
        navigation: ['route', 'navigate', 'screen', 'page'],
        data_models: ['model', 'entity', 'schema', 'type'],
        error_handling: ['error', 'exception', 'try', 'catch'],
        testing: ['test', 'spec', 'mock'],
      };

      const keywords = categoryKeywords[p.category] || [];
      return keywords.some(k => promptLower.includes(k));
    });

    // Get relevant conventions
    const relevantConventions = profile.conventions;

    // Build preferences map
    const preferences: Record<string, string> = {};
    for (const [key, pref] of Object.entries(profile.preferences)) {
      if (pref.confidence >= 50) {
        preferences[key] = pref.value;
      }
    }

    // Build enhanced prompt
    let enhancedPrompt = context.prompt;

    if (Object.keys(preferences).length > 0) {
      enhancedPrompt += '\n\n## User Preferences (from App DNA):\n';
      for (const [key, value] of Object.entries(preferences)) {
        enhancedPrompt += `- ${key}: ${value}\n`;
      }
    }

    if (relevantConventions.length > 0) {
      enhancedPrompt += '\n\n## Coding Conventions:\n';
      for (const conv of relevantConventions) {
        enhancedPrompt += `- ${conv.type} (${conv.key}): ${conv.value}\n`;
      }
    }

    if (relevantPatterns.length > 0) {
      enhancedPrompt += '\n\n## Available Patterns (use these when applicable):\n';
      for (const pattern of relevantPatterns.slice(0, 5)) {
        enhancedPrompt += `- ${pattern.name}: ${pattern.description || 'No description'}\n`;
      }
    }

    return {
      enhancedPrompt,
      relevantPatterns,
      conventions: relevantConventions,
      preferences,
    };
  }

  /**
   * Analyze code to extract patterns and preferences
   */
  private async analyzeCode(code: string): Promise<{
    patternsUsed: string[];
    preferencesApplied: Array<{ key: string; value: string }>;
  }> {
    // Simple pattern detection based on code content
    const patternsUsed: string[] = [];
    const preferencesApplied: Array<{ key: string; value: string }> = [];

    // Detect common patterns
    if (code.includes('FirebaseAuth') || code.includes('firebase_auth')) {
      patternsUsed.push('firebase_auth');
      preferencesApplied.push({ key: 'auth_method', value: 'firebase' });
    }
    if (code.includes('Provider') || code.includes('ChangeNotifier')) {
      patternsUsed.push('provider_state');
      preferencesApplied.push({ key: 'state_management', value: 'provider' });
    }
    if (code.includes('BlocProvider') || code.includes('Cubit')) {
      patternsUsed.push('bloc_state');
      preferencesApplied.push({ key: 'state_management', value: 'bloc' });
    }
    if (code.includes('useState') || code.includes('useEffect')) {
      patternsUsed.push('react_hooks');
      preferencesApplied.push({ key: 'react_pattern', value: 'hooks' });
    }
    if (code.includes('class ') && code.includes('extends')) {
      patternsUsed.push('class_based');
    }
    if (code.includes('const ') && code.includes('=>')) {
      patternsUsed.push('functional');
    }

    return { patternsUsed, preferencesApplied };
  }

  /**
   * Get pattern by ID
   */
  async getPatternById(patternId: number): Promise<PatternInfo | null> {
    const pattern = await db.getAppDnaPatternById(patternId);
    if (!pattern) return null;

    return {
      id: pattern.id,
      name: pattern.name,
      description: pattern.description,
      category: pattern.category,
      framework: pattern.framework,
      codeTemplate: pattern.codeTemplate,
      variables: (pattern.variables as string[]) || [],
      usageCount: pattern.usageCount,
      successRate: pattern.successRate,
    };
  }

  /**
   * Delete a pattern
   */
  async deletePattern(patternId: number): Promise<void> {
    await db.deleteAppDnaPattern(patternId);
  }

  /**
   * Delete a convention
   */
  async deleteConvention(conventionId: number): Promise<void> {
    await db.deleteAppDnaConvention(conventionId);
  }

  /**
   * Export App DNA profile as JSON
   */
  async exportProfile(): Promise<string> {
    const profile = await this.getProfile();
    return JSON.stringify(profile, null, 2);
  }

  /**
   * Import App DNA profile from JSON
   */
  async importProfile(jsonData: string): Promise<{ imported: number; errors: string[] }> {
    const errors: string[] = [];
    let imported = 0;

    try {
      const data = JSON.parse(jsonData);

      // Import preferences
      if (data.preferences) {
        for (const [key, pref] of Object.entries(data.preferences)) {
          const p = pref as PreferenceValue;
          try {
            await this.setPreference(
              p.category as any,
              key,
              p.value,
              p.confidence
            );
            imported++;
          } catch (e) {
            errors.push(`Failed to import preference ${key}: ${e}`);
          }
        }
      }

      // Import patterns
      if (data.patterns) {
        for (const pattern of data.patterns) {
          try {
            await this.addPattern({
              name: pattern.name,
              description: pattern.description,
              category: pattern.category,
              framework: pattern.framework,
              codeTemplate: pattern.codeTemplate,
              variables: pattern.variables,
            });
            imported++;
          } catch (e) {
            errors.push(`Failed to import pattern ${pattern.name}: ${e}`);
          }
        }
      }

      // Import conventions
      if (data.conventions) {
        for (const conv of data.conventions) {
          try {
            await this.addConvention({
              type: conv.type,
              key: conv.key,
              value: conv.value,
              examples: conv.examples,
            });
            imported++;
          } catch (e) {
            errors.push(`Failed to import convention ${conv.key}: ${e}`);
          }
        }
      }

    } catch (e) {
      errors.push(`Failed to parse JSON: ${e}`);
    }

    return { imported, errors };
  }
}

// Factory function
export function createAppDNAService(userId: number): AppDNAService {
  return new AppDNAService(userId);
}
