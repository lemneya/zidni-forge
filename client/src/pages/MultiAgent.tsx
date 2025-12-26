import { useState, useEffect, useMemo } from "react";
import { Link } from "wouter";
import { useAuth } from "../_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Users, 
  ArrowLeft,
  Play,
  Pause,
  Square,
  MessageSquare,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Send,
  Bot,
  Code,
  Database,
  Shield,
  Palette,
  TestTube,
  Rocket,
  FileText,
  Building,
  Crown,
  ChevronRight,
  Plus,
  Eye
} from "lucide-react";
import { 
  getMultiAgentService, 
  SPECIALIST_AGENTS,
  type CollaborationSession,
  type SpecialistAgent,
  type AgentMessage,
  type CollaborationTask
} from "@/services/multiAgentService";

const SPECIALTY_ICONS: Record<string, React.ReactNode> = {
  coordinator: <Crown className="h-4 w-4" />,
  frontend: <Palette className="h-4 w-4" />,
  backend: <Code className="h-4 w-4" />,
  testing: <TestTube className="h-4 w-4" />,
  devops: <Rocket className="h-4 w-4" />,
  ux: <Palette className="h-4 w-4" />,
  security: <Shield className="h-4 w-4" />,
  database: <Database className="h-4 w-4" />,
  architecture: <Building className="h-4 w-4" />,
  documentation: <FileText className="h-4 w-4" />
};

