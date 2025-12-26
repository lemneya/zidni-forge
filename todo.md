# Zidni Forge - TODO

## Phase 1: Core System (COMPLETE)

### Database Schema
- [x] Projects table (id, name, description, stack, status, created_at)
- [x] Constitutional Rules table (project_id, rule_type, rule_value, reason, violations_count)
- [x] Solution Blocks table (id, name, category, stack, files_json, tested_count, last_used)
- [x] Generations table (id, project_id, prompt, options_json, chosen_option, output_json, status)
- [x] Mistakes table for learning system
- [x] Violations table for tracking rule breaches

### Constitutional Gatekeeper
- [x] Rule types: locklist, allowlist, pollution_patterns, file_creation_policy
- [x] Validation engine that runs BEFORE any output is shown
- [x] Violation logging and tracking
- [x] Rule management UI (add, edit, delete rules)
- [x] Pre-emptive warning system
- [x] Pre-emptive risk analysis

### Block Assembler
- [x] Block storage with file contents
- [x] Block categories (auth, crud, ui, services, etc.)
- [x] Stack tagging (flutter, react, node, etc.)
- [x] Block search and filtering
- [x] Block usage tracking
- [x] Block templates for Flutter and React
- [x] Block matching and relevance scoring
- [x] Block assembly with dependency resolution

### Generation Pipeline
- [x] OpenAI integration for code generation
- [x] Prompt builder with context injection
- [x] Rule injection into prompts
- [x] Block-aware generation (use existing blocks when applicable)
- [x] Output parsing and file extraction
- [x] Constitutional validation gate
- [x] Solution Architect (generate options)
- [x] Enhanced prompt building with context

### UI Components
- [x] Landing page with features overview
- [x] Dashboard with stats and quick actions
- [x] Projects management (CRUD)
- [x] Project detail with rules and history
- [x] Solution Blocks library
- [x] Rules management page
- [x] Generation console with options and results
- [x] Elegant dark theme with glass morphism
- [x] Download/export functionality

## Phase 2: Council of Five + Debate System (COMPLETED)

### Database & Architecture
- [x] Council sessions table (tracks each debate)
- [x] Council votes table (individual agent votes)
- [x] Debate rounds table (stores each round of debate)
- [x] Agent personas configuration

### Council Service
- [x] Five agent personas (Sage, Critic, Builder, Guard, Advocate)
- [x] Debate orchestration logic
- [x] Multi-round debate support
- [x] Argument generation for each agent

### Voting System
- [x] Vote casting mechanism
- [x] Consensus algorithm (majority, weighted, unanimous options)
- [x] Confidence scoring
- [x] Deadlock resolution

### tRPC Routers
- [x] Start council session
- [x] Run debate round
- [x] Cast votes
- [x] Get consensus result
- [x] Get debate history

### UI Components
- [x] Council debate view with agent avatars
- [x] Real-time debate display
- [x] Voting interface with visual feedback
- [x] Consensus result display
- [x] Debate history timeline

### Integration
- [x] Connect council to generation pipeline
- [x] Pre-generation council review
- [x] Post-generation council validation
- [x] Tests for council service (14 tests passing)

## Phase 2.5: Council LLM Selection Feature (COMPLETED)
- [x] Add LLM providers configuration with strengths/descriptions
- [x] Add agent-to-LLM mapping in council sessions
- [x] Update Council UI with LLM dropdown for each agent
- [x] Integrate LLM selection into debate generation
- [x] Update council service to use selected LLMs
- [x] Quick presets (All Default, Premium Mix, Fast & Efficient)

## Phase 3: App DNA + Hygen Integration (COMPLETED)

### Hygen Integration
- [x] Install Hygen as dependency
- [x] Create HygenService wrapper for programmatic usage
- [x] Convert Block templates to Hygen format
- [x] Integrate with Constitutional Gatekeeper validation

### GitHub Template Import
- [x] GitHub repo fetcher service
- [x] Template parser (detect and convert to Hygen format)
- [x] Import UI with repo URL input
- [x] Template preview before import
- [x] Store imported templates as Blocks

### App DNA Learning System
- [x] App DNA database schema (preferences, patterns, history)
- [x] Preference categories (auth, state, UI, API, etc.)
- [x] Learning service that analyzes past generations
- [x] Pattern extraction from user modifications
- [x] Confidence scoring for learned patterns

### App DNA UI
- [x] Preferences management page
- [x] Pattern library viewer
- [x] Learning history dashboard
- [x] Manual preference override
- [x] Import/export App DNA profile

### Integration
- [x] Inject App DNA into generation pipeline
- [x] Pre-fill generation prompts with learned preferences
- [x] Suggest blocks based on App DNA
- [x] Track generation outcomes for learning
- [x] Tests for App DNA service (8 tests passing)

## Phase 4: Multi-Provider AI Media Generation Hub

### AI Provider Registry
- [x] Design AI Provider Registry with specialty categories
- [x] Create provider service with capabilities and tooltips
- [x] Provider categories: Voice, Image, Video, Music, 3D

