import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  ArrowLeft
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
          <span className="font-medium capitalize">{agentType}</span>
          <div className="flex items-center gap-1 ml-2">
            {POSITION_ICONS[position]}
            <span className="text-sm capitalize">{position}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Confidence:</span>
          <Progress value={confidence} className="w-20 h-2" />
          <span className="text-sm font-medium">{confidence}%</span>
        </div>
      </div>
      <p className="text-sm mb-2">{argument}</p>
      {reasoning && (
        <p className="text-xs text-muted-foreground border-t border-border pt-2 mt-2">
          {reasoning}
        </p>
      )}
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
          <span className="text-2xl">{AGENT_EMOJIS[agentType]}</span>
          <span className="font-medium capitalize">{agentType}</span>
        </div>
        <div className="flex items-center gap-2">
          {VOTE_ICONS[vote]}
          <span className="font-medium capitalize">{vote.replace(/_/g, ' ')}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm text-muted-foreground">Confidence:</span>
        <Progress value={confidence} className="flex-1 h-2" />
        <span className="text-sm font-medium">{confidence}%</span>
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

export default function Council() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams<{ projectId?: string }>();
  const projectId = params.projectId ? parseInt(params.projectId) : undefined;
  
  const [activeTab, setActiveTab] = useState("agents");
  const [proposal, setProposal] = useState("");
  const [context, setContext] = useState("");
  const [selectedProject, setSelectedProject] = useState<string>(projectId?.toString() || "");
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  
  // Queries
  const { data: agents } = trpc.council.getAgents.useQuery();
  const { data: projects } = trpc.projects.list.useQuery();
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
      maxRounds: 2
    });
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
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="glass-card p-1 mb-6">
            <TabsTrigger value="agents" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Agents
            </TabsTrigger>
            <TabsTrigger value="review" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              New Review
            </TabsTrigger>
            <TabsTrigger value="session" className="flex items-center gap-2" disabled={!activeSessionId}>
              <MessageSquare className="w-4 h-4" />
              Active Session
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              History
            </TabsTrigger>
          </TabsList>
          
          {/* Agents Tab */}
          <TabsContent value="agents">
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
            
            <div className="glass-card p-6 mt-8">
              <h3 className="text-lg font-semibold mb-4">How the Council Works</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                    <MessageSquare className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-1">1. Debate</h4>
                  <p className="text-sm text-muted-foreground">
                    All five agents analyze your proposal and present their arguments
                  </p>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center mb-3">
                    <Vote className="w-6 h-6 text-accent" />
                  </div>
                  <h4 className="font-medium mb-1">2. Vote</h4>
                  <p className="text-sm text-muted-foreground">
                    Each agent casts their vote based on the debate
                  </p>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center mb-3">
                    <CheckCircle className="w-6 h-6 text-green-400" />
                  </div>
                  <h4 className="font-medium mb-1">3. Consensus</h4>
                  <p className="text-sm text-muted-foreground">
                    The council reaches a decision with confidence score
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
          
          {/* New Review Tab */}
          <TabsContent value="review">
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
          </TabsContent>
          
          {/* Active Session Tab */}
          <TabsContent value="session">
            {activeSession ? (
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
                      <Badge variant={
                        activeSession.session.status === "completed" ? "default" :
                        activeSession.session.status === "deadlocked" ? "destructive" :
                        "secondary"
                      }>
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
                  
                  {activeSession.session.finalDecision && (
                    <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                      <h4 className="font-medium mb-2">Final Decision</h4>
                      <p className="text-sm whitespace-pre-wrap">{activeSession.session.finalDecision}</p>
                    </div>
                  )}
                </div>
                
                {/* Debate Rounds */}
                {activeSession.rounds.length > 0 && (
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5" />
                      Debate Rounds ({activeSession.rounds.length})
                    </h3>
                    <ScrollArea className="h-[400px] pr-4">
                      <div className="space-y-6">
                        {activeSession.rounds.map((round, roundIndex) => (
                          <div key={round.id} className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">Round {round.roundNumber}</Badge>
                              <span className="text-sm text-muted-foreground">{round.topic}</span>
                            </div>
                            <div className="space-y-3 pl-4 border-l-2 border-border">
                              {round.arguments?.map((arg: any, argIndex: number) => (
                                <ArgumentCard
                                  key={argIndex}
                                  agentType={arg.agentType}
                                  position={arg.position}
                                  argument={arg.argument}
                                  reasoning={arg.reasoning || ""}
                                  confidence={arg.confidence}
                                />
                              ))}
                            </div>
                            {round.summary && (
                              <div className="p-3 rounded-lg bg-muted/50 text-sm">
                                <span className="font-medium">Summary:</span> {round.summary}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
                
                {/* Votes */}
                {activeSession.votes.length > 0 && (
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Vote className="w-5 h-5" />
                      Final Votes
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {activeSession.votes.map((vote: any) => (
                        <VoteCard
                          key={vote.id}
                          agentType={vote.agentType}
                          vote={vote.vote}
                          confidence={vote.confidence}
                          reasoning={vote.reasoning || ""}
                          requiredChanges={vote.requiredChanges ? JSON.parse(vote.requiredChanges) : undefined}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-card p-12 text-center">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No Active Session</h3>
                <p className="text-muted-foreground mb-4">Start a new review to see the council in action</p>
                <Button onClick={() => setActiveTab("review")}>
                  Start New Review
                </Button>
              </div>
            )}
          </TabsContent>
          
          {/* History Tab */}
          <TabsContent value="history">
            <div className="space-y-4">
              <div className="flex items-center gap-4 mb-6">
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger className="w-64">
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
              
              {sessions && sessions.length > 0 ? (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="glass-card p-4 cursor-pointer hover:border-primary/50 transition-all"
                      onClick={() => {
                        setActiveSessionId(session.id);
                        setActiveTab("session");
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">Session #{session.id}</h4>
                          <p className="text-sm text-muted-foreground truncate max-w-md">
                            {session.topic}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={
                            session.status === "completed" ? "default" :
                            session.status === "deadlocked" ? "destructive" :
                            "secondary"
                          }>
                            {session.status}
                          </Badge>
                          {session.confidenceScore && (
                            <span className="text-sm font-medium">{session.confidenceScore}%</span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {new Date(session.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass-card p-12 text-center">
                  <History className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No Session History</h3>
                  <p className="text-muted-foreground">
                    {selectedProject 
                      ? "No council sessions found for this project"
                      : "Select a project to view session history"
                    }
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