export default function MultiAgent() {
  const { user, loading } = useAuth();
  const [sessions, setSessions] = useState<CollaborationSession[]>([]);
  const [activeSession, setActiveSession] = useState<CollaborationSession | null>(null);
  const [newGoal, setNewGoal] = useState("");
  const [newSessionName, setNewSessionName] = useState("");
  const [showNewSession, setShowNewSession] = useState(false);
  const [messageInput, setMessageInput] = useState("");

  const multiAgentService = getMultiAgentService();

  // Initialize with demo session
  useEffect(() => {
    const demoSession = multiAgentService.createSession(
      "E-commerce Platform",
      "Build a complete e-commerce platform with product catalog, shopping cart, checkout, and admin dashboard"
    );
    
    // Decompose the goal into tasks
    multiAgentService.decomposeGoal(demoSession.id, demoSession.goal);
    
    // Add some demo messages
    multiAgentService.sendMessage(
      demoSession.id,
      demoSession.agents.find(a => a.specialty === 'coordinator')?.id || '',
      'all',
      'task',
      "I've analyzed the project requirements and created a task breakdown. Let's start with the architecture design."
    );
    
    multiAgentService.sendMessage(
      demoSession.id,
      demoSession.agents.find(a => a.specialty === 'architecture')?.id || '',
      'all',
      'answer',
      "I recommend a modular architecture with separate services for products, cart, orders, and users. We should use React for the frontend with a Node.js backend."
    );
    
    multiAgentService.sendMessage(
      demoSession.id,
      demoSession.agents.find(a => a.specialty === 'frontend')?.id || '',
      demoSession.agents.find(a => a.specialty === 'ux')?.id || '',
      'question',
      "Should we use a component library like shadcn/ui or build custom components?"
    );
    
    multiAgentService.sendMessage(
      demoSession.id,
      demoSession.agents.find(a => a.specialty === 'ux')?.id || '',
      demoSession.agents.find(a => a.specialty === 'frontend')?.id || '',
      'answer',
      "Let's use shadcn/ui for consistency and speed. We can customize the theme to match the brand."
    );
    
    const updatedSession = multiAgentService.getSession(demoSession.id);
    if (updatedSession) {
      setSessions([updatedSession]);
      setActiveSession(updatedSession);
    }
  }, []);

  const handleCreateSession = () => {
    if (!newSessionName.trim() || !newGoal.trim()) return;
    
    const session = multiAgentService.createSession(newSessionName, newGoal);
    multiAgentService.decomposeGoal(session.id, newGoal);
    
    const updatedSession = multiAgentService.getSession(session.id);
    if (updatedSession) {
      setSessions(prev => [...prev, updatedSession]);
      setActiveSession(updatedSession);
    }
    
    setNewSessionName("");
    setNewGoal("");
    setShowNewSession(false);
  };

  const handleSendMessage = () => {
    if (!messageInput.trim() || !activeSession) return;
    
    // Send as coordinator
    const coordinator = activeSession.agents.find(a => a.specialty === 'coordinator');
    if (coordinator) {
      multiAgentService.sendMessage(
        activeSession.id,
        'user',
        'all',
        'task',
        messageInput
      );
      
      // Refresh session
      const updated = multiAgentService.getSession(activeSession.id);
      if (updated) {
        setActiveSession(updated);
        setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
      }
    }
    
    setMessageInput("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'working': return 'bg-blue-500';
      case 'reviewing': return 'bg-yellow-500';
      case 'done': return 'bg-green-500';
      case 'waiting': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  const getTaskStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'in_progress': return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'blocked': return <AlertCircle className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const stats = activeSession ? multiAgentService.getStats(activeSession.id) : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold">Multi-Agent Collaboration</h1>
            </div>
          </div>
          <Dialog open={showNewSession} onOpenChange={setShowNewSession}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Session
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Collaboration Session</DialogTitle>
                <DialogDescription>
                  Define a goal and let the specialist agents work together
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <label className="text-sm font-medium">Session Name</label>
                  <Input 
                    placeholder="e.g., E-commerce Platform"
                    value={newSessionName}
                    onChange={(e) => setNewSessionName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Project Goal</label>
                  <Textarea 
                    placeholder="Describe what you want to build..."
                    value={newGoal}
                    onChange={(e) => setNewGoal(e.target.value)}
                    rows={4}
                  />
                </div>
                <Button className="w-full" onClick={handleCreateSession}>
                  <Play className="h-4 w-4 mr-2" />
                  Start Collaboration
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="container py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sessions List */}
          <div className="space-y-4">
            <h2 className="font-semibold">Sessions</h2>
            <div className="space-y-2">
              {sessions.map(session => (
                <Card 
                  key={session.id}
                  className={`cursor-pointer transition-colors ${activeSession?.id === session.id ? 'ring-2 ring-primary' : 'hover:bg-muted/50'}`}
                  onClick={() => setActiveSession(session)}
                >
                  <CardContent className="p-3">
                    <div className="font-medium text-sm">{session.name}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                      {session.goal}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={session.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                        {session.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {session.agents.length} agents
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {activeSession ? (
              <>
                {/* Session Header */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>{activeSession.name}</CardTitle>
                        <CardDescription className="mt-1">{activeSession.goal}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          <Pause className="h-4 w-4 mr-1" />
                          Pause
                        </Button>
                        <Button variant="destructive" size="sm">
                          <Square className="h-4 w-4 mr-1" />
                          Stop
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {stats && (
                    <CardContent className="pt-0">
                      <div className="flex items-center gap-6 text-sm">
                        <div>
                          <span className="text-muted-foreground">Progress:</span>
                          <span className="ml-2 font-medium">{stats.estimatedProgress}%</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Tasks:</span>
                          <span className="ml-2 font-medium">{stats.completedTasks}/{stats.totalTasks}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Active Agents:</span>
                          <span className="ml-2 font-medium">{stats.activeAgents}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Messages:</span>
                          <span className="ml-2 font-medium">{stats.totalMessages}</span>
                        </div>
                      </div>
                      <Progress value={stats.estimatedProgress} className="mt-3" />
                    </CardContent>
                  )}
                </Card>

                <div className="grid lg:grid-cols-3 gap-6">
                  {/* Agents Panel */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Specialist Agents
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[400px]">
                        <div className="space-y-3">
                          {activeSession.agents.map(agent => (
                            <div key={agent.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50">
                              <div className="relative">
                                <div 
                                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                                  style={{ backgroundColor: agent.color + '20' }}
                                >
                                  {agent.avatar}
                                </div>
                                <div 
                                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background ${getStatusColor(agent.status)}`}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">{agent.name}</span>
                                  {SPECIALTY_ICONS[agent.specialty]}
                                </div>
                                <div className="text-xs text-muted-foreground capitalize">
                                  {agent.specialty}
                                </div>
                                {agent.currentTask && (
                                  <div className="text-xs text-primary mt-1 truncate">
                                    {agent.currentTask}
                                  </div>
                                )}
                              </div>
                              <Badge variant="outline" className="text-xs capitalize">
                                {agent.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  {/* Messages Panel */}
                  <Card className="lg:col-span-2">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Agent Communication
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[350px] mb-4">
                        <div className="space-y-3">
                          {activeSession.messages.map(message => {
                            const fromAgent = activeSession.agents.find(a => a.id === message.fromAgent);
                            const toAgent = message.toAgent === 'all' 
                              ? null 
                              : activeSession.agents.find(a => a.id === message.toAgent);
                            
                            return (
                              <div key={message.id} className="flex items-start gap-2">
                                <div 
                                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
                                  style={{ backgroundColor: fromAgent?.color + '20' || '#6b728020' }}
                                >
                                  {fromAgent?.avatar || '👤'}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="font-medium">{fromAgent?.name || 'User'}</span>
                                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-muted-foreground">
                                      {toAgent?.name || 'Everyone'}
                                    </span>
                                    <Badge variant="outline" className="text-xs capitalize">
                                      {message.type}
                                    </Badge>
                                  </div>
                                  <div className="text-sm mt-1 bg-muted/50 rounded-lg p-2">
                                    {message.content}
                                  </div>
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {new Date(message.timestamp).toLocaleTimeString()}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </ScrollArea>
                      <div className="flex gap-2">
                        <Input 
                          placeholder="Send a message to the team..."
                          value={messageInput}
                          onChange={(e) => setMessageInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        />
                        <Button onClick={handleSendMessage}>
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Tasks Panel */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Task Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {activeSession.tasks.map(task => (
                        <Card key={task.id} className="bg-muted/30">
                          <CardContent className="p-3">
                            <div className="flex items-start gap-2">
                              {getTaskStatusIcon(task.status)}
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm">{task.title}</div>
                                <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                  {task.description}
                                </div>
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {task.requiredSpecialties.map(spec => (
                                    <Badge key={spec} variant="outline" className="text-xs capitalize">
                                      {spec}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="h-[600px] flex items-center justify-center">
                <div className="text-center">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium">No Active Session</h3>
                  <p className="text-muted-foreground mt-1">
                    Create a new collaboration session to get started
                  </p>
                  <Button className="mt-4" onClick={() => setShowNewSession(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Session
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Agent Profiles */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-4">Meet the Specialist Agents</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
            {SPECIALIST_AGENTS.map(agent => (
              <Card key={agent.name} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 text-center">
                  <div 
                    className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mx-auto mb-3"
                    style={{ backgroundColor: agent.color + '20' }}
                  >
                    {agent.avatar}
                  </div>
                  <div className="font-medium">{agent.name}</div>
                  <Badge variant="outline" className="mt-1 capitalize text-xs">
                    {agent.specialty}
                  </Badge>
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                    {agent.description}
                  </p>
                  <div className="flex flex-wrap gap-1 justify-center mt-3">
                    {agent.capabilities.slice(0, 3).map((cap, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {cap}
                      </Badge>
                    ))}
                  </div>
                  <div className="text-xs text-muted-foreground mt-2">
                    Powered by {agent.preferredLLM}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