### Provider Integrations
- [x] MiniMax (voice synthesis, video generation, image creation, music)
- [x] ElevenLabs (voice cloning, multilingual TTS, sound effects)
- [x] Stability AI (Stable Diffusion, image-to-image, upscaling)
- [x] Suno (AI music composition, lyrics generation)
- [x] Runway (video generation, motion brush, inpainting)
- [x] OpenAI (DALL-E 3, TTS, Whisper transcription)
- [x] Replicate (open-source models, custom deployments)
- [x] Pika Labs (video generation, animation)

### Media Generation UI
- [x] Build Media Generation page with provider cards
- [x] Add hover tooltips showing provider specialties
- [x] Provider comparison view by capability
- [ ] Generation history with previews
- [ ] Download and export options

### Generation Workflows
- [x] Voice generation workflow (TTS, cloning)
- [x] Image generation workflow (text-to-image, editing)
- [x] Video generation workflow (text-to-video, image-to-video)
- [x] Music generation workflow (composition, stems)
- [ ] Multi-modal pipeline (combine outputs)

### Testing
- [x] Write tests for AI provider registry (40 tests)
- [x] Write tests for generation workflows

## Phase 5: Version Manager (Future)
- [ ] Semantic versioning for generations
- [ ] Branching support
- [ ] Rollback functionality
- [ ] Version comparison view
- [ ] Merge capabilities


## Phase 3.5: Zidni DNA Bank - Perfect 10 (COMPLETED)

### Database & Service
- [x] DNA Bank database schema (dna_templates table)
- [x] DNA Bank service with import/export
- [x] DNA template versioning

### Perfect 10 DNA Templates
- [x] 1. Firebase Auth + Identity + Profile DNA
- [x] 2. Arabic RTL + Localization DNA
- [x] 3. Super-app Shell + GUL Navigation DNA
- [x] 4. Firestore CRUD + Security Rules DNA
- [x] 5. AI Plumbing (voice/STT, OCR) DNA
- [x] 6. Chatbot/Conversational UI DNA
- [x] 7. Agentic Access Layer DNA
- [x] 8. CodeWithAndrea Architecture DNA (Clean Architecture)
- [x] 9. Code Generation (Mason/Hygen) - Linked to existing
- [x] 10. Guardrails + CI Gates - Linked to existing

### DNA Bank UI
- [x] DNA Bank browse page with categories
- [x] DNA detail view with files preview
- [x] One-click import to project
- [x] DNA stacking (combine multiple DNAs)
- [x] Applied DNA indicator on projects

### Integration
- [x] DNA selection in project creation
- [x] DNA compatibility checker
- [x] Tests for DNA Bank service (27 tests passing)

## GLM-4 Integration
- [x] Add GLM-4 to LLM Providers registry
- [x] Configure GLM-4 as default for cost-effective reasoning/coding
- [x] Map GLM-4 to appropriate Council agents
- [x] Update agent recommendations
- [x] Test GLM-4 integration (132 tests passing)

## LLM Enhancements (COMPLETED)
- [x] Add pricing comparison table for all LLM providers (16 providers with full pricing)
- [x] Integrate Manus API as primary LLM option (built-in, no API key required)
- [x] Implement model switching mid-session in Council (5 presets: Manus, GLM-4, Premium, Fast, Budget)
- [x] Connect actual API calls for LLM inference (multi-provider LLM service)
- [x] Add cost per token display (input/output per 1M tokens)
- [x] Show estimated cost before generation (estimateCost function)
- [x] Add PricingComparison component with table and card views
- [x] 141 tests passing

## New Features: Pricing, Cost Estimator, API Keys (COMPLETED)
- [x] Create dedicated Pricing page (/pricing route)
- [x] Add provider comparison with sorting and filtering
- [x] Include cost calculator widget on Pricing page
- [x] Add real-time cost estimator to Generate page
- [x] Show estimated cost based on prompt length
- [x] Build API Key Management Settings page (/settings route)
- [x] Secure storage for user API keys (encrypted with AES-256)
- [x] Key validation before saving (format + API test)
- [x] Support for 15 providers: OpenAI, Anthropic, Google, ElevenLabs, Stability AI, Replicate, Suno, Runway, Pika, Zhipu, DeepSeek, Mistral, Groq, Together, MiniMax
- [x] Test all new features (141 tests passing)

## CRITICAL: Code Execution Sandbox & Error Auto-Fix Loop (COMPLETED)

### Phase 1: Architecture Design
- [x] Design sandbox execution architecture (docs/SANDBOX_ARCHITECTURE.md)
- [x] Define execution session schema (code, output, errors, iterations)
- [x] Design error classification system (syntax, runtime, type, logic, import, build)
- [x] Plan auto-fix iteration limits and strategies (direct, context, rewrite, council)

### Phase 2: Code Execution Service
- [x] Implement sandbox execution service (sandboxService.ts)
- [x] Support multiple runtimes: Node.js, Python, Browser JS
- [x] File system management (multi-file support)
- [x] Output streaming (stdout, stderr)
- [x] Timeout and resource limits

### Phase 3: Error Detection System
- [x] Parse compiler/transpiler errors (TypeScript, ESLint)
- [x] Capture runtime exceptions with stack traces
- [x] Classify error severity (fatal, error, warning, info)
- [x] Extract error context (file, line, column, code snippet)
- [x] Parse Python errors

