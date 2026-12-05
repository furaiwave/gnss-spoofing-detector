"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Search, Bell, Check, Loader2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Alert, AlertType, AlertSeverity } from "@gnss-detector/shared";

// Mock API
async function fetchAlerts(params: {
  page: number;
  limit: number;
  severity?: string;
  type?: string;
  acknowledged?: boolean;
  search?: string;
}) {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const mockAlerts: Alert[] = [
    {
      id: "1",
      vehicleId: "VHC-001",
      type: "spoofing_detected",
      severity: "critical",
      message: "Replay attack detected on multiple satellites",
      detectionResult: {
        vehicleId: "VHC-001",
        timestamp: Date.now() - 1000 * 60 * 2,
        isSpoofed: true,
        confidence: 0.92,
        anomalies: [],
        riskLevel: "critical",
        details: {} as any,
      },
      acknowledged: false,
      createdAt: Date.now() - 1000 * 60 * 2,
    },
    {
      id: "2",
      vehicleId: "VHC-003",
      type: "signal_anomaly",
      severity: "danger",
      message: "Signal power anomaly - C/N0 spike on GPS-12",
      detectionResult: {
        vehicleId: "VHC-003",
        timestamp: Date.now() - 1000 * 60 * 15,
        isSpoofed: true,
        confidence: 0.78,
        anomalies: [],
        riskLevel: "danger",
        details: {} as any,
      },
      acknowledged: false,
      createdAt: Date.now() - 1000 * 60 * 15,
    },
    {
      id: "3",
      vehicleId: "VHC-012",
      type: "spoofing_detected",
      severity: "warning",
      message: "Doppler shift anomaly detected",
      detectionResult: {
        vehicleId: "VHC-012",
        timestamp: Date.now() - 1000 * 60 * 60,
        isSpoofed: true,
        confidence: 0.65,
        anomalies: [],
        riskLevel: "warning",
        details: {} as any,
      },
      acknowledged: true,
      createdAt: Date.now() - 1000 * 60 * 60,
      acknowledgedAt: Date.now() - 1000 * 60 * 30,
      acknowledgedBy: "operator1",
    },
    {
      id: "4",
      vehicleId: "VHC-007",
      type: "geometry_warning",
      severity: "info",
      message: "Poor satellite geometry - HDOP > 4",
      detectionResult: {
        vehicleId: "VHC-007",
        timestamp: Date.now() - 1000 * 60 * 120,
        isSpoofed: false,
        confidence: 0.1,
        anomalies: [],
        riskLevel: "safe",
        details: {} as any,
      },
      acknowledged: true,
      createdAt: Date.now() - 1000 * 60 * 120,
      acknowledgedAt: Date.now() - 1000 * 60 * 60,
      acknowledgedBy: "operator2",
    },
    {
      id: "5",
      vehicleId: "VHC-002",
      type: "vehicle_offline",
      severity: "warning",
      message: "Vehicle offline for > 5 minutes",
      detectionResult: {
        vehicleId: "VHC-002",
        timestamp: Date.now() - 1000 * 60 * 300,
        isSpoofed: false,
        confidence: 0,
        anomalies: [],
        riskLevel: "safe",
        details: {} as any,
      },
      acknowledged: false,
      createdAt: Date.now() - 1000 * 60 * 300,
    },
    {
      id: "6",
      vehicleId: "VHC-005",
      type: "signal_anomaly",
      severity: "info",
      message: "Multipath spike detected on GALILEO-03",
      detectionResult: {
        vehicleId: "VHC-005",
        timestamp: Date.now() - 1000 * 60 * 60 * 3,
        isSpoofed: false,
        confidence: 0.15,
        anomalies: [],
        riskLevel: "safe",
        details: {} as any,
      },
      acknowledged: true,
      createdAt: Date.now() - 1000 * 60 * 60 * 3,
      acknowledgedAt: Date.now() - 1000 * 60 * 60 * 2,
      acknowledgedBy: "operator1",
    },
  ];

  let filtered = mockAlerts;

  if (params.search) {
    const search = params.search.toLowerCase();
    filtered = filtered.filter(
      (a) =>
        a.message.toLowerCase().includes(search) ||
        a.vehicleId.toLowerCase().includes(search) ||
        a.id.toLowerCase().includes(search),
    );
  }

  if (params.severity && params.severity !== "all") {
    filtered = filtered.filter((a) => a.severity === params.severity);
  }

  if (params.type && params.type !== "all") {
    filtered = filtered.filter((a) => a.type === params.type);
  }

  if (params.acknowledged !== undefined) {
    filtered = filtered.filter((a) => a.acknowledged === params.acknowledged);
  }

  const total = filtered.length;
  const start = (params.page - 1) * params.limit;
  const end = start + params.limit;
  const data = filtered.slice(start, end);

  return {
    data,
    total,
    page: params.page,
    totalPages: Math.ceil(total / params.limit),
  };
}

