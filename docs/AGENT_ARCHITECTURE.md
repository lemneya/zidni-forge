# Zidni Agent - Autonomous Web Agent Architecture

## Overview

The Zidni Agent is an autonomous AI agent that operates under the supervision of the Council of Five and the user. It has complete knowledge of Zidni Forge's architecture and can build applications autonomously by:

1. Understanding user requirements through natural language
2. Breaking down tasks into executable steps
3. Browsing the web for research and resources
4. Generating code using Zidni Forge's tools
5. Seeking Council approval for major decisions
6. Reporting progress and results

## Agent State Machine

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│    ┌──────┐     ┌──────────┐     ┌───────────┐     ┌────────┐  │
│    │ IDLE │────▶│ PLANNING │────▶│ EXECUTING │────▶│ REVIEW │  │
│    └──────┘     └──────────┘     └───────────┘     └────────┘  │
│        ▲                              │                  │      │
│        │                              ▼                  ▼      │
│        │                        ┌──────────┐      ┌──────────┐  │
│        └────────────────────────│ PAUSED   │      │ COMPLETE │  │
│                                 └──────────┘      └──────────┘  │
│                                      │                          │
│                                      ▼                          │
│                                ┌──────────┐                     │
│                                │ COUNCIL  │                     │
│                                │ REVIEW   │                     │
│                                └──────────┘                     │
└─────────────────────────────────────────────────────────────────┘
```

### States

| State | Description | Triggers |
|-------|-------------|----------|
| IDLE | Waiting for commands | User/Council command |
| PLANNING | Analyzing task, creating execution plan | Task received |
| EXECUTING | Running steps, generating code, browsing | Plan approved |
| PAUSED | Waiting for user input or Council decision | Needs approval |
| COUNCIL_REVIEW | Council of Five deliberating on decision | Major decision point |
| REVIEW | Self-reviewing completed work | Execution complete |
| COMPLETE | Task finished, reporting results | Review passed |

## Knowledge Base

The agent has built-in knowledge of:

### Zidni Forge Features
- Constitutional Gatekeeper (rules, validation, violations)
- Council of Five (agents, debate, voting)
- App DNA (preferences, patterns, learning)
- DNA Bank (Perfect 10 templates)
- Solution Blocks (reusable code)
- Media Generation (MiniMax, voice, image, video)
- Code Execution Sandbox (Node.js, Python, Browser)
- Auto-Fix Loop (error detection, fix strategies)
- Project Templates (6 starter apps)
- LLM Providers (16 providers with pricing)

### Capabilities
- Project creation and management
- Code generation with DNA injection
- Rule enforcement and validation
- Multi-provider LLM orchestration
- Media asset generation
- Web research and synthesis
- Error detection and auto-fixing

## Command Protocol

### User Commands
```typescript
interface UserCommand {
  type: 'build' | 'research' | 'fix' | 'explain' | 'stop' | 'approve' | 'reject';
  target?: string;
  parameters?: Record<string, any>;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
}
```

### Council Commands
```typescript
interface CouncilCommand {
  type: 'approve' | 'reject' | 'modify' | 'pause' | 'override';
  sessionId: string;
  reason: string;
  modifications?: string[];
  votes: AgentVote[];
}
```

## Task Decomposition

The agent breaks down complex tasks into atomic steps:

```typescript
interface TaskPlan {
  id: string;
  goal: string;
  steps: TaskStep[];
  dependencies: Map<string, string[]>;
  estimatedTime: number;
  riskLevel: 'low' | 'medium' | 'high';
  requiresCouncil: boolean;
}

interface TaskStep {
  id: string;
  action: AgentAction;
  description: string;
  inputs: any;
  expectedOutputs: string[];
  rollbackAction?: AgentAction;
  councilCheckpoint: boolean;
}
```

## Agent Actions

| Action | Description | Council Required |
|--------|-------------|------------------|
| SEARCH_WEB | Search for information | No |
| READ_PAGE | Extract content from URL | No |
| CREATE_PROJECT | Scaffold new project | Yes |
| GENERATE_CODE | Generate code with LLM | No (unless >100 lines) |
| EXECUTE_CODE | Run code in sandbox | No |
| FIX_ERROR | Apply auto-fix | No |
| INSTALL_DNA | Apply DNA template | Yes |
| CREATE_FILE | Create new file | No |
| MODIFY_FILE | Edit existing file | No (unless critical) |
| DELETE_FILE | Remove file | Yes |
| DEPLOY | Deploy application | Yes |
| CALL_COUNCIL | Request Council review | N/A |

## Memory System

### Short-Term Memory
- Current task context
- Recent actions and results
- Active conversation history
- Temporary research findings

### Long-Term Memory
- User preferences (from App DNA)
- Past project patterns
- Successful solutions
- Common error fixes
- Research cache

## Council Integration

### Approval Triggers
The agent automatically requests Council approval when:
1. Creating a new project
2. Deleting files or projects
3. Making architectural decisions
4. Generating >100 lines of code
5. Installing DNA templates
6. Deploying applications
7. Accessing external APIs
8. User explicitly requests review

### Council Review Process
1. Agent presents decision with context
2. Each Council agent analyzes from their perspective
3. Debate rounds if disagreement
4. Voting with confidence scores
5. Result: Approve, Reject, or Modify
6. Agent proceeds or adjusts based on result

## Web Browsing Capabilities

### Search
- Query formulation from task context
- Multi-source search (web, docs, GitHub)
- Result ranking and filtering
- Snippet extraction

### Page Analysis
- Content extraction (text, code, images)
- Structure understanding (headings, lists, tables)
- Relevance scoring
- Citation tracking

### Interaction
- Form filling for research
- Navigation following
- Screenshot capture for visual context
- Cookie/session management

## Safety Guardrails

1. **Constitutional Gatekeeper** - All generated code validated
2. **Council Oversight** - Major decisions require approval
3. **User Override** - Emergency stop always available
4. **Rollback Capability** - Every action can be undone
5. **Rate Limiting** - Prevent runaway execution
6. **Sandboxed Execution** - Code runs in isolated environment
7. **Audit Trail** - All actions logged with reasoning

## Example Workflow

**User Command:** "Build me a Flutter e-commerce app with Firebase auth and Stripe payments"

1. **PLANNING**
   - Parse requirements: Flutter, e-commerce, Firebase, Stripe
   - Check DNA Bank: Firebase Auth DNA, Stripe DNA available
   - Create task plan with 15 steps
   - Identify Council checkpoints

2. **COUNCIL_REVIEW** (Project Creation)
   - Present plan to Council
   - Sage approves architecture
   - Builder suggests optimizations
   - Guard validates security approach
   - Vote: 5-0 Approve

3. **EXECUTING**
   - Create project from Flutter template
   - Install Firebase Auth DNA
   - Generate product listing screens
   - Implement cart functionality
   - Integrate Stripe payments
   - Run tests in sandbox

4. **COUNCIL_REVIEW** (Pre-deployment)
   - Review generated code
   - Critic identifies edge cases
   - Builder suggests improvements
   - Vote: 4-1 Approve with modifications

5. **EXECUTING** (Modifications)
   - Apply Council suggestions
   - Re-run tests
   - Generate documentation

6. **COMPLETE**
   - Report results to user
   - Provide project files
   - Suggest next steps