### Phase 4: Auto-Fix Loop
- [x] Create fix prompt templates for each error type
- [x] Implement iterative fix cycle (max 5 attempts per error, 20 total)
- [x] Track fix history and prevent regression
- [x] Use Constitutional Gatekeeper to validate fixes
- [x] Integrate Council of Five for complex fixes (council strategy)
- [x] Confidence scoring for fix quality

### Phase 5: Sandbox UI
- [x] Build code editor with syntax highlighting
- [x] Console output panel with error highlighting
- [x] Error list with quick-fix buttons
- [x] Auto-fix progress indicator
- [x] Fix statistics display (success rate, strategies used)
- [x] One-click "Auto-Fix All" button

### Phase 6: Testing
- [x] Test syntax error detection (22 tests)
- [x] Test runtime error detection
- [x] Test TypeScript type error parsing
- [x] Test iteration limit enforcement
- [x] Test fix validation logic
- [x] 163 tests passing total

## Sandbox Enhancements (COMPLETED)

### Real Execution Backend
- [x] Build execution service with Node.js, Python, Browser JS runtimes
- [x] Implement file system management (multi-file support)
- [x] Add process management (npm install, run scripts)
- [x] Stream real-time output (stdout, stderr)
- [x] Add timeout and resource limits

### Live Preview for Web Apps
- [x] Create preview session management (livePreviewService.ts)
- [x] Add device frame selector (12 presets: desktop, tablet, mobile)
- [x] Implement hot reload tracking (reloadCount, lastReloadAt)
- [x] Add error overlay display (generateErrorOverlay)
- [x] Support React, Vue, Vanilla, Next.js frameworks
- [x] Generate preview wrapper with device frames

### Generation History
- [x] Create database schema (generationHistory, generationIterations, previewSessions)
- [x] Store auto-fix iterations with diffs (compareIterations)
- [x] Build History page UI (/history)
- [x] Add version comparison view
- [x] Implement restore from any iteration
- [x] Track cost per generation
- [x] Statistics dashboard (success rate, costs, most used providers)
- [x] Bookmark and tag generations
- [x] Export history as JSON

### Testing
- [x] All 163 tests passing


## WebContainers SDK Integration (COMPLETED)
- [x] Create execution service with Node.js, Python, Browser JS runtimes
- [x] Implement file system management (multi-file support)
- [x] Add process management and output streaming
- [x] Add timeout and resource limits
- [x] Connected to Sandbox UI

## MiniMax MCP Integration (COMPLETED)
- [x] Discover available MiniMax MCP tools (10 tools found)
- [x] Implement voice synthesis (text-to-speech with 4+ voices)
- [x] Implement image generation (text-to-image with aspect ratios)
- [x] Implement video generation (T2V-01, Director, Hailuo models)
- [x] Implement music generation with lyrics
- [x] Voice cloning and design voice features
- [x] Image-to-video generation
- [x] Video status polling for async tasks
- [x] Connect to Media Generation UI (MiniMaxStudio component)
- [x] Add generation progress tracking

## Project Templates Gallery (COMPLETED)
- [x] Create templates service with 6 starter apps
- [x] Build 6 starter templates:
  - [x] E-commerce storefront (React, Stripe, Cart)
  - [x] Admin dashboard (Recharts, TanStack Table, Stats)
  - [x] Chat application (WebSocket, AI integration)
  - [x] Blog/CMS (MDX, SEO, Comments)
  - [x] Landing page (Framer Motion, Pricing)
  - [x] Flutter app shell (Firebase, Riverpod)
- [x] Create Templates page UI (/templates)
- [x] Implement one-click clone functionality
- [x] Add template detail dialog with features
- [x] Search, filtering, and category tabs
- [x] Popular templates section
- [x] 163 tests passing


## Template Screenshots & Enhancements (COMPLETED)
- [x] Generate preview screenshots for E-commerce template
- [x] Generate preview screenshots for Admin Dashboard template
- [x] Generate preview screenshots for Chat App template
- [x] Generate preview screenshots for Blog/CMS template
- [x] Generate preview screenshots for Landing Page template
- [x] Generate preview screenshots for Flutter App template
- [x] Add screenshot URLs to template service
- [x] Add screenshot display to template cards

## Real MiniMax MCP Integration (COMPLETED)
- [x] Wire text-to-speech to actual MiniMax MCP tool
- [x] Wire text-to-image to actual MiniMax MCP tool
- [x] Wire text-to-video to actual MiniMax MCP tool
- [x] Wire music generation to actual MiniMax MCP tool
- [x] Handle async video generation with polling
- [x] Return real file URLs from generation

## Project Scaffolding from Templates (COMPLETED)
- [x] Create project scaffolding service (projectScaffoldingService.ts)
- [x] Auto-create project when cloning template
- [x] Populate project with template files
- [x] Add DNA template injection during scaffolding
- [x] Generate README and .zidniforge config files
- [x] Add "Create Project" button to template detail dialog
- [x] Scaffold dialog with project name/description
- [x] 163 tests passing


## My Projects & Analytics (COMPLETED)

### My Projects Page
- [x] Create /my-projects route
- [x] List all scaffolded projects with status (grid/list view)
- [x] Show project metadata (template, created date, files count)
- [x] Add "Open in Sandbox" button
- [x] Add "Delete Project" functionality with confirmation
- [x] Project search and filtering by status
- [x] Project stats (total, active, completed, archived)
- [x] Mark as complete/archive actions

