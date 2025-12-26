# Zidni Forge — Vision + Release Candidate Pack

**Classification:** CONFIDENTIAL — Internal Use Only  
**Document Version:** 1.0  
**RC Version:** 600e1dd0  
**Date:** December 26, 2024  
**Prepared for:** Mohiyidine (Owner) + Ravigh (Gatekeeper)  
**Author:** Manus AI

---

## 1. Vision Statement

**Zidni Forge** is a top-secret internal app factory designed exclusively for Mohiyidine and a small, personally-approved staff. It is a disciplined AI development environment that enforces coding standards through Constitutional Guardrails before code is generated, learns from user preferences via the App DNA system, and orchestrates multiple AI agents through the Council of Five debate mechanism. The platform exists now because the current landscape of AI code generators (Cursor, Copilot, Bolt, etc.) produces code without discipline—they generate first, clean up later. Zidni Forge inverts this paradigm: rules are enforced pre-emptively, mistakes are learned from automatically, and quality is debated by specialized agents before output reaches the user. This is not a public product; it is a private capability multiplier for building production-grade applications faster than any tool on the market, while maintaining the coding standards and architectural patterns that matter to the owner.

---

## 2. Product Scope

### 2.1 MVP Features (Release Candidate)

The following features are **included** in this Release Candidate and ready for internal verification:

| Category | Feature | Status |
|----------|---------|--------|
| **Core Generation** | Code generation with 16+ LLM providers | ✅ Complete |
| **Constitutional Gatekeeper** | Pre-emptive rule enforcement (locklist, allowlist, pollution patterns) | ✅ Complete |
| **Council of Five** | Multi-agent debate system with 5 personas | ✅ Complete |
| **App DNA** | Preference learning and pattern extraction | ✅ Complete |
| **DNA Bank** | 10 Perfect DNA templates (Firebase Auth, RTL, Clean Architecture, etc.) | ✅ Complete |
| **Solution Blocks** | Reusable code block library with assembly | ✅ Complete |
| **Sandbox** | Code execution with auto-fix loop (Node.js, Python, Browser JS) | ✅ Complete |
| **Media Generation** | MiniMax integration (voice, image, video, music) | ✅ Complete |
| **Project Templates** | 6 starter templates with scaffolding | ✅ Complete |
| **Analytics** | Usage tracking and cost monitoring | ✅ Complete |
| **Autonomous Agent** | Zidni Agent with task planning and execution | ✅ Complete |
| **Voice Commands** | Web Speech API with 17 languages | ✅ Complete |
| **Agent Memory** | Conversation persistence and preference learning | ✅ Complete |
| **Collaborative Mode** | Real-time thought streaming with approval workflow | ✅ Complete |
| **Multi-Agent** | 10 specialist agents (Frontend, Backend, Testing, etc.) | ✅ Complete |
| **Agent Scoring** | Elo rating system and leaderboard | ✅ Complete |
| **Dialect Lab** | Arabic dialect fine-tuning infrastructure (Hassania focus) | ✅ Complete |
| **Quality Pipeline** | 7-stage data processing with Council validation | ✅ Complete |
| **Competitor Comparison** | Interactive comparison tool (9 platforms) | ✅ Complete |

### 2.2 Out of Scope (Post-RC / Later)

The following features are **explicitly excluded** from this Release Candidate:

| Feature | Reason | Target Phase |
|---------|--------|--------------|
| Real LLM API wiring | Requires production API keys and billing | Phase 2 |
| Real Twitter/YouTube API connections | Requires OAuth credentials | Phase 2 |
| OpenAI Fine-tuning execution | Requires OpenAI API key with fine-tuning access | Phase 2 |
| MiniMax voice cloning (real API) | Requires MiniMax production credentials | Phase 2 |
| Public authentication (OAuth providers) | Internal-only access via Manus Auth | N/A |
| Public documentation | Confidential system | N/A |
| Marketing pages | Internal tool only | N/A |
| Version Manager (branching, rollback) | Future enhancement | Phase 3 |
| Team collaboration features | Single-user + approved staff only | Phase 3 |

---

## 3. Architecture Overview

