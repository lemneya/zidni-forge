import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Blocks from "./pages/Blocks";
import Generate from "./pages/Generate";
import Rules from "./pages/Rules";
import Council from "./pages/Council";
import AppDna from "./pages/AppDna";
import DnaBank from "./pages/DnaBank";
import MediaGeneration from "./pages/MediaGeneration";
import Pricing from "./pages/Pricing";
import Settings from "./pages/Settings";
import Sandbox from "./pages/Sandbox";
import History from "./pages/History";
import Templates from "./pages/Templates";
import MyProjects from "./pages/MyProjects";
import Analytics from "./pages/Analytics";
import Agent from "./pages/Agent";
import Leaderboard from "./pages/Leaderboard";
import MultiAgent from "./pages/MultiAgent";
import VoiceCloning from "./pages/VoiceCloning";
import Compare from "./pages/Compare";
import DialectLab from "./pages/DialectLab";
import DataCollection from "./pages/DataCollection";
import QualityPipeline from "./pages/QualityPipeline";
import AuditViewer from "./pages/AuditViewer";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/projects" component={Projects} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/blocks" component={Blocks} />
      <Route path="/generate/:projectId?" component={Generate} />
      <Route path="/rules/:projectId" component={Rules} />
      <Route path="/council/:projectId?" component={Council} />
      <Route path="/app-dna" component={AppDna} />
      <Route path="/dna-bank" component={DnaBank} />
      <Route path="/media" component={MediaGeneration} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/settings" component={Settings} />
      <Route path="/sandbox" component={Sandbox} />
      <Route path="/history" component={History} />
      <Route path="/templates" component={Templates} />
      <Route path="/my-projects" component={MyProjects} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/agent" component={Agent} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/multi-agent" component={MultiAgent} />
      <Route path="/voice-cloning" component={VoiceCloning} />
      <Route path="/compare" component={Compare} />
      <Route path="/dialect-lab" component={DialectLab} />
      <Route path="/dialect-lab/:projectId" component={DialectLab} />
      <Route path="/data-collection" component={DataCollection} />
      <Route path="/quality-pipeline" component={QualityPipeline} />
      <Route path="/data-collection/:projectId" component={DataCollection} />
      <Route path="/audit" component={AuditViewer} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