### Sandbox Integration
- [x] Auto-redirect to Sandbox after clicking "Open in Sandbox"
- [x] Track project via URL params (?projectId=)
- [x] Track last opened time (markOpened mutation)
- [x] Link Sandbox session to project

### Usage Analytics
- [x] Create analytics database schema (usageAnalytics, dailyUsageSummary)
- [x] Track API calls per provider type (llm, voice, image, video, music, execution)
- [x] Track generation costs over time
- [x] Build analytics dashboard UI (/analytics)
- [x] Show spending breakdown by provider with percentages
- [x] Display usage by type with icons
- [x] Top providers ranking
- [x] Recent activity feed
- [x] Export analytics data as JSON
- [x] Current month spending display
- [x] Time range selector (7/30/90 days)
- [x] 163 tests passing


## Autonomous Web Agent (Zidni Agent)

### Agent Architecture
- [ ] Design agent state machine (idle, planning, executing, reviewing, reporting)
- [ ] Create agent knowledge base with full Zidni Forge documentation
- [ ] Define command protocol for user and Council inputs
- [ ] Design task decomposition system
- [ ] Create agent memory (short-term and long-term)

### Agent Service
- [ ] Build core agent service with task queue
- [ ] Implement Zidni Forge knowledge base (all features, APIs, patterns)
- [ ] Create autonomous task planner
- [ ] Implement step-by-step execution engine
- [ ] Add progress tracking and reporting
- [ ] Create rollback capability for failed tasks

### Web Browsing Capabilities
- [ ] Implement web search integration
- [ ] Add page content extraction
- [ ] Create screenshot capture for visual context
- [ ] Implement form filling and interaction
- [ ] Add research synthesis (combine multiple sources)

### Council Integration
- [ ] Connect agent to Council of Five for oversight
- [ ] Require Council approval for major decisions
- [ ] Implement Council review checkpoints
- [ ] Add agent reporting to Council
- [ ] Create Council override commands

### Agent UI
- [ ] Build Agent Control page (/agent)
- [ ] Create chat interface for commands
- [ ] Add task progress visualization
- [ ] Show agent thought process/reasoning
- [ ] Display Council oversight status
- [ ] Add emergency stop button

### Testing
- [ ] Test autonomous app building workflow
- [ ] Test Council integration
- [ ] Test web research capabilities


## Autonomous Web Agent - COMPLETED

- [x] Agent architecture with knowledge base (docs/AGENT_ARCHITECTURE.md)
- [x] Command system (build, research, fix, explain, stop, approve, reject, status, help)
- [x] Autonomous agent service (autonomousAgentService.ts)
- [x] Zidni Forge knowledge base (platform features, tools, capabilities)
- [x] Task decomposition engine (TaskPlan, TaskStep)
- [x] Web browsing service (webBrowsingService.ts)
- [x] Research conductor (quick/standard/deep modes)
- [x] Code example finder and solution comparison
- [x] Council integration (agentCouncilIntegration.ts)
- [x] Approval workflows and user override
- [x] Agent Control page (/agent)
- [x] Chat interface with message history
- [x] Task progress panel with step status
- [x] Quick action buttons (Build, Research, Fix, Help)
- [x] Session management
- [x] All 163 tests passing


## Agent Enhancements (COMPLETED)

### Voice Commands
- [x] Create voice input service with Web Speech API (voiceInputService.ts)
- [x] Add microphone button to Agent UI with visual indicator
- [x] Implement speech-to-text transcription with interim results
- [x] Add voice feedback/confirmation (system messages)
- [x] Support continuous listening mode
- [x] Support 17 languages (English, Arabic, Chinese, Spanish, French, etc.)

### Agent Memory Persistence
- [x] Create agent memory database schema (agentConversations, agentLearnedPreferences, agentProjectContext)
- [x] Store conversation history per user with timestamps
- [x] Track learned preferences and patterns with confidence scores
- [x] Implement context retrieval for new sessions
- [x] Add memory search and recall (getMemoryStats)
- [x] Memory statistics in Knowledge Base tab

### Collaborative Mode
- [x] Create collaborative mode service (collaborativeModeService.ts)
- [x] Show agent's reasoning in real-time (thought stream panel)
- [x] Allow mid-task corrections (approve/reject buttons)
- [x] Add pause/resume/redirect controls
- [x] Implement suggestion acceptance/rejection workflow
- [x] Show confidence levels for each step (progress bars)
- [x] Three modes: Autonomous, Collaborative, Supervised

### Testing
- [x] All 163 tests passing
- [x] Voice input service tested
- [x] Memory persistence tested
- [x] Collaborative mode tested


## Agent Advanced Features (COMPLETED)

### Voice Output (Text-to-Speech)
- [x] Create voice output service using Web Speech API (voiceOutputService.ts)
- [x] Add speaker button to agent messages
- [x] Implement TTS with 4 voice presets (Professional, Friendly, Calm, Energetic)
- [x] Add voice speed/pitch controls (rate 0.1-2.0, pitch 0.1-2.0)
- [x] Support auto-speak mode for responses
- [x] Strip markdown for cleaner speech output
- [x] Support 17+ languages

