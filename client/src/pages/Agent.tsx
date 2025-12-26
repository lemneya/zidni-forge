import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "../_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Bot, 
  Send, 
  Brain, 
  Code, 
  Search, 
  Wrench, 
  HelpCircle,
  Play,
  Square,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Sparkles,
  Globe,
  FileCode,
  Users,
  ChevronRight,
  Loader2,
  Terminal,
  BookOpen,
  Mic,
  MicOff,
  Eye,
  EyeOff,
  Settings2,
  History,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Upload,
  Trophy,
  UsersRound
} from "lucide-react";
import { VoiceInputService } from "@/services/voiceInputService";
import { getVoiceOutputService, VOICE_PRESETS } from "@/services/voiceOutputService";
import { getMemoryExportService } from "@/services/memoryExportService";

interface Message {
  id: string;
  role: "user" | "agent" | "council" | "system";
  content: string;
  timestamp: Date;
  metadata?: {
    action?: string;
    status?: string;
    confidence?: number;
    reviewRequired?: boolean;
  };
}

interface TaskStep {
  id: string;
  description: string;
  status: "pending" | "running" | "completed" | "failed" | "needs_approval";
  action: string;
}

interface ThoughtStream {
  id: number;
  type: string;
  content: string;
  progress: number;
  status: string;
}

type CollaborativeMode = 'autonomous' | 'collaborative' | 'supervised';