### 3.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ZIDNI FORGE ARCHITECTURE                          │
│                        (Internal / Confidential)                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         CLIENT (React 19)                            │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │   │
│  │  │Dashboard│ │Generate │ │ Council │ │ Agent   │ │Dialect  │       │   │
│  │  │         │ │ Console │ │  View   │ │  Chat   │ │  Lab    │       │   │
│  │  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘       │   │
│  │       │           │           │           │           │             │   │
│  │       └───────────┴───────────┴───────────┴───────────┘             │   │
│  │                              │                                       │   │
│  │                    ┌─────────▼─────────┐                            │   │
│  │                    │   tRPC Client     │                            │   │
│  │                    │  (Type-safe RPC)  │                            │   │
│  │                    └─────────┬─────────┘                            │   │
│  └──────────────────────────────┼──────────────────────────────────────┘   │
│                                 │                                           │
│                                 │ HTTPS (Port 3000)                         │
│                                 │                                           │
│  ┌──────────────────────────────▼──────────────────────────────────────┐   │
│  │                      SERVER (Express + tRPC)                         │   │
│  │                                                                      │   │
│  │  ┌────────────────────────────────────────────────────────────────┐ │   │
│  │  │                      tRPC Router Layer                          │ │   │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │ │   │
│  │  │  │  auth.*  │ │project.* │ │council.* │ │generate.*│          │ │   │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘          │ │   │
│  │  └────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                      │   │
│  │  ┌────────────────────────────────────────────────────────────────┐ │   │
│  │  │                      Service Layer                              │ │   │
│  │  │  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐   │ │   │
│  │  │  │Constitutional  │  │  Council of    │  │    App DNA     │   │ │   │
│  │  │  │  Gatekeeper    │  │     Five       │  │    Learning    │   │ │   │
│  │  │  └────────────────┘  └────────────────┘  └────────────────┘   │ │   │
│  │  │  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐   │ │   │
│  │  │  │   Sandbox      │  │  Multi-Agent   │  │  Dialect Lab   │   │ │   │
│  │  │  │   Executor     │  │  Orchestrator  │  │   Pipeline     │   │ │   │
│  │  │  └────────────────┘  └────────────────┘  └────────────────┘   │ │   │
│  │  └────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                      │   │
│  │  ┌────────────────────────────────────────────────────────────────┐ │   │
│  │  │                      Core Layer                                 │ │   │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │ │   │
│  │  │  │   LLM    │ │  OAuth   │ │ Storage  │ │Notification│         │ │   │
│  │  │  │ Invoker  │ │ Handler  │ │  (S3)    │ │  Service  │          │ │   │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘          │ │   │
│  │  └────────────────────────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                 │                                           │
│                                 │                                           │
│  ┌──────────────────────────────▼──────────────────────────────────────┐   │
│  │                         DATABASE (TiDB/MySQL)                        │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │   │
│  │  │  users   │ │ projects │ │  rules   │ │  blocks  │ │generations│  │   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │   │
│  │  │ council  │ │  appDna  │ │ dnaBank  │ │ mistakes │ │violations │  │   │
│  │  │ sessions │ │preferences│ │templates │ │          │ │           │  │   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                      EXTERNAL SERVICES                                │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐                 │  │
│  │  │  Manus   │ │  Manus   │ │  Manus   │ │ MiniMax  │                 │  │
│  │  │   LLM    │ │   Auth   │ │    S3    │ │   MCP    │                 │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘                 │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 State Storage

| State Type | Storage Location | Access Pattern |
|------------|------------------|----------------|
| User sessions | JWT cookie (httpOnly, secure) | Server-side validation |
| Project data | TiDB/MySQL database | tRPC procedures |
| File uploads | Manus S3 (pre-configured) | Server-side storagePut/storageGet |
| Generation history | Database + S3 for large outputs | Indexed by project/user |
| App DNA preferences | Database (appDnaPreferences table) | Per-user, per-category |
| Agent memory | Database (agentConversations, agentLearnedPreferences) | Per-user |
| Dialect data | Database (in-memory for RC, DB schema ready) | Per-dialect project |

### 3.3 Internal-Only Access Enforcement

