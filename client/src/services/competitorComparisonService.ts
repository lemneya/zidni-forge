// Competitor Comparison Service
// Data-driven comparison of AI code generation platforms

export interface PricingTier {
  name: string;
  price: number | string;
  period: 'month' | 'year' | 'one-time' | 'custom';
  features: string[];
}

export interface Platform {
  id: string;
  name: string;
  logo: string;
  tagline: string;
  description: string;
  website: string;
  category: 'ide-assistant' | 'app-builder' | 'autonomous-agent';
  pricing: {
    free: PricingTier | null;
    pro: PricingTier;
    team: PricingTier | null;
    enterprise: PricingTier | null;
  };
  features: {
    multiLlm: { supported: boolean; count?: number; details?: string };
    constitutionalAi: { supported: boolean; details?: string };
    learningSystem: { supported: boolean; details?: string };
    multiAgent: { supported: boolean; count?: number; details?: string };
    codeSandbox: { supported: boolean; details?: string };
    voiceCommands: { supported: boolean; languages?: number; details?: string };
    agentScoring: { supported: boolean; details?: string };
    hosting: { supported: boolean; details?: string };
    database: { supported: boolean; details?: string };
    codeCompletion: { supported: boolean; details?: string };
    codeReview: { supported: boolean; details?: string };
    gitIntegration: { supported: boolean; details?: string };
    teamCollaboration: { supported: boolean; details?: string };
    customDomains: { supported: boolean; details?: string };
    figmaImport: { supported: boolean; details?: string };
  };
  pros: string[];
  cons: string[];
  bestFor: string[];
  notIdealFor: string[];
  uniqueFeatures: string[];
}

export interface UseCase {
  id: string;
  name: string;
  description: string;
  icon: string;
  recommendedPlatform: string;
  reason: string;
  alternatives: { platform: string; reason: string }[];
}

