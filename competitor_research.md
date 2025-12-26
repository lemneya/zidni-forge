# AI Code Generation Competitor Research

## Data Collected: December 2024

### 1. Cursor AI
- **Pricing**: Free (Hobby), $20/mo (Pro), $60/mo (Pro+), $200/mo (Ultra)
- **Teams**: $40/user/mo
- **Key Features**:
  - AI-powered IDE (VS Code fork)
  - Agent mode with background agents
  - Tab completions (unlimited on Pro)
  - Multi-model support (OpenAI, Claude, Gemini)
  - Maximum context windows
  - Bugbot add-on ($40/user/mo)
- **Limitations**:
  - Can lag with large codebases
  - Struggles with long multi-turn conversations
  - Sometimes forgets project context
  - VS Code-only (desktop app)

### 2. Bolt.new (StackBlitz)
- **Pricing**: Free, $25/mo (Pro), $30/user/mo (Teams)
- **Key Features**:
  - Full-stack app builder in browser
  - WebContainers for instant execution
  - 10M tokens/month on Pro
  - Website hosting included
  - Custom domains
  - Unlimited databases
  - Token rollover
- **Limitations**:
  - 300K daily token limit on free
  - Bolt branding on free sites
  - 10MB file upload on free
  - UI-focused, less backend depth

### 3. Lovable.dev
- **Pricing**: Free, $25/mo (Pro), $50/mo (Business)
- **Key Features**:
  - Credit-based system (100 credits/mo on Pro)
  - 5 daily credits (up to 150/month)
  - Unlimited collaborators
  - Custom domains
  - Cloud hosting
  - Design templates
  - SSO on Business
- **Limitations**:
  - Credit system can be limiting
  - 5 daily credits cap even on Pro
  - Public projects only on free
  - Less control over code

### 4. GitHub Copilot
- **Pricing**: Free, $10/mo (Pro), $39/mo (Pro+)
- **Business**: $19/user/mo, Enterprise custom
- **Key Features**:
  - Coding agent (assigns issues, creates PRs)
  - Unlimited agent mode with GPT-5 mini
  - Unlimited code completions on Pro
  - Access to Claude Sonnet 4/4.5, GPT-5, Gemini 2.5 Pro
  - 300 premium requests/month (Pro)
  - Code review in editor
  - Multi-IDE support (VS Code, JetBrains, Xcode, etc.)
  - MCP server integration
- **Limitations**:
  - 50 requests/month on free
  - 2,000 completions/month on free
  - Premium requests limited
  - IDE-integrated only (no standalone)

### 5. Replit Agent
- **Pricing**: Free (Starter), $20/mo (Core), $35/user/mo (Teams)
- **Key Features**:
  - Full Replit Agent access on Core
  - $25 monthly credits included
  - Private and public apps
  - Access to latest models
  - Publish and host live apps
  - Autonomous long builds
  - 4 vCPUs, 8GB RAM on Core
- **Limitations**:
  - Limited agent on free
  - Pay-as-you-go for additional usage
  - Can get expensive with heavy use
  - $350/day possible with heavy agent use

### 6. v0 by Vercel
- **Pricing**: Free ($5 credits), $20/mo (Premium), $30/user/mo (Team)
- **Key Features**:
  - UI component generation
  - Deploy to Vercel
  - Design Mode visual editing
  - GitHub sync
  - Figma import on Premium
  - Multiple model tiers (Mini, Pro, Max)
- **Model Pricing**:
  - v0 Mini: $0.50/$2.50 per 1M tokens (in/out)
  - v0 Pro: $1.50/$7.50 per 1M tokens
  - v0 Max: $3.50/$17.50 per 1M tokens
- **Limitations**:
  - 7 messages/day on free
  - UI-focused, not full-stack
  - Credit-based system
  - Vercel ecosystem lock-in

### 7. Devin AI (Cognition)
- **Pricing**: $20 pay-as-you-go (Core), $500/mo (Team), Enterprise custom
- **Key Features**:
  - Autonomous AI software engineer
  - Devin IDE
  - Ask Devin, Devin Wiki, Devin API
  - Learns over time
  - Up to 10 concurrent sessions
  - 250 ACUs included on Team
  - Fine-tuning available (Enterprise)
- **Limitations**:
  - ~15% task completion rate reported
  - $500/mo is expensive
  - ACU-based pricing unpredictable
  - Can overcomplicate simple tasks
  - Tunnel vision issues

### 8. Manus AI (Me - for comparison)
- **Pricing**: Free (included with Manus subscription)
- **Key Features**:
  - Autonomous agent with VM sandbox
  - Full internet access
  - Code execution
  - Web browsing
  - File management
  - Multi-modal (text, images, code)
  - Asynchronous operation
- **Limitations**:
  - Non-deterministic outputs
  - Can be slow on complex tasks
  - Limited GUI interaction
  - Context retention issues on long tasks
  - System crashes on highly complex tasks

### 9. Claude Artifacts (Anthropic)
- **Pricing**: Free (Claude.ai), $20/mo (Pro)
- **Key Features**:
  - In-chat code generation
  - Live preview of HTML/React
  - App hosting and sharing
  - No setup required
- **Limitations**:
  - Single-file focus
  - No backend/database
  - No deployment pipeline
  - Limited to simple apps
  - No version control

## Key Differentiators Summary

| Feature | Cursor | Bolt | Lovable | Copilot | Replit | v0 | Devin | Manus | Zidni Forge |
|---------|--------|------|---------|---------|--------|----|----|-------|-------------|
| Price (Pro) | $20/mo | $25/mo | $25/mo | $10/mo | $20/mo | $20/mo | $500/mo | Free* | Free** |
| Full-stack | Partial | Yes | Yes | Partial | Yes | No | Yes | Yes | Yes |
| Hosting | No | Yes | Yes | No | Yes | Yes | No | Yes | Yes |
| Multi-LLM | Yes | No | No | Yes | Yes | Yes | No | Yes | Yes (16+) |
| Constitutional AI | No | No | No | No | No | No | No | No | Yes |
| Learning System | No | No | No | No | No | No | Yes | No | Yes |
| Multi-Agent | No | No | No | No | No | No | No | No | Yes |
| Code Sandbox | No | Yes | Yes | No | Yes | No | Yes | Yes | Yes |
| Voice Input | No | No | No | No | No | No | No | No | Yes |

*Included with Manus subscription
**Zidni Forge is a project built on Manus platform