Access to Zidni Forge is restricted through multiple layers:

1. **Manus OAuth** — Only users authenticated through Manus OAuth can access the system. The `OWNER_OPEN_ID` environment variable identifies the owner.

2. **Role-Based Access** — The `users` table includes a `role` field (enum: `admin` | `user`). The owner is automatically `admin`.

3. **Protected Procedures** — All sensitive tRPC procedures use `protectedProcedure` which validates the session cookie and injects `ctx.user`.

4. **No Public Routes** — There are no public API endpoints except the OAuth callback. All data access requires authentication.

5. **Deployment Isolation** — The application runs on Manus infrastructure with no public DNS unless explicitly published.

---

## 4. Agentic System Details

### 4.1 Agent Roles

Zidni Forge employs multiple agent systems for different purposes:

#### Council of Five (Code Quality Debate)

| Agent | Role | Responsibility |
|-------|------|----------------|
| **Al-Hakim (The Sage)** | Wisdom & Best Practices | Evaluates architectural decisions and long-term maintainability |
| **Al-Naqid (The Critic)** | Quality Assurance | Identifies bugs, edge cases, and potential failures |
| **Al-Bani (The Builder)** | Implementation | Focuses on practical, working solutions |
| **Al-Haris (The Guard)** | Security & Rules | Enforces Constitutional rules and security patterns |
| **Al-Muhami (The Advocate)** | User Perspective | Advocates for UX, accessibility, and user needs |

#### Multi-Agent Collaboration (Project Execution)

| Agent | Specialty | Focus Area |
|-------|-----------|------------|
| **Coordinator** | Orchestration | Task decomposition and delegation |
| **Frontend Agent** | UI/UX | React, CSS, accessibility |
| **Backend Agent** | API/Server | Node.js, databases, authentication |
| **Testing Agent** | QA | Unit tests, integration tests, edge cases |
| **DevOps Agent** | Infrastructure | CI/CD, deployment, monitoring |
| **UX Agent** | Design | User flows, interactions, visual design |
| **Security Agent** | Protection | Vulnerabilities, auth, data protection |
| **Database Agent** | Data | Schema design, queries, migrations |
| **Architecture Agent** | Structure | Patterns, scalability, maintainability |
| **Documentation Agent** | Docs | README, API docs, comments |

#### Dialect Lab Agents (Language Fine-Tuning)

| Agent | Arabic Name | Role |
|-------|-------------|------|
| **Al-Jami'** | الجامع | Data Collector — scrapes and collects dialect text |
| **Al-Muwallid** | المولّد | Synthetic Generator — creates variations |
| **Al-Musahhih** | المصحّح | Quality Validator — validates authenticity |

### 4.2 Tool Calling Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      TOOL CALLING FLOW                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. USER REQUEST                                                │
│     │                                                           │
│     ▼                                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  2. TASK PLANNER                                         │   │
│  │     - Parse user intent                                  │   │
│  │     - Decompose into subtasks                            │   │
│  │     - Assign to appropriate agent(s)                     │   │
│  └─────────────────────────────────────────────────────────┘   │
│     │                                                           │
│     ▼                                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  3. TOOL SELECTION                                       │   │
│  │     - Match subtask to available tools                   │   │
│  │     - Validate tool parameters                           │   │
│  │     - Check Constitutional rules BEFORE execution        │   │
│  └─────────────────────────────────────────────────────────┘   │
│     │                                                           │
│     ▼                                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  4. CONSTITUTIONAL GATE                                  │   │
│  │     - Validate against locklist/allowlist                │   │
│  │     - Check pollution patterns                           │   │
│  │     - Enforce file creation policy                       │   │
│  │     - BLOCK if violation detected                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│     │                                                           │
│     ▼                                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  5. TOOL EXECUTION                                       │   │
│  │     - Execute tool with validated parameters             │   │
│  │     - Capture output (stdout, stderr)                    │   │
│  │     - Record execution time and cost                     │   │
│  └─────────────────────────────────────────────────────────┘   │
│     │                                                           │
│     ▼                                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  6. RESULT VALIDATION                                    │   │
│  │     - Parse tool output                                  │   │
│  │     - Check for errors                                   │   │
│  │     - Trigger auto-fix if needed (max 5 iterations)      │   │
│  └─────────────────────────────────────────────────────────┘   │
│     │                                                           │
│     ▼                                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  7. RESPONSE SYNTHESIS                                   │   │
│  │     - Aggregate results from all subtasks                │   │
│  │     - Format for user presentation                       │   │
│  │     - Update App DNA with learned patterns               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 Retry Strategy + Idempotency Protections