### Memory Export/Import
- [x] Create memory export service (memoryExportService.ts)
- [x] Export conversations, preferences, project context (JSON format)
- [x] Create memory import service with validation
- [x] Add export/import buttons to Agent UI (Knowledge Base > Memory tab)
- [x] Support selective export (conversations only, preferences only)
- [x] Add memory merge capability (handle duplicates)
- [x] Support anonymization option
- [x] Version compatibility checking

### Multi-Agent Collaboration
- [x] Create multi-agent orchestration service (multiAgentService.ts)
- [x] Define 10 specialist agents (Coordinator, Frontend, Backend, Testing, DevOps, UX, Security, Database, Architecture, Documentation)
- [x] Implement agent-to-agent communication protocol (broadcast, direct, escalation)
- [x] Add task delegation and handoff logic
- [x] Create collaboration session management
- [x] Build Multi-Agent page UI (/multi-agent)
- [x] Agent profiles with avatars, capabilities, preferred LLMs
- [x] Task decomposition based on project goal
- [x] Real-time message stream between agents

### Agent Scoring & Leaderboard
- [x] Create agent scoring service (agentScoringService.ts)
- [x] Implement speed metrics (TTFT, TPS, latency)
- [x] Implement accuracy metrics (task completion, test pass rate, first-try success)
- [x] Implement quality metrics (lint score, best practices, constitutional compliance)
- [x] Implement cost efficiency metrics (cost per task, token efficiency)
- [x] Implement reliability metrics (API availability, consistency, hallucination rate)
- [x] Create composite scoring algorithm with weighted categories
- [x] Build Elo rating system for agent comparison (K=32)
- [x] Create standard benchmark test suite (simple, medium, complex, edge_case)
- [x] Build Leaderboard page UI (/leaderboard)
- [x] Agent comparison tool (side-by-side metrics)
- [x] Badge system (Speed Demon, Precision Master, Quality Champion, etc.)
- [x] Use case weighted scoring (Rapid Prototyping, Production, Learning, Budget, Mission Critical)

### Testing
- [x] All 197 tests passing
- [x] Voice output service tests (text processing, voice selection)
- [x] Memory export/import tests (validation, versioning, merge)
- [x] Multi-agent collaboration tests (task decomposition, communication)
- [x] Agent scoring tests (metrics, Elo rating, benchmarks)


## Agent Metrics & History Features (COMPLETED)

### Real LLM Metrics Tracking
- [x] Create llmMetricsService.ts for tracking generation metrics
- [x] Track Time to First Token (TTFT) per generation
- [x] Track Tokens Per Second (TPS) throughput
- [x] Track end-to-end latency
- [x] Track token usage (input/output)
- [x] Track cost per generation (with provider-specific pricing)
- [x] Track success/failure rates
- [x] Aggregated metrics per agent (getAgentMetrics)
- [x] Connect metrics to leaderboard scoring
- [x] Leaderboard rankings by speed, accuracy, efficiency
- [x] Usage trend detection (up/down/stable)
- [x] First-try success rate calculation

### Agent Task History
- [x] Create agentTaskHistoryService.ts
- [x] Store completed multi-agent sessions (TaskSession model)
- [x] Track task decomposition patterns (TaskPattern model)
- [x] Store agent assignments and outcomes (AgentAssignment model)
- [x] Task step tracking with status, timing, dependencies
- [x] Session filtering (status, date range, tags, search)
- [x] Default patterns for e-commerce, dashboard, chat
- [x] Pattern matching by project type
- [x] Session statistics and agent performance aggregation
- [x] Export session/all sessions as JSON
- [x] Learn patterns from successful sessions

### Voice Cloning Integration
- [x] Create voiceCloningService.ts
- [x] Voice profile management (create, update, delete)
- [x] Sample upload with validation (format, size, duration)
- [x] Audio duration calculation
- [x] Cloning progress tracking (5 stages: uploading, analyzing, training, validating, finalizing)
- [x] Voice assignment to agents
- [x] Default voice setting
- [x] Support 12 languages with accents
- [x] Voice statistics and language distribution
- [x] Create VoiceCloning.tsx page (/voice-cloning)
- [x] Add navigation link in Dashboard

### Testing
- [x] All 233 tests passing
- [x] LLM metrics tracking tests (generation, aggregation, leaderboard)
- [x] Agent task history tests (sessions, patterns, filtering)
- [x] Voice cloning tests (profiles, samples, assignment, languages)



## Interactive Comparison Website (COMPLETED)

### Comparison Data & Service
- [x] Create competitor data service (competitorComparisonService.ts)
- [x] Include pricing, features, pros/cons for 9 platforms
- [x] Add use case recommendations data (10 use cases)
- [x] Platform categories: IDE Assistant, App Builder, Autonomous Agent

### Interactive Comparison Page
- [x] Build main comparison page (/compare)
- [x] Create filterable/sortable comparison table
- [x] Add feature category filters (3 categories)
- [x] Highlight Zidni Forge advantages with "Our Pick" badge
- [x] Expandable platform cards with pros/cons/unique features

### Side-by-Side Comparator
- [x] Build platform selector (pick any 2)
- [x] Show detailed feature comparison (15 features)
- [x] Visual indicators for winner per category (green/blue highlighting)
- [x] Summary cards with best-for and unique features