// Platform Data
export const platforms: Platform[] = [
  {
    id: 'zidni-forge',
    name: 'Zidni Forge',
    logo: '⚡',
    tagline: 'Disciplined AI Development with Constitutional Guardrails',
    description: 'The only AI development platform with Constitutional AI guardrails, multi-agent collaboration, and a learning system that adapts to your coding style.',
    website: 'https://zidniforge.com',
    category: 'autonomous-agent',
    pricing: {
      free: {
        name: 'Free',
        price: 0,
        period: 'month',
        features: ['Full access (included with Manus)', 'All features available', 'No token limits', 'Constitutional AI', 'Multi-agent collaboration']
      },
      pro: {
        name: 'Included',
        price: 0,
        period: 'month',
        features: ['Everything in Free', 'Included with Manus subscription']
      },
      team: null,
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Custom deployment', 'Priority support', 'Custom integrations']
      }
    },
    features: {
      multiLlm: { supported: true, count: 16, details: 'OpenAI, Anthropic, Google, Zhipu GLM-4, DeepSeek, Mistral, Groq, Together, MiniMax, and more' },
      constitutionalAi: { supported: true, details: 'Pre-emptive guardrails that enforce rules BEFORE code is generated' },
      learningSystem: { supported: true, details: 'App DNA learns your preferences, patterns, and coding style over time' },
      multiAgent: { supported: true, count: 10, details: 'Coordinator, Frontend, Backend, Testing, DevOps, UX, Security, Database, Architecture, Documentation' },
      codeSandbox: { supported: true, details: 'Full code execution with auto-fix loop' },
      voiceCommands: { supported: true, languages: 17, details: 'Voice input in 17 languages including Arabic, Chinese, Spanish' },
      agentScoring: { supported: true, details: 'Elo ratings, benchmarks, and leaderboard for LLM comparison' },
      hosting: { supported: true, details: 'Built-in hosting via Manus platform' },
      database: { supported: true, details: 'Full database integration with schema management' },
      codeCompletion: { supported: true, details: 'AI-powered completions with context awareness' },
      codeReview: { supported: true, details: 'Council of Five debate system reviews code decisions' },
      gitIntegration: { supported: true, details: 'GitHub integration for version control' },
      teamCollaboration: { supported: true, details: 'Multi-user collaboration support' },
      customDomains: { supported: true, details: 'Custom domain support via Manus' },
      figmaImport: { supported: false }
    },
    pros: [
      'Only platform with Constitutional AI guardrails',
      '16+ LLM providers - most flexibility',
      'Multi-agent collaboration with 10 specialists',
      'App DNA learning system adapts to your style',
      'Agent scoring with Elo ratings',
      'Voice commands in 17 languages',
      '$0 additional cost (included with Manus)',
      'DNA Bank with production-ready templates'
    ],
    cons: [
      'Slower than IDE assistants for quick completions',
      'Inherits Manus limitations (non-deterministic outputs)',
      'Context retention issues on very long tasks',
      'Overkill for simple autocomplete needs',
      'Learning curve for all features'
    ],
    bestFor: [
      'Production code with quality guardrails',
      'Teams enforcing coding standards',
      'Multi-LLM experimentation',
      'Arabic/RTL development',
      'Projects requiring architectural discipline'
    ],
    notIdealFor: [
      'Quick code completion only',
      'Instant prototyping demos',
      'Simple autocomplete needs'
    ],
    uniqueFeatures: [
      'Constitutional Gatekeeper',
      'Council of Five Debate System',
      'DNA Bank with Perfect 10 Templates',
      'Solution Blocks Library',
      'Violation Tracking & Learning',
      'Voice Cloning for Agents'
    ]
  },
  {
    id: 'github-copilot',
    name: 'GitHub Copilot',
    logo: '🐙',
    tagline: 'Your AI pair programmer',
    description: 'The most widely adopted AI coding assistant, deeply integrated with GitHub and supporting multiple IDEs.',
    website: 'https://github.com/features/copilot',
    category: 'ide-assistant',
    pricing: {
      free: {
        name: 'Free',
        price: 0,
        period: 'month',
        features: ['50 agent/chat requests/month', '2,000 completions/month', 'Access to Haiku 4.5, GPT-4.1']
      },
      pro: {
        name: 'Pro',
        price: 10,
        period: 'month',
        features: ['Unlimited agent mode with GPT-5 mini', 'Unlimited code completions', 'Coding agent', 'Code review', '300 premium requests/month']
      },
      team: {
        name: 'Business',
        price: 19,
        period: 'month',
        features: ['Everything in Pro', 'Organization-wide policies', 'Audit logs', 'IP indemnity']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Everything in Business', 'Custom models', 'Advanced security']
      }
    },
    features: {
      multiLlm: { supported: true, count: 15, details: 'Claude, GPT-5, Gemini 2.5 Pro, and more' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: false },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: false },
      database: { supported: false },
      codeCompletion: { supported: true, details: 'Industry-leading autocomplete' },
      codeReview: { supported: true, details: 'PR reviews and in-editor reviews' },
      gitIntegration: { supported: true, details: 'Deep GitHub integration' },
      teamCollaboration: { supported: true, details: 'Organization-wide deployment' },
      customDomains: { supported: false },
      figmaImport: { supported: false }
    },
    pros: [
      'Best IDE integration (VS Code, JetBrains, Xcode, etc.)',
      'Most affordable at $10/month',
      'Fastest code completion',
      'Coding agent creates PRs from issues',
      'Deep GitHub integration',
      'Free for students and open source maintainers'
    ],
    cons: [
      'No Constitutional AI guardrails',
      'No learning system',
      'No code sandbox',
      'No hosting included',
      'Limited to IDE context'
    ],
    bestFor: [
      'Daily code completion',
      'Quick inline suggestions',
      'GitHub-centric workflows',
      'Budget-conscious developers'
    ],
    notIdealFor: [
      'Full-stack app generation',
      'Enforcing coding standards',
      'Non-IDE workflows'
    ],
    uniqueFeatures: [
      'Coding Agent (assigns issues, creates PRs)',
      'Copilot CLI',
      'GitHub Spark (Pro+)'
    ]
  },
  {
    id: 'cursor',
    name: 'Cursor',
    logo: '▶️',
    tagline: 'The AI Code Editor',
    description: 'A VS Code fork built from the ground up for AI-assisted coding with deep codebase understanding.',
    website: 'https://cursor.com',
    category: 'ide-assistant',
    pricing: {
      free: {
        name: 'Hobby',
        price: 0,
        period: 'month',
        features: ['One-week Pro trial', 'Limited Agent requests', 'Limited Tab completions']
      },
      pro: {
        name: 'Pro',
        price: 20,
        period: 'month',
        features: ['Extended Agent limits', 'Unlimited Tab completions', 'Background Agents', 'Maximum context windows']
      },
      team: {
        name: 'Teams',
        price: 40,
        period: 'month',
        features: ['Everything in Pro', 'Centralized billing', 'Usage analytics', 'SAML/OIDC SSO']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Everything in Teams', 'Pooled usage', 'AI code tracking API']
      }
    },
    features: {
      multiLlm: { supported: true, count: 3, details: 'OpenAI, Claude, Gemini' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: false },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: false },
      database: { supported: false },
      codeCompletion: { supported: true, details: 'Unlimited on Pro' },
      codeReview: { supported: true, details: 'Bugbot add-on ($40/user/mo)' },
      gitIntegration: { supported: true, details: 'Full Git support' },
      teamCollaboration: { supported: true, details: 'Team billing and analytics' },
      customDomains: { supported: false },
      figmaImport: { supported: false }
    },
    pros: [
      'Best codebase understanding',
      'Background Agents for parallel tasks',
      'Maximum context windows',
      'Familiar VS Code interface',
      'Multi-file refactoring'
    ],
    cons: [
      'Desktop app only',
      'Can lag with large codebases',
      'Forgets context in long sessions',
      'Bugbot costs extra ($40/mo)',
      'No hosting or deployment'
    ],
    bestFor: [
      'Large existing codebases',
      'Multi-file refactoring',
      'VS Code power users',
      'Complex code changes'
    ],
    notIdealFor: [
      'Quick prototyping',
      'Full-stack deployment',
      'Browser-based development'
    ],
    uniqueFeatures: [
      'Background Agents',
      'Codebase-aware context',
      'Bugbot code review add-on'
    ]
  },
  {
    id: 'bolt-new',
    name: 'Bolt.new',
    logo: '⚡',
    tagline: 'AI-powered website and app builder',
    description: 'Build and deploy full-stack web applications instantly with WebContainers technology.',
    website: 'https://bolt.new',
    category: 'app-builder',
    pricing: {
      free: {
        name: 'Free',
        price: 0,
        period: 'month',
        features: ['1M tokens/month', '300K daily limit', 'Public projects', 'Bolt branding', '10MB file upload']
      },
      pro: {
        name: 'Pro',
        price: 25,
        period: 'month',
        features: ['10M tokens/month', 'No daily limit', 'No branding', 'Private sites', '100MB uploads', 'Custom domains', 'Token rollover']
      },
      team: {
        name: 'Teams',
        price: 30,
        period: 'month',
        features: ['Everything in Pro', 'Centralized billing', 'Admin controls', 'Private NPM registries']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Everything in Teams', 'SSO', 'Audit logs', 'Custom SLAs']
      }
    },
    features: {
      multiLlm: { supported: false, details: 'Single model' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: true, details: 'WebContainers for instant execution' },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: true, details: 'Built-in hosting with custom domains' },
      database: { supported: true, details: 'Unlimited databases' },
      codeCompletion: { supported: true, details: 'AI-powered generation' },
      codeReview: { supported: false },
      gitIntegration: { supported: true, details: 'GitHub sync' },
      teamCollaboration: { supported: true, details: 'Team workspaces' },
      customDomains: { supported: true, details: 'On Pro plan' },
      figmaImport: { supported: false }
    },
    pros: [
      'Fastest prototyping (instant execution)',
      'WebContainers - no server round-trips',
      'Built-in hosting and databases',
      'Token rollover',
      'Polished, beginner-friendly UI'
    ],
    cons: [
      'Single LLM provider',
      'No Constitutional AI',
      'No learning system',
      'Token-based pricing can limit heavy use',
      'Less control over code architecture'
    ],
    bestFor: [
      'Rapid prototyping',
      'Quick demos',
      'Full-stack web apps',
      'Beginners'
    ],
    notIdealFor: [
      'Production code with strict standards',
      'Multi-LLM experimentation',
      'Complex backend systems'
    ],
    uniqueFeatures: [
      'WebContainers technology',
      'Instant execution',
      'Token rollover'
    ]
  },
  {
    id: 'lovable',
    name: 'Lovable.dev',
    logo: '💜',
    tagline: 'Build apps with AI, fast',
    description: 'AI app builder focused on speed and collaboration with a credit-based system.',
    website: 'https://lovable.dev',
    category: 'app-builder',
    pricing: {
      free: {
        name: 'Free',
        price: 0,
        period: 'month',
        features: ['5 daily credits (up to 30/month)', 'Public projects', 'Unlimited collaborators', '5 lovable.app domains']
      },
      pro: {
        name: 'Pro',
        price: 25,
        period: 'month',
        features: ['100 monthly credits', '5 daily credits (up to 150/month)', 'Credit rollovers', 'Custom domains', 'Remove badge']
      },
      team: {
        name: 'Business',
        price: 50,
        period: 'month',
        features: ['Everything in Pro', 'SSO', 'Personal Projects', 'Opt out of data training', 'Design templates']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Everything in Business', 'Dedicated support', 'Custom design systems']
      }
    },
    features: {
      multiLlm: { supported: false },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: true, details: 'Cloud-based execution' },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: true, details: 'lovable.app domains' },
      database: { supported: true, details: 'Database integration' },
      codeCompletion: { supported: true, details: 'AI-powered generation' },
      codeReview: { supported: false },
      gitIntegration: { supported: true, details: 'GitHub sync' },
      teamCollaboration: { supported: true, details: 'Unlimited collaborators' },
      customDomains: { supported: true, details: 'On Pro plan' },
      figmaImport: { supported: false }
    },
    pros: [
      'Unlimited collaborators even on free',
      'Credit rollover',
      'Clean, intuitive UI',
      'Good for team projects',
      'Student discount available'
    ],
    cons: [
      'Credit system can be limiting',
      '5 daily credit cap even on Pro',
      'No multi-LLM support',
      'No Constitutional AI',
      'Less code control'
    ],
    bestFor: [
      'Team collaboration',
      'Quick app building',
      'Students (50% discount)',
      'Simple web apps'
    ],
    notIdealFor: [
      'Heavy daily use',
      'Production systems',
      'Complex architectures'
    ],
    uniqueFeatures: [
      'Unlimited collaborators',
      'Student discount (50% off)',
      'Internal publish (Business)'
    ]
  },
  {
    id: 'v0',
    name: 'v0 by Vercel',
    logo: '▲',
    tagline: 'Generate UI with AI',
    description: 'Specialized AI tool for generating React/Next.js UI components with Vercel deployment.',
    website: 'https://v0.app',
    category: 'app-builder',
    pricing: {
      free: {
        name: 'Free',
        price: 0,
        period: 'month',
        features: ['$5 monthly credits', 'Deploy to Vercel', 'Design Mode', 'GitHub sync', '7 messages/day']
      },
      pro: {
        name: 'Premium',
        price: 20,
        period: 'month',
        features: ['$20 monthly credits', '$2 daily bonus', 'Figma import', '5x attachment limits']
      },
      team: {
        name: 'Team',
        price: 30,
        period: 'month',
        features: ['$30 credits/user', 'Centralized billing', 'Team collaboration']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Training opt-out', 'SAML SSO', 'Priority access']
      }
    },
    features: {
      multiLlm: { supported: true, count: 3, details: 'v0 Mini, Pro, Max models' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: true, details: 'Live preview' },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: true, details: 'Vercel deployment' },
      database: { supported: false },
      codeCompletion: { supported: true, details: 'UI component generation' },
      codeReview: { supported: false },
      gitIntegration: { supported: true, details: 'GitHub sync' },
      teamCollaboration: { supported: true, details: 'Team plans' },
      customDomains: { supported: true, details: 'Via Vercel' },
      figmaImport: { supported: true, details: 'On Premium plan' }
    },
    pros: [
      'Best for React/Next.js UI',
      'Figma import',
      'Seamless Vercel deployment',
      'Design Mode visual editing',
      'Multiple model tiers'
    ],
    cons: [
      'UI-focused only',
      'No backend generation',
      'Vercel ecosystem lock-in',
      '7 messages/day on free',
      'Credit-based pricing'
    ],
    bestFor: [
      'React/Next.js UI components',
      'Vercel users',
      'Frontend prototyping',
      'Design-to-code'
    ],
    notIdealFor: [
      'Full-stack apps',
      'Backend development',
      'Non-Vercel deployment'
    ],
    uniqueFeatures: [
      'Figma import',
      'Design Mode',
      'Vercel-native deployment'
    ]
  },
  {
    id: 'replit',
    name: 'Replit Agent',
    logo: '🔄',
    tagline: 'Build apps and sites with AI',
    description: 'Complete development environment with AI agent, hosting, and collaboration built-in.',
    website: 'https://replit.com',
    category: 'app-builder',
    pricing: {
      free: {
        name: 'Starter',
        price: 0,
        period: 'month',
        features: ['Agent trial', '10 dev apps', 'Public only', 'Limited build time']
      },
      pro: {
        name: 'Core',
        price: 20,
        period: 'month',
        features: ['Full Agent access', '$25 monthly credits', 'Private apps', 'Latest models', 'Autonomous long builds']
      },
      team: {
        name: 'Teams',
        price: 35,
        period: 'month',
        features: ['Everything in Core', '$40/mo credits', '50 Viewer seats', 'Private deployments']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Everything in Teams', 'SSO/SAML', 'SCIM', 'Custom pricing']
      }
    },
    features: {
      multiLlm: { supported: true, details: 'Access to latest models' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: true, details: 'Full development environment' },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: true, details: 'Built-in hosting and deployment' },
      database: { supported: true, details: 'Replit Database and PostgreSQL' },
      codeCompletion: { supported: true, details: 'AI-powered completions' },
      codeReview: { supported: false },
      gitIntegration: { supported: true, details: 'GitHub import' },
      teamCollaboration: { supported: true, details: 'Real-time collaboration' },
      customDomains: { supported: true, details: 'Custom domains supported' },
      figmaImport: { supported: false }
    },
    pros: [
      'Most polished all-in-one environment',
      'Full Agent access on Core',
      'Built-in hosting and databases',
      'Real-time collaboration',
      'Mobile app available'
    ],
    cons: [
      'Costs can spiral ($350/day reported)',
      'Pay-as-you-go for heavy use',
      'No Constitutional AI',
      'No learning system',
      'Credit-based beyond included amount'
    ],
    bestFor: [
      'All-in-one development',
      'Quick deployment',
      'Collaboration',
      'Learning to code'
    ],
    notIdealFor: [
      'Heavy daily use (cost)',
      'Production systems with strict standards',
      'Predictable budgeting'
    ],
    uniqueFeatures: [
      'Autonomous long builds',
      'Real-time multiplayer coding',
      'Mobile app'
    ]
  },
  {
    id: 'devin',
    name: 'Devin AI',
    logo: '🤖',
    tagline: 'The first AI software engineer',
    description: 'Fully autonomous AI software engineer that can work on tasks for hours without human intervention.',
    website: 'https://devin.ai',
    category: 'autonomous-agent',
    pricing: {
      free: null,
      pro: {
        name: 'Core',
        price: 20,
        period: 'one-time',
        features: ['Pay-as-you-go ($2.25/ACU)', 'Autonomous task completion', 'Devin IDE', 'Ask Devin', 'Devin Wiki', 'Up to 10 concurrent sessions']
      },
      team: {
        name: 'Team',
        price: 500,
        period: 'month',
        features: ['Everything in Core', '250 ACUs included', 'Unlimited concurrent sessions', 'Early feature access', 'Dedicated Slack support']
      },
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Everything in Team', 'Custom Devins (fine-tuning)', 'VPC deployment', 'SAML SSO', 'Advanced mode']
      }
    },
    features: {
      multiLlm: { supported: false, details: 'Single model' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: true, details: 'Fine-tuning on Enterprise' },
      multiAgent: { supported: false },
      codeSandbox: { supported: true, details: 'Devin IDE' },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: false },
      database: { supported: true, details: 'Can work with databases' },
      codeCompletion: { supported: true, details: 'Full code generation' },
      codeReview: { supported: false },
      gitIntegration: { supported: true, details: 'Creates PRs' },
      teamCollaboration: { supported: true, details: 'Share sessions' },
      customDomains: { supported: false },
      figmaImport: { supported: false }
    },
    pros: [
      'Most autonomous operation',
      'Can work for hours unattended',
      'Learns over time',
      'Fine-tuning available (Enterprise)',
      'Devin IDE and Wiki'
    ],
    cons: [
      '~15% task completion rate reported',
      '$500/month for Team is expensive',
      'ACU pricing unpredictable',
      'Can overcomplicate simple tasks',
      'Tunnel vision issues'
    ],
    bestFor: [
      'Long-running autonomous tasks',
      'Large-scale refactoring',
      'Repetitive migrations',
      'Enterprises with budget'
    ],
    notIdealFor: [
      'Quick tasks',
      'Budget-conscious teams',
      'Tasks requiring high reliability',
      'Simple code changes'
    ],
    uniqueFeatures: [
      'Fully autonomous operation',
      'Custom Devins (fine-tuning)',
      'Devin Wiki knowledge base',
      'Advanced mode'
    ]
  },
  {
    id: 'manus',
    name: 'Manus AI',
    logo: '🖐️',
    tagline: 'Turns thoughts into actions',
    description: 'General AI agent with full VM sandbox, internet access, and multi-modal capabilities.',
    website: 'https://manus.im',
    category: 'autonomous-agent',
    pricing: {
      free: {
        name: 'Free Trial',
        price: 0,
        period: 'month',
        features: ['Limited access', 'Try all features']
      },
      pro: {
        name: 'Subscription',
        price: 'Varies',
        period: 'month',
        features: ['Full VM sandbox', 'Internet access', 'Multi-modal', 'Asynchronous operation']
      },
      team: null,
      enterprise: {
        name: 'Enterprise',
        price: 'Custom',
        period: 'custom',
        features: ['Custom deployment', 'Priority support']
      }
    },
    features: {
      multiLlm: { supported: false, details: 'Single model' },
      constitutionalAi: { supported: false },
      learningSystem: { supported: false },
      multiAgent: { supported: false },
      codeSandbox: { supported: true, details: 'Full VM sandbox' },
      voiceCommands: { supported: false },
      agentScoring: { supported: false },
      hosting: { supported: true, details: 'Built-in hosting' },
      database: { supported: true, details: 'Database support' },
      codeCompletion: { supported: true, details: 'Full code generation' },
      codeReview: { supported: false },
      gitIntegration: { supported: true, details: 'GitHub CLI integration' },
      teamCollaboration: { supported: false },
      customDomains: { supported: true, details: 'Custom domain support' },
      figmaImport: { supported: false }
    },
    pros: [
      'Full VM sandbox with internet',
      'Asynchronous operation',
      'Multi-modal (text, images, code)',
      'No per-token pricing anxiety',
      'Can browse web and execute code'
    ],
    cons: [
      'Non-deterministic outputs',
      'Context retention issues',
      'Slower than IDE assistants',
      'System instability on complex tasks',
      'Limited GUI interaction'
    ],
    bestFor: [
      'Complex multi-step tasks',
      'Research and analysis',
      'Full-stack development',
      'Tasks requiring internet access'
    ],
    notIdealFor: [
      'Quick code completion',
      'Instant prototyping',
      'Tasks requiring consistency'
    ],
    uniqueFeatures: [
      'Full VM sandbox',
      'Asynchronous operation',
      'Web browsing capability',
      'Multi-modal understanding'
    ]
  }
];

