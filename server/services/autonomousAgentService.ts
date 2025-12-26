/**
 * Zidni Agent - Autonomous Web Agent Service
 * 
 * An AI agent that operates under the Council of Five's supervision,
 * has complete knowledge of Zidni Forge, and can build apps autonomously.
 */

import { invokeLLM } from "../_core/llm";

// Agent States
export type AgentState = 
  | 'idle' 
  | 'planning' 
  | 'executing' 
  | 'paused' 
  | 'council_review' 
  | 'review' 
  | 'complete'
  | 'error';

// Agent Actions
export type AgentAction = 
  | 'search_web'
  | 'read_page'
  | 'create_project'
  | 'generate_code'
  | 'execute_code'
  | 'fix_error'
  | 'install_dna'
  | 'create_file'
  | 'modify_file'
  | 'delete_file'
  | 'call_council'
  | 'report_progress'
  | 'complete_task';

// Command types
export type CommandType = 
  | 'build' 
  | 'research' 
  | 'fix' 
  | 'explain' 
  | 'stop' 
  | 'approve' 
  | 'reject'
  | 'status'
  | 'help';

export interface UserCommand {
  type: CommandType;
  target?: string;
  parameters?: Record<string, unknown>;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
}

export interface CouncilDecision {
  approved: boolean;
  votes: { agentId: string; vote: 'approve' | 'reject'; reason: string }[];
  modifications?: string[];
  reason: string;
}

export interface TaskStep {
  id: string;
  action: AgentAction;
  description: string;
  inputs: Record<string, unknown>;
  expectedOutputs: string[];
  requiresCouncil: boolean;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  result?: unknown;
  error?: string;
}

export interface TaskPlan {
  id: string;
  goal: string;
  steps: TaskStep[];
  currentStepIndex: number;
  estimatedTime: number;
  riskLevel: 'low' | 'medium' | 'high';
  requiresCouncil: boolean;
  createdAt: Date;
}

export interface AgentMemory {
  shortTerm: {
    currentTask: string | null;
    recentActions: { action: string; result: string; timestamp: Date }[];
    conversationHistory: { role: 'user' | 'agent' | 'council'; content: string; timestamp: Date }[];
    researchFindings: { query: string; findings: string[]; sources: string[] }[];
  };
  longTerm: {
    userPreferences: Record<string, unknown>;
    successfulPatterns: string[];
    commonErrors: { error: string; fix: string }[];
    projectHistory: { name: string; template: string; outcome: string }[];
  };
}

export interface AgentSession {
  id: string;
  userId: string;
  state: AgentState;
  currentPlan: TaskPlan | null;
  memory: AgentMemory;
  councilSessionId: string | null;
  startedAt: Date;
  lastActivityAt: Date;
  logs: { level: 'info' | 'warn' | 'error'; message: string; timestamp: Date }[];
}