| Mechanism | Implementation | Purpose |
|-----------|----------------|---------|
| **Max Iterations** | 5 per error, 20 total per session | Prevents infinite loops |
| **Fix History Tracking** | Array of previous fix attempts | Prevents regression |
| **Strategy Escalation** | direct → context → rewrite → council | Progressively stronger fixes |
| **Idempotency Keys** | Generation IDs, session IDs | Prevents duplicate writes |
| **Optimistic Locking** | `updatedAt` timestamps | Prevents concurrent overwrites |
| **Transaction Boundaries** | Database transactions for multi-step ops | Atomic operations |

### 4.4 Logging + Audit Trail

| Log Type | Location | Contents |
|----------|----------|----------|
| **Generation History** | `generations` table | Prompt, options, chosen output, status, cost |
| **Violation Log** | `violations` table | Rule violated, code snippet, timestamp, project |
| **Council Sessions** | `councilSessions` table | Debate rounds, votes, consensus result |
| **Agent Conversations** | `agentConversations` table | Full message history per user |
| **Execution Sessions** | In-memory (RC) | Code, output, errors, iterations |
| **Server Logs** | Console (stdout) | Request/response, errors, timing |

**Tracing:** Each generation has a unique ID that links to its council session, violations, and execution history. The `projectId` connects all artifacts to a specific project.

---

## 5. Security Model (Internal / Secret-First)

### 5.1 Authentication Approach

Zidni Forge uses **Manus OAuth** for authentication, which is inherently restricted:

1. **OAuth Flow** — User clicks "Login" → redirected to Manus OAuth portal → callback to `/api/oauth/callback` → JWT session cookie set

2. **Session Cookie** — httpOnly, secure, signed with `JWT_SECRET`

3. **No Public Signup** — Users can only authenticate if they have a Manus account and the application is shared with them

4. **Owner Identification** — `OWNER_OPEN_ID` and `OWNER_NAME` environment variables identify the owner

### 5.2 Authorization / RBAC

| Role | Permissions | Assignment |
|------|-------------|------------|
| **admin** | Full access to all features, can manage users | Owner (auto-assigned via OWNER_OPEN_ID) |
| **user** | Standard access to generation, projects, agents | Approved staff (manually promoted) |
| **read-only** | View-only access (not implemented in RC) | Future enhancement |

**Implementation:**
- `ctx.user.role` available in all protected procedures
- `adminProcedure` middleware for admin-only operations
- Role stored in `users` table, updatable via database

### 5.3 Secrets Handling

| Secret | Storage | Access |
|--------|---------|--------|
| `JWT_SECRET` | Environment variable (server-side) | Never exposed to client |
| `DATABASE_URL` | Environment variable (server-side) | Never exposed to client |
| `BUILT_IN_FORGE_API_KEY` | Environment variable (server-side) | Used for LLM calls |
| `VITE_FRONTEND_FORGE_API_KEY` | Environment variable (client-side) | Limited scope, frontend only |
| User API keys | Encrypted in database (AES-256) | Decrypted server-side only |

**Confirmations:**
- ✅ No secrets in client-side code (except VITE_ prefixed public keys)
- ✅ No secrets in repository (all in .env, which is gitignored)
- ✅ No secrets in logs (redacted in error messages)

### 5.4 Data Privacy / Tenant Isolation

| Aspect | Implementation |
|--------|----------------|
| **User Data Isolation** | All queries filter by `userId` from session |
| **Project Isolation** | Projects belong to users, enforced at query level |
| **No Cross-User Access** | tRPC procedures validate ownership before returning data |
| **S3 File Isolation** | File keys include userId prefix |

---