// Use Cases
export const useCases: UseCase[] = [
  {
    id: 'quick-completion',
    name: 'Quick Code Completion',
    description: 'Need fast inline suggestions while coding',
    icon: '⚡',
    recommendedPlatform: 'github-copilot',
    reason: 'Fastest IDE integration at $10/month with unlimited completions',
    alternatives: [
      { platform: 'cursor', reason: 'Better codebase understanding but $20/month' },
      { platform: 'zidni-forge', reason: 'Overkill for simple completion needs' }
    ]
  },
  {
    id: 'rapid-prototype',
    name: 'Rapid Prototyping',
    description: 'Build a working demo in minutes',
    icon: '🚀',
    recommendedPlatform: 'bolt-new',
    reason: 'Instant execution with WebContainers, fastest time to demo',
    alternatives: [
      { platform: 'lovable', reason: 'Good for team collaboration' },
      { platform: 'replit', reason: 'All-in-one but can get expensive' }
    ]
  },
  {
    id: 'production-code',
    name: 'Production Code with Standards',
    description: 'Build production-ready code with enforced quality',
    icon: '🏭',
    recommendedPlatform: 'zidni-forge',
    reason: 'Only platform with Constitutional AI guardrails and learning system',
    alternatives: [
      { platform: 'cursor', reason: 'Good for existing codebases' },
      { platform: 'devin', reason: 'Autonomous but expensive and unreliable' }
    ]
  },
  {
    id: 'ui-components',
    name: 'React/Next.js UI Components',
    description: 'Generate frontend UI components',
    icon: '🎨',
    recommendedPlatform: 'v0',
    reason: 'Specialized for React/Next.js with Figma import',
    alternatives: [
      { platform: 'bolt-new', reason: 'Full-stack but less UI-focused' },
      { platform: 'lovable', reason: 'Good general app builder' }
    ]
  },
  {
    id: 'large-codebase',
    name: 'Large Codebase Refactoring',
    description: 'Work with existing large projects',
    icon: '📚',
    recommendedPlatform: 'cursor',
    reason: 'Best codebase understanding and multi-file refactoring',
    alternatives: [
      { platform: 'devin', reason: 'Can handle large migrations but expensive' },
      { platform: 'github-copilot', reason: 'Good but less context awareness' }
    ]
  },
  {
    id: 'multi-llm',
    name: 'Multi-LLM Experimentation',
    description: 'Compare and use different AI models',
    icon: '🔬',
    recommendedPlatform: 'zidni-forge',
    reason: '16+ LLM providers with agent scoring and Elo ratings',
    alternatives: [
      { platform: 'github-copilot', reason: '15+ models but no scoring' },
      { platform: 'cursor', reason: 'Only 3 providers' }
    ]
  },
  {
    id: 'autonomous-tasks',
    name: 'Long Autonomous Tasks',
    description: 'Tasks that run for hours without intervention',
    icon: '🤖',
    recommendedPlatform: 'devin',
    reason: 'Most autonomous operation, can work unattended',
    alternatives: [
      { platform: 'manus', reason: 'Asynchronous but less specialized' },
      { platform: 'zidni-forge', reason: 'Collaborative mode offers middle ground' }
    ]
  },
  {
    id: 'team-standards',
    name: 'Team with Coding Standards',
    description: 'Enforce consistent coding practices across team',
    icon: '👥',
    recommendedPlatform: 'zidni-forge',
    reason: 'Constitutional AI enforces rules automatically, App DNA learns team patterns',
    alternatives: [
      { platform: 'cursor', reason: 'Teams plan but no rule enforcement' },
      { platform: 'github-copilot', reason: 'Organization policies but limited' }
    ]
  },
  {
    id: 'arabic-rtl',
    name: 'Arabic/RTL Development',
    description: 'Build apps with Arabic or RTL support',
    icon: '🌍',
    recommendedPlatform: 'zidni-forge',
    reason: 'DNA Bank includes Arabic RTL + Localization template',
    alternatives: [
      { platform: 'bolt-new', reason: 'Can build RTL but no templates' },
      { platform: 'lovable', reason: 'General builder, manual RTL setup' }
    ]
  },
  {
    id: 'budget-conscious',
    name: 'Budget-Conscious Development',
    description: 'Maximize value with limited budget',
    icon: '💰',
    recommendedPlatform: 'github-copilot',
    reason: '$10/month for unlimited completions, free for students',
    alternatives: [
      { platform: 'zidni-forge', reason: '$0 if you have Manus subscription' },
      { platform: 'bolt-new', reason: 'Free tier with 1M tokens/month' }
    ]
  }
];

