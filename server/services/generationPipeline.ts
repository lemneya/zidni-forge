/**
 * GENERATION PIPELINE
 * 
 * The core orchestration engine for Zidni Forge.
 * Combines:
 * - Constitutional Gatekeeper (rule enforcement)
 * - Block Assembler (reusable components)
 * - OpenAI (code generation)
 * - Pre-emptive analysis (risk detection)
 */

import { invokeLLM } from "../_core/llm";
import { ConstitutionalGatekeeper, createGatekeeper, FileChange, ValidationResult, PreEmptiveAnalysis } from "./constitutionalGatekeeper";
import { BlockAssembler, createBlockAssembler, BlockMatch, BlockFile, AssemblyResult } from "./blockAssembler";
import { AppDNAService, createAppDNAService } from "./appDnaService";
import { Project, Generation, SolutionBlock } from "../../drizzle/schema";
import * as db from "../db";

// Types for generation
export interface GenerationRequest {
  projectId: number;
  userId: number;
  prompt: string;
  options?: GenerationOptions;
}

export interface GenerationOptions {
  useBlocks?: boolean;           // Whether to use solution blocks
  strictMode?: boolean;          // Fail on any warning
  maxRetries?: number;           // Max self-correction attempts
  includeTests?: boolean;        // Generate tests
  targetFiles?: string[];        // Specific files to generate/modify
}

export interface GenerationOutput {
  generationId: number;
  status: "completed" | "blocked" | "failed";
  files: FileChange[];
  blocksUsed: number[];
  validation: ValidationResult;
  preEmptiveAnalysis: PreEmptiveAnalysis;
  warnings: string[];
  errors: string[];
  generationTimeMs: number;
}

export interface SolutionOption {
  id: number;
  title: string;
  description: string;
  approach: string;
  filesAffected: number;
  riskLevel: "low" | "medium" | "high";
  estimatedTime: string;
  blocksToUse: number[];
  tradeoffs: string[];
}

/**
 * The Generation Pipeline class
 */
export class GenerationPipeline {
  private gatekeeper: ConstitutionalGatekeeper | null = null;
  private blockAssembler: BlockAssembler | null = null;
  private appDna: AppDNAService | null = null;
  private project: Project | null = null;

  /**
   * Initialize the pipeline for a specific project
   */
  async initialize(projectId: number, userId: number): Promise<void> {
    // Load project
    this.project = await db.getProjectById(projectId, userId) || null;
    if (!this.project) {
      throw new Error("Project not found");
    }

    // Initialize gatekeeper, block assembler, and App DNA
    this.gatekeeper = await createGatekeeper(projectId);
    this.blockAssembler = await createBlockAssembler(userId);
    this.appDna = await createAppDNAService(userId);
  }

  /**
   * MAIN GENERATION METHOD
   * Orchestrates the entire generation process
   */
  async generate(request: GenerationRequest): Promise<GenerationOutput> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const errors: string[] = [];

    // Ensure initialized
    if (!this.gatekeeper || !this.blockAssembler || !this.project) {
      await this.initialize(request.projectId, request.userId);
    }

    // Create generation record
    const generationId = await db.createGeneration({
      projectId: request.projectId,
      userId: request.userId,
      prompt: request.prompt,
      status: "pending"
    });

