import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { 
  Users, 
  MessageSquare, 
  Vote, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Loader2,
  Play,
  History,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  MinusCircle,
  ArrowLeft,
  ChevronDown,
  Settings2,
  Cpu,
  Zap,
  Brain
} from "lucide-react";
import { Link, useParams } from "wouter";

// Agent emoji mapping
const AGENT_EMOJIS: Record<string, string> = {
  sage: "🧙",
  critic: "🔍",
  builder: "🔨",
  guard: "🛡️",
  advocate: "👤"
};

const AGENT_COLORS: Record<string, string> = {
  sage: "text-purple-400 bg-purple-500/20 border-purple-500/30",
  critic: "text-red-400 bg-red-500/20 border-red-500/30",
  builder: "text-amber-400 bg-amber-500/20 border-amber-500/30",
  guard: "text-blue-400 bg-blue-500/20 border-blue-500/30",
  advocate: "text-green-400 bg-green-500/20 border-green-500/30"
};

const POSITION_ICONS: Record<string, React.ReactNode> = {
  support: <ThumbsUp className="w-4 h-4 text-green-400" />,
  oppose: <ThumbsDown className="w-4 h-4 text-red-400" />,
  modify: <AlertCircle className="w-4 h-4 text-amber-400" />,
  abstain: <MinusCircle className="w-4 h-4 text-gray-400" />
};

const VOTE_ICONS: Record<string, React.ReactNode> = {
  approve: <CheckCircle className="w-5 h-5 text-green-400" />,
  reject: <XCircle className="w-5 h-5 text-red-400" />,
  approve_with_changes: <AlertCircle className="w-5 h-5 text-amber-400" />,
  abstain: <MinusCircle className="w-5 h-5 text-gray-400" />
};

const SPEED_BADGES: Record<string, { color: string; icon: React.ReactNode }> = {
  fast: { color: "text-green-400 bg-green-500/20", icon: <Zap className="w-3 h-3" /> },
  medium: { color: "text-amber-400 bg-amber-500/20", icon: <Cpu className="w-3 h-3" /> },
  slow: { color: "text-red-400 bg-red-500/20", icon: <Brain className="w-3 h-3" /> }
};

interface AgentCardProps {
  type: string;
  name: string;
  description: string;
  expertise: string[];
}

function AgentCard({ type, name, description, expertise }: AgentCardProps) {
  return (
    <div className={`glass-card p-4 border ${AGENT_COLORS[type]}`}>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-3xl">{AGENT_EMOJIS[type]}</span>
        <div>
          <h3 className="font-semibold text-foreground">{name}</h3>
          <p className="text-xs text-muted-foreground capitalize">{type}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-3">{description}</p>
      <div className="flex flex-wrap gap-1">
        {expertise.map((exp, i) => (
          <Badge key={i} variant="outline" className="text-xs">
            {exp}
          </Badge>
        ))}
      </div>
    </div>
  );
}

interface ArgumentCardProps {
  agentType: string;
  position: string;
  argument: string;
  reasoning: string;
  confidence: number;
}

