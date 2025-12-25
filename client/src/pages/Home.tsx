import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";
import { 
  Sparkles, 
  Shield, 
  Boxes, 
  Zap, 
  ArrowRight,
  Code2,
  Brain,
  Lock,
  Layers
} from "lucide-react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xl font-bold gradient-text">Zidni Forge</span>
          </div>
          
          <div className="flex items-center gap-4">
            {loading ? (
              <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
            ) : isAuthenticated ? (
              <Link href="/dashboard">
                <Button variant="default" className="glow-primary">
                  Open Dashboard
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            ) : (
              <a href={getLoginUrl()}>
                <Button variant="default" className="glow-primary">
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-accent/10 rounded-full blur-3xl" />
        
        <div className="container relative">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">AI-Powered App Generation</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Build Apps <span className="gradient-text">Faster</span> Than
              <br />Anyone in the Market
            </h1>
            
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              The disciplined AI development environment that remembers your rules, 
              learns from mistakes, and generates production-ready code with 
              constitutional guardrails.
            </p>
            
            <div className="flex items-center justify-center gap-4">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg" className="glow-primary text-lg px-8 py-6">
                    Open Dashboard
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
              ) : (
                <a href={getLoginUrl()}>
                  <Button size="lg" className="glow-primary text-lg px-8 py-6">
                    Start Building Free
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
              )}
              <Link href="#features">
                <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                  Learn More
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 border-t border-border/50">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Why Zidni Forge is <span className="gradient-text">Different</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Unlike other AI coding tools that forget your rules and create chaos,
              Zidni Forge enforces discipline at every step.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="glass-card p-6 group hover:border-primary/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4 group-hover:glow-primary transition-all duration-300">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Constitutional Gatekeeper</h3>
              <p className="text-sm text-muted-foreground">
                Unbreakable rules enforced by code, not prompts. Lock files, restrict imports, 
                and prevent architectural drift.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="glass-card p-6 group hover:border-primary/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center mb-4 group-hover:glow-accent transition-all duration-300">
                <Boxes className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Solution Blocks</h3>
              <p className="text-sm text-muted-foreground">
                Pre-tested, reusable code components. 80% assembly, 20% generation. 
                Proven patterns, not random code.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="glass-card p-6 group hover:border-primary/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-chart-3/20 flex items-center justify-center mb-4">
                <Brain className="w-6 h-6 text-chart-3" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Learning Memory</h3>
              <p className="text-sm text-muted-foreground">
                Remembers your rules and mistakes across sessions. Gets smarter over time, 
                specific to your projects.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="glass-card p-6 group hover:border-primary/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-chart-4/20 flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-chart-4" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Pre-emptive Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Anticipates problems before generation. Warns about risky patterns 
                and suggests safer approaches.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 border-t border-border/50 bg-muted/20">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How It <span className="gradient-text">Works</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              From prompt to production-ready code in minutes, not hours.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="space-y-8">
              {/* Step 1 */}
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0 text-primary font-bold">
                  1
                </div>
                <div className="glass-card p-6 flex-1">
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-primary" />
                    Set Your Rules
                  </h3>
                  <p className="text-muted-foreground">
                    Define locked files, allowlists, and naming conventions. These rules 
                    are enforced by code - the AI cannot bypass them.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center shrink-0 text-accent font-bold">
                  2
                </div>
                <div className="glass-card p-6 flex-1">
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-accent" />
                    Build Your Block Library
                  </h3>
                  <p className="text-muted-foreground">
                    Save proven code patterns as reusable blocks. Auth flows, CRUD operations, 
                    UI components - tested once, used everywhere.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full bg-chart-3/20 flex items-center justify-center shrink-0 text-chart-3 font-bold">
                  3
                </div>
                <div className="glass-card p-6 flex-1">
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <Code2 className="w-5 h-5 text-chart-3" />
                    Describe & Generate
                  </h3>
                  <p className="text-muted-foreground">
                    Describe what you want. Forge analyzes risks, assembles blocks, 
                    generates new code, and validates everything against your rules.
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full bg-chart-4/20 flex items-center justify-center shrink-0 text-chart-4 font-bold">
                  4
                </div>
                <div className="glass-card p-6 flex-1">
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-chart-4" />
                    Download & Deploy
                  </h3>
                  <p className="text-muted-foreground">
                    Get clean, validated code ready for your project. No debugging loops, 
                    no architectural surprises, no forgotten rules.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 border-t border-border/50">
        <div className="container">
          <div className="glass-card p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-accent/10" />
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ready to Build <span className="gradient-text">Faster</span>?
              </h2>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                Stop fighting with AI tools that forget your rules. 
                Start building with discipline.
              </p>
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg" className="glow-primary text-lg px-8 py-6">
                    Open Dashboard
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
              ) : (
                <a href={getLoginUrl()}>
                  <Button size="lg" className="glow-primary text-lg px-8 py-6">
                    Get Started Free
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="font-semibold">Zidni Forge</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Built with discipline. Powered by AI.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