export default function Agent() {
  const { user, loading } = useAuth();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "agent",
      content: "👋 Hello! I'm **Zidni Agent**, your autonomous AI assistant. I know everything about Zidni Forge and can help you:\n\n• **Build apps** - Just describe what you want\n• **Research** - Find solutions, compare technologies\n• **Fix issues** - Debug and resolve problems\n• **Explain** - Understand any part of the platform\n\nThe **Council of Five** oversees my work to ensure quality. What would you like to create today?",
      timestamp: new Date()
    }
  ]);
  const [currentSession, setCurrentSession] = useState<string | null>(null);
  const [taskSteps, setTaskSteps] = useState<TaskStep[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [collaborativeMode, setCollaborativeMode] = useState<CollaborativeMode>('collaborative');
  const [showThoughts, setShowThoughts] = useState(true);
  const [activeThoughts, setActiveThoughts] = useState<ThoughtStream[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [voiceOutputSupported, setVoiceOutputSupported] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const voiceServiceRef = useRef<VoiceInputService | null>(null);
  const voiceOutputRef = useRef(getVoiceOutputService());
  const memoryExportRef = useRef(getMemoryExportService());

  // Initialize voice services
  useEffect(() => {
    voiceServiceRef.current = new VoiceInputService();
    setVoiceSupported(voiceServiceRef.current.isSupported());
    setVoiceOutputSupported(voiceOutputRef.current.isSupported());
    
    // Set up voice output callbacks
    voiceOutputRef.current.setCallbacks({
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (error) => {
        console.error('Voice output error:', error);
        setIsSpeaking(false);
      }
    });
    
    return () => {
      voiceServiceRef.current?.stopListening();
      voiceOutputRef.current.stop();
    };
  }, []);

  const createSession = trpc.agent.createSession.useMutation();
  const processCommand = trpc.agent.processCommand.useMutation();
  const executeStep = trpc.agent.executeStep.useMutation();
  const getKnowledge = trpc.agent.getKnowledge.useQuery();
  const listSessions = trpc.agent.listSessions.useQuery();

  // Voice input handlers
  const toggleVoiceInput = () => {
    if (!voiceServiceRef.current) return;
    
    if (isListening) {
      voiceServiceRef.current.stopListening();
      setIsListening(false);
    } else {
      voiceServiceRef.current.setCallbacks({
        onResult: (result) => {
          setInput(result.transcript);
          if (result.isFinal) {
            // Auto-submit on final transcript
            // handleSubmit({ preventDefault: () => {} } as React.FormEvent);
          }
        },
        onError: (error: string) => {
          console.error('Voice error:', error);
          setIsListening(false);
          addMessage('system', `🎤 Voice error: ${error}`);
        },
        onEnd: () => {
          setIsListening(false);
        }
      });
      voiceServiceRef.current.startListening();
      setIsListening(true);
      addMessage('system', '🎤 Listening... Speak your command.');
    }
  };

  // Collaborative mode handlers
  const handleModeChange = (mode: CollaborativeMode) => {
    setCollaborativeMode(mode);
    const modeDescriptions = {
      autonomous: 'I\'ll work independently and only ask for approval on critical actions.',
      collaborative: 'I\'ll show my thought process and ask for approval on significant actions.',
      supervised: 'I\'ll ask for your approval before every action.'
    };
    addMessage('system', `🔄 Mode changed to **${mode}**. ${modeDescriptions[mode]}`);
  };

  const handleApproveThought = (thoughtId: number) => {
    setActiveThoughts(prev => prev.filter(t => t.id !== thoughtId));
    setPendingApprovals(prev => Math.max(0, prev - 1));
    addMessage('system', '✅ Action approved. Continuing...');
  };

  const handleRejectThought = (thoughtId: number) => {
    setActiveThoughts(prev => prev.filter(t => t.id !== thoughtId));
    setPendingApprovals(prev => Math.max(0, prev - 1));
    addMessage('system', '❌ Action rejected. Looking for alternatives...');
  };

  // Voice output handlers
  const speakMessage = (text: string) => {
    if (!voiceOutputSupported) return;
    voiceOutputRef.current.speak(text, true);
  };

  const stopSpeaking = () => {
    voiceOutputRef.current.stop();
  };

  const toggleAutoSpeak = () => {
    const newValue = !autoSpeak;
    setAutoSpeak(newValue);
    voiceOutputRef.current.setAutoSpeak(newValue);
    addMessage('system', newValue ? '🔊 Auto-speak enabled. I\'ll read my responses aloud.' : '🔇 Auto-speak disabled.');
  };

  // Memory export/import handlers
  const handleExportMemory = () => {
    const exportData = memoryExportRef.current.createExport(
      messages.map(m => ({
        id: m.id,
        sessionId: currentSession || 'default',
        role: m.role === 'agent' ? 'agent' : m.role === 'user' ? 'user' : 'system',
        content: m.content,
        timestamp: m.timestamp.getTime(),
        metadata: m.metadata
      })),
      [], // preferences would come from backend
      [], // project contexts would come from backend
      {
        includeConversations: true,
        includePreferences: true,
        includeProjectContexts: true,
        anonymize: false
      },
      String(user?.id || 'anonymous')
    );
    
    memoryExportRef.current.downloadExport(exportData);
    addMessage('system', '📥 Memory exported successfully!');
  };

  const handleImportMemory = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    try {
      const importData = await memoryExportRef.current.readImportFile(file);
      const validation = memoryExportRef.current.validateImport(importData);
      
      if (!validation.valid) {
        addMessage('system', `❌ Import failed: ${validation.errors.join(', ')}`);
        return;
      }
      
      // Import conversations
      if (importData.conversations) {
        const importedMessages: Message[] = importData.conversations.map(c => ({
          id: c.id,
          role: c.role as Message['role'],
          content: c.content,
          timestamp: new Date(c.timestamp)
        }));
        setMessages(prev => [...prev, ...importedMessages]);
      }
      
      addMessage('system', `📤 Memory imported! ${validation.stats.totalConversations} conversations loaded.`);
    } catch (error) {
      addMessage('system', `❌ Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    // Reset file input
    event.target.value = '';
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addMessage = (role: Message["role"], content: string, metadata?: Message["metadata"]) => {
    setMessages(prev => [...prev, {
      id: `msg_${Date.now()}`,
      role,
      content,
      timestamp: new Date(),
      metadata
    }]);
  };

  const parseCommand = (input: string): { type: string; target?: string; parameters?: Record<string, unknown> } => {
    const lowered = input.toLowerCase().trim();
    
    if (lowered.startsWith("build ") || lowered.startsWith("create ")) {
      return { type: "build", target: input.substring(input.indexOf(" ") + 1) };
    }
    if (lowered.startsWith("research ") || lowered.startsWith("find ")) {
      return { type: "research", target: input.substring(input.indexOf(" ") + 1) };
    }
    if (lowered.startsWith("fix ") || lowered.startsWith("debug ")) {
      return { type: "fix", target: input.substring(input.indexOf(" ") + 1) };
    }
    if (lowered.startsWith("explain ") || lowered.startsWith("what is ")) {
      return { type: "explain", target: input.substring(input.indexOf(" ") + 1) };
    }
    if (lowered === "stop" || lowered === "cancel") {
      return { type: "stop" };
    }
    if (lowered === "approve" || lowered === "yes" || lowered === "ok") {
      return { type: "approve" };
    }
    if (lowered === "reject" || lowered === "no") {
      return { type: "reject" };
    }
    if (lowered === "status") {
      return { type: "status" };
    }
    if (lowered === "help") {
      return { type: "help" };
    }
    
    // Default to build for natural language
    return { type: "build", target: input };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    const userInput = input.trim();
    setInput("");
    addMessage("user", userInput);
    setIsProcessing(true);

    try {
      // Create session if needed
      let sessionId = currentSession;
      if (!sessionId) {
        const session = await createSession.mutateAsync();
        sessionId = session.id;
        setCurrentSession(sessionId);
        addMessage("system", "🚀 New session started. I'm ready to help!");
      }

      // Parse and process command
      const command = parseCommand(userInput);
      
      const result = await processCommand.mutateAsync({
        sessionId,
        command: {
          type: command.type as 'build' | 'research' | 'fix' | 'explain' | 'stop' | 'approve' | 'reject' | 'status' | 'help',
          target: command.target,
          parameters: command.parameters,
          priority: "normal"
        }
      });

      // Handle response
      if (result.plan) {
        addMessage("agent", `📋 **Task Plan Created**\n\nGoal: ${result.plan.goal}\n\nI'll execute ${result.plan.steps.length} steps to complete this task.`, {
          action: "plan_created"
        });

        setTaskSteps(result.plan.steps.map((step, i) => ({
          id: `step_${i}`,
          description: step.description,
          status: i === 0 ? "running" : "pending",
          action: step.action
        })));

        // Auto-execute first step
          addMessage("agent", `▶️ Starting execution...\n\n**Step 1:** ${result.plan.steps[0]?.description || "Initializing"}`, {
            action: "executing",
            status: "running"
          });
      } else if (result.response) {
        addMessage("agent", result.response);
      }

    } catch (error) {
      addMessage("system", `❌ Error: ${error instanceof Error ? error.message : "Something went wrong"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusIcon = (status: TaskStep["status"]) => {
    switch (status) {
      case "completed": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "running": return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case "failed": return <XCircle className="h-4 w-4 text-red-500" />;
      case "needs_approval": return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getRoleIcon = (role: Message["role"]) => {
    switch (role) {
      case "agent": return <Bot className="h-5 w-5 text-primary" />;
      case "council": return <Users className="h-5 w-5 text-purple-500" />;
      case "system": return <Terminal className="h-5 w-5 text-muted-foreground" />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Bot className="h-12 w-12 mx-auto text-primary mb-4" />
            <CardTitle>Zidni Agent</CardTitle>
            <CardDescription>Sign in to access the autonomous agent</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/api/oauth/login">Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                Zidni Forge
              </span>
            </Link>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span className="font-semibold">Zidni Agent</span>
            </div>
            <Badge variant="secondary" className="ml-2">
              <Sparkles className="h-3 w-3 mr-1" />
              Autonomous
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            {currentSession && (
              <Badge variant="outline" className="text-green-500 border-green-500">
                <div className="h-2 w-2 rounded-full bg-green-500 mr-2 animate-pulse" />
                Session Active
              </Badge>
            )}
          </div>
        </div>
      </header>

      <div className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Chat Area */}
          <div className="lg:col-span-3">
            <Card className="h-[calc(100vh-12rem)]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5 text-primary" />
                      Agent Console
                    </CardTitle>
                    <CardDescription>
                      Chat with the autonomous agent to build apps
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <BookOpen className="h-4 w-4 mr-2" />
                      Docs
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="p-0 flex flex-col h-[calc(100%-5rem)]">
                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}
                      >
                        {message.role !== "user" && (
                          <div className="flex-shrink-0 mt-1">
                            {getRoleIcon(message.role)}
                          </div>
                        )}
                        <div
                          className={`max-w-[80%] rounded-lg p-3 ${
                            message.role === "user"
                              ? "bg-primary text-primary-foreground"
                              : message.role === "council"
                              ? "bg-purple-500/10 border border-purple-500/20"
                              : message.role === "system"
                              ? "bg-muted"
                              : "bg-card border"
                          }`}
                        >
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            {message.content.split('\n').map((line, i) => (
                              <p key={i} className="mb-1 last:mb-0">
                                {line.split('**').map((part, j) => 
                                  j % 2 === 1 ? <strong key={j}>{part}</strong> : part
                                )}
                              </p>
                            ))}
                          </div>
<div className="flex items-center justify-between mt-2">
                                            <span className="text-xs text-muted-foreground">
                                              {message.timestamp.toLocaleTimeString()}
                                            </span>
                                            {message.role === 'agent' && voiceOutputSupported && (
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 w-6 p-0"
                                                onClick={() => speakMessage(message.content)}
                                              >
                                                <Volume2 className="h-3 w-3" />
                                              </Button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Input */}
                <div className="p-4 border-t">
                  <form onSubmit={handleSubmit} className="flex gap-2">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={isListening ? "Listening..." : "Describe what you want to build, or type 'help' for commands..."}
                      disabled={isProcessing || isListening}
                      className="flex-1"
                    />
                    {voiceSupported && (
                      <Button 
                        type="button" 
                        variant={isListening ? "destructive" : "outline"}
                        onClick={toggleVoiceInput}
                        disabled={isProcessing}
                      >
                        {isListening ? (
                          <MicOff className="h-4 w-4" />
                        ) : (
                          <Mic className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                    <Button type="submit" disabled={isProcessing || !input.trim()}>
                      {isProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </form>
                  <div className="flex gap-2 mt-2">
                    <Button variant="ghost" size="sm" onClick={() => setInput("build ")}>
                      <Code className="h-3 w-3 mr-1" />
                      Build
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setInput("research ")}>
                      <Search className="h-3 w-3 mr-1" />
                      Research
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setInput("fix ")}>
                      <Wrench className="h-3 w-3 mr-1" />
                      Fix
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setInput("help")}>
                      <HelpCircle className="h-3 w-3 mr-1" />
                      Help
                    </Button>
                    <div className="flex-1" />
                    {voiceOutputSupported && (
                      <>
                        {isSpeaking && (
                          <Button variant="ghost" size="sm" onClick={stopSpeaking}>
                            <VolumeX className="h-3 w-3 mr-1" />
                            Stop
                          </Button>
                        )}
                        <Button 
                          variant={autoSpeak ? "default" : "ghost"} 
                          size="sm" 
                          onClick={toggleAutoSpeak}
                        >
                          {autoSpeak ? <Volume2 className="h-3 w-3 mr-1" /> : <VolumeX className="h-3 w-3 mr-1" />}
                          Auto-Speak
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Collaborative Mode */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Settings2 className="h-4 w-4" />
                  Collaboration Mode
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-3 gap-1">
                  <Button 
                    variant={collaborativeMode === 'autonomous' ? 'default' : 'outline'} 
                    size="sm"
                    className="text-xs"
                    onClick={() => handleModeChange('autonomous')}
                  >
                    Auto
                  </Button>
                  <Button 
                    variant={collaborativeMode === 'collaborative' ? 'default' : 'outline'} 
                    size="sm"
                    className="text-xs"
                    onClick={() => handleModeChange('collaborative')}
                  >
                    Collab
                  </Button>
                  <Button 
                    variant={collaborativeMode === 'supervised' ? 'default' : 'outline'} 
                    size="sm"
                    className="text-xs"
                    onClick={() => handleModeChange('supervised')}
                  >
                    Supervised
                  </Button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Show thoughts</span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-6 w-6 p-0"
                    onClick={() => setShowThoughts(!showThoughts)}
                  >
                    {showThoughts ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </Button>
                </div>
                {pendingApprovals > 0 && (
                  <Badge variant="destructive" className="w-full justify-center">
                    {pendingApprovals} pending approval{pendingApprovals > 1 ? 's' : ''}
                  </Badge>
                )}
              </CardContent>
            </Card>

            {/* Thought Stream */}
            {showThoughts && activeThoughts.length > 0 && (
              <Card className="border-primary/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Brain className="h-4 w-4 text-primary animate-pulse" />
                    Agent Thinking...
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {activeThoughts.map((thought) => (
                    <div key={thought.id} className="text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">{thought.type}</Badge>
                        <span className="text-muted-foreground">{thought.progress}%</span>
                      </div>
                      <p className="text-muted-foreground line-clamp-2">{thought.content}</p>
                      <div className="h-1 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all" 
                          style={{ width: `${thought.progress}%` }}
                        />
                      </div>
                      {thought.status === 'needs_approval' && (
                        <div className="flex gap-1 mt-1">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-6 text-xs flex-1"
                            onClick={() => handleApproveThought(thought.id)}
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-6 text-xs flex-1"
                            onClick={() => handleRejectThought(thought.id)}
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Task Progress */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Play className="h-4 w-4" />
                  Task Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                {taskSteps.length > 0 ? (
                  <div className="space-y-2">
                    {taskSteps.map((step, i) => (
                      <div key={step.id} className="flex items-start gap-2 text-sm">
                        {getStatusIcon(step.status)}
                        <div className="flex-1">
                          <div className={step.status === "completed" ? "line-through text-muted-foreground" : ""}>
                            {step.description}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No active task. Start by describing what you want to build.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setInput("build a todo app with React")}>
                  <FileCode className="h-4 w-4 mr-2" />
                  Build Todo App
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setInput("research best practices for Flutter state management")}>
                  <Globe className="h-4 w-4 mr-2" />
                  Research Flutter
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setInput("explain how the Council of Five works")}>
                  <Users className="h-4 w-4 mr-2" />
                  Explain Council
                </Button>
                <Separator className="my-2" />
                <Link href="/multi-agent">
                  <Button variant="outline" size="sm" className="w-full justify-start">
                    <UsersRound className="h-4 w-4 mr-2" />
                    Multi-Agent Mode
                  </Button>
                </Link>
                <Link href="/leaderboard">
                  <Button variant="outline" size="sm" className="w-full justify-start">
                    <Trophy className="h-4 w-4 mr-2" />
                    Agent Leaderboard
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Knowledge Base */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  Knowledge Base
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="platform">
                  <TabsList className="w-full">
                    <TabsTrigger value="platform" className="flex-1 text-xs">Platform</TabsTrigger>
                    <TabsTrigger value="tools" className="flex-1 text-xs">Tools</TabsTrigger>
                    <TabsTrigger value="memory" className="flex-1 text-xs">Memory</TabsTrigger>
                  </TabsList>
                  <TabsContent value="platform" className="mt-2">
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div>• Constitutional Gatekeeper</div>
                      <div>• Council of Five</div>
                      <div>• App DNA System</div>
                      <div>• DNA Bank (10 templates)</div>
                      <div>• Solution Blocks</div>
                      <div>• 16 LLM Providers</div>
                    </div>
                  </TabsContent>
                  <TabsContent value="tools" className="mt-2">
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div>• Code Execution Sandbox</div>
                      <div>• Auto-Fix Loop</div>
                      <div>• Web Browsing</div>
                      <div>• MiniMax Media Gen</div>
                      <div>• Project Templates</div>
                      <div>• Usage Analytics</div>
                    </div>
                  </TabsContent>
                  <TabsContent value="memory" className="mt-2">
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div>• Conversation History</div>
                      <div>• Learned Preferences</div>
                      <div>• Project Context</div>
                      <div>• Successful Patterns</div>
                      <div>• Error Fixes</div>
                    </div>
                    <div className="flex gap-1 mt-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 text-xs"
                        onClick={handleExportMemory}
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Export
                      </Button>
                      <label className="flex-1">
                        <input
                          type="file"
                          accept=".json"
                          onChange={handleImportMemory}
                          className="hidden"
                        />
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full text-xs"
                          asChild
                        >
                          <span>
                            <Upload className="h-3 w-3 mr-1" />
                            Import
                          </span>
                        </Button>
                      </label>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Session Info */}
            {currentSession && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Terminal className="h-4 w-4" />
                    Session
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ID:</span>
                      <span className="font-mono">{currentSession.substring(0, 12)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Messages:</span>
                      <span>{messages.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Steps:</span>
                      <span>{taskSteps.filter(s => s.status === "completed").length}/{taskSteps.length}</span>
                    </div>
                  </div>
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    className="w-full mt-3"
                    onClick={() => {
                      setCurrentSession(null);
                      setTaskSteps([]);
                      addMessage("system", "Session ended. Start a new conversation anytime!");
                    }}
                  >
                    <Square className="h-3 w-3 mr-2" />
                    End Session
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