### Use Case Matcher
- [x] Create questionnaire flow (4 questions)
- [x] Match answers to best platform
- [x] Show personalized recommendations with alternatives
- [x] Quick reference grid for 10 common use cases

### Pricing Calculator
- [x] Input usage parameters (platform, tier, team size)
- [x] Calculate estimated monthly cost with slider
- [x] Full pricing comparison table across all platforms
- [x] Best Value badge for Zidni Forge

### Features Matrix
- [x] Complete feature matrix tab
- [x] All 15 features across all 9 platforms
- [x] Check/X visual indicators

### Testing
- [x] All 265 tests passing
- [x] Competitor comparison service tests (32 tests)
- [x] Platform data validation
- [x] Price calculation tests
- [x] Feature comparison tests
- [x] Competitive advantage verification


## Dialect Lab - Arabic Dialect Fine-Tuning System (COMPLETED)

### Infrastructure
- [x] Create dialectLabService.ts with core types and interfaces
- [x] Define dialect project model (22 Arabic dialects)
- [x] Create Hassania-specific configuration with linguistic markers
- [x] Build dialect classifier with linguistic markers
- [x] Support all dialect groups (Maghrebi, Egyptian, Levantine, Gulf, Iraqi, Yemeni, Sudanese)

### Specialized Agents
- [x] Create Al-Jami' (الجامع) - Data Collector Agent
- [x] Create Al-Muwallid (المولّد) - Synthetic Generator Agent  
- [x] Create Al-Musahhih (المصحّح) - Quality Validator Agent
- [x] Agent status tracking (idle, working, paused, error)
- [x] Agent statistics (tasks completed, items processed, success rate)
- [x] Agent workflow coordination

### Data Collection Pipeline
- [x] Build scraper configuration system (10 sources)
- [x] Create text extraction and cleaning
- [x] Implement dialect classification with confidence scores
- [x] Track collection progress per source
- [x] Support Twitter, YouTube, news comments, radio transcripts, poetry, manual entry

### Synthetic Generation Pipeline
- [x] Create variation generator using strong LLM
- [x] Build instruction-response pair generator
- [x] Implement dialect marker preservation
- [x] Track generation statistics
- [x] Support 6 generation types (paraphrase, context expansion, Q&A, register shift, sentiment, topic transfer)

### Validation System
- [x] Create native speaker validation UI
- [x] Build accept/reject/edit workflow
- [x] Store corrections as gold data
- [x] Learn from correction patterns
- [x] Validation flags (low confidence, possible MSA, code switching)
- [x] Validation session tracking

### Fine-Tuning Integration
- [x] Create JSONL dataset builder (OpenAI format)
- [x] Training job management (queued, preparing, training, validating, complete)
- [x] Build model versioning system
- [x] Track training job progress
- [x] Cost estimation

### UI Pages
- [x] Create /dialect-lab main hub with 4 tabs (Overview, Dialects, Agents, Projects)
- [x] Hassania highlight section with linguistic markers
- [x] 22 dialect cards with data availability badges
- [x] Agent workflow visualization
- [x] Project creation dialog
- [x] Add navigation link to Dashboard

### Testing
- [x] All 312 tests passing
- [x] 47 Dialect Lab specific tests
- [x] Dialect classification tests
- [x] Agent operation tests
- [x] Hassania linguistic marker tests
- [x] Integration workflow tests


## Dialect Lab Data Collection Enhancements (COMPLETED)

### Real Data Source Connections
- [x] Create dataSourceConnectorService.ts
- [x] Implement Twitter/X API integration for Hassania tweets
- [x] Implement YouTube API for comment extraction
- [x] Add news site scraper for Mauritanian news
- [x] Reddit API for r/mauritania posts
- [x] Radio Mauritanie transcript integration
- [x] Create rate limiting and quota management
- [x] Add source authentication handling
- [x] Hassania search terms (keywords, hashtags, accounts, locations)

### Manual Entry Form
- [x] Create manualEntryService.ts with full entry management
- [x] Support single sentence entry with RTL support
- [x] Support bulk paste (multiple lines with newline splitting)
- [x] Add dialect marker highlighting (interrogatives, temporals, verbs, particles)
- [x] Include confidence self-rating (native, fluent, intermediate, learning)
- [x] Add category tagging (conversation, proverb, poetry, news, instruction, story)
- [x] Store with native speaker flag and auto-validation
- [x] Entry templates for common phrases

### MiniMax Voice Transcription
- [x] Create voiceTranscriptionService.ts
- [x] Create voice recording component with Web Audio API
- [x] Audio level visualization during recording
- [x] Support audio file upload (mp3, wav, m4a, webm, ogg)
- [x] Support direct microphone recording with pause/resume
- [x] Auto-detect Hassania dialect with confidence scoring
- [x] Display transcription with edit capability
- [x] Segment-level timestamps
- [x] Link audio to text for training pairs
- [x] JSONL export for OpenAI fine-tuning

### UI Pages
- [x] Create /data-collection page with 3 tabs
- [x] Data Sources tab with connection status and collection controls
- [x] Manual Entry tab with form, templates, and marker detection
- [x] Voice Recording tab with waveform and transcription
- [x] Add route to App.tsx