// Zidni Forge Knowledge Base
const ZIDNI_KNOWLEDGE_BASE = {
  overview: `
Zidni Forge is an AI-powered development platform that builds apps faster than anyone in the market.
It features:
- Constitutional Gatekeeper: Enforces project rules (locklist, allowlist, pollution patterns)
- Council of Five: 5 AI agents (Sage, Critic, Builder, Guard, Advocate) that debate code decisions
- App DNA: Learns user preferences and patterns over time
- DNA Bank: 10 pre-built "Perfect 10" templates for common patterns
- Solution Blocks: Reusable code components
- Media Generation: Voice, image, video, music via MiniMax and other providers
- Code Sandbox: Execute Node.js, Python, Browser JS with auto-fix
- Project Templates: 6 production-ready starter apps
- 16 LLM Providers: Including Manus (free), GLM-4, GPT-4o, Claude 3
`,

  features: {
    constitutionalGatekeeper: {
      description: "Enforces project rules before any code is generated",
      ruleTypes: ["locklist", "allowlist", "pollution_patterns", "naming_conventions", "import_restrictions"],
      usage: "All generated code passes through validation before being shown to user"
    },
    councilOfFive: {
      description: "5 AI agents with different perspectives debate code decisions",
      agents: [
        { name: "Sage", role: "Wisdom & Architecture", focus: "Long-term design decisions" },
        { name: "Critic", role: "Quality & Edge Cases", focus: "Finding flaws and improvements" },
        { name: "Builder", role: "Implementation", focus: "Practical code solutions" },
        { name: "Guard", role: "Security & Rules", focus: "Safety and compliance" },
        { name: "Advocate", role: "User Experience", focus: "Usability and accessibility" }
      ],
      votingModes: ["majority", "weighted", "unanimous"]
    },
    appDna: {
      description: "Learns and remembers user preferences",
      categories: ["auth_patterns", "state_management", "ui_preferences", "api_patterns", "testing_preferences"],
      usage: "Automatically applies learned patterns to new generations"
    },
    dnaBank: {
      description: "Pre-built templates for common patterns",
      templates: [
        "Firebase Auth + Identity",
        "Arabic RTL + Localization",
        "Super-app Shell + Navigation",
        "Firestore CRUD + Security",
        "AI Plumbing (voice/STT/OCR)",
        "Chatbot/Conversational UI",
        "Agentic Access Layer",
        "Clean Architecture (CodeWithAndrea)",
        "Code Generation (Mason/Hygen)",
        "Guardrails + CI Gates"
      ]
    },
    mediaGeneration: {
      description: "Generate voice, images, videos, and music",
      providers: ["MiniMax", "ElevenLabs", "Stability AI", "Suno", "Runway", "OpenAI", "Replicate", "Pika"],
      mcpIntegrated: ["MiniMax Voice", "MiniMax Image", "MiniMax Video", "MiniMax Music"]
    },
    sandbox: {
      description: "Execute code with auto-fix capabilities",
      runtimes: ["Node.js", "Python", "Browser JS"],
      features: ["Error detection", "Auto-fix loop", "Live preview", "Device frames"]
    },
    templates: {
      description: "Production-ready starter apps",
      available: [
        "E-commerce Storefront",
        "Admin Dashboard",
        "Chat Application",
        "Blog/CMS",
        "Landing Page",
        "Flutter App Shell"
      ]
    }
  },

  capabilities: [
    "Create projects from templates",
    "Generate code with DNA injection",
    "Enforce constitutional rules",
    "Orchestrate multiple LLM providers",
    "Generate media assets (voice, image, video, music)",
    "Execute and test code in sandbox",
    "Auto-fix errors with multiple strategies",
    "Track usage and costs",
    "Manage API keys securely"
  ],

  bestPractices: [
    "Always validate code through Constitutional Gatekeeper",
    "Use DNA templates for consistent patterns",
    "Request Council approval for major architectural decisions",
    "Track costs and use budget-friendly providers for drafts",
    "Test code in sandbox before finalizing",
    "Use auto-fix for quick error resolution"
  ]
};

// Active sessions storage (in production, use database)
const activeSessions = new Map<string, AgentSession>();

/**
 * Create a new agent session
 */