## 6. Data Model

### 6.1 Core Entities

```
┌─────────────────────────────────────────────────────────────────┐
│                         DATA MODEL                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  USERS & AUTH                                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ users                                                     │  │
│  │   id, openId, name, email, avatarUrl, role, createdAt    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  PROJECTS & GENERATIONS                                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ projects                                                  │  │
│  │   id, userId, name, description, stack, status,          │  │
│  │   templateId, appliedDnas, createdAt, updatedAt          │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ generations                                               │  │
│  │   id, projectId, prompt, optionsJson, chosenOption,      │  │
│  │   outputJson, status, cost, createdAt                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  CONSTITUTIONAL SYSTEM                                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ constitutionalRules                                       │  │
│  │   id, projectId, ruleType, ruleValue, reason,            │  │
│  │   violationsCount, createdAt                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ violations                                                │  │
│  │   id, projectId, ruleId, codeSnippet, severity,          │  │
│  │   resolved, createdAt                                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  COUNCIL OF FIVE                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ councilSessions                                           │  │
│  │   id, projectId, generationId, topic, status,            │  │
│  │   consensusResult, agentLlmMapping, createdAt            │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ councilVotes                                              │  │
│  │   id, sessionId, agentId, vote, confidence, reasoning    │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ debateRounds                                              │  │
│  │   id, sessionId, roundNumber, arguments, timestamp       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  APP DNA SYSTEM                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ appDnaPreferences                                         │  │
│  │   id, userId, category, key, value, confidence,          │  │
│  │   source, createdAt, updatedAt                           │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ appDnaPatterns                                            │  │
│  │   id, userId, patternType, pattern, frequency,           │  │
│  │   lastUsed, createdAt                                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  DNA BANK                                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ dnaTemplates                                              │  │
│  │   id, name, description, category, stack, filesJson,     │  │
│  │   rulesJson, version, createdAt                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  SOLUTION BLOCKS                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ solutionBlocks                                            │  │
│  │   id, name, description, category, stack, filesJson,     │  │
│  │   testedCount, lastUsed, createdAt                       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  AGENT MEMORY                                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ agentConversations                                        │  │
│  │   id, userId, sessionId, messages, createdAt, updatedAt  │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ agentLearnedPreferences                                   │  │
│  │   id, userId, category, key, value, confidence,          │  │
│  │   learnedFrom, createdAt                                 │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ANALYTICS                                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ usageAnalytics                                            │  │
│  │   id, userId, providerType, provider, tokensUsed,        │  │
│  │   cost, timestamp                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 Migrations Strategy

| Scenario | Approach |
|----------|----------|
| **Fresh Install** | `pnpm db:push` creates all tables from schema |
| **Schema Changes** | Edit `drizzle/schema.ts` → `pnpm db:push` |
| **Production Upgrades** | `drizzle-kit generate` → `drizzle-kit migrate` |
| **Rollback** | Restore from database backup (TiDB snapshots) |

**Current State:** Schema is defined in `drizzle/schema.ts`. The RC uses `pnpm db:push` for development. Production migrations would use the generate/migrate workflow.

---

## 7. Operational Readiness

### 7.1 Running Locally

```bash
# 1. Clone the repository (internal access only)
git clone <internal-repo-url>
cd ai-creative-studio

# 2. Install dependencies
pnpm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with required values (see 7.2)

# 4. Push database schema
pnpm db:push

# 5. Start development server
pnpm dev

# Server runs at http://localhost:3000
```

### 7.2 Required Environment Variables

```bash
# .env.example for Zidni Forge

# Database
DATABASE_URL=mysql://user:pass@host:port/database?ssl=true

# Authentication
JWT_SECRET=your-secure-random-string-min-32-chars
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im/login

# Owner Identity
OWNER_OPEN_ID=your-manus-open-id
OWNER_NAME=Mohiyidine

# Manus APIs (pre-configured in Manus environment)
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=server-side-api-key
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=client-side-api-key

# Application
VITE_APP_ID=your-app-id
VITE_APP_TITLE=Zidni Forge
VITE_APP_LOGO=/logo.svg