export function Alerts() {
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "all">(
    "all",
  );
  const [typeFilter, setTypeFilter] = useState<AlertType | "all">("all");
  const [ackFilter, setAckFilter] = useState<
    "all" | "acknowledged" | "unacknowledged"
  >("all");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["alerts", page, search, severityFilter, typeFilter, ackFilter],
    queryFn: () =>
      fetchAlerts({
        page,
        limit,
        severity: severityFilter === "all" ? undefined : severityFilter,
        type: typeFilter === "all" ? undefined : typeFilter,
        acknowledged:
          ackFilter === "all" ? undefined : ackFilter === "acknowledged",
        search,
      }),
  });

  const severityOptions = [
    "all",
    "critical",
    "danger",
    "warning",
    "info",
  ] as const;
  const typeOptions = [
    "all",
    "spoofing_detected",
    "signal_anomaly",
    "vehicle_offline",
    "geometry_warning",
    "system_error",
  ] as const;

  if (isLoading) {
    return <AlertsSkeleton />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h3 className="text-lg font-medium">Failed to load alerts</h3>
        <Button onClick={() => refetch()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  const { data: alerts = [], total = 0, totalPages = 1 } = data || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Alerts</h1>
          <p className="text-muted-foreground">
            Monitor and manage security alerts ({total} total)
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search alerts..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-10"
              />
            </div>
            <Select
              value={severityFilter}
              onValueChange={(v) => {
                setSeverityFilter(v as any);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {severityOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={typeFilter}
              onValueChange={(v) => {
                setTypeFilter(v as any);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {typeOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={ackFilter}
              onValueChange={(v) => {
                setAckFilter(v as any);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="unacknowledged">Unacknowledged</SelectItem>
                <SelectItem value="acknowledged">Acknowledged</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Alerts Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="w-40">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-12 text-muted-foreground"
                    >
                      <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No alerts found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  alerts.map((alert) => (
                    <AlertRow key={alert.id} alert={alert} />
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="border-t p-4">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AlertsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 bg-muted rounded w-1/4" />
      <Card>
        <CardContent className="h-48" />
      </Card>
      <Card>
        <CardContent className="h-64" />
      </Card>
    </div>
  );
}

function AlertRow({ alert }: { alert: Alert }) {
  const severityColors: Record<AlertSeverity, string> = {
    critical: "bg-critical/10 text-critical border-critical/20",
    danger: "bg-danger/10 text-danger border-danger/20",
    warning: "bg-warning/10 text-warning border-warning/20",
    info: "bg-blue-100 text-blue-600 border-blue-200",
  };

  const typeLabels: Record<AlertType, string> = {
    spoofing_detected: "Spoofing Detected",
    signal_anomaly: "Signal Anomaly",
    vehicle_offline: "Vehicle Offline",
    geometry_warning: "Geometry Warning",
    system_error: "System Error",
  };

  const severityClass = severityColors[alert.severity];

  return (
    <TableRow className="hover:bg-muted/50">
      <TableCell>
        {alert.acknowledged ? (
          <Check className="h-5 w-5 text-safe" />
        ) : (
          <div className="h-2 w-2 rounded-full bg-current opacity-50" />
        )}
      </TableCell>
      <TableCell>
        <Badge
          className={cn(
            severityClass,
            alert.severity === "critical" && "animate-blink",
          )}
        >
          {alert.severity.toUpperCase()}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge variant="secondary">{typeLabels[alert.type]}</Badge>
      </TableCell>
      <TableCell className="font-mono text-sm">{alert.vehicleId}</TableCell>
      <TableCell className="max-w-xs truncate">{alert.message}</TableCell>
      <TableCell>
        {alert.acknowledged ? (
          <Badge variant="secondary">Acknowledged</Badge>
        ) : (
          <Badge variant="destructive">Unacknowledged</Badge>
        )}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
        {formatRelativeTime(alert.createdAt)}
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <X className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {!alert.acknowledged && (
              <DropdownMenuItem onClick={() => acknowledgeAlert(alert.id)}>
                <Check className="mr-2 h-4 w-4" /> Acknowledge
              </DropdownMenuItem>
            )}
            <DropdownMenuItem>View Vehicle</DropdownMenuItem>
            <DropdownMenuItem>View Detection Details</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive">
              Dismiss
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

function acknowledgeAlert(id: string) {
  // In a real app, this would call an API
  console.log("Acknowledging alert:", id);
}