export function createAgentSession(userId: string): AgentSession {
  const session: AgentSession = {
    id: `agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId,
    state: 'idle',
    currentPlan: null,
    memory: {
      shortTerm: {
        currentTask: null,
        recentActions: [],
        conversationHistory: [],
        researchFindings: []
      },
      longTerm: {
        userPreferences: {},
        successfulPatterns: [],
        commonErrors: [],
        projectHistory: []
      }
    },
    councilSessionId: null,
    startedAt: new Date(),
    lastActivityAt: new Date(),
    logs: []
  };

  activeSessions.set(session.id, session);
  return session;
}

/**
 * Get an existing agent session
 */
export function getAgentSession(sessionId: string): AgentSession | null {
  return activeSessions.get(sessionId) || null;
}

/**
 * Process a user command
 */
export async function processCommand(
  sessionId: string, 
  command: UserCommand
): Promise<{ response: string; state: AgentState; plan?: TaskPlan }> {
  const session = activeSessions.get(sessionId);
  if (!session) {
    throw new Error('Agent session not found');
  }

  // Log the command
  session.memory.shortTerm.conversationHistory.push({
    role: 'user',
    content: `${command.type}: ${command.target || ''} ${JSON.stringify(command.parameters || {})}`,
    timestamp: new Date()
  });

  session.lastActivityAt = new Date();

  switch (command.type) {
    case 'build':
      return handleBuildCommand(session, command);
    case 'research':
      return handleResearchCommand(session, command);
    case 'fix':
      return handleFixCommand(session, command);
    case 'explain':
      return handleExplainCommand(session, command);
    case 'stop':
      return handleStopCommand(session);
    case 'approve':
      return handleApproveCommand(session);
    case 'reject':
      return handleRejectCommand(session, command);
    case 'status':
      return handleStatusCommand(session);
    case 'help':
      return handleHelpCommand(session);
    default:
      return {
        response: `Unknown command: ${command.type}. Type 'help' for available commands.`,
        state: session.state
      };
  }
}

/**
 * Handle build command - create a new project or feature
 */
async function handleBuildCommand(
  session: AgentSession, 
  command: UserCommand
): Promise<{ response: string; state: AgentState; plan?: TaskPlan }> {
  session.state = 'planning';
  session.memory.shortTerm.currentTask = command.target || 'Build application';

  // Generate a task plan using LLM
  const planPrompt = `
You are Zidni Agent, an autonomous AI agent with complete knowledge of Zidni Forge.

USER REQUEST: ${command.target}
PARAMETERS: ${JSON.stringify(command.parameters || {})}

ZIDNI FORGE KNOWLEDGE:
${ZIDNI_KNOWLEDGE_BASE.overview}

AVAILABLE FEATURES:
${JSON.stringify(ZIDNI_KNOWLEDGE_BASE.features, null, 2)}

Create a detailed task plan to fulfill this request. Break it down into specific steps.
For each step, specify:
1. The action type (create_project, generate_code, install_dna, etc.)
2. A clear description
3. Required inputs
4. Expected outputs
5. Whether Council approval is needed

Respond in JSON format:
{
  "goal": "string",
  "steps": [
    {
      "action": "action_type",
      "description": "what this step does",
      "inputs": {},
      "expectedOutputs": ["list of outputs"],
      "requiresCouncil": boolean
    }
  ],
  "estimatedTime": number (in minutes),
  "riskLevel": "low" | "medium" | "high"
}
`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are Zidni Agent, an expert in the Zidni Forge platform.' },
        { role: 'user', content: planPrompt }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'task_plan',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              goal: { type: 'string' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    action: { type: 'string' },
                    description: { type: 'string' },
                    inputs: { type: 'object', additionalProperties: true },
                    expectedOutputs: { type: 'array', items: { type: 'string' } },
                    requiresCouncil: { type: 'boolean' }
                  },
                  required: ['action', 'description', 'inputs', 'expectedOutputs', 'requiresCouncil'],
                  additionalProperties: false
                }
              },
              estimatedTime: { type: 'number' },
              riskLevel: { type: 'string', enum: ['low', 'medium', 'high'] }
            },
            required: ['goal', 'steps', 'estimatedTime', 'riskLevel'],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0].message.content;
const planData = JSON.parse(typeof content === 'string' ? content : '{}');

    const plan: TaskPlan = {
      id: `plan_${Date.now()}`,
      goal: planData.goal,
      steps: planData.steps.map((step: Record<string, unknown>, index: number) => ({
        id: `step_${index + 1}`,
        action: step.action as AgentAction,
        description: step.description as string,
        inputs: step.inputs as Record<string, unknown>,
        expectedOutputs: step.expectedOutputs as string[],
        requiresCouncil: step.requiresCouncil as boolean,
        status: 'pending' as const
      })),
      currentStepIndex: 0,
      estimatedTime: planData.estimatedTime,
      riskLevel: planData.riskLevel,
      requiresCouncil: planData.steps.some((s: Record<string, unknown>) => s.requiresCouncil),
      createdAt: new Date()
    };

    session.currentPlan = plan;

    // Check if we need Council approval for the plan itself
    if (plan.riskLevel === 'high' || plan.requiresCouncil) {
      session.state = 'council_review';
      return {
        response: `I've created a plan to: ${plan.goal}\n\n` +
          `📋 **${plan.steps.length} steps** | ⏱️ ~${plan.estimatedTime} min | ⚠️ Risk: ${plan.riskLevel}\n\n` +
          `This plan requires Council approval. Requesting review...\n\n` +
          `**Steps:**\n${plan.steps.map((s, i) => `${i + 1}. ${s.description}${s.requiresCouncil ? ' 🏛️' : ''}`).join('\n')}`,
        state: session.state,
        plan
      };
    }

    // Start execution
    session.state = 'executing';
    return {
      response: `I've created a plan to: ${plan.goal}\n\n` +
        `📋 **${plan.steps.length} steps** | ⏱️ ~${plan.estimatedTime} min | ⚠️ Risk: ${plan.riskLevel}\n\n` +
        `Starting execution...\n\n` +
        `**Steps:**\n${plan.steps.map((s, i) => `${i + 1}. ${s.description}${s.requiresCouncil ? ' 🏛️' : ''}`).join('\n')}`,
      state: session.state,
      plan
    };
  } catch (error) {
    session.state = 'error';
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      response: `Failed to create plan: ${errorMessage}`,
      state: session.state
    };
  }
}