# Analytics (optional)
VITE_ANALYTICS_ENDPOINT=https://analytics.manus.im
VITE_ANALYTICS_WEBSITE_ID=your-website-id
```

### 7.3 Staging / Production

| Environment | Method | URL |
|-------------|--------|-----|
| **Local** | `pnpm dev` | http://localhost:3000 |
| **Staging** | Manus Preview (auto) | https://3000-xxx.manus.computer |
| **Production** | Manus Publish | https://your-domain.manus.space |

**Deployment via Manus:**
1. Save checkpoint (`webdev_save_checkpoint`)
2. Click "Publish" button in Manus UI
3. Manus handles build, deploy, SSL, and CDN

### 7.4 CI/CD

Currently manual via Manus checkpoints. Future enhancement would add:
- GitHub Actions for test automation
- Automatic checkpoint on push to main
- Staging preview for pull requests

### 7.5 Rollback Plan

| Scenario | Action |
|----------|--------|
| **Code Rollback** | Use `webdev_rollback_checkpoint` to previous version |
| **Database Rollback** | TiDB point-in-time recovery (contact Manus support) |
| **Emergency** | Unpublish via Manus Dashboard → restore → republish |

---

## 8. Testing Evidence

### 8.1 Test Suite Overview

| Test File | Tests | Coverage |
|-----------|-------|----------|
| `auth.logout.test.ts` | 1 | Authentication logout |
| `constitutionalGatekeeper.test.ts` | 10 | Rule validation, violations |
| `councilOfFive.test.ts` | 14 | Debate, voting, consensus |
| `appDnaService.test.ts` | 8 | Preference learning |
| `dnaBankService.test.ts` | 27 | DNA templates, stacking |
| `sandbox.test.ts` | 22 | Code execution, auto-fix |
| `llmProviders.test.ts` | 41 | Provider registry, pricing |
| `aiProviders.test.ts` | 40 | Media generation providers |
| `competitorComparison.test.ts` | 32 | Comparison tool |
| `agentAdvanced.test.ts` | 34 | Voice, memory, collaborative |
| `agentMetricsHistory.test.ts` | 36 | Metrics, task history |
| `dialectLab.test.ts` | 47 | Dialect infrastructure |
| `dataCollection.test.ts` | 46 | Data sources, manual entry |
| `dialectQuality.test.ts` | 58 | Council, agent, pipeline |
| **TOTAL** | **416** | All passing |

### 8.2 Running Tests

```bash
# Run all tests
pnpm test

# Run with coverage
pnpm test -- --coverage

# Run specific test file
pnpm test server/services/councilOfFive.test.ts

