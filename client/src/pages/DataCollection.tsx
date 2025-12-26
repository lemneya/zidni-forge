import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  ArrowLeft,
  Globe2,
  Database,
  Wifi,
  WifiOff,
  Play,
  Pause,
  RefreshCw,
  Download,
  Upload,
  Mic,
  MicOff,
  Square,
  FileAudio,
  PenLine,
  Sparkles,
  Check,
  X,
  AlertCircle,
  Clock,
  Hash,
} from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  dataSourceConnectorService,
  DATA_SOURCE_CONFIGS,
  HASSANIA_SEARCH_TERMS,
  type CollectionQuery,
  type CollectedItem,
} from "@/services/dataSourceConnectorService";
import {
  manualEntryService,
  ENTRY_CATEGORIES,
  ENTRY_TEMPLATES,
  type EntryCategory,
  type ConfidenceLevel,
  type ManualEntry,
} from "@/services/manualEntryService";
import {
  voiceTranscriptionService,
  AUDIO_CONSTRAINTS,
  type AudioFile,
  type TranscriptionJob,
} from "@/services/voiceTranscriptionService";

export default function DataCollection() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("sources");
  
  // Data Sources State
  const [connectedSources, setConnectedSources] = useState<Set<string>>(new Set());
  const [isCollecting, setIsCollecting] = useState(false);
  const [collectionProgress, setCollectionProgress] = useState(0);
  const [collectedItems, setCollectedItems] = useState<CollectedItem[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>("twitter");
  
  // Manual Entry State
  const [entryText, setEntryText] = useState("");
  const [entryTranslation, setEntryTranslation] = useState("");
  const [entryCategory, setEntryCategory] = useState<EntryCategory>("conversation");
  const [entryConfidence, setEntryConfidence] = useState<ConfidenceLevel>("native");
  const [isNativeSpeaker, setIsNativeSpeaker] = useState(true);
  const [bulkMode, setBulkMode] = useState(false);
  const [manualEntries, setManualEntries] = useState<ManualEntry[]>([]);
  const [detectedMarkers, setDetectedMarkers] = useState<string[]>([]);
  
  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [uploadedAudio, setUploadedAudio] = useState<AudioFile | null>(null);
  const [transcriptionJob, setTranscriptionJob] = useState<TranscriptionJob | null>(null);
  const [transcribedText, setTranscribedText] = useState("");
  
  // -------------------------------------------------------------------------
  // DATA SOURCE HANDLERS
  // -------------------------------------------------------------------------
  
  const handleConnect = async (sourceId: string) => {
    const config = DATA_SOURCE_CONFIGS.find(c => c.id === sourceId);
    if (!config) return;
    
    if (config.requiresAuth) {
      // For demo, simulate API key entry
      const apiKey = prompt(`Enter API key for ${config.name}:`);
      if (!apiKey) return;
      
      const success = await dataSourceConnectorService.connect(sourceId, { apiKey });
      if (success) {
        setConnectedSources(prev => new Set([...Array.from(prev), sourceId]));
        toast.success(`Connected to ${config.name}`);
      } else {
        toast.error(`Failed to connect to ${config.name}`);
      }
    } else {
      const success = await dataSourceConnectorService.connect(sourceId);
      if (success) {
        setConnectedSources(prev => new Set([...Array.from(prev), sourceId]));
        toast.success(`Connected to ${config.name}`);
      }
    }
  };
  
  const handleDisconnect = (sourceId: string) => {
    dataSourceConnectorService.disconnect(sourceId);
    setConnectedSources(prev => {
      const next = new Set(Array.from(prev));
      next.delete(sourceId);
      return next;
    });
    toast.info("Disconnected");
  };
  
  const handleCollect = async () => {
    if (!connectedSources.has(selectedSource)) {
      toast.error("Please connect to the source first");
      return;
    }
    
    setIsCollecting(true);
    setCollectionProgress(0);
    
    const query: CollectionQuery = dataSourceConnectorService.createHassaniaQuery(
      selectedSource as any,
      20
    );
    
    // Simulate progress
    const progressInterval = setInterval(() => {
      setCollectionProgress(prev => Math.min(prev + 10, 90));
    }, 200);
    
    const result = await dataSourceConnectorService.collect(query);
    
    clearInterval(progressInterval);
    setCollectionProgress(100);
    setIsCollecting(false);
    
    if (result.errors.length > 0) {
      toast.error(result.errors[0]);
    } else {
      setCollectedItems(prev => [...result.items, ...prev]);
      toast.success(`Collected ${result.items.length} items`);
    }
  };
  
  // -------------------------------------------------------------------------
  // MANUAL ENTRY HANDLERS
  // -------------------------------------------------------------------------
  
  const handleTextChange = (text: string) => {
    setEntryText(text);
    
    // Detect Hassania markers
    const detection = manualEntryService.detectHassaniaMarkers(text);
    setDetectedMarkers(detection.markers);
  };
  
  const handleSubmitEntry = () => {
    if (!entryText.trim()) {
      toast.error("Please enter some text");
      return;
    }
    
    if (bulkMode) {
      const result = manualEntryService.processBulkEntry(
        "hassania_project",
        "hassania",
        entryText,
        {
          category: entryCategory,
          confidenceLevel: entryConfidence,
          isNativeSpeaker,
          createdBy: user?.id?.toString() || "anonymous",
        }
      );
      
      setManualEntries(prev => [...result.entries, ...prev]);
      toast.success(`Added ${result.successful} entries (${result.failed} failed)`);
    } else {
      const entry = manualEntryService.createEntry(
        "hassania_project",
        "hassania",
        entryText,
        {
          translation: entryTranslation || undefined,
          category: entryCategory,
          confidenceLevel: entryConfidence,
          isNativeSpeaker,
          createdBy: user?.id?.toString() || "anonymous",
        }
      );
      
      setManualEntries(prev => [entry, ...prev]);
      toast.success("Entry added successfully");
    }
    
    setEntryText("");
    setEntryTranslation("");
    setDetectedMarkers([]);
  };
  
  // -------------------------------------------------------------------------
  // VOICE RECORDING HANDLERS
  // -------------------------------------------------------------------------
  
  const handleStartRecording = async () => {
    const success = await voiceTranscriptionService.startRecording();
    if (success) {
      setIsRecording(true);
      toast.info("Recording started...");
      
      // Update duration and level
      const updateInterval = setInterval(() => {
        const state = voiceTranscriptionService.getRecordingState();
        setRecordingDuration(state.duration);
        setAudioLevel(state.audioLevel);
        
        if (!state.isRecording) {
          clearInterval(updateInterval);
        }
      }, 100);
    } else {
      toast.error("Failed to start recording. Check microphone permissions.");
    }
  };
  
  const handleStopRecording = async () => {
    const audioFile = await voiceTranscriptionService.stopRecording();
    setIsRecording(false);
    setRecordingDuration(0);
    setAudioLevel(0);
    
    if (audioFile) {
      setUploadedAudio(audioFile);
      toast.success(`Recording saved (${audioFile.duration.toFixed(1)}s)`);
    }
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const audioFile = await voiceTranscriptionService.processUploadedFile(file);
      if (audioFile) {
        setUploadedAudio(audioFile);
        toast.success(`File loaded: ${audioFile.name}`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to process file");
    }
  };
  
  const handleTranscribe = async () => {
    if (!uploadedAudio) {
      toast.error("No audio file to transcribe");
      return;
    }
    
    const job = await voiceTranscriptionService.transcribe(
      "hassania_project",
      "hassania",
      uploadedAudio,
      "ar-MR"
    );
    
    setTranscriptionJob(job);
    
    if (job.result) {
      setTranscribedText(job.result.text);
      toast.success("Transcription complete!");
    } else if (job.error) {
      toast.error(job.error);
    }
  };
  
  const handleSaveTranscription = () => {
    if (!uploadedAudio || !transcriptionJob?.result) return;
    
    voiceTranscriptionService.createVoiceEntry(
      "hassania_project",
      "hassania",
      uploadedAudio,
      transcriptionJob.result,
      user?.id?.toString() || "anonymous",
      transcribedText,
    );
    
    toast.success("Voice entry saved!");
    setUploadedAudio(null);
    setTranscriptionJob(null);
    setTranscribedText("");
  };
  
  // -------------------------------------------------------------------------
  // RENDER
  // -------------------------------------------------------------------------
  
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dialect-lab">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Globe2 className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">Data Collection</h1>
            </div>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
              Hassania
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              <Database className="w-3 h-3 mr-1" />
              {collectedItems.length + manualEntries.length} items
            </Badge>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="container py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="sources" className="flex items-center gap-2">
              <Wifi className="w-4 h-4" />
              Data Sources
            </TabsTrigger>
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <PenLine className="w-4 h-4" />
              Manual Entry
            </TabsTrigger>
            <TabsTrigger value="voice" className="flex items-center gap-2">
              <Mic className="w-4 h-4" />
              Voice Recording
            </TabsTrigger>
          </TabsList>
          
          {/* Data Sources Tab */}
          <TabsContent value="sources">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Source Selection */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle>Connect Sources</CardTitle>
                  <CardDescription>
                    Connect to data sources to collect Hassania text
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {DATA_SOURCE_CONFIGS.filter(c => c.isEnabled).map(config => (
                    <div
                      key={config.id}
                      className={`p-4 rounded-lg border transition-colors ${
                        connectedSources.has(config.id)
                          ? "border-emerald-500/50 bg-emerald-500/10"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{config.icon}</span>
                          <span className="font-medium">{config.name}</span>
                        </div>
                        {connectedSources.has(config.id) ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDisconnect(config.id)}
                          >
                            <WifiOff className="w-4 h-4 mr-1" />
                            Disconnect
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleConnect(config.id)}
                          >
                            <Wifi className="w-4 h-4 mr-1" />
                            Connect
                          </Button>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {config.description}
                      </p>
                      {config.requiresAuth && (
                        <Badge variant="outline" className="mt-2 text-xs">
                          Requires API Key
                        </Badge>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
              
              {/* Collection Controls */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Collect Data</CardTitle>
                  <CardDescription>
                    Search and collect Hassania text from connected sources
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Source Selection */}
                  <div className="space-y-2">
                    <Label>Select Source</Label>
                    <Select value={selectedSource} onValueChange={setSelectedSource}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DATA_SOURCE_CONFIGS.filter(c => c.isEnabled).map(config => (
                          <SelectItem key={config.id} value={config.id}>
                            <span className="flex items-center gap-2">
                              <span>{config.icon}</span>
                              {config.name}
                              {connectedSources.has(config.id) && (
                                <Badge variant="secondary" className="ml-2 text-xs">
                                  Connected
                                </Badge>
                              )}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Search Terms Preview */}
                  <div className="space-y-2">
                    <Label>Hassania Search Terms</Label>
                    <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg">
                      {HASSANIA_SEARCH_TERMS.keywords.slice(0, 8).map(term => (
                        <Badge key={term} variant="outline">
                          {term}
                        </Badge>
                      ))}
                      <Badge variant="secondary">+{HASSANIA_SEARCH_TERMS.keywords.length - 8} more</Badge>
                    </div>
                  </div>
                  
                  {/* Collection Progress */}
                  {isCollecting && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Collecting...</span>
                        <span>{collectionProgress}%</span>
                      </div>
                      <Progress value={collectionProgress} />
                    </div>
                  )}
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      onClick={handleCollect}
                      disabled={isCollecting || !connectedSources.has(selectedSource)}
                      className="flex-1"
                    >
                      {isCollecting ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Collecting...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-2" />
                          Start Collection
                        </>
                      )}
                    </Button>
                    <Button variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Export
                    </Button>
                  </div>
                  
                  {/* Collected Items */}
                  {collectedItems.length > 0 && (
                    <div className="space-y-2">
                      <Label>Collected Items ({collectedItems.length})</Label>
                      <div className="max-h-64 overflow-y-auto space-y-2">
                        {collectedItems.slice(0, 10).map(item => (
                          <div
                            key={item.id}
                            className="p-3 bg-muted/50 rounded-lg"
                          >
                            <p className="text-right font-arabic text-lg mb-2" dir="rtl">
                              {item.text}
                            </p>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Hash className="w-3 h-3" />
                                {item.source}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {(item.dialectConfidence * 100).toFixed(0)}% Hassania
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Manual Entry Tab */}
          <TabsContent value="manual">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Entry Form */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Manual Entry</CardTitle>
                      <CardDescription>
                        Enter Hassania text directly as a native speaker
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="bulk-mode" className="text-sm">Bulk Mode</Label>
                      <Switch
                        id="bulk-mode"
                        checked={bulkMode}
                        onCheckedChange={setBulkMode}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Text Input */}
                  <div className="space-y-2">
                    <Label>
                      {bulkMode ? "Enter multiple sentences (one per line)" : "Hassania Text"}
                    </Label>
                    <Textarea
                      value={entryText}
                      onChange={(e) => handleTextChange(e.target.value)}
                      placeholder={bulkMode 
                        ? "اشنهو هذا؟\nلاباس الحمد لله\nذرك نبغي نمشي"
                        : "اكتب النص بالحسانية هنا..."
                      }
                      className="min-h-32 text-right font-arabic text-lg"
                      dir="rtl"
                    />
                  </div>
                  
                  {/* Detected Markers */}
                  {detectedMarkers.length > 0 && (
                    <div className="flex items-center gap-2 p-3 bg-emerald-500/10 rounded-lg">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span className="text-sm text-emerald-400">
                        Detected Hassania markers:
                      </span>
                      <div className="flex gap-1">
                        {detectedMarkers.map(marker => (
                          <Badge key={marker} className="bg-emerald-500/20 text-emerald-300">
                            {marker}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Translation (optional) */}
                  {!bulkMode && (
                    <div className="space-y-2">
                      <Label>English Translation (optional)</Label>
                      <Input
                        value={entryTranslation}
                        onChange={(e) => setEntryTranslation(e.target.value)}
                        placeholder="Enter English translation..."
                      />
                    </div>
                  )}
                  
                  {/* Category & Confidence */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select value={entryCategory} onValueChange={(v) => setEntryCategory(v as EntryCategory)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ENTRY_CATEGORIES.map(cat => (
                            <SelectItem key={cat.id} value={cat.id}>
                              <span className="flex items-center gap-2">
                                <span>{cat.icon}</span>
                                {cat.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Your Proficiency</Label>
                      <Select value={entryConfidence} onValueChange={(v) => setEntryConfidence(v as ConfidenceLevel)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="native">Native Speaker</SelectItem>
                          <SelectItem value="fluent">Fluent</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="learning">Learning</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {/* Native Speaker Toggle */}
                  <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                    <Switch
                      id="native-speaker"
                      checked={isNativeSpeaker}
                      onCheckedChange={setIsNativeSpeaker}
                    />
                    <Label htmlFor="native-speaker" className="flex-1">
                      I am a native Hassania speaker
                    </Label>
                    {isNativeSpeaker && (
                      <Badge className="bg-emerald-500/20 text-emerald-300">
                        <Check className="w-3 h-3 mr-1" />
                        Auto-validated
                      </Badge>
                    )}
                  </div>
                  
                  {/* Submit Button */}
                  <Button onClick={handleSubmitEntry} className="w-full">
                    <PenLine className="w-4 h-4 mr-2" />
                    {bulkMode ? "Add All Entries" : "Add Entry"}
                  </Button>
                </CardContent>
              </Card>
              
              {/* Templates & Recent */}
              <div className="space-y-6">
                {/* Entry Templates */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Entry Templates</CardTitle>
                    <CardDescription>
                      Guided prompts for common phrases
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {ENTRY_TEMPLATES.slice(0, 4).map(template => (
                      <div
                        key={template.id}
                        className="p-3 rounded-lg border border-border hover:border-primary/50 cursor-pointer transition-colors"
                        onClick={() => toast.info(`Template: ${template.name}`)}
                      >
                        <div className="font-medium text-sm">{template.name}</div>
                        <div className="text-xs text-muted-foreground">{template.nameArabic}</div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                
                {/* Recent Entries */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Recent Entries</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {manualEntries.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No entries yet
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {manualEntries.slice(0, 5).map(entry => (
                          <div
                            key={entry.id}
                            className="p-2 bg-muted/50 rounded text-right"
                            dir="rtl"
                          >
                            <p className="font-arabic text-sm">{entry.text}</p>
                            <div className="flex items-center justify-between mt-1">
                              <Badge variant="outline" className="text-xs">
                                {entry.category}
                              </Badge>
                              {entry.status === "validated" && (
                                <Check className="w-3 h-3 text-emerald-400" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          {/* Voice Recording Tab */}
          <TabsContent value="voice">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Recording Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Record Audio</CardTitle>
                  <CardDescription>
                    Record Hassania speech for transcription
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Recording Visualizer */}
                  <div className="relative h-32 bg-muted/50 rounded-lg flex items-center justify-center overflow-hidden">
                    {isRecording ? (
                      <>
                        {/* Audio Level Bars */}
                        <div className="flex items-end gap-1 h-20">
                          {Array.from({ length: 20 }).map((_, i) => (
                            <div
                              key={i}
                              className="w-2 bg-primary rounded-full transition-all"
                              style={{
                                height: `${Math.random() * audioLevel * 100}%`,
                                minHeight: "4px",
                              }}
                            />
                          ))}
                        </div>
                        <div className="absolute bottom-2 left-2 flex items-center gap-2">
                          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                          <span className="text-sm font-mono">
                            {recordingDuration.toFixed(1)}s
                          </span>
                        </div>
                      </>
                    ) : uploadedAudio ? (
                      <div className="text-center">
                        <FileAudio className="w-12 h-12 text-primary mx-auto mb-2" />
                        <p className="font-medium">{uploadedAudio.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {uploadedAudio.duration.toFixed(1)}s • {(uploadedAudio.size / 1024).toFixed(0)}KB
                        </p>
                      </div>
                    ) : (
                      <div className="text-center text-muted-foreground">
                        <Mic className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>Click record or upload a file</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Recording Controls */}
                  <div className="flex items-center justify-center gap-4">
                    {isRecording ? (
                      <Button
                        size="lg"
                        variant="destructive"
                        onClick={handleStopRecording}
                        className="rounded-full w-16 h-16"
                      >
                        <Square className="w-6 h-6" />
                      </Button>
                    ) : (
                      <Button
                        size="lg"
                        onClick={handleStartRecording}
                        className="rounded-full w-16 h-16"
                      >
                        <Mic className="w-6 h-6" />
                      </Button>
                    )}
                  </div>
                  
                  {/* File Upload */}
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-2">or</p>
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept=".mp3,.wav,.m4a,.webm,.ogg"
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                      <Button variant="outline" asChild>
                        <span>
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Audio File
                        </span>
                      </Button>
                    </label>
                    <p className="text-xs text-muted-foreground mt-2">
                      Supported: {AUDIO_CONSTRAINTS.supportedFormats.join(", ")} (max {AUDIO_CONSTRAINTS.maxFileSize / 1024 / 1024}MB)
                    </p>
                  </div>
                </CardContent>
              </Card>
              
              {/* Transcription Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Transcription</CardTitle>
                  <CardDescription>
                    Review and edit the transcribed text
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Transcribe Button */}
                  {uploadedAudio && !transcriptionJob && (
                    <Button onClick={handleTranscribe} className="w-full">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Transcribe Audio
                    </Button>
                  )}
                  
                  {/* Transcription Progress */}
                  {transcriptionJob && transcriptionJob.status !== "complete" && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize">{transcriptionJob.status}...</span>
                        <span>{transcriptionJob.progress}%</span>
                      </div>
                      <Progress value={transcriptionJob.progress} />
                    </div>
                  )}
                  
                  {/* Transcription Result */}
                  {transcriptionJob?.result && (
                    <>
                      <div className="space-y-2">
                        <Label>Transcribed Text (editable)</Label>
                        <Textarea
                          value={transcribedText}
                          onChange={(e) => setTranscribedText(e.target.value)}
                          className="min-h-32 text-right font-arabic text-lg"
                          dir="rtl"
                        />
                      </div>
                      
                      {/* Confidence */}
                      <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                        <AlertCircle className="w-4 h-4 text-primary" />
                        <span className="text-sm">
                          Dialect confidence: {((transcriptionJob.result.dialectConfidence || 0) * 100).toFixed(0)}%
                        </span>
                        <Badge variant="outline" className="ml-auto">
                          {transcriptionJob.result.dialect || "hassania"}
                        </Badge>
                      </div>
                      
                      {/* Segments */}
                      {transcriptionJob.result.segments.length > 0 && (
                        <div className="space-y-2">
                          <Label>Segments</Label>
                          <div className="space-y-1">
                            {transcriptionJob.result.segments.map(seg => (
                              <div
                                key={seg.id}
                                className="flex items-center gap-2 p-2 bg-muted/30 rounded text-sm"
                              >
                                <Clock className="w-3 h-3 text-muted-foreground" />
                                <span className="text-muted-foreground">
                                  {seg.start.toFixed(1)}s
                                </span>
                                <span className="flex-1 text-right font-arabic" dir="rtl">
                                  {seg.text}
                                </span>
                                <Badge variant="outline" className="text-xs">
                                  {(seg.confidence * 100).toFixed(0)}%
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Save Button */}
                      <Button onClick={handleSaveTranscription} className="w-full">
                        <Check className="w-4 h-4 mr-2" />
                        Save Voice Entry
                      </Button>
                    </>
                  )}
                  
                  {/* Empty State */}
                  {!uploadedAudio && !transcriptionJob && (
                    <div className="text-center py-8 text-muted-foreground">
                      <MicOff className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>Record or upload audio to transcribe</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