function ArgumentCard({ agentType, position, argument, reasoning, confidence }: ArgumentCardProps) {
  return (
    <div className={`glass-card p-4 border-l-4 ${AGENT_COLORS[agentType]}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{AGENT_EMOJIS[agentType]}</span>
          <span className="font-medium capitalize">{agentType.replace('_', ' ')}</span>
          <div className="flex items-center gap-1">
            {POSITION_ICONS[position]}
            <span className="text-sm capitalize">{position}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Confidence:</span>
          <Progress value={confidence} className="w-20 h-2" />
          <span className="text-xs font-medium">{confidence}%</span>
        </div>
      </div>
      <p className="text-sm font-medium text-amber-400 mb-2">{argument}</p>
      <p className="text-sm text-muted-foreground">{reasoning}</p>
    </div>
  );
}

interface VoteCardProps {
  agentType: string;
  vote: string;
  confidence: number;
  reasoning: string;
  requiredChanges?: string[];
}

function VoteCard({ agentType, vote, confidence, reasoning, requiredChanges }: VoteCardProps) {
  return (
    <div className={`glass-card p-4 border ${AGENT_COLORS[agentType]}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{AGENT_EMOJIS[agentType]}</span>
          <span className="font-medium capitalize">{agentType.replace('_', ' ')}</span>
        </div>
        <div className="flex items-center gap-2">
          {VOTE_ICONS[vote]}
          <span className="text-sm font-medium capitalize">{vote.replace(/_/g, ' ')}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-muted-foreground">Confidence:</span>
        <Progress value={confidence} className="flex-1 h-2" />
        <span className="text-xs font-medium">{confidence}%</span>
      </div>
      <p className="text-sm text-muted-foreground">{reasoning}</p>
      {requiredChanges && requiredChanges.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs font-medium text-amber-400 mb-1">Required Changes:</p>
          <ul className="text-xs text-muted-foreground list-disc list-inside">
            {requiredChanges.map((change, i) => (
              <li key={i}>{change}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// LLM Selection Component
interface LLMSelectorProps {
  agentType: string;
  selectedLLM: string;
  onSelect: (llmId: string) => void;
  llmProviders: any[];
}

function LLMSelector({ agentType, selectedLLM, onSelect, llmProviders }: LLMSelectorProps) {
  const availableProviders = llmProviders.filter(p => p.available);
  const recommendedProviders = availableProviders.filter(p => p.bestFor.includes(agentType));
  
  return (
    <div className={`p-3 rounded-lg border ${AGENT_COLORS[agentType]}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">{AGENT_EMOJIS[agentType]}</span>
        <span className="font-medium capitalize text-sm">{agentType}</span>
      </div>
      <Select value={selectedLLM} onValueChange={onSelect}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue placeholder="Select LLM" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default">
            <div className="flex items-center gap-2">
              <span>🤖</span>
              <span>Default (Built-in)</span>
            </div>
          </SelectItem>
          {recommendedProviders.length > 0 && (
            <>
              <div className="px-2 py-1 text-xs text-muted-foreground font-medium">
                Recommended for {agentType}
              </div>
              {recommendedProviders.map(provider => (
                <SelectItem key={provider.id} value={provider.id}>
                  <div className="flex items-center gap-2">
                    <span>{provider.icon}</span>
                    <span>{provider.name}</span>
                    <Badge variant="outline" className={`text-[10px] ${SPEED_BADGES[provider.speed]?.color}`}>
                      {provider.speed}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </>
          )}
          {availableProviders.filter(p => !p.bestFor.includes(agentType)).length > 0 && (
            <>
              <div className="px-2 py-1 text-xs text-muted-foreground font-medium">
                Other Available
              </div>
              {availableProviders.filter(p => !p.bestFor.includes(agentType)).map(provider => (
                <SelectItem key={provider.id} value={provider.id}>
                  <div className="flex items-center gap-2">
                    <span>{provider.icon}</span>
                    <span>{provider.name}</span>
                    <Badge variant="outline" className={`text-[10px] ${SPEED_BADGES[provider.speed]?.color}`}>
                      {provider.speed}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

type TabType = "agents" | "review" | "session" | "history";

export default function Council() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams<{ projectId?: string }>();
  const projectId = params.projectId ? parseInt(params.projectId) : undefined;
  
  const [activeTab, setActiveTab] = useState<TabType>("agents");
  const [proposal, setProposal] = useState("");
  const [context, setContext] = useState("");
  const [selectedProject, setSelectedProject] = useState<string>(projectId?.toString() || "");
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [showLLMConfig, setShowLLMConfig] = useState(false);
  
  // LLM Configuration State - Manus as default (built-in, no API key required)
  const [llmConfig, setLLMConfig] = useState({
    sage: "manus",
    critic: "manus",
    builder: "manus",
    guard: "manus-fast",
    advocate: "manus-fast"
  });
  
  // Mid-session model switching
  const [showMidSessionSwitch, setShowMidSessionSwitch] = useState(false);
  const [pendingLLMSwitch, setPendingLLMSwitch] = useState<{agentType: string; newLLM: string} | null>(null);
  
  // Queries
  const { data: agents } = trpc.council.getAgents.useQuery();
  const { data: projects } = trpc.projects.list.useQuery();
  const { data: llmProviders } = trpc.council.getAllLLMProviders.useQuery();
  const { data: sessions } = trpc.council.getSessionsByProject.useQuery(
    { projectId: parseInt(selectedProject) },
    { enabled: !!selectedProject }
  );
  const { data: activeSession, refetch: refetchSession } = trpc.council.getSession.useQuery(
    { sessionId: activeSessionId! },
    { enabled: !!activeSessionId }
  );
  
  // Mutations
  const runReview = trpc.council.runFullReview.useMutation({
    onSuccess: (data) => {
      setActiveSessionId(data.sessionId);
      setActiveTab("session");
      toast.success(`Council reached ${data.decision}!`);
      refetchSession();
    },
    onError: (error) => {
      toast.error(`Council review failed: ${error.message}`);
    }
  });
  
  const handleStartReview = () => {
    if (!selectedProject || !proposal) {
      toast.error("Please select a project and enter a proposal");
      return;
    }
    
    runReview.mutate({
      projectId: parseInt(selectedProject),
      generationId: 0, // Will be created
      proposal,
      context: context || undefined,
      maxRounds: 2,
      llmConfig: llmConfig
    });
  };
  
  const updateLLMConfig = (agentType: string, llmId: string) => {
    setLLMConfig(prev => ({
      ...prev,
      [agentType]: llmId
    }));
  };
  
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="glass-card p-8 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-primary" />
          <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground">Please log in to access the Council of Five.</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold gradient-text">Council of Five</h1>
                <p className="text-sm text-muted-foreground">Multi-agent debate and voting system</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium">5 Agents Active</span>
            </div>
          </div>
        </div>
      </header>
      
      <main className="container py-8">
        {/* Custom Tab Navigation */}
        <div className="glass-card p-1 mb-6 inline-flex gap-1">
          <button
            onClick={() => setActiveTab("agents")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "agents" 
                ? "bg-primary text-primary-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Users className="w-4 h-4" />
            Agents
          </button>
          <button
            onClick={() => setActiveTab("review")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "review" 
                ? "bg-primary text-primary-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            New Review
          </button>
          <button
            onClick={() => activeSessionId && setActiveTab("session")}
            disabled={!activeSessionId}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "session" 
                ? "bg-primary text-primary-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            } ${!activeSessionId ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <MessageSquare className="w-4 h-4" />
            Active Session
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "history" 
                ? "bg-primary text-primary-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <History className="w-4 h-4" />
            History
          </button>
        </div>
        
        {/* Agents Tab */}
        {activeTab === "agents" && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {agents?.map((agent) => (
                <AgentCard
                  key={agent.type}
                  type={agent.type}
                  name={agent.name}
                  description={agent.description}
                  expertise={agent.expertise}
                />
              ))}
            </div>
            
            {/* LLM Providers Info */}
            {llmProviders && (
              <div className="glass-card p-6 mt-8">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-primary" />
                  Available LLM Providers
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {llmProviders.map((provider) => (
                    <div 
                      key={provider.id} 
                      className={`p-4 rounded-lg border ${provider.available ? 'border-border' : 'border-border/50 opacity-50'}`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{provider.icon}</span>
                        <div>
                          <h4 className="font-medium">{provider.name}</h4>
                          <p className="text-xs text-muted-foreground">{provider.company}</p>
                        </div>
                        {!provider.available && (
                          <Badge variant="outline" className="ml-auto text-xs">Coming Soon</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{provider.description}</p>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {provider.strengths.slice(0, 3).map((strength: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {strength}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Badge className={SPEED_BADGES[provider.speed]?.color}>
                          {SPEED_BADGES[provider.speed]?.icon}
                          <span className="ml-1">{provider.speed}</span>
                        </Badge>
                        <Badge variant="outline">
                          Cost: {provider.cost}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* How it works section */}
            <div className="glass-card p-6 mt-8">
              <h3 className="text-lg font-semibold mb-4">How the Council Works</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-1">1. Debate</h4>
                  <p className="text-sm text-muted-foreground">
                    All five agents analyze your proposal and present their arguments
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-3">
                    <Vote className="w-6 h-6 text-amber-400" />
                  </div>
                  <h4 className="font-medium mb-1">2. Vote</h4>
                  <p className="text-sm text-muted-foreground">
                    Each agent casts their vote based on the debate
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-6 h-6 text-green-400" />
                  </div>
                  <h4 className="font-medium mb-1">3. Consensus</h4>
                  <p className="text-sm text-muted-foreground">
                    The council reaches a decision with confidence score
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* New Review Tab */}
        {activeTab === "review" && (
          <div className="max-w-2xl mx-auto">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Start Council Review
                </CardTitle>
                <CardDescription>
                  Submit a proposal for the Council of Five to debate and vote on
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Project</label>
                  <Select value={selectedProject} onValueChange={setSelectedProject}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects?.map((project) => (
                        <SelectItem key={project.id} value={project.id.toString()}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium mb-2 block">Proposal</label>
                  <Textarea
                    placeholder="Describe what you want the council to review... e.g., 'Add dark mode support to the app using a ThemeProvider'"
                    value={proposal}
                    onChange={(e) => setProposal(e.target.value)}
                    rows={4}
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium mb-2 block">Additional Context (Optional)</label>
                  <Textarea
                    placeholder="Any additional context, constraints, or preferences..."
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    rows={3}
                  />
                </div>
                
                {/* LLM Configuration Section */}
                <Collapsible open={showLLMConfig} onOpenChange={setShowLLMConfig}>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                      <div className="flex items-center gap-2">
                        <Settings2 className="w-4 h-4" />
                        Configure Agent LLMs
                      </div>
                      <ChevronDown className={`w-4 h-4 transition-transform ${showLLMConfig ? 'rotate-180' : ''}`} />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-4">
                    <div className="p-4 rounded-lg border border-border bg-card/50">
                      <p className="text-sm text-muted-foreground mb-4">
                        Select which LLM powers each council member based on their strengths. 
                        Recommended LLMs are shown first for each agent.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {llmProviders && ['sage', 'critic', 'builder', 'guard', 'advocate'].map(agentType => (
                          <LLMSelector
                            key={agentType}
                            agentType={agentType}
                            selectedLLM={llmConfig[agentType as keyof typeof llmConfig]}
                            onSelect={(llmId) => updateLLMConfig(agentType, llmId)}
                            llmProviders={llmProviders}
                          />
                        ))}
                      </div>
                      
                      {/* Quick presets */}
                      <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-xs text-muted-foreground mb-2">Quick Presets:</p>
                        <div className="flex flex-wrap gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="border-green-500/50 text-green-400 hover:bg-green-500/10"
                            onClick={() => setLLMConfig({
                              sage: "manus",
                              critic: "manus",
                              builder: "manus",
                              guard: "manus-fast",
                              advocate: "manus-fast"
                            })}
                          >
                            🔥 Manus (Built-in)
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setLLMConfig({
                              sage: "gpt-4o",
                              critic: "claude-3-opus",
                              builder: "claude-3-sonnet",
                              guard: "claude-3-haiku",
                              advocate: "gpt-4o-mini"
                            })}
                          >
                            Premium Mix
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setLLMConfig({
                              sage: "gpt-4o-mini",
                              critic: "claude-3-haiku",
                              builder: "gpt-4o-mini",
                              guard: "claude-3-haiku",
                              advocate: "gpt-4o-mini"
                            })}
                          >
                            Fast & Efficient
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                            onClick={() => setLLMConfig({
                              sage: "glm-4",
                              critic: "glm-4",
                              builder: "glm-4",
                              guard: "glm-4-flash",
                              advocate: "glm-4-flash"
                            })}
                          >
                            🔮 GLM-4 (Best Value)
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                            onClick={() => setLLMConfig({
                              sage: "deepseek-v3",
                              critic: "glm-4",
                              builder: "deepseek-v3",
                              guard: "gemini-flash",
                              advocate: "gemini-flash"
                            })}
                          >
                            🌊 Budget Friendly
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
                
                <Button
                  onClick={handleStartReview}
                  disabled={runReview.isPending || !selectedProject || !proposal}
                  className="w-full"
                >
                  {runReview.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Council is Deliberating...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Start Council Review
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
        
        {/* Active Session Tab */}
        {activeTab === "session" && activeSession && (
          <div className="space-y-6">
            {/* Session Header */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Session #{activeSession.session.id}</h3>
                  <p className="text-sm text-muted-foreground">
                    {activeSession.session.topic}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge variant={activeSession.session.status === "completed" ? "default" : "secondary"}>
                    {activeSession.session.status}
                  </Badge>
                  {activeSession.session.confidenceScore && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Confidence:</span>
                      <Progress value={activeSession.session.confidenceScore} className="w-24 h-2" />
                      <span className="text-sm font-medium">{activeSession.session.confidenceScore}%</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Final Decision */}
              {activeSession.session.finalDecision && (
                <div className="p-4 rounded-lg bg-card border border-border">
                  <h4 className="font-semibold mb-2">Final Decision</h4>
                  <p className="text-lg font-bold mb-2">
                    Council Decision: {activeSession.session.finalDecision.toUpperCase()}
                  </p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Vote Tally: {activeSession.votes?.filter((v: any) => v.vote === 'approve' || v.vote === 'approve_with_changes').length || 0} approve, {activeSession.votes?.filter((v: any) => v.vote === 'reject').length || 0} reject, {activeSession.votes?.filter((v: any) => v.vote === 'abstain').length || 0} abstain
                  </p>
                  
                  {/* Key Points from Debate */}
                  {activeSession.rounds && activeSession.rounds.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-2">Key Points from Debate:</p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {activeSession.rounds.flatMap((round: any) => 
                          round.arguments?.map((arg: any, i: number) => (
                            <li key={`${round.id}-${i}`}>
                              - {AGENT_EMOJIS[arg.agentType]} {agents?.find(a => a.type === arg.agentType)?.name}: {arg.argument}
                            </li>
                          )) || []
                        )}
                      </ul>
                    </div>
                  )}
                  
                  {(activeSession.session as any).requiredChanges && (
                    <div>
                      <p className="text-sm font-medium text-amber-400 mb-1">Required Changes:</p>
                      <p className="text-sm text-muted-foreground">{(activeSession.session as any).requiredChanges}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Debate Rounds */}
            {activeSession.rounds && activeSession.rounds.length > 0 && (
              <div className="glass-card p-6">
                <h4 className="font-semibold mb-4">Debate Rounds ({activeSession.rounds.length})</h4>
                <div className="space-y-6">
                  {activeSession.rounds.map((round: any) => (
                    <div key={round.id} className="space-y-4">
                      <h5 className="text-sm font-medium text-muted-foreground">Round {round.roundNumber}</h5>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {round.arguments?.map((arg: any, i: number) => (
                          <ArgumentCard
                            key={i}
                            agentType={arg.agentType}
                            position={arg.position}
                            argument={arg.argument}
                            reasoning={arg.reasoning}
                            confidence={arg.confidence}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Final Votes */}
            {activeSession.votes && activeSession.votes.length > 0 && (
              <div className="glass-card p-6">
                <h4 className="font-semibold mb-4">Final Votes</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeSession.votes.map((vote: any, i: number) => (
                    <VoteCard
                      key={i}
                      agentType={vote.agentType}
                      vote={vote.vote}
                      confidence={vote.confidence}
                      reasoning={vote.reasoning || ""}
                      requiredChanges={vote.requiredChanges}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* History Tab */}
        {activeTab === "history" && (
          <div>
            {!selectedProject ? (
              <div className="glass-card p-8 text-center">
                <History className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Select a project to view council history</p>
              </div>
            ) : sessions && sessions.length > 0 ? (
              <div className="space-y-4">
                {sessions.map((session: any) => (
                  <div 
                    key={session.id} 
                    className="glass-card p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => {
                      setActiveSessionId(session.id);
                      setActiveTab("session");
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">Session #{session.id}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-1">{session.topic}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant={session.status === "completed" ? "default" : "secondary"}>
                          {session.finalDecision || session.status}
                        </Badge>
                        {session.confidenceScore && (
                          <span className="text-sm text-muted-foreground">{session.confidenceScore}% confidence</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <History className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No council sessions yet for this project</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