// Helper functions
export function getPlatformById(id: string): Platform | undefined {
  return platforms.find(p => p.id === id);
}

export function getPlatformsByCategory(category: Platform['category']): Platform[] {
  return platforms.filter(p => p.category === category);
}

export function getUseCaseById(id: string): UseCase | undefined {
  return useCases.find(u => u.id === id);
}

export function comparePlatforms(id1: string, id2: string): {
  platform1: Platform;
  platform2: Platform;
  featureComparison: {
    feature: string;
    platform1Value: string;
    platform2Value: string;
    winner: string | null;
  }[];
} | null {
  const p1 = getPlatformById(id1);
  const p2 = getPlatformById(id2);
  
  if (!p1 || !p2) return null;
  
  const featureKeys = Object.keys(p1.features) as (keyof Platform['features'])[];
  
  const featureComparison = featureKeys.map(key => {
    const f1 = p1.features[key];
    const f2 = p2.features[key];
    
    let winner: string | null = null;
    if (f1.supported && !f2.supported) winner = p1.id;
    else if (!f1.supported && f2.supported) winner = p2.id;
    else if (f1.supported && f2.supported) {
      // Both supported, compare details
      if ('count' in f1 && 'count' in f2 && f1.count && f2.count) {
        winner = f1.count > f2.count ? p1.id : f2.count > f1.count ? p2.id : null;
      }
    }
    
    return {
      feature: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
      platform1Value: f1.supported ? (f1.details || 'Yes') : 'No',
      platform2Value: f2.supported ? (f2.details || 'Yes') : 'No',
      winner
    };
  });
  
  return { platform1: p1, platform2: p2, featureComparison };
}