/**
 * Handle research command - search and synthesize information
 */
async function handleResearchCommand(
  session: AgentSession, 
  command: UserCommand
): Promise<{ response: string; state: AgentState }> {
  session.state = 'executing';
  
  const query = command.target || '';
  
  // Use LLM to synthesize research based on Zidni knowledge
  const researchPrompt = `
You are Zidni Agent researching: "${query}"

Use your knowledge of Zidni Forge to provide relevant information:
${ZIDNI_KNOWLEDGE_BASE.overview}

FEATURES: ${JSON.stringify(ZIDNI_KNOWLEDGE_BASE.features, null, 2)}

Provide a comprehensive answer that:
1. Addresses the query directly
2. References relevant Zidni Forge features
3. Suggests practical next steps
4. Mentions any related capabilities
`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are Zidni Agent, an expert researcher.' },
        { role: 'user', content: researchPrompt }
      ]
    });

    const findingsContent = response.choices[0].message.content;
const findings = typeof findingsContent === 'string' ? findingsContent : 'No findings';

    // Store in memory
    session.memory.shortTerm.researchFindings.push({
      query,
      findings: [findings],
      sources: ['Zidni Forge Knowledge Base']
    });

    session.state = 'idle';
    return {
      response: `📚 **Research Results for:** "${query}"\n\n${findings}`,
      state: session.state
    };
  } catch (error) {
    session.state = 'error';
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      response: `Research failed: ${errorMessage}`,
      state: session.state
    };
  }
}

/**
 * Handle fix command - fix errors in code
 */
async function handleFixCommand(
  session: AgentSession, 
  command: UserCommand
): Promise<{ response: string; state: AgentState }> {
  session.state = 'executing';
  
  const target = command.target || 'current errors';
  
  return {
    response: `🔧 **Auto-Fix Mode**\n\n` +
      `Analyzing: ${target}\n\n` +
      `I'll use the Auto-Fix Loop with these strategies:\n` +
      `1. **Direct Fix** - Apply obvious corrections\n` +
      `2. **Context Fix** - Consider surrounding code\n` +
      `3. **Rewrite** - Generate alternative implementation\n` +
      `4. **Council Review** - Get expert opinions for complex issues\n\n` +
      `Starting analysis...`,
    state: session.state
  };
}

