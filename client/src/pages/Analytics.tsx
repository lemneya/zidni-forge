import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  ArrowLeft,
  BarChart3,
  DollarSign,
  Zap,
  TrendingUp,
  Download,
  Loader2,
  AlertCircle,
  MessageSquare,
  Image,
  Video,
  Music,
  Cpu,
  Mic,
} from "lucide-react";

export default function Analytics() {
  const { user, loading: authLoading } = useAuth();
  const [timeRange, setTimeRange] = useState("30");

  // Fetch usage stats
  const { data: stats, isLoading: statsLoading } = trpc.analytics.getStats.useQuery(
    undefined,
    { enabled: !!user }
  );

  // Fetch daily stats
  const { data: dailyStats } = trpc.analytics.getDailyStats.useQuery(
    { days: parseInt(timeRange) },
    { enabled: !!user }
  );

  // Fetch spending breakdown
  const { data: spending } = trpc.analytics.getSpendingBreakdown.useQuery(
    undefined,
    { enabled: !!user }
  );

  // Fetch current month spending
  const { data: monthSpending } = trpc.analytics.getCurrentMonthSpending.useQuery(
    undefined,
    { enabled: !!user }
  );

  // Export mutation
  const exportMutation = trpc.analytics.export.useQuery(undefined, { enabled: false });

  const handleExport = async () => {
    try {
      const data = await exportMutation.refetch();
      if (data.data) {
        const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `usage-analytics-${new Date().toISOString().split("T")[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Usage data exported");
      }
    } catch (error) {
      toast.error("Failed to export data");
    }
  };

  // Get icon for provider type
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "llm":
        return <MessageSquare className="w-4 h-4" />;
      case "voice":
        return <Mic className="w-4 h-4" />;
      case "image":
        return <Image className="w-4 h-4" />;
      case "video":
        return <Video className="w-4 h-4" />;
      case "music":
        return <Music className="w-4 h-4" />;
      case "execution":
        return <Cpu className="w-4 h-4" />;
      default:
        return <Zap className="w-4 h-4" />;
    }
  };

  // Format cost
  const formatCost = (cost: number) => {
    if (cost < 0.01) return `$${cost.toFixed(4)}`;
    if (cost < 1) return `$${cost.toFixed(3)}`;
    return `$${cost.toFixed(2)}`;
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
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>Please sign in to view your analytics</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link href="/dashboard">
                  <ArrowLeft className="w-5 h-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Usage Analytics</h1>
                <p className="text-muted-foreground">Track your API usage and costs</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Time range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container py-6">
        {statsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total API Calls</p>
                      <p className="text-3xl font-bold">{stats?.totalCalls.toLocaleString() || 0}</p>
                    </div>
                    <div className="p-3 bg-primary/10 rounded-full">
                      <Zap className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Spending</p>
                      <p className="text-3xl font-bold">{formatCost(stats?.totalCost || 0)}</p>
                    </div>
                    <div className="p-3 bg-green-500/10 rounded-full">
                      <DollarSign className="w-6 h-6 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">This Month</p>
                      <p className="text-3xl font-bold">{formatCost(monthSpending || 0)}</p>
                    </div>
                    <div className="p-3 bg-blue-500/10 rounded-full">
                      <TrendingUp className="w-6 h-6 text-blue-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Tokens</p>
                      <p className="text-3xl font-bold">{(stats?.totalTokens || 0).toLocaleString()}</p>
                    </div>
                    <div className="p-3 bg-purple-500/10 rounded-full">
                      <BarChart3 className="w-6 h-6 text-purple-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Usage by Type */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <Card>
                <CardHeader>
                  <CardTitle>Usage by Type</CardTitle>
                  <CardDescription>API calls breakdown by category</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats?.byType.map((item) => (
                      <div key={item.type} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-muted rounded-lg">
                            {getTypeIcon(item.type)}
                          </div>
                          <div>
                            <p className="font-medium capitalize">{item.type}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.calls.toLocaleString()} calls
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatCost(item.cost)}</p>
                          <p className="text-sm text-muted-foreground">
                            {stats.totalCost > 0
                              ? `${((item.cost / stats.totalCost) * 100).toFixed(1)}%`
                              : "0%"}
                          </p>
                        </div>
                      </div>
                    ))}
                    {(!stats?.byType || stats.byType.length === 0) && (
                      <p className="text-center text-muted-foreground py-4">
                        No usage data yet
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Providers</CardTitle>
                  <CardDescription>Most used AI providers</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats?.byProvider.slice(0, 5).map((item, index) => (
                      <div key={item.providerId} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium">{item.providerName}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.calls.toLocaleString()} calls
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatCost(item.cost)}</p>
                        </div>
                      </div>
                    ))}
                    {(!stats?.byProvider || stats.byProvider.length === 0) && (
                      <p className="text-center text-muted-foreground py-4">
                        No provider data yet
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Spending Breakdown */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Spending Breakdown</CardTitle>
                <CardDescription>Cost distribution across providers</CardDescription>
              </CardHeader>
              <CardContent>
                {spending && spending.length > 0 ? (
                  <div className="space-y-3">
                    {spending.map((item) => (
                      <div key={item.providerId} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            {getTypeIcon(item.providerType)}
                            <span>{item.providerName}</span>
                            <Badge variant="outline" className="text-xs">
                              {item.providerType}
                            </Badge>
                          </div>
                          <span className="font-medium">
                            {formatCost(item.totalCost)} ({item.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No spending data yet. Start using AI providers to see your costs here.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest API calls</CardDescription>
              </CardHeader>
              <CardContent>
                {stats?.recentActivity && stats.recentActivity.length > 0 ? (
                  <div className="space-y-3">
                    {stats.recentActivity.slice(0, 10).map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-center justify-between py-2 border-b last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-muted rounded-lg">
                            {getTypeIcon(activity.providerType)}
                          </div>
                          <div>
                            <p className="font-medium">{activity.providerName}</p>
                            <p className="text-sm text-muted-foreground">
                              {activity.operation}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatCost(Number(activity.costUsd))}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(activity.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <Badge
                          variant={activity.status === "success" ? "default" : "destructive"}
                          className={activity.status === "success" ? "bg-green-500" : ""}
                        >
                          {activity.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No recent activity. Your API calls will appear here.
                  </p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