export function calculateMonthlyCost(
  platformId: string,
  options: {
    users?: number;
    tier?: 'free' | 'pro' | 'team' | 'enterprise';
  }
): number | string {
  const platform = getPlatformById(platformId);
  if (!platform) return 0;
  
  const { users = 1, tier = 'pro' } = options;
  const pricingTier = platform.pricing[tier];
  
  if (!pricingTier) return 'N/A';
  if (typeof pricingTier.price === 'string') return pricingTier.price;
  
  // Team pricing is per user
  if (tier === 'team' && platform.pricing.team) {
    return pricingTier.price * users;
  }
  
  return pricingTier.price;
}

export function getRecommendation(answers: {
  primaryUse: string;
  budget: 'free' | 'low' | 'medium' | 'high';
  teamSize: 'solo' | 'small' | 'large';
  codeQuality: 'fast' | 'balanced' | 'strict';
  existingCodebase: boolean;
}): {
  recommended: Platform;
  reason: string;
  alternatives: { platform: Platform; reason: string }[];
} {
  const { primaryUse, budget, codeQuality, existingCodebase } = answers;
  
  // Logic for recommendations
  if (codeQuality === 'strict') {
    return {
      recommended: getPlatformById('zidni-forge')!,
      reason: 'Only platform with Constitutional AI guardrails for strict code quality',
      alternatives: [
        { platform: getPlatformById('cursor')!, reason: 'Good for existing codebases' }
      ]
    };
  }
  
  if (existingCodebase) {
    return {
      recommended: getPlatformById('cursor')!,
      reason: 'Best codebase understanding for existing projects',
      alternatives: [
        { platform: getPlatformById('github-copilot')!, reason: 'More affordable option' }
      ]
    };
  }
  
  if (budget === 'free') {
    return {
      recommended: getPlatformById('github-copilot')!,
      reason: 'Best free tier with 2,000 completions/month',
      alternatives: [
        { platform: getPlatformById('bolt-new')!, reason: '1M tokens/month free' }
      ]
    };
  }
  
  if (primaryUse === 'prototype') {
    return {
      recommended: getPlatformById('bolt-new')!,
      reason: 'Fastest prototyping with instant execution',
      alternatives: [
        { platform: getPlatformById('lovable')!, reason: 'Good for team collaboration' }
      ]
    };
  }
  
  // Default recommendation
  return {
    recommended: getPlatformById('zidni-forge')!,
    reason: 'Best overall value with Constitutional AI, multi-agent, and learning system',
    alternatives: [
      { platform: getPlatformById('github-copilot')!, reason: 'Best for quick completions' },
      { platform: getPlatformById('bolt-new')!, reason: 'Best for rapid prototyping' }
    ]
  };
}
