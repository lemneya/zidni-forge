import { useState } from 'react';
import { Link } from 'wouter';
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  RotateCcw,
  Download,
  Settings,
  Users,
  Bot,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  Database,
  FileJson,
  ChevronRight,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { 
  dialectQualityPipelineService,
  type PipelineStage,
  type PipelineItem,
} from '@/services/dialectQualityPipelineService';
import {
  dialectCouncilService,
  DIALECT_COUNCIL_MEMBERS,
} from '@/services/dialectCouncilService';
import {
  dialectBrowserAgentService,
} from '@/services/dialectBrowserAgentService';

export default function QualityPipeline() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isRunning, setIsRunning] = useState(false);
  const [config, setConfig] = useState(dialectQualityPipelineService.getConfig());
  
  const stats = dialectQualityPipelineService.getStats();
  const stageProgress = dialectQualityPipelineService.getStageProgress();
  const councilStats = dialectCouncilService.getStats();
  const agentStats = dialectBrowserAgentService.getStats();
  
  const handleStartPipeline = () => {
    dialectQualityPipelineService.startRun();
    setIsRunning(true);
  };
  
  const handlePausePipeline = () => {
    dialectQualityPipelineService.pauseRun();
    setIsRunning(false);
  };
  
  const handleProcessAll = async () => {
    setIsRunning(true);
    await dialectQualityPipelineService.processAllItems();
    setIsRunning(false);
  };
  
  const handleExportDataset = () => {
    const dataset = dialectQualityPipelineService.exportDataset('hassania_v1', 'hassania');
    const jsonl = dialectQualityPipelineService.exportToJsonl(dataset.id);
    
    // Download file
    const blob = new Blob([jsonl], { type: 'application/jsonl' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dataset.name}_${dataset.itemCount}_items.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  const handleConfigChange = (key: keyof typeof config, value: number | boolean) => {
    const newConfig = { ...config, [key]: value };
    setConfig(newConfig);
    dialectQualityPipelineService.updateConfig({ [key]: value });
  };
  
  const getStageIcon = (stage: PipelineStage) => {
    switch (stage) {
      case 'collection': return <Database className="h-4 w-4" />;
      case 'council_review': return <Users className="h-4 w-4" />;
      case 'validated': return <CheckCircle className="h-4 w-4" />;
      case 'synthetic': return <Sparkles className="h-4 w-4" />;
      case 'synthetic_review': return <Users className="h-4 w-4" />;
      case 'ready': return <Zap className="h-4 w-4" />;
      case 'exported': return <FileJson className="h-4 w-4" />;
    }
  };
  
  const getStageColor = (stage: PipelineStage) => {
    switch (stage) {
      case 'collection': return 'bg-blue-500';
      case 'council_review': return 'bg-purple-500';
      case 'validated': return 'bg-green-500';
      case 'synthetic': return 'bg-yellow-500';
      case 'synthetic_review': return 'bg-orange-500';
      case 'ready': return 'bg-emerald-500';
      case 'exported': return 'bg-cyan-500';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dialect-lab">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white">Quality Pipeline</h1>
              <p className="text-sm text-slate-400">خط أنابيب الجودة</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isRunning ? (
              <Button onClick={handlePausePipeline} variant="outline">
                <Pause className="h-4 w-4 mr-2" />
                Pause
              </Button>
            ) : (
              <Button onClick={handleStartPipeline} className="bg-green-600 hover:bg-green-700">
                <Play className="h-4 w-4 mr-2" />
                Start Pipeline
              </Button>
            )}
            <Button onClick={handleExportDataset} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export JSONL
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* Pipeline Visualization */}
        <Card className="mb-8 bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-400" />
              Pipeline Stages
            </CardTitle>
            <CardDescription>
              Data flows through 6 stages before becoming fine-tuning ready
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-4">
              {stageProgress.map((stage, index) => (
                <div key={stage.stage} className="flex items-center">
                  <div className="flex flex-col items-center min-w-[100px]">
                    <div className={`w-12 h-12 rounded-full ${getStageColor(stage.stage)} flex items-center justify-center mb-2`}>
                      {getStageIcon(stage.stage)}
                    </div>
                    <span className="text-xs text-white font-medium text-center">{stage.label}</span>
                    <span className="text-xs text-slate-400 text-center">{stage.labelArabic}</span>
                    <Badge variant="secondary" className="mt-1">
                      {stage.count}
                    </Badge>
                  </div>
                  {index < stageProgress.length - 1 && (
                    <ChevronRight className="h-6 w-6 text-slate-600 mx-2" />
                  )}
                </div>
              ))}
            </div>
            
            <div className="mt-6 grid grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{stats.totalItems}</div>
                <div className="text-sm text-slate-400">Total Items</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{(stats.passRate * 100).toFixed(1)}%</div>
                <div className="text-sm text-slate-400">Pass Rate</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-400">{(stats.councilApprovalRate * 100).toFixed(1)}%</div>
                <div className="text-sm text-slate-400">Council Approved</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">{stats.averageConfidence.toFixed(2)}</div>
                <div className="text-sm text-slate-400">Avg Confidence</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="council">Council of Five</TabsTrigger>
            <TabsTrigger value="agent">Browser Agent</TabsTrigger>
            <TabsTrigger value="config">Configuration</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Source Distribution */}
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Data Sources</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(stats.bySource).map(([source, count]) => (
                      <div key={source} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {source === 'manual' && <span>✍️</span>}
                          {source === 'voice' && <span>🎤</span>}
                          {source === 'scrape' && <span>🤖</span>}
                          {source === 'synthetic' && <span>✨</span>}
                          <span className="text-white capitalize">{source}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={(count / Math.max(stats.totalItems, 1)) * 100} className="w-24" />
                          <span className="text-slate-400 w-12 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    onClick={handleProcessAll} 
                    className="w-full justify-start"
                    disabled={isRunning}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Process All Pending Items
                  </Button>
                  <Link href="/data-collection">
                    <Button variant="outline" className="w-full justify-start">
                      <Database className="h-4 w-4 mr-2" />
                      Add More Data
                    </Button>
                  </Link>
                  <Button variant="outline" className="w-full justify-start" onClick={handleExportDataset}>
                    <FileJson className="h-4 w-4 mr-2" />
                    Export Ready Items
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="council">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Council Members */}
              <div className="md:col-span-2">
                <Card className="bg-white/5 border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Dialect Council Members
                    </CardTitle>
                    <CardDescription>
                      Five specialized agents validate Hassania authenticity
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {DIALECT_COUNCIL_MEMBERS.map(member => {
                        const memberStats = councilStats.memberStats[member.id];
                        return (
                          <div 
                            key={member.id}
                            className="p-4 rounded-lg border border-white/10 bg-white/5"
                            style={{ borderColor: member.color + '40' }}
                          >
                            <div className="flex items-center gap-3 mb-3">
                              <span className="text-3xl">{member.avatar}</span>
                              <div>
                                <div className="font-medium text-white">{member.name}</div>
                                <div className="text-sm text-slate-400">{member.nameArabic}</div>
                              </div>
                            </div>
                            <div className="text-xs text-slate-400 mb-2">{member.role}</div>
                            <div className="text-sm text-slate-300 mb-3">{member.validationFocus}</div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-400">Votes: {memberStats?.votes || 0}</span>
                              <span className="text-slate-400">
                                Confidence: {((memberStats?.avgConfidence || 0) * 100).toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Council Stats */}
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Council Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Total Sessions</span>
                    <span className="text-white font-medium">{councilStats.totalSessions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Authentic</span>
                    <span className="text-green-400 font-medium">{councilStats.authenticCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Contaminated</span>
                    <span className="text-red-400 font-medium">{councilStats.contaminatedCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Uncertain</span>
                    <span className="text-yellow-400 font-medium">{councilStats.uncertainCount}</span>
                  </div>
                  <div className="pt-4 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Avg Consensus</span>
                      <span className="text-purple-400 font-medium">
                        {(councilStats.averageConsensus * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="agent">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Agent Status */}
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    Browser Agent
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Status</span>
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      Ready
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Targets</span>
                    <span className="text-white">{agentStats.enabledTargets}/{agentStats.totalTargets}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Tasks Completed</span>
                    <span className="text-white">{agentStats.completedTasks}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Items Collected</span>
                    <span className="text-white">{agentStats.totalItems}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Valid Items</span>
                    <span className="text-green-400">{agentStats.validItems}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Top Markers */}
              <Card className="bg-white/5 border-white/10 md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-white">Top Detected Markers</CardTitle>
                  <CardDescription>Most frequently found Hassania markers</CardDescription>
                </CardHeader>
                <CardContent>
                  {agentStats.topMarkers.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {agentStats.topMarkers.map((marker, index) => (
                        <div 
                          key={marker.marker}
                          className="flex items-center justify-between p-2 rounded bg-white/5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400">#{index + 1}</span>
                            <span className="text-white font-arabic" dir="rtl">
                              {marker.marker.split(':')[1]}
                            </span>
                          </div>
                          <Badge variant="secondary">{marker.count}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No markers detected yet</p>
                      <p className="text-sm">Start collecting data to see markers</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="config">
            <Card className="bg-white/5 border-white/10 max-w-2xl">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Pipeline Configuration
                </CardTitle>
                <CardDescription>
                  Adjust quality thresholds and processing options
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Confidence Threshold */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-white">Minimum Confidence Threshold</Label>
                    <span className="text-slate-400">{(config.minConfidenceThreshold * 100).toFixed(0)}%</span>
                  </div>
                  <Slider
                    value={[config.minConfidenceThreshold * 100]}
                    onValueChange={([value]) => handleConfigChange('minConfidenceThreshold', value / 100)}
                    min={50}
                    max={95}
                    step={5}
                  />
                </div>

                {/* Council Consensus */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-white">Council Consensus Threshold</Label>
                    <span className="text-slate-400">{(config.councilConsensusThreshold * 100).toFixed(0)}%</span>
                  </div>
                  <Slider
                    value={[config.councilConsensusThreshold * 100]}
                    onValueChange={([value]) => handleConfigChange('councilConsensusThreshold', value / 100)}
                    min={50}
                    max={100}
                    step={10}
                  />
                </div>

                {/* Synthetic Multiplier */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-white">Synthetic Multiplier</Label>
                    <span className="text-slate-400">{config.syntheticMultiplier}x</span>
                  </div>
                  <Slider
                    value={[config.syntheticMultiplier]}
                    onValueChange={([value]) => handleConfigChange('syntheticMultiplier', value)}
                    min={1}
                    max={10}
                    step={1}
                  />
                </div>

                {/* Toggles */}
                <div className="space-y-4 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Require Council Approval</Label>
                      <p className="text-sm text-slate-400">All items must pass council review</p>
                    </div>
                    <Switch
                      checked={config.requireCouncilApproval}
                      onCheckedChange={(checked) => handleConfigChange('requireCouncilApproval', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Enable Synthetic Generation</Label>
                      <p className="text-sm text-slate-400">Generate variations of validated data</p>
                    </div>
                    <Switch
                      checked={config.enableSyntheticGeneration}
                      onCheckedChange={(checked) => handleConfigChange('enableSyntheticGeneration', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Auto-Advance Pipeline</Label>
                      <p className="text-sm text-slate-400">Automatically move items through stages</p>
                    </div>
                    <Switch
                      checked={config.autoAdvance}
                      onCheckedChange={(checked) => handleConfigChange('autoAdvance', checked)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
