/**
 * Gate 7: Audit Viewer UI
 * Admin-only page for viewing, filtering, and exporting audit logs
 */

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Shield,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Link as LinkIcon,
  Calendar,
  User,
  Activity,
  Clock,
} from "lucide-react";

export default function AuditViewer() {
  const { user, loading: authLoading } = useAuth();
  
  // Filter state
  const [filters, setFilters] = useState({
    action: "",
    status: "" as "" | "success" | "fail",
    userId: "",
    openIdMasked: "",
    requestId: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  // Queries
  const { data: actionTypes } = trpc.audit.actionTypes.useQuery(undefined, {
    enabled: !!user,
  });

  const { data: logsData, isLoading: logsLoading, error: logsError } = trpc.audit.list.useQuery(
    {
      action: filters.action || undefined,
      status: filters.status || undefined,
      userId: filters.userId ? parseInt(filters.userId) : undefined,
      openIdMasked: filters.openIdMasked || undefined,
      requestId: filters.requestId || undefined,
      from: filters.from ? new Date(filters.from).toISOString() : undefined,
      to: filters.to ? new Date(filters.to).toISOString() : undefined,
      page,
      limit: 25,
    },
    {
      enabled: !!user,
    }
  );

  const { data: correlationData, isLoading: correlationLoading } = trpc.audit.correlationChain.useQuery(
    { requestId: selectedRequestId! },
    { enabled: !!selectedRequestId }
  );

  const { data: statsData } = trpc.audit.stats.useQuery(
    { days: 7 },
    { enabled: !!user }
  );

  // Export mutation
  const exportMutation = trpc.audit.export.useQuery(
    {
      action: filters.action || undefined,
      status: filters.status || undefined,
      userId: filters.userId ? parseInt(filters.userId) : undefined,
      from: filters.from ? new Date(filters.from).toISOString() : undefined,
      to: filters.to ? new Date(filters.to).toISOString() : undefined,
      format: "csv",
      days: 30,
    },
    {
      enabled: false, // Manual trigger
    }
  );

  const handleExport = async () => {
    const result = await exportMutation.refetch();
    if (result.data && result.data.format === "csv") {
      const blob = new Blob([result.data.data as string], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const clearFilters = () => {
    setFilters({
      action: "",
      status: "",
      userId: "",
      openIdMasked: "",
      requestId: "",
      from: "",
      to: "",
    });
    setPage(1);
  };

  // Access denied for non-admin
  if (!authLoading && user && logsError) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="p-6 rounded-full bg-red-500/10 mb-6">
            <Shield className="w-16 h-16 text-red-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-gray-400 max-w-md">
            You do not have permission to view the audit logs. This page is restricted to administrators only.
          </p>
          <Badge variant="destructive" className="mt-4">
            Admin Access Required
          </Badge>
        </div>
      </DashboardLayout>
    );
  }

  const formatTimestamp = (timestamp: Date | string | null) => {
    if (!timestamp) return "-";
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes("DENIED") || action.includes("FAILED")) return "destructive";
    if (action.includes("LOGIN") || action.includes("CREATE")) return "default";
    if (action.includes("DELETE")) return "destructive";
    if (action.includes("UPDATE") || action.includes("CHANGE")) return "secondary";
    return "outline";
  };

  const getStatusIcon = (status: string) => {
    return status === "success" ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Shield className="w-8 h-8 text-cyan-400" />
              Audit Viewer
            </h1>
            <p className="text-gray-400 mt-1">
              View, filter, and export audit logs for forensic analysis
            </p>
          </div>
          <Button onClick={handleExport} disabled={exportMutation.isFetching}>
            <Download className="w-4 h-4 mr-2" />
            {exportMutation.isFetching ? "Exporting..." : "Export CSV"}
          </Button>
        </div>

        {/* Stats Cards */}
        {statsData && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-400">Total Logs (7d)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{statsData.totalLogs}</div>
              </CardContent>
            </Card>
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-400">Success</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-400">{statsData.successCount}</div>
              </CardContent>
            </Card>
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-400">Failures</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-400">{statsData.failCount}</div>
              </CardContent>
            </Card>
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-400">Success Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-cyan-400">
                  {statsData.totalLogs > 0
                    ? ((statsData.successCount / statsData.totalLogs) * 100).toFixed(1)
                    : 0}%
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader>
            <CardTitle className="text-lg text-white flex items-center gap-2">
              <Search className="w-5 h-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {/* Action Filter */}
              <div className="space-y-2">
                <Label className="text-gray-400">Action</Label>
                <Select
                  value={filters.action}
                  onValueChange={(value) => {
                    setFilters({ ...filters, action: value === "all" ? "" : value });
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-gray-900 border-gray-600">
                    <SelectValue placeholder="All actions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All actions</SelectItem>
                    {actionTypes?.map((action) => (
                      <SelectItem key={action} value={action}>
                        {action}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="space-y-2">
                <Label className="text-gray-400">Status</Label>
                <Select
                  value={filters.status}
                  onValueChange={(value) => {
                    setFilters({ ...filters, status: value === "all" ? "" : value as "" | "success" | "fail" });
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-gray-900 border-gray-600">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="success">Success</SelectItem>
                    <SelectItem value="fail">Fail</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* User ID Filter */}
              <div className="space-y-2">
                <Label className="text-gray-400">User ID</Label>
                <Input
                  type="number"
                  placeholder="Filter by user ID"
                  value={filters.userId}
                  onChange={(e) => {
                    setFilters({ ...filters, userId: e.target.value });
                    setPage(1);
                  }}
                  className="bg-gray-900 border-gray-600"
                />
              </div>

              {/* OpenID Masked Filter */}
              <div className="space-y-2">
                <Label className="text-gray-400">OpenID (masked)</Label>
                <Input
                  placeholder="e.g., k8L4iBRT..."
                  value={filters.openIdMasked}
                  onChange={(e) => {
                    setFilters({ ...filters, openIdMasked: e.target.value });
                    setPage(1);
                  }}
                  className="bg-gray-900 border-gray-600"
                />
              </div>

              {/* Request ID Filter */}
              <div className="space-y-2">
                <Label className="text-gray-400">Request ID</Label>
                <Input
                  placeholder="Filter by request ID"
                  value={filters.requestId}
                  onChange={(e) => {
                    setFilters({ ...filters, requestId: e.target.value });
                    setPage(1);
                  }}
                  className="bg-gray-900 border-gray-600"
                />
              </div>

              {/* Date From */}
              <div className="space-y-2">
                <Label className="text-gray-400">From Date</Label>
                <Input
                  type="datetime-local"
                  value={filters.from}
                  onChange={(e) => {
                    setFilters({ ...filters, from: e.target.value });
                    setPage(1);
                  }}
                  className="bg-gray-900 border-gray-600"
                />
              </div>

              {/* Date To */}
              <div className="space-y-2">
                <Label className="text-gray-400">To Date</Label>
                <Input
                  type="datetime-local"
                  value={filters.to}
                  onChange={(e) => {
                    setFilters({ ...filters, to: e.target.value });
                    setPage(1);
                  }}
                  className="bg-gray-900 border-gray-600"
                />
              </div>

              {/* Clear Filters */}
              <div className="space-y-2 flex items-end">
                <Button variant="outline" onClick={clearFilters} className="w-full">
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Logs Table */}
        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-white">
                Audit Logs
                {logsData && (
                  <span className="text-sm font-normal text-gray-400 ml-2">
                    ({logsData.total} total)
                  </span>
                )}
              </CardTitle>
              {logsData && logsData.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-sm text-gray-400">
                    Page {page} of {logsData.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(Math.min(logsData.totalPages, page + 1))}
                    disabled={page === logsData.totalPages}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-gray-700" />
                ))}
              </div>
            ) : logsData?.logs.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No audit logs found matching your filters</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-700">
                      <TableHead className="text-gray-400">Timestamp</TableHead>
                      <TableHead className="text-gray-400">Action</TableHead>
                      <TableHead className="text-gray-400">Status</TableHead>
                      <TableHead className="text-gray-400">User</TableHead>
                      <TableHead className="text-gray-400">Resource</TableHead>
                      <TableHead className="text-gray-400">Request ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logsData?.logs.map((log) => (
                      <TableRow
                        key={log.id}
                        className="border-gray-700 hover:bg-gray-700/50 cursor-pointer"
                        onClick={() => setSelectedRequestId(log.requestId)}
                      >
                        <TableCell className="text-gray-300 font-mono text-sm">
                          {formatTimestamp(log.timestamp)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getActionBadgeColor(log.action)}>
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(log.status)}
                            <span className={log.status === "success" ? "text-green-400" : "text-red-400"}>
                              {log.status}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          <div className="flex flex-col">
                            <span className="font-mono text-sm">{log.openIdMasked || "-"}</span>
                            {log.userId && (
                              <span className="text-xs text-gray-500">ID: {log.userId}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          <div className="flex flex-col">
                            <span>{log.resourceType}</span>
                            {log.resourceId && (
                              <span className="text-xs text-gray-500">{log.resourceId}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRequestId(log.requestId);
                            }}
                            className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-mono text-sm"
                          >
                            <LinkIcon className="w-3 h-3" />
                            {log.requestId.substring(0, 8)}...
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Correlation Chain Dialog */}
        <Dialog open={!!selectedRequestId} onOpenChange={() => setSelectedRequestId(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gray-900 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-cyan-400" />
                Correlation Chain
              </DialogTitle>
            </DialogHeader>

            {correlationLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full bg-gray-700" />
                <Skeleton className="h-48 w-full bg-gray-700" />
              </div>
            ) : correlationData ? (
              <div className="space-y-6">
                {/* Summary */}
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-sm text-gray-400">Request Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <Activity className="w-3 h-3" />
                          Total Events
                        </div>
                        <div className="text-lg font-bold text-white">
                          {correlationData.summary.totalEvents}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <User className="w-3 h-3" />
                          User
                        </div>
                        <div className="text-sm font-mono text-white">
                          {correlationData.summary.openIdMasked || "-"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Start Time
                        </div>
                        <div className="text-sm text-white">
                          {correlationData.summary.startTime
                            ? new Date(correlationData.summary.startTime).toLocaleString()
                            : "-"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Has Failures
                        </div>
                        <div className="text-sm">
                          {correlationData.summary.hasFailures ? (
                            <Badge variant="destructive">Yes</Badge>
                          ) : (
                            <Badge variant="default">No</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="text-xs text-gray-500 mb-2">Request ID</div>
                      <code className="text-sm text-cyan-400 bg-gray-800 px-2 py-1 rounded">
                        {correlationData.requestId}
                      </code>
                    </div>
                    <div className="mt-4">
                      <div className="text-xs text-gray-500 mb-2">Actions in Chain</div>
                      <div className="flex flex-wrap gap-2">
                        {correlationData.summary.actions.map((action) => (
                          <Badge key={action} variant={getActionBadgeColor(action)}>
                            {action}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Timeline */}
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-sm text-gray-400">Event Timeline</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {correlationData.chain.map((event, index) => (
                        <div
                          key={event.id}
                          className="flex gap-4 items-start border-l-2 border-gray-600 pl-4 pb-4"
                        >
                          <div className="flex-shrink-0 -ml-6 w-4 h-4 rounded-full bg-gray-800 border-2 border-cyan-400" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant={getActionBadgeColor(event.action)}>
                                {event.action}
                              </Badge>
                              {getStatusIcon(event.status)}
                              <span className="text-xs text-gray-500">
                                {formatTimestamp(event.timestamp)}
                              </span>
                            </div>
                            <div className="text-sm text-gray-300">
                              <span className="text-gray-500">Resource:</span> {event.resourceType}
                              {event.resourceId && ` (${event.resourceId})`}
                            </div>
                            {event.errorMessage && (
                              <div className="text-sm text-red-400 mt-1">
                                <span className="text-gray-500">Error:</span> {event.errorMessage}
                              </div>
                            )}
                            {event.metaJson !== null && event.metaJson !== undefined && (
                              <details className="mt-2">
                                <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-400">
                                  View metadata
                                </summary>
                                <pre className="text-xs text-gray-400 bg-gray-800 p-2 rounded mt-1 overflow-x-auto">
                                  {JSON.stringify(event.metaJson as Record<string, unknown>, null, 2)}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                No correlation data found
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
