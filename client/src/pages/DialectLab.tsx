import { useState } from 'react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  Plus,
  Globe2,
  BookOpen,
  Sparkles,
  CheckCircle2,
  Brain,
  Users,
  Database,
  Mic,
  Play,
  Pause,
  Settings,
  ChevronRight,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  dialectLabService, 
  ARABIC_DIALECTS, 
  DialectProject,
  DialectInfo 
} from '@/services/dialectLabService';
import { dialectAgentsService } from '@/services/dialectAgentsService';

export default function DialectLab() {
  const [projects, setProjects] = useState<DialectProject[]>(dialectLabService.getAllProjects());
  const [selectedDialect, setSelectedDialect] = useState<string>('hassania');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  
  const agents = dialectAgentsService.getAllAgents();
  const dialects = dialectLabService.getAllDialects();
  const dialectGroups = ['maghrebi', 'egyptian', 'levantine', 'gulf', 'iraqi', 'yemeni', 'sudanese'];
  
  const handleCreateProject = () => {
    if (!newProjectName.trim()) {
      toast.error('Please enter a project name');
      return;
    }
    
    try {
      const project = dialectLabService.createProject(
        selectedDialect,
        newProjectName,
        newProjectDesc || `Fine-tuning project for ${selectedDialect} dialect`
      );
      
      setProjects([...projects, project]);
      setIsCreateDialogOpen(false);
      setNewProjectName('');
      setNewProjectDesc('');
      toast.success(`Project "${project.name}" created successfully!`);
    } catch (error) {
      toast.error('Failed to create project');
    }
  };
  
  const getDialectsByGroup = (group: string) => {
    return dialects.filter(d => d.group === group);
  };
  
  const getDataAvailabilityColor = (availability: string) => {
    switch (availability) {
      case 'high': return 'bg-green-500/20 text-green-400';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400';
      case 'low': return 'bg-orange-500/20 text-orange-400';
      case 'very-low': return 'bg-red-500/20 text-red-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'idle': return 'bg-gray-500/20 text-gray-400';
      case 'working': return 'bg-blue-500/20 text-blue-400';
      case 'paused': return 'bg-yellow-500/20 text-yellow-400';
      case 'error': return 'bg-red-500/20 text-red-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Globe2 className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">Dialect Lab</h1>
              <Badge variant="outline" className="ml-2">مختبر اللهجات</Badge>
            </div>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Create Dialect Project</DialogTitle>
                <DialogDescription>
                  Start a new fine-tuning project for an Arabic dialect
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Select Dialect</Label>
                  <Select value={selectedDialect} onValueChange={setSelectedDialect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a dialect" />
                    </SelectTrigger>
                    <SelectContent>
                      {dialects.map(dialect => (
                        <SelectItem key={dialect.id} value={dialect.id}>
                          <div className="flex items-center gap-2">
                            <span>{dialect.name}</span>
                            <span className="text-muted-foreground">({dialect.nameArabic})</span>
                            <Badge className={`ml-2 ${getDataAvailabilityColor(dialect.dataAvailability)}`}>
                              {dialect.dataAvailability}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Project Name</Label>
                  <Input
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="e.g., Hassania Voice Assistant"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Description (Optional)</Label>
                  <Textarea
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    placeholder="Describe the goals of this fine-tuning project..."
                    rows={3}
                  />
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateProject}>
                  Create Project
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="container py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-8">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="dialects">22 Dialects</TabsTrigger>
            <TabsTrigger value="agents">Agents</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-8">
            {/* Hero Section */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-background to-purple-500/10 border border-border/50 p-8">
              <div className="relative z-10">
                <Badge className="mb-4 bg-primary/20 text-primary">Arabic Dialect Fine-Tuning</Badge>
                <h2 className="text-3xl font-bold mb-4">
                  Build AI Models for <span className="text-primary">400+ Million</span> Arabic Speakers
                </h2>
                <p className="text-muted-foreground max-w-2xl mb-6">
                  Systematic fine-tuning infrastructure for all 22 Arabic dialects. 
                  Collect data, generate synthetic variations, validate with native speakers, 
                  and train specialized models.
                </p>
                <div className="flex gap-4">
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Start with Hassania
                  </Button>
                  <Button variant="outline" onClick={() => setActiveTab('dialects')}>
                    <Globe2 className="w-4 h-4 mr-2" />
                    Explore Dialects
                  </Button>
                </div>
              </div>
              <div className="absolute right-8 top-1/2 -translate-y-1/2 text-[150px] opacity-10">
                🌍
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Arabic Dialects
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">22</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Covering all Arab countries
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Speakers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">400M+</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Native Arabic speakers worldwide
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Active Projects
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{projects.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Fine-tuning in progress
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Specialized Agents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">3</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Collector, Generator, Validator
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Agents Overview */}
            <div>
              <h3 className="text-xl font-semibold mb-4">Specialized Agents</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {agents.map(agent => (
                  <Card key={agent.id} className="relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/10 to-transparent" />
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">{agent.avatar}</div>
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            {agent.name}
                            <Badge className={getStatusColor(agent.status)}>
                              {agent.status}
                            </Badge>
                          </CardTitle>
                          <CardDescription>{agent.nameArabic} - {agent.role}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-4">
                        {agent.description}
                      </p>
                      <div className="space-y-2">
                        {agent.capabilities.slice(0, 3).map((cap, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                            <span>{cap}</span>
                          </div>
                        ))}
                        {agent.capabilities.length > 3 && (
                          <p className="text-xs text-muted-foreground">
                            +{agent.capabilities.length - 3} more capabilities
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Hassania Highlight */}
            <Card className="border-primary/50 bg-primary/5">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <Badge className="mb-2 bg-primary text-primary-foreground">Priority Dialect</Badge>
                    <CardTitle className="text-2xl">Hassania (حسانية)</CardTitle>
                    <CardDescription>
                      Mauritania, Western Sahara, Southern Morocco, Mali, Senegal
                    </CardDescription>
                  </div>
                  <div className="text-6xl">🏜️</div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium mb-2">Unique Characteristics</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Bedouin Arabic preservation</li>
                      <li>• Berber (Zenaga) substrate</li>
                      <li>• Rich poetic tradition (أزوان)</li>
                      <li>• Unique phonology</li>
                      <li>• ~4 million speakers</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Key Dialect Markers</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm bg-background/50 rounded p-2">
                        <span className="text-muted-foreground">What:</span>
                        <span className="font-arabic text-lg">اشنهو</span>
                      </div>
                      <div className="flex items-center justify-between text-sm bg-background/50 rounded p-2">
                        <span className="text-muted-foreground">Now:</span>
                        <span className="font-arabic text-lg">ذرك</span>
                      </div>
                      <div className="flex items-center justify-between text-sm bg-background/50 rounded p-2">
                        <span className="text-muted-foreground">Want:</span>
                        <span className="font-arabic text-lg">نبغي</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex gap-4">
                  <Button onClick={() => {
                    setSelectedDialect('hassania');
                    setIsCreateDialogOpen(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Start Hassania Project
                  </Button>
                  <Button variant="outline">
                    <BookOpen className="w-4 h-4 mr-2" />
                    View Available Datasets
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Dialects Tab */}
          <TabsContent value="dialects" className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">22 Arabic Dialects</h2>
                <p className="text-muted-foreground">
                  Organized by linguistic groups and data availability
                </p>
              </div>
            </div>

            {dialectGroups.map(group => (
              <div key={group}>
                <h3 className="text-lg font-semibold mb-4 capitalize flex items-center gap-2">
                  {group === 'maghrebi' && '🌅'}
                  {group === 'egyptian' && '🏛️'}
                  {group === 'levantine' && '🌿'}
                  {group === 'gulf' && '🏜️'}
                  {group === 'iraqi' && '🏺'}
                  {group === 'yemeni' && '⛰️'}
                  {group === 'sudanese' && '🌍'}
                  {group} Dialects
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getDialectsByGroup(group).map(dialect => (
                    <Card 
                      key={dialect.id} 
                      className={`cursor-pointer hover:border-primary/50 transition-colors ${
                        dialect.id === 'hassania' ? 'border-primary/50 bg-primary/5' : ''
                      }`}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">{dialect.name}</CardTitle>
                          <Badge className={getDataAvailabilityColor(dialect.dataAvailability)}>
                            {dialect.dataAvailability}
                          </Badge>
                        </div>
                        <CardDescription>{dialect.nameArabic}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Speakers:</span>
                            <span>{dialect.speakers}M</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Countries:</span>
                            <span className="text-right">{dialect.countries.slice(0, 2).join(', ')}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">ISO Code:</span>
                            <code className="bg-muted px-1 rounded">{dialect.isoCode}</code>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full mt-4"
                          onClick={() => {
                            setSelectedDialect(dialect.id);
                            setIsCreateDialogOpen(true);
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Start Project
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </TabsContent>

          {/* Agents Tab */}
          <TabsContent value="agents" className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Specialized Agents</h2>
                <p className="text-muted-foreground">
                  Three agents working together for dialect fine-tuning
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {agents.map(agent => (
                <Card key={agent.id}>
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <div className="text-5xl">{agent.avatar}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <CardTitle className="text-xl">{agent.name}</CardTitle>
                          <span className="text-2xl font-arabic">{agent.nameArabic}</span>
                          <Badge className={getStatusColor(agent.status)}>
                            {agent.status}
                          </Badge>
                        </div>
                        <CardDescription className="text-base mt-1">
                          {agent.role} - {agent.description}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">{agent.stats.tasksCompleted}</div>
                        <div className="text-sm text-muted-foreground">Tasks Completed</div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium mb-3">Capabilities</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {agent.capabilities.map((cap, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm">
                              <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                              <span>{cap}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium mb-3">Statistics</h4>
                        <div className="space-y-3">
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>Success Rate</span>
                              <span>{(agent.stats.successRate * 100).toFixed(1)}%</span>
                            </div>
                            <Progress value={agent.stats.successRate * 100} />
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Items Processed:</span>
                            <span>{agent.stats.itemsProcessed}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Avg Processing Time:</span>
                            <span>{agent.stats.averageProcessingTime}s</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {agent.currentTask && (
                      <div className="mt-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">Current Task: {agent.currentTask.description}</span>
                          <Badge variant="outline">In Progress</Badge>
                        </div>
                        <Progress value={agent.currentTask.progress} className="h-2" />
                        <p className="text-sm text-muted-foreground mt-2">
                          {agent.currentTask.progress.toFixed(0)}% complete
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Workflow Diagram */}
            <Card>
              <CardHeader>
                <CardTitle>Agent Workflow</CardTitle>
                <CardDescription>How the three agents collaborate</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center gap-4 py-8">
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-full bg-blue-500/20 flex items-center justify-center text-4xl mx-auto mb-2">
                      📚
                    </div>
                    <div className="font-medium">Al-Jami'</div>
                    <div className="text-sm text-muted-foreground">Collect</div>
                  </div>
                  <ChevronRight className="w-8 h-8 text-muted-foreground" />
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-full bg-purple-500/20 flex items-center justify-center text-4xl mx-auto mb-2">
                      ✨
                    </div>
                    <div className="font-medium">Al-Muwallid</div>
                    <div className="text-sm text-muted-foreground">Generate</div>
                  </div>
                  <ChevronRight className="w-8 h-8 text-muted-foreground" />
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center text-4xl mx-auto mb-2">
                      ✅
                    </div>
                    <div className="font-medium">Al-Musahhih</div>
                    <div className="text-sm text-muted-foreground">Validate</div>
                  </div>
                  <ChevronRight className="w-8 h-8 text-muted-foreground" />
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center text-4xl mx-auto mb-2">
                      🎯
                    </div>
                    <div className="font-medium">Fine-Tune</div>
                    <div className="text-sm text-muted-foreground">Train Model</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Your Projects</h2>
                <p className="text-muted-foreground">
                  Manage your dialect fine-tuning projects
                </p>
              </div>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </div>

            {projects.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <Globe2 className="w-16 h-16 text-muted-foreground mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No Projects Yet</h3>
                  <p className="text-muted-foreground text-center max-w-md mb-6">
                    Start your first dialect fine-tuning project. We recommend beginning with 
                    Hassania to establish the workflow.
                  </p>
                  <Button onClick={() => {
                    setSelectedDialect('hassania');
                    setIsCreateDialogOpen(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Hassania Project
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {projects.map(project => {
                  const dialect = dialectLabService.getDialectById(project.dialectId);
                  const workflow = dialectAgentsService.getAgentWorkflow(project.id);
                  
                  return (
                    <Card key={project.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle>{project.name}</CardTitle>
                            <CardDescription>
                              {dialect?.name} ({dialect?.nameArabic})
                            </CardDescription>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            {project.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          {project.description}
                        </p>
                        
                        <div className="space-y-4">
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>Overall Progress</span>
                              <span>{workflow.progress.toFixed(0)}%</span>
                            </div>
                            <Progress value={workflow.progress} />
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Raw Data:</span>
                              <span>{project.stats.rawDataCount}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Synthetic:</span>
                              <span>{project.stats.syntheticDataCount}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Validated:</span>
                              <span>{project.stats.validatedDataCount}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Models:</span>
                              <span>{project.models.length}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">Current Phase:</span>
                            <Badge variant="outline" className="capitalize">
                              {workflow.phase}
                            </Badge>
                            {workflow.activeAgent && (
                              <span className="text-muted-foreground">
                                ({dialectAgentsService.getAgent(workflow.activeAgent)?.name})
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex gap-2 mt-4">
                          <Link href={`/dialect-lab/${project.id}`}>
                            <Button className="flex-1">
                              Open Project
                              <ChevronRight className="w-4 h-4 ml-2" />
                            </Button>
                          </Link>
                          <Button variant="outline" size="icon">
                            <Settings className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