    try {
      // STEP 1: Pre-emptive analysis
      const preEmptiveAnalysis = await this.gatekeeper!.analyzeRequest(request.prompt);
      
      if (preEmptiveAnalysis.risks.length > 0) {
        warnings.push(...preEmptiveAnalysis.risks.map(r => `Risk: ${r.description}`));
      }

      // STEP 2: Find relevant blocks
      let relevantBlocks: BlockMatch[] = [];
      let assemblyResult: AssemblyResult | null = null;
      
      if (request.options?.useBlocks !== false) {
        relevantBlocks = this.blockAssembler!.findRelevantBlocks(
          request.prompt, 
          this.project!.stack
        );
        
        if (relevantBlocks.length > 0) {
          warnings.push(`Found ${relevantBlocks.length} relevant blocks that could be used`);
        }
      }

      // STEP 3: Build enhanced prompt
      const enhancedPrompt = await this.buildEnhancedPrompt(
        request.prompt,
        preEmptiveAnalysis,
        relevantBlocks
      );

      // Update generation with enhanced prompt
      await db.updateGeneration(generationId, { 
        enhancedPrompt,
        status: "generating"
      });

      // STEP 4: Generate code with OpenAI
      const generatedFiles = await this.callOpenAI(enhancedPrompt, this.project!.stack);

      // STEP 5: Validate against constitutional rules
      await db.updateGeneration(generationId, { status: "validating" });
      
      const validation = await this.gatekeeper!.validate(generatedFiles);

      // STEP 6: Handle validation result
      if (!validation.valid) {
        // Log blocked generation
        await db.updateGeneration(generationId, {
          status: "blocked",
          validationResult: validation as any,
          errorMessage: `Blocked by constitutional rules: ${validation.violations.map(v => v.reason).join("; ")}`,
          completedAt: new Date(),
          generationTimeMs: Date.now() - startTime
        });

        // Log mistake for learning
        for (const violation of validation.violations) {
          await db.logMistake({
            projectId: request.projectId,
            userId: request.userId,
            mistakeType: violation.ruleType,
            attemptedAction: `${violation.action} ${violation.file}`,
            correctAction: `Do not modify ${violation.file}`,
            learnedRule: violation.reason,
            isGlobal: false
          });
        }

        return {
          generationId,
          status: "blocked",
          files: [],
          blocksUsed: [],
          validation,
          preEmptiveAnalysis,
          warnings,
          errors: validation.violations.map(v => `${v.ruleType}: ${v.reason} (${v.file})`),
          generationTimeMs: Date.now() - startTime
        };
      }

      // STEP 7: Merge with blocks if applicable
      const blocksUsed: number[] = [];
      if (relevantBlocks.length > 0 && request.options?.useBlocks !== false) {
        // Use top relevant blocks
        const topBlocks = relevantBlocks.slice(0, 3);
        assemblyResult = await this.blockAssembler!.assembleBlocks(
          topBlocks.map(b => b.block.id)
        );
        blocksUsed.push(...assemblyResult.blocksUsed);
        
        if (assemblyResult.assemblyNotes.length > 0) {
          warnings.push(...assemblyResult.assemblyNotes);
        }
      }

      // STEP 8: Save successful generation
      await db.updateGeneration(generationId, {
        status: "completed",
        output: generatedFiles as any,
        blocksUsed: blocksUsed as any,
        validationResult: validation as any,
        completedAt: new Date(),
        generationTimeMs: Date.now() - startTime
      });

      return {
        generationId,
        status: "completed",
        files: generatedFiles,
        blocksUsed,
        validation,
        preEmptiveAnalysis,
        warnings,
        errors,
        generationTimeMs: Date.now() - startTime
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      
      await db.updateGeneration(generationId, {
        status: "failed",
        errorMessage,
        completedAt: new Date(),
        generationTimeMs: Date.now() - startTime
      });

      return {
        generationId,
        status: "failed",
        files: [],
        blocksUsed: [],
        validation: { valid: false, violations: [], warnings: [], blockedFiles: [], allowedFiles: [] },
        preEmptiveAnalysis: { risks: [], guidance: [], suggestedApproach: "" },
        warnings,
        errors: [errorMessage],
        generationTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * SOLUTION ARCHITECT
   * Generates multiple solution options for the user to choose from
   */
  async generateOptions(request: GenerationRequest): Promise<SolutionOption[]> {
    // Ensure initialized
    if (!this.gatekeeper || !this.blockAssembler || !this.project) {
      await this.initialize(request.projectId, request.userId);
    }

    // Find relevant blocks
    const relevantBlocks = this.blockAssembler!.findRelevantBlocks(
      request.prompt,
      this.project!.stack
    );

    // Build prompt for option generation
    const optionsPrompt = this.buildOptionsPrompt(request.prompt, relevantBlocks);

    // Call OpenAI to generate options
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `You are a Solution Architect for Zidni Forge. 
Your job is to analyze a user's request and propose 2-3 different implementation approaches.
Each approach should have different trade-offs (speed vs completeness, minimal vs comprehensive).

Respond in JSON format with an array of options.`
        },
        {
          role: "user",
          content: optionsPrompt
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "solution_options",
          strict: true,
          schema: {
            type: "object",
            properties: {
              options: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    description: { type: "string" },
                    approach: { type: "string" },
                    filesAffected: { type: "integer" },
                    riskLevel: { type: "string", enum: ["low", "medium", "high"] },
                    estimatedTime: { type: "string" },
                    tradeoffs: { type: "array", items: { type: "string" } }
                  },
                  required: ["title", "description", "approach", "filesAffected", "riskLevel", "estimatedTime", "tradeoffs"],
                  additionalProperties: false
                }
              }
            },
            required: ["options"],
            additionalProperties: false
          }
        }
      }
    });

    // Parse response
    try {
      const content = response.choices[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        return this.getDefaultOptions(request.prompt);
      }

      const parsed = JSON.parse(content);
      return parsed.options.map((opt: any, index: number) => ({
        id: index + 1,
        ...opt,
        blocksToUse: relevantBlocks.slice(0, 2).map(b => b.block.id)
      }));
    } catch {
      return this.getDefaultOptions(request.prompt);
    }
  }

  /**
   * Build enhanced prompt with all context
   */
  private async buildEnhancedPrompt(
    userPrompt: string,
    preEmptiveAnalysis: PreEmptiveAnalysis,
    relevantBlocks: BlockMatch[]
  ): Promise<string> {
    const sections: string[] = [];

    // Add constitutional rules context
    sections.push(this.gatekeeper!.buildPromptContext());

    // Add App DNA context (patterns, conventions, preferences)
    if (this.appDna) {
      const dnaContext = await this.appDna.buildGenerationContext({
        prompt: userPrompt,
        projectStack: this.project!.stack,
        projectName: this.project!.name
      });
      if (dnaContext) {
        sections.push("=== YOUR APP DNA (Personal Coding Style) ===");
        
        // Add patterns
        if (dnaContext.relevantPatterns.length > 0) {
          sections.push("\n## Your Code Patterns:");
          for (const pattern of dnaContext.relevantPatterns) {
            sections.push(`- ${pattern.name} (${pattern.category}): ${pattern.description || 'No description'}`);
            if (pattern.codeTemplate) {
              sections.push("  Template:");
              sections.push("  ```");
              sections.push(pattern.codeTemplate.split('\n').map((l: string) => '  ' + l).join('\n'));
              sections.push("  ```");
            }
          }
        }
        
        // Add conventions
        if (dnaContext.conventions.length > 0) {
          sections.push("\n## Your Coding Conventions:");
          for (const conv of dnaContext.conventions) {
            sections.push(`- ${conv.type} | ${conv.key}: ${conv.value}`);
          }
        }
        
        // Add preferences
        if (Object.keys(dnaContext.preferences).length > 0) {
          sections.push("\n## Your Preferences:");
          for (const [key, value] of Object.entries(dnaContext.preferences)) {
            sections.push(`- ${key}: ${value}`);
          }
        }
        
        sections.push("\nIMPORTANT: Follow the user's App DNA patterns and conventions above.");
        sections.push("=== END APP DNA ===\n");
      }
    }

    // Add block context
    if (relevantBlocks.length > 0) {
      sections.push(this.blockAssembler!.buildPromptContext(this.project!.stack));
    }

    // Add pre-emptive warnings
    if (preEmptiveAnalysis.guidance.length > 0) {
      sections.push("=== PRE-EMPTIVE WARNINGS ===");
      sections.push(...preEmptiveAnalysis.guidance);
      sections.push("=== END WARNINGS ===\n");
    }

    // Add the actual request
    sections.push("=== USER REQUEST ===");
    sections.push(userPrompt);
    sections.push("=== END REQUEST ===\n");

    // Add output format instructions
    sections.push(this.getOutputFormatInstructions());

    return sections.join("\n");
  }

  /**
   * Build prompt for generating options
   */
  private buildOptionsPrompt(userPrompt: string, relevantBlocks: BlockMatch[]): string {
    const sections: string[] = [];

    sections.push(`Stack: ${this.project!.stack}`);
    sections.push(`Project: ${this.project!.name}`);
    sections.push("");

    if (relevantBlocks.length > 0) {
      sections.push("Available pre-built blocks:");
      for (const match of relevantBlocks.slice(0, 5)) {
        sections.push(`  - ${match.block.name}: ${match.block.description || "No description"}`);
      }
      sections.push("");
    }

    sections.push("User Request:");
    sections.push(userPrompt);
    sections.push("");
    sections.push("Generate 2-3 different implementation approaches with varying trade-offs.");

    return sections.join("\n");
  }

  /**
   * Call OpenAI to generate code
   */
  private async callOpenAI(prompt: string, stack: string): Promise<FileChange[]> {
    const systemPrompt = `You are an expert ${stack} developer for Zidni Forge.
Your job is to generate clean, production-ready code based on user requests.

CRITICAL RULES:
1. Follow ALL constitutional rules provided in the prompt
2. Use existing solution blocks when available
3. Generate ONLY the files needed - no extras
4. Use consistent naming conventions
5. Include proper error handling
6. Add helpful comments

OUTPUT FORMAT:
Return a JSON object with a "files" array. Each file should have:
- path: the file path
- action: "create" or "modify"
- content: the full file content

Example:
{
  "files": [
    {
      "path": "lib/screens/home_screen.dart",
      "action": "create",
      "content": "// File content here..."
    }
  ]
}`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "generated_code",
          strict: true,
          schema: {
            type: "object",
            properties: {
              files: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    path: { type: "string" },
                    action: { type: "string", enum: ["create", "modify", "delete"] },
                    content: { type: "string" }
                  },
                  required: ["path", "action", "content"],
                  additionalProperties: false
                }
              }
            },
            required: ["files"],
            additionalProperties: false
          }
        }
      }
    });

    // Parse response
    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error("No response from AI");
    }

    const parsed = JSON.parse(content);
    return parsed.files as FileChange[];
  }

  /**
   * Get output format instructions
   */
  private getOutputFormatInstructions(): string {
    return `=== OUTPUT FORMAT ===
Return your response as a JSON object with a "files" array.
Each file must have: path, action (create/modify/delete), content.

IMPORTANT:
- Only include files that need to change
- Use full file paths relative to project root
- Include complete file content (not snippets)
- Follow the constitutional rules strictly
=== END FORMAT ===`;
  }

  /**
   * Get default options if AI fails
   */
  private getDefaultOptions(prompt: string): SolutionOption[] {
    return [
      {
        id: 1,
        title: "Minimal Implementation",
        description: "Quick implementation with core functionality only",
        approach: "Focus on essential features, minimal file changes",
        filesAffected: 2,
        riskLevel: "low",
        estimatedTime: "30 minutes",
        blocksToUse: [],
        tradeoffs: ["Less features", "Faster delivery", "Easy to extend later"]
      },
      {
        id: 2,
        title: "Standard Implementation",
        description: "Balanced approach with good coverage",
        approach: "Include main features with proper structure",
        filesAffected: 5,
        riskLevel: "medium",
        estimatedTime: "1-2 hours",
        blocksToUse: [],
        tradeoffs: ["Good balance", "More complete", "Standard patterns"]
      }
    ];
  }
}

/**
 * Factory function
 */
export async function createGenerationPipeline(
  projectId: number, 
  userId: number
): Promise<GenerationPipeline> {
  const pipeline = new GenerationPipeline();
  await pipeline.initialize(projectId, userId);
  return pipeline;
}

/**
 * Quick generation helper
 */
export async function generateCode(request: GenerationRequest): Promise<GenerationOutput> {
  const pipeline = await createGenerationPipeline(request.projectId, request.userId);
  return pipeline.generate(request);
}

/**
 * Quick options helper
 */
export async function getSolutionOptions(request: GenerationRequest): Promise<SolutionOption[]> {
  const pipeline = await createGenerationPipeline(request.projectId, request.userId);
  return pipeline.generateOptions(request);
}
