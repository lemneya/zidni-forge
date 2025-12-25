import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Mic,
  Image,
  Video,
  Music,
  Play,
  Download,
  Loader2,
  Volume2,
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

type GenerationType = "voice" | "image" | "video" | "music";

interface GenerationResult {
  success: boolean;
  filePath?: string;
  taskId?: string;
  error?: string;
  duration?: number;
}

export default function MiniMaxStudio() {
  const [activeTab, setActiveTab] = useState<GenerationType>("voice");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);

  // Voice state
  const [voiceText, setVoiceText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("male-qn-qingse");
  const [voiceSpeed, setVoiceSpeed] = useState([1.0]);
  const [voiceEmotion, setVoiceEmotion] = useState("neutral");

  // Image state
  const [imagePrompt, setImagePrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [imageCount, setImageCount] = useState([1]);

  // Video state
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoModel, setVideoModel] = useState("T2V-01");
  const [videoDuration, setVideoDuration] = useState("6");
  const [videoResolution, setVideoResolution] = useState("768P");

  // Music state
  const [musicPrompt, setMusicPrompt] = useState("");
  const [musicLyrics, setMusicLyrics] = useState("");

  // Fetch voices
  const { data: voices } = trpc.minimax.listVoices.useQuery({});

  // Mutations
  const textToSpeechMutation = trpc.minimax.textToSpeech.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setIsGenerating(false);
      if (data.success) {
        toast.success("Voice generated successfully!");
      } else {
        toast.error(data.error || "Generation failed");
      }
    },
    onError: (error) => {
      setIsGenerating(false);
      toast.error(error.message);
    },
  });

  const textToImageMutation = trpc.minimax.textToImage.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setIsGenerating(false);
      if (data.success) {
        toast.success("Image generated successfully!");
      } else {
        toast.error(data.error || "Generation failed");
      }
    },
    onError: (error) => {
      setIsGenerating(false);
      toast.error(error.message);
    },
  });

  const textToVideoMutation = trpc.minimax.textToVideo.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setIsGenerating(false);
      if (data.success) {
        if (data.taskId) {
          toast.info("Video generation started. Task ID: " + data.taskId);
        } else {
          toast.success("Video generated successfully!");
        }
      } else {
        toast.error(data.error || "Generation failed");
      }
    },
    onError: (error) => {
      setIsGenerating(false);
      toast.error(error.message);
    },
  });

  const generateMusicMutation = trpc.minimax.generateMusic.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setIsGenerating(false);
      if (data.success) {
        toast.success("Music generated successfully!");
      } else {
        toast.error(data.error || "Generation failed");
      }
    },
    onError: (error) => {
      setIsGenerating(false);
      toast.error(error.message);
    },
  });

  const handleGenerate = () => {
    setIsGenerating(true);
    setResult(null);

    switch (activeTab) {
      case "voice":
        if (!voiceText.trim()) {
          toast.error("Please enter text to convert to speech");
          setIsGenerating(false);
          return;
        }
        textToSpeechMutation.mutate({
          text: voiceText,
          voiceId: selectedVoice,
          speed: voiceSpeed[0],
          emotion: voiceEmotion as any,
        });
        break;

      case "image":
        if (!imagePrompt.trim()) {
          toast.error("Please enter an image prompt");
          setIsGenerating(false);
          return;
        }
        textToImageMutation.mutate({
          prompt: imagePrompt,
          aspectRatio: aspectRatio as any,
          count: imageCount[0],
        });
        break;

      case "video":
        if (!videoPrompt.trim()) {
          toast.error("Please enter a video prompt");
          setIsGenerating(false);
          return;
        }
        textToVideoMutation.mutate({
          prompt: videoPrompt,
          model: videoModel as any,
          duration: parseInt(videoDuration) as 6 | 10,
          resolution: videoResolution as any,
          async: true,
        });
        break;

      case "music":
        if (!musicPrompt.trim() || !musicLyrics.trim()) {
          toast.error("Please enter both a music prompt and lyrics");
          setIsGenerating(false);
          return;
        }
        generateMusicMutation.mutate({
          prompt: musicPrompt,
          lyrics: musicLyrics,
        });
        break;
    }
  };

  const renderVoiceTab = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Text to Convert</Label>
        <Textarea
          placeholder="Enter the text you want to convert to speech..."
          value={voiceText}
          onChange={(e) => setVoiceText(e.target.value)}
          className="min-h-[120px] bg-zinc-900 border-zinc-700"
        />
        <p className="text-xs text-zinc-500">{voiceText.length}/5000 characters</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Voice</Label>
          <Select value={selectedVoice} onValueChange={setSelectedVoice}>
            <SelectTrigger className="bg-zinc-900 border-zinc-700">
              <SelectValue placeholder="Select voice" />
            </SelectTrigger>
            <SelectContent>
              {voices?.map((voice) => (
                <SelectItem key={voice.id} value={voice.id}>
                  {voice.name}
                </SelectItem>
              )) || (
                <>
                  <SelectItem value="male-qn-qingse">Male Qingse</SelectItem>
                  <SelectItem value="audiobook_female_1">Audiobook Female</SelectItem>
                  <SelectItem value="cute_boy">Cute Boy</SelectItem>
                  <SelectItem value="Charming_Lady">Charming Lady</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Emotion</Label>
          <Select value={voiceEmotion} onValueChange={setVoiceEmotion}>
            <SelectTrigger className="bg-zinc-900 border-zinc-700">
              <SelectValue placeholder="Select emotion" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="neutral">Neutral</SelectItem>
              <SelectItem value="happy">Happy</SelectItem>
              <SelectItem value="sad">Sad</SelectItem>
              <SelectItem value="angry">Angry</SelectItem>
              <SelectItem value="fearful">Fearful</SelectItem>
              <SelectItem value="surprised">Surprised</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Speed: {voiceSpeed[0].toFixed(1)}x</Label>
        <Slider
          value={voiceSpeed}
          onValueChange={setVoiceSpeed}
          min={0.5}
          max={2}
          step={0.1}
          className="w-full"
        />
      </div>
    </div>
  );

  const renderImageTab = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Image Prompt</Label>
        <Textarea
          placeholder="Describe the image you want to generate..."
          value={imagePrompt}
          onChange={(e) => setImagePrompt(e.target.value)}
          className="min-h-[120px] bg-zinc-900 border-zinc-700"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Aspect Ratio</Label>
          <Select value={aspectRatio} onValueChange={setAspectRatio}>
            <SelectTrigger className="bg-zinc-900 border-zinc-700">
              <SelectValue placeholder="Select ratio" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1:1">1:1 (Square)</SelectItem>
              <SelectItem value="16:9">16:9 (Landscape)</SelectItem>
              <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
              <SelectItem value="4:3">4:3 (Standard)</SelectItem>
              <SelectItem value="3:2">3:2 (Photo)</SelectItem>
              <SelectItem value="21:9">21:9 (Ultrawide)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Number of Images: {imageCount[0]}</Label>
          <Slider
            value={imageCount}
            onValueChange={setImageCount}
            min={1}
            max={4}
            step={1}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );

  const renderVideoTab = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Video Prompt</Label>
        <Textarea
          placeholder="Describe the video you want to generate..."
          value={videoPrompt}
          onChange={(e) => setVideoPrompt(e.target.value)}
          className="min-h-[120px] bg-zinc-900 border-zinc-700"
        />
        <p className="text-xs text-zinc-500">
          Tip: Use camera instructions like [Zoom in], [Pan left], [Tracking shot] for Director models
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Model</Label>
          <Select value={videoModel} onValueChange={setVideoModel}>
            <SelectTrigger className="bg-zinc-900 border-zinc-700">
              <SelectValue placeholder="Select model" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="T2V-01">T2V-01 (Text to Video)</SelectItem>
              <SelectItem value="T2V-01-Director">T2V-01-Director (With Camera Control)</SelectItem>
              <SelectItem value="MiniMax-Hailuo-02">Hailuo-02 (Best Quality)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Duration</Label>
          <Select value={videoDuration} onValueChange={setVideoDuration}>
            <SelectTrigger className="bg-zinc-900 border-zinc-700">
              <SelectValue placeholder="Select duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="6">6 seconds</SelectItem>
              <SelectItem value="10">10 seconds</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Resolution</Label>
          <Select value={videoResolution} onValueChange={setVideoResolution}>
            <SelectTrigger className="bg-zinc-900 border-zinc-700">
              <SelectValue placeholder="Select resolution" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="768P">768P</SelectItem>
              <SelectItem value="1080P">1080P (HD)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );

  const renderMusicTab = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Music Style Prompt</Label>
        <Textarea
          placeholder="Describe the style, mood, and scene (e.g., 'Pop music, upbeat, suitable for summer road trips')..."
          value={musicPrompt}
          onChange={(e) => setMusicPrompt(e.target.value)}
          className="min-h-[80px] bg-zinc-900 border-zinc-700"
        />
        <p className="text-xs text-zinc-500">{musicPrompt.length}/300 characters</p>
      </div>

      <div className="space-y-2">
        <Label>Lyrics</Label>
        <Textarea
          placeholder="Enter lyrics (use \n for line breaks, supports [Verse], [Chorus], [Bridge] tags)..."
          value={musicLyrics}
          onChange={(e) => setMusicLyrics(e.target.value)}
          className="min-h-[150px] bg-zinc-900 border-zinc-700 font-mono"
        />
        <p className="text-xs text-zinc-500">{musicLyrics.length}/600 characters</p>
      </div>
    </div>
  );

  return (
    <Card className="bg-zinc-900/50 border-zinc-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Sparkles className="h-6 w-6 text-purple-400" />
            </div>
            <div>
              <CardTitle className="text-xl">MiniMax Studio</CardTitle>
              <CardDescription>
                Generate voice, images, videos, and music with MiniMax AI
              </CardDescription>
            </div>
          </div>
          <Badge className="bg-green-600">MCP Integrated</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as GenerationType)}>
          <TabsList className="grid grid-cols-4 bg-zinc-800">
            <TabsTrigger value="voice" className="flex items-center gap-2">
              <Mic className="h-4 w-4" />
              Voice
            </TabsTrigger>
            <TabsTrigger value="image" className="flex items-center gap-2">
              <Image className="h-4 w-4" />
              Image
            </TabsTrigger>
            <TabsTrigger value="video" className="flex items-center gap-2">
              <Video className="h-4 w-4" />
              Video
            </TabsTrigger>
            <TabsTrigger value="music" className="flex items-center gap-2">
              <Music className="h-4 w-4" />
              Music
            </TabsTrigger>
          </TabsList>

          <TabsContent value="voice" className="mt-4">
            {renderVoiceTab()}
          </TabsContent>
          <TabsContent value="image" className="mt-4">
            {renderImageTab()}
          </TabsContent>
          <TabsContent value="video" className="mt-4">
            {renderVideoTab()}
          </TabsContent>
          <TabsContent value="music" className="mt-4">
            {renderMusicTab()}
          </TabsContent>
        </Tabs>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </>
          )}
        </Button>

        {/* Result Display */}
        {result && (
          <Card className={`border ${result.success ? "border-green-600 bg-green-900/20" : "border-red-600 bg-red-900/20"}`}>
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-400 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className={`font-medium ${result.success ? "text-green-400" : "text-red-400"}`}>
                    {result.success ? "Generation Successful!" : "Generation Failed"}
                  </p>
                  {result.filePath && (
                    <p className="text-sm text-zinc-400 mt-1">
                      File: <code className="bg-zinc-800 px-1 rounded">{result.filePath}</code>
                    </p>
                  )}
                  {result.taskId && (
                    <p className="text-sm text-zinc-400 mt-1">
                      Task ID: <code className="bg-zinc-800 px-1 rounded">{result.taskId}</code>
                      <span className="text-yellow-400 ml-2">(Processing...)</span>
                    </p>
                  )}
                  {result.error && (
                    <p className="text-sm text-red-400 mt-1">{result.error}</p>
                  )}
                  {result.duration && (
                    <p className="text-xs text-zinc-500 mt-2">
                      Completed in {(result.duration / 1000).toFixed(1)}s
                    </p>
                  )}
                </div>
                {result.success && result.filePath && (
                  <Button variant="outline" size="sm" className="border-zinc-600">
                    <Download className="h-4 w-4 mr-1" />
                    Download
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Cost Warning */}
        <p className="text-xs text-zinc-500 text-center">
          ⚠️ MiniMax API calls may incur costs. Use responsibly.
        </p>
      </CardContent>
    </Card>
  );
}