/**
 * Handle explain command - explain Zidni Forge features
 */
async function handleExplainCommand(
  session: AgentSession, 
  command: UserCommand
): Promise<{ response: string; state: AgentState }> {
  const topic = command.target?.toLowerCase() || '';
  
  let explanation = '';
  
  if (topic.includes('council') || topic.includes('five')) {
    explanation = `🏛️ **Council of Five**\n\n` +
      `The Council is a group of 5 AI agents that debate code decisions:\n\n` +
      ZIDNI_KNOWLEDGE_BASE.features.councilOfFive.agents
        .map(a => `• **${a.name}** (${a.role}): ${a.focus}`)
        .join('\n') +
      `\n\nVoting modes: ${ZIDNI_KNOWLEDGE_BASE.features.councilOfFive.votingModes.join(', ')}`;
  } else if (topic.includes('dna') || topic.includes('template')) {
    explanation = `🧬 **DNA Bank**\n\n` +
      `Pre-built templates for common patterns:\n\n` +
      ZIDNI_KNOWLEDGE_BASE.features.dnaBank.templates
        .map((t, i) => `${i + 1}. ${t}`)
        .join('\n');
  } else if (topic.includes('gatekeeper') || topic.includes('rules')) {
    explanation = `🛡️ **Constitutional Gatekeeper**\n\n` +
      `${ZIDNI_KNOWLEDGE_BASE.features.constitutionalGatekeeper.description}\n\n` +
      `Rule types:\n` +
      ZIDNI_KNOWLEDGE_BASE.features.constitutionalGatekeeper.ruleTypes
        .map(r => `• ${r}`)
        .join('\n');
  } else if (topic.includes('media') || topic.includes('generation')) {
    explanation = `🎨 **Media Generation**\n\n` +
      `${ZIDNI_KNOWLEDGE_BASE.features.mediaGeneration.description}\n\n` +
      `Providers: ${ZIDNI_KNOWLEDGE_BASE.features.mediaGeneration.providers.join(', ')}\n\n` +
      `MCP Integrated (no API key needed):\n` +
      ZIDNI_KNOWLEDGE_BASE.features.mediaGeneration.mcpIntegrated
        .map(m => `• ${m}`)
        .join('\n');
  } else if (topic.includes('sandbox') || topic.includes('execute')) {
    explanation = `⚡ **Code Sandbox**\n\n` +
      `${ZIDNI_KNOWLEDGE_BASE.features.sandbox.description}\n\n` +
      `Runtimes: ${ZIDNI_KNOWLEDGE_BASE.features.sandbox.runtimes.join(', ')}\n\n` +
      `Features:\n` +
      ZIDNI_KNOWLEDGE_BASE.features.sandbox.features
        .map(f => `• ${f}`)
        .join('\n');
  } else {
    explanation = `📖 **Zidni Forge Overview**\n\n` +
      ZIDNI_KNOWLEDGE_BASE.overview + '\n\n' +
      `**Capabilities:**\n` +
      ZIDNI_KNOWLEDGE_BASE.capabilities.map(c => `• ${c}`).join('\n') +
      `\n\nAsk me to explain specific features like:\n` +
      `• "explain council" - Council of Five\n` +
      `• "explain dna" - DNA Bank templates\n` +
      `• "explain gatekeeper" - Constitutional rules\n` +
      `• "explain media" - Media generation\n` +
      `• "explain sandbox" - Code execution`;
  }
  
  return {
    response: explanation,
    state: session.state
  };
}

/**
 * Handle stop command - stop current execution
 */
async function handleStopCommand(
  session: AgentSession
): Promise<{ response: string; state: AgentState }> {
  const previousState = session.state;
  session.state = 'idle';
  session.currentPlan = null;
  session.memory.shortTerm.currentTask = null;
  
  return {
    response: `🛑 **Stopped**\n\nPrevious state: ${previousState}\nAll current tasks have been cancelled.`,
    state: session.state
  };
}

