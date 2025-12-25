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

## Phase 2: Council of Five + Reflexion (Future)
- [ ] Five agent personas (Sage, Critic, Builder, Guard, User Proxy)
- [ ] Debate protocol implementation
- [ ] Voting and consensus system
- [ ] Reflexion engine for self-correction
- [ ] Debate transcript viewer

## Phase 3: App DNA + Personal DSL (Future)
- [ ] App DNA profile storage
- [ ] Pattern learning from past generations
- [ ] Preference extraction
- [ ] Personal DSL parser
- [ ] DSL syntax highlighting

## Phase 4: Capability Router (Future)
- [ ] MiniMax integration for media
- [ ] Task decomposition engine
- [ ] Parallel execution for media generation
- [ ] Asset assembly into projects

## Phase 5: Version Manager (Future)
- [ ] Semantic versioning for generations
- [ ] Branching support
- [ ] Rollback functionality
- [ ] Version comparison view
- [ ] Merge capabilities