### Testing
- [x] All 358 tests passing
- [x] 46 data collection specific tests
- [x] Data source connector tests
- [x] Manual entry validation tests
- [x] Voice transcription flow tests
- [x] Hassania marker detection tests


## Dialect Lab Quality Enhancement - Council & Agent Integration (COMPLETED)

### Dialect Council of Five
- [x] Create dialectCouncilService.ts adapting Council of Five for dialect validation
- [x] Al-Hakim (Sage) - Validates linguistic authenticity and historical accuracy
- [x] Al-Naqid (Critic) - Identifies MSA contamination and non-Hassania patterns
- [x] Al-Bani (Builder) - Generates high-quality synthetic variations
- [x] Al-Haris (Guard) - Enforces dialect purity rules (Constitutional for language)
- [x] Al-Muhami (Advocate) - Preserves regional variations and valid edge cases
- [x] Debate system for contested entries with rounds
- [x] Consensus voting for validation decisions (5 decision types)
- [x] Confidence scoring per council member
- [x] Regional variation support (Nouakchott, Atar, Nema, Kiffa)
- [x] MSA contamination detection (7 markers)
- [x] Hassania marker validation (interrogatives, temporals, verbs)

### Browser Agent for Autonomous Collection
- [x] Create dialectBrowserAgentService.ts
- [x] Autonomous scraping of Mauritanian news sites (Al-Akhbar, Sahara Media)
- [x] YouTube comment extraction for Mauritania videos
- [x] Twitter/X hashtag collection (#حسانية, #موريتانيا)
- [x] Forum and blog text extraction (RimWeb)
- [x] Radio Mauritanie transcript integration
- [x] Rate limiting and respectful scraping
- [x] Task queue with priority management
- [x] Hassania-specific search terms
- [x] Marker detection during collection (5 categories)

### Quality Pipeline
- [x] Create dialectQualityPipelineService.ts
- [x] Stage 1: Raw data collection (Agent + Manual + Voice)
- [x] Stage 2: Council debate for authenticity
- [x] Stage 3: Validated data storage
- [x] Stage 4: Synthetic generation with multiplier config
- [x] Stage 5: Council review of synthetic data
- [x] Stage 6: Ready for fine-tuning
- [x] Stage 7: Exported to JSONL
- [x] Pipeline progress tracking
- [x] Quality metrics dashboard
- [x] Configurable thresholds (confidence, consensus, synthetic)

### UI Updates
- [x] Create /quality-pipeline page with 4 tabs
- [x] Overview tab with pipeline visualization and stats
- [x] Council tab showing 5 members with stats
- [x] Agent tab with task monitor and top markers
- [x] Config tab with sliders and switches
- [x] Pipeline stage progress with counts
- [x] Export JSONL button

### Testing
- [x] All 416 tests passing
- [x] 58 dialect quality specific tests
- [x] Council validation tests (members, rules, decisions, regions)
- [x] Browser agent tests (targets, search terms, markers)
- [x] Pipeline tests (stages, config, sources, export)
- [x] Integration tests (data flow, synthetic generation, export)


## Gatekeeper (Ravigh) Gate Review Requirements

### A) RC Proof Pack
- [x] Runtime matrix: Node 22.13.0, pnpm 10.4.1, Linux 6.1.102 x86_64
- [x] Test output: 416 tests passing
- [x] Test duration: 2.14s

### B) Build & Type Safety Gates
- [x] Run typecheck: pnpm check - NO ERRORS
- [x] Run build: pnpm build - SUCCESS (2.1MB JS, 164KB CSS)

### C) Secrets + Dependency Risk Gates
- [x] Run secrets scan (gitleaks) - CLEAN, no leaks found
- [x] Run dependency audit: pnpm audit --prod - CLEAN (all vulnerabilities patched)
- [x] Patched: streamdown 1.6.10, @trpc/* 11.8.1

### D) Real DB Integration Gate
- [x] Fresh install: pnpm db:push - 39 tables migrated successfully
- [x] Verify records in DB tables - users, projects, generations all verified
- [x] Restart resilience: server restarted, dashboard loads with correct data
- [x] Authorization sanity: user isolation via ownerId column, protectedProcedure enforces ctx.user.id

### E) Minimal E2E Smoke Test
- [x] Login → Dashboard loads with "Welcome back, Mohiyidine"
- [x] Dashboard shows 1 Active Project, 1 Recent Generation
- [x] Council of Five page shows 5 agents, 16 LLM providers
- [x] Dialect Lab shows 22 dialects, 3 agents, Hassania priority
- [x] All 21 navigation links accessible

### F) Safety Controls (IMPLEMENTED)
- [x] Rate limiting: server/_core/rateLimit.ts
  - General: 100 req/min, Generation: 20 req/min, Upload: 10 req/min, Auth: 5 req/min
- [x] Upload limits: server/_core/uploadLimits.ts
  - Images: 10MB, Audio: 16MB, Video: 50MB, Documents: 5MB, Code: 1MB
- [x] Server-side enforcement with 429/413 responses

### G) Access Policy (IMPLEMENTED)
- [x] Staff allowlist: server/_core/allowlist.ts
- [x] Access levels: owner, admin, staff, readonly
- [x] Owner loaded from ENV.ownerOpenId
- [x] Confidential internal-only status confirmed

### Evidence Document
- [x] GATE_EVIDENCE.md created with complete proof pack


## Gatekeeper Gate 2: Allowlist Enforcement (COMPLETED)

### Allowlist Wiring
- [x] Wire allowlist enforcement in server/_core/context.ts
- [x] Call validateAccess(openId) after OAuth user identification
- [x] Return 403 FORBIDDEN for non-allowlisted users via protectedProcedure
- [x] Log all access attempts with logAccessAttempt()

### Behavioral Proofs
- [x] Owner access proof: Server logs show `"allowed":true,"accessLevel":"owner"`
- [x] DB isolation proof: User B (userId=1000) cannot access User A (userId=1) project
- [x] SQL enforcement: `WHERE id = 1 AND userId = 1000` returns empty result

### Verification Commands (New RC)
- [x] pnpm test: 416 tests passing (1.98s)
- [x] pnpm check: No TypeScript errors
- [x] pnpm build: Success (2.1MB JS, 164KB CSS)
- [x] pnpm audit --prod: No vulnerabilities
- [x] gitleaks detect -v: No leaks found

### New RC
- [x] RC commit hash to be created after checkpoint
- [x] Timestamp corrected to December 26, 2025

## Gate 3: Audit Trail & Forensic Recovery
### A) Audit Log Data Model
- [x] Create audit_logs table with all required fields
- [x] Fields: id, timestamp, userId, openIdMasked, role, action, resourceType, resourceId, requestId, ip, userAgent, metaJson, status, errorCode, errorMessage
- [x] Never store secrets, raw tokens, or API keys
- [x] Store only masked openId, not full openId
### B) Correlation ID (requestId)
- [x] Implement middleware that generates requestId per request
- [x] Honor x-request-id header if present
- [x] Inject requestId into server logs
- [x] Inject requestId into ctx for tRPC procedures
- [x] Inject requestId into every audit log entry
### C) Audit Coverage (minimum events)
- [x] Auth: allowlist allowed (success)
- [x] Auth: allowlist denied (403) with reason + endpoint
- [x] Projects: create / update / delete
- [x] Generations: generation request
- [x] Generations: generation completion (even if mocked)
- [x] Generations: failures + error messages (redacted)
- [x] Settings: any change to allowlist or keys (log "changed" but never value)
### D) Export (admin-only)
- [x] Add admin-only endpoint: GET /api/admin/audit/export
- [x] Support days parameter (e.g., ?days=7)
- [x] Support filters: userId, action, status, from, to
- [x] Return JSON or CSV
### E) Evidence for Gatekeeper
- [x] SQL/Drizzle schema for audit_logs
- [x] Raw log line showing requestId
- [x] Audit log row: denied auth attempt (403)
- [x] Audit log row: project create
- [x] Audit log row: generation request
- [x] Command outputs: pnpm test, pnpm check, pnpm build, pnpm audit --prod, gitleaks detect -v
- [x] New RC hash + freeze statement


## Gate 4: Audit Coverage Completeness

- [x] PROJECT_UPDATE logged (success + fail)
- [x] PROJECT_DELETE logged (success + fail)
- [x] PROJECT_GET logged (success + fail)
- [x] GENERATION_FAILED logged with errorCode + errorMessage
- [x] SETTINGS_UPDATE logged (admin/owner-only)
- [x] ALLOWLIST_CHANGE logged (admin/owner-only)
- [x] API_KEY_CHANGE logged (admin/owner-only)
- [x] Export usage audited (audit export generates audit event)
- [x] No "no-request-id" events - every request gets requestId
- [x] All tests pass
- [x] RC checkpoint saved


## Gate 5: Real-time Audit Alerts
- [x] Create audit alert service with rate limiting
- [x] Implement deduplication (same event type within window)
- [x] Wire AUTH_DENIED alerts (owner-only)
- [x] Wire GENERATION_FAILED alerts (owner-only)
- [x] Wire API_KEY_CHANGE alerts (owner-only)
- [x] Wire ALLOWLIST_CHANGE alerts (owner-only)
- [x] Behavioral proof with requestId correlation
- [x] All tests pass
- [x] RC checkpoint saved

## Gate 6: Retention + Export Integrity
- [x] Implement 90-day retention policy
- [x] Add safety check to never delete within retention window
- [x] Proof retention preserves recent logs
- [x] Export correctness tests (filters work correctly)
- [x] Export pagination tests
- [x] Export role checks (owner/admin only)
- [x] Index performance verification (EXPLAIN)
- [x] Timing benchmarks for common queries
- [x] All tests pass
- [x] RC checkpoint saved

## Gate 7: Audit Viewer UI
- [x] Admin-only audit viewer page
- [ ] Filter by date range
- [ ] Filter by action type
- [ ] Filter by status (success/fail)
- [ ] Filter by userId/openIdMasked
- [ ] Filter by requestId
- [x] Export button calling existing export endpoint
- [x] RequestId drill-down showing correlation chain
- [ ] Screenshot: non-admin denied access
- [ ] Screenshot: owner viewing filtered logs
- [ ] Screenshot: requestId drill-down with full chain
- [ ] RC checkpoint saved