/**
 * Handle approve command - approve current Council review
 */
async function handleApproveCommand(
  session: AgentSession
): Promise<{ response: string; state: AgentState; plan?: TaskPlan }> {
  if (session.state !== 'council_review' && session.state !== 'paused') {
    return {
      response: `Nothing to approve. Current state: ${session.state}`,
      state: session.state
    };
  }
  
  session.state = 'executing';
  
  return {
    response: `✅ **Approved**\n\nResuming execution...`,
    state: session.state,
    plan: session.currentPlan || undefined
  };
}

/**
 * Handle reject command - reject current Council review
 */
async function handleRejectCommand(
  session: AgentSession,
  command: UserCommand
): Promise<{ response: string; state: AgentState }> {
  if (session.state !== 'council_review' && session.state !== 'paused') {
    return {
      response: `Nothing to reject. Current state: ${session.state}`,
      state: session.state
    };
  }
  
  const reason = command.parameters?.reason || 'No reason provided';
  session.state = 'idle';
  session.currentPlan = null;
  
  return {
    response: `❌ **Rejected**\n\nReason: ${reason}\n\nPlan cancelled. Ready for new commands.`,
    state: session.state
  };
}

/**
 * Handle status command - get current agent status
 */
async function handleStatusCommand(
  session: AgentSession
): Promise<{ response: string; state: AgentState; plan?: TaskPlan }> {
  const plan = session.currentPlan;
  
  let statusReport = `📊 **Agent Status**\n\n` +
    `**State:** ${session.state}\n` +
    `**Session ID:** ${session.id}\n` +
    `**Started:** ${session.startedAt.toLocaleString()}\n` +
    `**Last Activity:** ${session.lastActivityAt.toLocaleString()}\n\n`;
  
  if (plan) {
    const completedSteps = plan.steps.filter(s => s.status === 'completed').length;
    statusReport += `**Current Task:** ${plan.goal}\n` +
      `**Progress:** ${completedSteps}/${plan.steps.length} steps\n` +
      `**Risk Level:** ${plan.riskLevel}\n\n` +
      `**Steps:**\n` +
      plan.steps.map((s, i) => {
        const icon = s.status === 'completed' ? '✅' : 
                     s.status === 'running' ? '🔄' : 
                     s.status === 'failed' ? '❌' : '⏳';
        return `${icon} ${i + 1}. ${s.description}`;
      }).join('\n');
  } else {
    statusReport += `**Current Task:** None\n\nReady for commands.`;
  }
  
  return {
    response: statusReport,
    state: session.state,
    plan: plan || undefined
  };
}

/**
 * Handle help command - show available commands
 */
async function handleHelpCommand(
  session: AgentSession
): Promise<{ response: string; state: AgentState }> {
  return {
    response: `🤖 **Zidni Agent Commands**\n\n` +
      `**Building:**\n` +
      `• \`build <description>\` - Create a new project or feature\n` +
      `• \`fix <target>\` - Auto-fix errors in code\n\n` +
      `**Research:**\n` +
      `• \`research <topic>\` - Search and synthesize information\n` +
      `• \`explain <feature>\` - Explain Zidni Forge features\n\n` +
      `**Control:**\n` +
      `• \`status\` - Get current agent status\n` +
      `• \`approve\` - Approve pending Council review\n` +
      `• \`reject\` - Reject pending plan\n` +
      `• \`stop\` - Stop current execution\n` +
      `• \`help\` - Show this help message\n\n` +
      `**Examples:**\n` +
      `• "build a Flutter e-commerce app with Firebase"\n` +
      `• "research best practices for state management"\n` +
      `• "explain council of five"\n` +
      `• "fix the authentication errors"`,
    state: session.state
  };
}

/**
 * Execute the next step in the current plan
 */
