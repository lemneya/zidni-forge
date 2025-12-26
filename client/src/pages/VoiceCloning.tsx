import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  ArrowLeft,
  Mic,
  Upload,
  Play,
  Pause,
  Trash2,
  Plus,
  Volume2,
  Settings,
  User,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Download,
  Star,
  StarOff,
  Globe,
  Wand2
} from "lucide-react";
import {
  getVoiceCloningService,
  ClonedVoice,
  VoiceSample,
  VoiceCloningProgress,
  SUPPORTED_LANGUAGES,
  SAMPLE_REQUIREMENTS
} from "@/services/voiceCloningService";

export default function VoiceCloning() {
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const [voices, setVoices] = useState<ClonedVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<ClonedVoice | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [cloningProgress, setCloningProgress] = useState<VoiceCloningProgress | null>(null);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState("Hello! This is a preview of my cloned voice.");
  
  // New voice form
  const [newVoice, setNewVoice] = useState({
    name: "",
    description: "",
    gender: "neutral" as ClonedVoice["gender"],
    ageRange: "adult" as ClonedVoice["ageRange"],
    language: "en",
    accent: "American"
  });

  const voiceService = getVoiceCloningService();

  useEffect(() => {
    loadVoices();
    
    const unsubscribe = voiceService.onProgress((progress) => {
      setCloningProgress(progress);
    });

    return () => unsubscribe();
  }, []);

  const loadVoices = () => {
    setVoices(voiceService.getAllVoices());
  };

  const handleCreateVoice = () => {
    if (!newVoice.name.trim()) {
      toast.error("Error", { description: "Please enter a voice name" });
      return;
    }

    const voice = voiceService.createVoice(newVoice);
    setVoices(voiceService.getAllVoices());
    setSelectedVoice(voice);
    setIsCreating(false);
    setNewVoice({
      name: "",
      description: "",
      gender: "neutral",
      ageRange: "adult",
      language: "en",
      accent: "American"
    });
    
    toast.success("Voice Created", { description: "Now add audio samples to clone the voice" });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedVoice || !e.target.files?.length) return;

    const file = e.target.files[0];
    try {
      const sample = await voiceService.addSample(selectedVoice.id, file);
      if (sample) {
        loadVoices();
        setSelectedVoice(voiceService.getVoice(selectedVoice.id));
        toast.success("Sample Added", { description: `${file.name} uploaded successfully` });
      }
    } catch (error) {
      toast.error("Upload Failed", { 
        description: error instanceof Error ? error.message : "Failed to upload sample"
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveSample = (sampleId: string) => {
    if (!selectedVoice) return;
    
    voiceService.removeSample(selectedVoice.id, sampleId);
    loadVoices();
    setSelectedVoice(voiceService.getVoice(selectedVoice.id));
    toast.success("Sample Removed");
  };

  const handleStartCloning = async () => {
    if (!selectedVoice) return;

    try {
      setIsCloning(true);
      await voiceService.startCloning(selectedVoice.id);
      loadVoices();
      setSelectedVoice(voiceService.getVoice(selectedVoice.id));
      toast.success("Voice Cloned!", { description: "Your voice is ready to use" });
    } catch (error) {
      toast.error("Cloning Failed", {
        description: error instanceof Error ? error.message : "Failed to clone voice"
      });
    } finally {
      setIsCloning(false);
      setCloningProgress(null);
    }
  };

  const handlePreview = async () => {
    if (!selectedVoice || selectedVoice.status !== "ready") return;

    // Use Web Speech API for preview
    const utterance = new SpeechSynthesisUtterance(previewText);
    utterance.lang = selectedVoice.language;
    speechSynthesis.speak(utterance);
    
    toast.success("Playing Preview");
  };

  const handleDeleteVoice = (voiceId: string) => {
    voiceService.deleteVoice(voiceId);
    loadVoices();
    if (selectedVoice?.id === voiceId) {
      setSelectedVoice(null);
    }
    toast.success("Voice Deleted");
  };

  const handleSetDefault = (voiceId: string) => {
    voiceService.setDefaultVoice(voiceId);
    loadVoices();
    toast.success("Default Voice Set");
  };

  const playAudio = (url: string, sampleId: string) => {
    if (audioRef.current) {
      if (playingAudio === sampleId) {
        audioRef.current.pause();
        setPlayingAudio(null);
      } else {
        audioRef.current.src = url;
        audioRef.current.play();
        setPlayingAudio(sampleId);
      }
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getStatusBadge = (status: ClonedVoice["status"]) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "cloning":
        return <Badge variant="default" className="bg-yellow-500">Cloning</Badge>;
      case "ready":
        return <Badge variant="default" className="bg-green-500">Ready</Badge>;
      case "failed":
        return <Badge variant="destructive">Failed</Badge>;
    }
  };

  const selectedLanguage = SUPPORTED_LANGUAGES.find(l => l.code === newVoice.language);

  return (
    <div className="min-h-screen bg-background">
      <audio ref={audioRef} onEnded={() => setPlayingAudio(null)} />
      <input
        ref={fileInputRef}
        type="file"
        accept={SAMPLE_REQUIREMENTS.supportedFormats.map(f => `.${f}`).join(",")}
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="flex-1 flex items-center justify-center gap-2">
            <Mic className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-semibold">Voice Cloning Studio</h1>
          </div>
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                New Voice
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Voice</DialogTitle>
                <DialogDescription>
                  Set up a new voice profile. You'll add audio samples next.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Voice Name</Label>
                  <Input
                    placeholder="e.g., Professional Narrator"
                    value={newVoice.name}
                    onChange={(e) => setNewVoice({ ...newVoice, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Describe the voice characteristics..."
                    value={newVoice.description}
                    onChange={(e) => setNewVoice({ ...newVoice, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select
                      value={newVoice.gender}
                      onValueChange={(v) => setNewVoice({ ...newVoice, gender: v as ClonedVoice["gender"] })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="neutral">Neutral</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Age Range</Label>
                    <Select
                      value={newVoice.ageRange}
                      onValueChange={(v) => setNewVoice({ ...newVoice, ageRange: v as ClonedVoice["ageRange"] })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="child">Child</SelectItem>
                        <SelectItem value="young">Young Adult</SelectItem>
                        <SelectItem value="adult">Adult</SelectItem>
                        <SelectItem value="senior">Senior</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Language</Label>
                    <Select
                      value={newVoice.language}
                      onValueChange={(v) => {
                        const lang = SUPPORTED_LANGUAGES.find(l => l.code === v);
                        setNewVoice({ 
                          ...newVoice, 
                          language: v,
                          accent: lang?.accents[0] || ""
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUPPORTED_LANGUAGES.map(lang => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Accent</Label>
                    <Select
                      value={newVoice.accent}
                      onValueChange={(v) => setNewVoice({ ...newVoice, accent: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedLanguage?.accents.map(accent => (
                          <SelectItem key={accent} value={accent}>
                            {accent}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreating(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateVoice}>
                  Create Voice
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Voice List */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">My Voices</CardTitle>
                <CardDescription>
                  {voices.length} voice{voices.length !== 1 ? "s" : ""} created
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {voices.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Mic className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No voices yet</p>
                    <p className="text-sm">Create your first voice to get started</p>
                  </div>
                ) : (
                  voices.map(voice => (
                    <div
                      key={voice.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedVoice?.id === voice.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => setSelectedVoice(voice)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">{voice.name}</span>
                            {voice.isDefault && (
                              <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <Globe className="h-3 w-3" />
                            {SUPPORTED_LANGUAGES.find(l => l.code === voice.language)?.name}
                            <span>•</span>
                            {voice.accent}
                          </div>
                        </div>
                        {getStatusBadge(voice.status)}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>{voice.samples.length} samples</span>
                        <span>{formatDuration(voice.totalSampleDuration)}</span>
                        <span>{voice.usageCount} uses</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Voice Details */}
          <div className="lg:col-span-2">
            {selectedVoice ? (
              <Tabs defaultValue="samples">
                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {selectedVoice.name}
                          {getStatusBadge(selectedVoice.status)}
                        </CardTitle>
                        <CardDescription>{selectedVoice.description || "No description"}</CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSetDefault(selectedVoice.id)}
                        >
                          {selectedVoice.isDefault ? (
                            <StarOff className="h-4 w-4" />
                          ) : (
                            <Star className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteVoice(selectedVoice.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <TabsList className="mt-4">
                      <TabsTrigger value="samples">Samples</TabsTrigger>
                      <TabsTrigger value="preview">Preview</TabsTrigger>
                      <TabsTrigger value="settings">Settings</TabsTrigger>
                    </TabsList>
                  </CardHeader>
                  <CardContent>
                    <TabsContent value="samples" className="mt-0">
                      {/* Cloning Progress */}
                      {isCloning && cloningProgress && (
                        <div className="mb-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                          <div className="flex items-center gap-2 mb-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="font-medium">Cloning in Progress</span>
                          </div>
                          <Progress value={cloningProgress.progress} className="h-2 mb-2" />
                          <div className="flex justify-between text-sm text-muted-foreground">
                            <span>{cloningProgress.message}</span>
                            <span>{cloningProgress.progress}%</span>
                          </div>
                        </div>
                      )}

                      {/* Sample Requirements */}
                      <div className="mb-4 p-3 rounded-lg bg-muted/50">
                        <div className="flex items-center justify-between text-sm">
                          <span>
                            Sample Duration: {formatDuration(selectedVoice.totalSampleDuration)} / {formatDuration(SAMPLE_REQUIREMENTS.recommendedDuration)} recommended
                          </span>
                          <span className={
                            selectedVoice.totalSampleDuration >= SAMPLE_REQUIREMENTS.minDuration
                              ? "text-green-500"
                              : "text-yellow-500"
                          }>
                            {selectedVoice.totalSampleDuration >= SAMPLE_REQUIREMENTS.minDuration
                              ? "Ready to clone"
                              : `Need ${SAMPLE_REQUIREMENTS.minDuration - selectedVoice.totalSampleDuration}s more`
                            }
                          </span>
                        </div>
                        <Progress
                          value={Math.min(100, (selectedVoice.totalSampleDuration / SAMPLE_REQUIREMENTS.recommendedDuration) * 100)}
                          className="h-1 mt-2"
                        />
                      </div>

                      {/* Samples List */}
                      <div className="space-y-2 mb-4">
                        {selectedVoice.samples.map(sample => (
                          <div
                            key={sample.id}
                            className="flex items-center gap-3 p-3 rounded-lg border"
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => playAudio(sample.audioUrl, sample.id)}
                            >
                              {playingAudio === sample.id ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Play className="h-4 w-4" />
                              )}
                            </Button>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{sample.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {formatDuration(sample.duration)}
                              </div>
                            </div>
                            {sample.status === "ready" ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : sample.status === "failed" ? (
                              <XCircle className="h-4 w-4 text-red-500" />
                            ) : (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleRemoveSample(sample.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={selectedVoice.samples.length >= SAMPLE_REQUIREMENTS.maxSamples}
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Add Sample
                        </Button>
                        <Button
                          onClick={handleStartCloning}
                          disabled={
                            isCloning ||
                            selectedVoice.status === "ready" ||
                            selectedVoice.totalSampleDuration < SAMPLE_REQUIREMENTS.minDuration
                          }
                        >
                          {isCloning ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Wand2 className="h-4 w-4 mr-2" />
                          )}
                          {selectedVoice.status === "ready" ? "Already Cloned" : "Start Cloning"}
                        </Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="preview" className="mt-0">
                      {selectedVoice.status === "ready" ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label>Preview Text</Label>
                            <Textarea
                              value={previewText}
                              onChange={(e) => setPreviewText(e.target.value)}
                              placeholder="Enter text to preview..."
                              rows={4}
                            />
                          </div>
                          <Button onClick={handlePreview}>
                            <Volume2 className="h-4 w-4 mr-2" />
                            Play Preview
                          </Button>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Volume2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>Voice not ready</p>
                          <p className="text-sm">Complete the cloning process to preview</p>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="settings" className="mt-0">
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-muted-foreground">Gender</Label>
                            <p className="capitalize">{selectedVoice.gender}</p>
                          </div>
                          <div>
                            <Label className="text-muted-foreground">Age Range</Label>
                            <p className="capitalize">{selectedVoice.ageRange}</p>
                          </div>
                          <div>
                            <Label className="text-muted-foreground">Language</Label>
                            <p>{SUPPORTED_LANGUAGES.find(l => l.code === selectedVoice.language)?.name}</p>
                          </div>
                          <div>
                            <Label className="text-muted-foreground">Accent</Label>
                            <p>{selectedVoice.accent}</p>
                          </div>
                        </div>
                        <Separator />
                        <div>
                          <Label className="text-muted-foreground">Assigned Agents</Label>
                          {selectedVoice.assignedAgents.length > 0 ? (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {selectedVoice.assignedAgents.map(agentId => (
                                <Badge key={agentId} variant="secondary">
                                  <User className="h-3 w-3 mr-1" />
                                  {agentId}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground mt-1">
                              No agents assigned. Assign this voice in Agent settings.
                            </p>
                          )}
                        </div>
                        <Separator />
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <Label className="text-muted-foreground">Created</Label>
                            <p>{new Date(selectedVoice.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <Label className="text-muted-foreground">Last Used</Label>
                            <p>
                              {selectedVoice.lastUsedAt
                                ? new Date(selectedVoice.lastUsedAt).toLocaleDateString()
                                : "Never"
                              }
                            </p>
                          </div>
                          <div>
                            <Label className="text-muted-foreground">Total Uses</Label>
                            <p>{selectedVoice.usageCount}</p>
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </CardContent>
                </Card>
              </Tabs>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <Mic className="h-16 w-16 text-muted-foreground/50 mb-4" />
                  <h3 className="text-lg font-medium mb-2">Select a Voice</h3>
                  <p className="text-muted-foreground text-center max-w-md">
                    Choose a voice from the list to view details and manage samples,
                    or create a new voice to get started.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