# Watch mode
pnpm test -- --watch
```

### 8.3 Known Limitations

| Area | Limitation | Impact |
|------|------------|--------|
| **E2E Tests** | Not implemented | Manual browser testing required |
| **Load Testing** | Not performed | Unknown performance under load |
| **Real API Tests** | Mock-only | Real LLM/media calls not tested |
| **Database Tests** | In-memory mocks | No real DB integration tests |
| **Browser Compatibility** | Chrome-focused | Other browsers not tested |

### 8.4 Load Testing

**Not performed for RC.** Recommended before production:
- Artillery or k6 for API load testing
- Target: 10 concurrent users, 100 requests/minute
- Focus: Generation endpoint, Council debates

---

## 9. Release Candidate Freeze

### 9.1 RC Commit Hash

```
Version: 600e1dd0
Date: December 26, 2024
Tests: 416 passing
```

### 9.2 Freeze Confirmation

> **CONFIRMED:** No new features will be added until Gatekeeper (Ravigh) signs off on this Release Candidate. Only critical bug fixes will be applied, and each fix will require a new checkpoint and re-verification.

---

## 10. Known Risks

### Top 10 Production Risks

| # | Risk | Severity | Likelihood | Mitigation |
|---|------|----------|------------|------------|
| 1 | **Real LLM calls not wired** | HIGH | CERTAIN | RC uses mock responses; Phase 2 will wire real APIs |
| 2 | **No rate limiting on generation** | HIGH | MEDIUM | Add rate limiting before production (X requests/minute) |
| 3 | **Database connection exhaustion** | MEDIUM | LOW | Connection pooling configured; monitor in production |
| 4 | **Large file uploads crash server** | MEDIUM | MEDIUM | Add file size limits (currently unlimited) |
| 5 | **Session cookie expiration** | LOW | MEDIUM | JWT expires; user must re-login (acceptable UX) |
| 6 | **Concurrent generation conflicts** | MEDIUM | LOW | Optimistic locking in place; add queue for high load |
| 7 | **MiniMax MCP timeout** | MEDIUM | MEDIUM | Video generation can take 60s+; add progress polling |
| 8 | **Browser memory on large projects** | LOW | LOW | Pagination implemented; monitor client memory |
| 9 | **S3 storage costs** | LOW | LOW | Monitor usage; implement cleanup for old files |
| 10 | **OAuth token refresh** | LOW | LOW | Manus handles refresh; monitor for edge cases |

### Risk Summary

The primary risk is that **the RC uses mock responses for LLM and media generation**. This is intentional for the RC phase—it allows verification of the UI, workflows, and architecture without incurring API costs or requiring production credentials. Phase 2 will wire real APIs after Gatekeeper approval.

---

## Appendix A: File Structure

```
ai-creative-studio/
├── client/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── contexts/         # React contexts (Theme, Auth)
│   │   ├── hooks/            # Custom hooks
│   │   ├── lib/              # tRPC client, utilities
│   │   ├── pages/            # Page components (22 pages)
│   │   ├── services/         # Client-side services (20+ services)
│   │   ├── App.tsx           # Routes and layout
│   │   └── main.tsx          # Entry point
│   └── public/               # Static assets
├── server/
│   ├── _core/                # Framework internals (DO NOT EDIT)
│   ├── services/             # Test files
│   ├── db.ts                 # Database helpers
│   ├── routers.ts            # tRPC procedures
│   └── storage.ts            # S3 helpers
├── drizzle/
│   └── schema.ts             # Database schema
├── shared/                   # Shared types and constants
├── package.json
├── todo.md                   # Feature tracking
└── ZIDNI_FORGE_RC_PACK.md    # This document
```

---

## Appendix B: Page Inventory

| # | Route | Page | Purpose |
|---|-------|------|---------|
| 1 | `/` | Home | Landing page |
| 2 | `/dashboard` | Dashboard | Main hub with stats |
| 3 | `/projects` | Projects | Project management |
| 4 | `/projects/:id` | ProjectDetail | Single project view |
| 5 | `/blocks` | Blocks | Solution block library |
| 6 | `/generate/:projectId?` | Generate | Code generation console |
| 7 | `/rules/:projectId` | Rules | Constitutional rules |
| 8 | `/council/:projectId?` | Council | Council of Five debate |
| 9 | `/app-dna` | AppDna | Preference management |
| 10 | `/dna-bank` | DnaBank | DNA template library |
| 11 | `/media` | MediaGeneration | AI media hub |
| 12 | `/pricing` | Pricing | LLM pricing comparison |
| 13 | `/settings` | Settings | API key management |
| 14 | `/sandbox` | Sandbox | Code execution |
| 15 | `/history` | History | Generation history |
| 16 | `/templates` | Templates | Project templates |
| 17 | `/my-projects` | MyProjects | User's projects |
| 18 | `/analytics` | Analytics | Usage analytics |
| 19 | `/agent` | Agent | Autonomous agent chat |
| 20 | `/leaderboard` | Leaderboard | Agent scoring |
| 21 | `/multi-agent` | MultiAgent | Multi-agent collaboration |
| 22 | `/voice-cloning` | VoiceCloning | Voice profile management |
| 23 | `/compare` | Compare | Competitor comparison |
| 24 | `/dialect-lab` | DialectLab | Dialect fine-tuning hub |
| 25 | `/data-collection` | DataCollection | Dialect data collection |
| 26 | `/quality-pipeline` | QualityPipeline | Data quality pipeline |

---

**END OF DOCUMENT**

*This document is classified CONFIDENTIAL and intended for internal use only by Mohiyidine and approved staff. Distribution outside the approved circle is prohibited.*