export async function executeNextStep(
  sessionId: string
): Promise<{ 
  response: string; 
  state: AgentState; 
  stepResult?: { step: TaskStep; success: boolean; output: unknown } 
}> {
  const session = activeSessions.get(sessionId);
  if (!session || !session.currentPlan) {
    return {
      response: 'No active plan to execute',
      state: session?.state || 'idle'
    };
  }

  const plan = session.currentPlan;
  const currentStep = plan.steps[plan.currentStepIndex];

  if (!currentStep) {
    session.state = 'complete';
    return {
      response: `✅ **Task Complete!**\n\nGoal: ${plan.goal}\n\nAll ${plan.steps.length} steps completed successfully.`,
      state: session.state
    };
  }

  // Check if Council approval is needed
  if (currentStep.requiresCouncil && session.state !== 'council_review') {
    session.state = 'council_review';
    return {
      response: `🏛️ **Council Review Required**\n\n` +
        `Step ${plan.currentStepIndex + 1}: ${currentStep.description}\n\n` +
        `This step requires Council approval. Waiting for review...`,
      state: session.state
    };
  }

  // Execute the step
  currentStep.status = 'running';
  session.state = 'executing';

  try {
    // Simulate step execution (in production, this would call actual services)
    const result = await executeStep(currentStep, session);
    
    currentStep.status = 'completed';
    currentStep.result = result;
    plan.currentStepIndex++;

    // Log the action
    session.memory.shortTerm.recentActions.push({
      action: currentStep.action,
      result: JSON.stringify(result).substring(0, 200),
      timestamp: new Date()
    });

    // Check if there are more steps
    if (plan.currentStepIndex >= plan.steps.length) {
      session.state = 'review';
      return {
        response: `✅ Step ${plan.currentStepIndex}: ${currentStep.description}\n\n` +
          `All steps completed! Reviewing results...`,
        state: session.state,
        stepResult: { step: currentStep, success: true, output: result }
      };
    }

    return {
      response: `✅ Step ${plan.currentStepIndex}: ${currentStep.description}\n\n` +
        `Moving to next step...`,
      state: session.state,
      stepResult: { step: currentStep, success: true, output: result }
    };
  } catch (error) {
    currentStep.status = 'failed';
    currentStep.error = error instanceof Error ? error.message : 'Unknown error';
    session.state = 'error';

    return {
      response: `❌ Step ${plan.currentStepIndex + 1} failed: ${currentStep.error}\n\n` +
        `Would you like me to:\n` +
        `• \`fix\` - Try to auto-fix the error\n` +
        `• \`stop\` - Cancel the task`,
      state: session.state,
      stepResult: { step: currentStep, success: false, output: currentStep.error }
    };
  }
}

/**
 * Execute a single step (placeholder for actual implementation)
 */
async function executeStep(step: TaskStep, session: AgentSession): Promise<unknown> {
  // Simulate execution based on action type
  switch (step.action) {
    case 'create_project':
      return { projectId: `proj_${Date.now()}`, name: step.inputs.name || 'New Project' };
    case 'generate_code':
      return { files: ['index.ts', 'app.tsx'], linesGenerated: 150 };
    case 'install_dna':
      return { dnaId: step.inputs.dnaId, applied: true };
    case 'create_file':
      return { path: step.inputs.path, created: true };
    case 'execute_code':
      return { output: 'Execution successful', exitCode: 0 };
    case 'search_web':
      return { results: 5, topResult: 'Relevant documentation found' };
    default:
      return { action: step.action, completed: true };
  }
}

/**
 * Get Zidni Forge knowledge base
 */
export function getKnowledgeBase() {
  return ZIDNI_KNOWLEDGE_BASE;
}

/**
 * List all active sessions for a user
 */
export function listUserSessions(userId: string): AgentSession[] {
  return Array.from(activeSessions.values()).filter(s => s.userId === userId);
}

/**
 * End an agent session
 */
export function endAgentSession(sessionId: string): boolean {
  return activeSessions.delete(sessionId);
}
