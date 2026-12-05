"use client";

import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  MapPin,
  Satellite,
  AlertTriangle,
  Activity,
  TrendingUp,
  RefreshCw,
  Shield,
  ShieldAlert,
  Database,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  cn,
  formatDistance,
  formatCoordinates,
  formatTimestamp,
  formatRelativeTime,
  getRiskLevelBadgeClass,
} from "@/lib/utils";
import {
  Vehicle,
  SpoofingDetectionResult,
  Anomaly,
  SignalPowerAnalysis,
  DopplerAnalysis,
  ConsistencyCheck,
  GeometryAnalysis,
  TimeAnalysis,
} from "@gnss-detector/shared";

// Mock API
async function fetchVehicleDetail(id: string) {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const mockVehicles: Record<string, Vehicle> = {
    "VHC-001": {
      id: "VHC-001",
      name: "Truck Alpha",
      imei: "861234056789012",
      status: "danger",
      lastPosition: {
        latitude: 40.7128,
        longitude: -74.006,
        altitude: 10,
        accuracy: 5,
        timestamp: Date.now() - 1000 * 60 * 2,
        satelliteCount: 12,
        hdop: 1.2,
        vdop: 1.5,
        pdop: 1.8,
      },
      lastDetection: {
        vehicleId: "VHC-001",
        timestamp: Date.now() - 1000 * 60 * 2,
        isSpoofed: true,
        confidence: 0.92,
        anomalies: [
          {
            type: "replay_attack",
            severity: "critical",
            description: "Replay attack detected - repeated signal pattern",
            value: 0.95,
            threshold: 0.9,
          },
          {
            type: "signal_power_anomaly",
            severity: "high",
            description: "Abnormally high C/N0 on multiple satellites",
            value: 52.3,
            threshold: 45,
          },
          {
            type: "doppler_shift_anomaly",
            severity: "medium",
            description: "Unexpected Doppler shift on GPS-12",
            value: 1200,
            threshold: 500,
          },
        ],
        riskLevel: "critical",
        details: {
          signalPowerAnalysis: {
            meanCn0: 42.1,
            stdCn0: 8.5,
            outliers: [52.3, 49.8],
            spoofingIndicator: 0.75,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 150,
            dopplerSpread: 800,
            unexpectedShifts: [1200],
            spoofingIndicator: 0.65,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [2.1, 3.5, 12.8, 1.9],
            carrierPhaseResiduals: [0.02, 0.03, 0.15, 0.01],
            inconsistencyScore: 0.68,
            spoofingIndicator: 0.7,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 1.8,
            hdop: 1.2,
            vdop: 1.5,
            satelliteDistribution: 0.2,
            geometryAnomaly: false,
            spoofingIndicator: 0.1,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0.001,
            timeDrift: 0.5,
            leapSecondAnomaly: false,
            spoofingIndicator: 0.05,
            anomalies: [],
          },
        },
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
      updatedAt: Date.now(),
    },
    "VHC-002": {
      id: "VHC-002",
      name: "Truck Beta",
      imei: "861234056789013",
      status: "online",
      lastPosition: {
        latitude: 34.0522,
        longitude: -118.2437,
        altitude: 15,
        accuracy: 3,
        timestamp: Date.now() - 1000 * 60 * 5,
        satelliteCount: 10,
        hdop: 1.1,
        vdop: 1.3,
        pdop: 1.6,
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 15,
      updatedAt: Date.now(),
    },
  };

  const vehicle = mockVehicles[id];
  if (!vehicle) throw new Error("Vehicle not found");

  // Generate mock history
  const history = Array.from({ length: 24 }, (_, i) => ({
    timestamp: Date.now() - 1000 * 60 * 60 * (23 - i),
    position: {
      latitude: vehicle.lastPosition!.latitude + (Math.random() - 0.5) * 0.01,
      longitude: vehicle.lastPosition!.longitude + (Math.random() - 0.5) * 0.01,
      accuracy: 3 + Math.random() * 5,
    },
    detection: vehicle.lastDetection
      ? {
          ...vehicle.lastDetection,
          timestamp: Date.now() - 1000 * 60 * 60 * (23 - i),
          confidence: Math.max(
            0,
            vehicle.lastDetection.confidence + (Math.random() - 0.5) * 0.2,
          ),
        }
      : null,
  }));

  return { vehicle, history };
}

export function VehicleDetail() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["vehicle", id],
    queryFn: () => fetchVehicleDetail(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h3 className="text-lg font-medium">Vehicle not found</h3>
        <Link
          to="/vehicles"
          className="mt-4 inline-block text-primary hover:underline"
        >
          Back to vehicles
        </Link>
      </div>
    );
  }

  const { vehicle, history } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/vehicles" className="p-2 hover:bg-accent rounded-lg">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {vehicle.name}
            </h1>
            <p className="text-muted-foreground">
              {vehicle.id} • IMEI: {vehicle.imei}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={vehicle.status as any} className="text-sm">
            {vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1)}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard
          title="Current Risk"
          value={vehicle.lastDetection?.riskLevel || "safe"}
          icon={vehicle.lastDetection?.isSpoofed ? ShieldAlert : Shield}
          color={vehicle.lastDetection?.riskLevel || "safe"}
          trend={
            vehicle.lastDetection
              ? {
                  value: Math.round(vehicle.lastDetection.confidence * 100),
                  label: "confidence",
                }
              : null
          }
        />
        <MetricCard
          title="Position Accuracy"
          value={
            vehicle.lastPosition
              ? formatDistance(vehicle.lastPosition.accuracy)
              : "N/A"
          }
          icon={MapPin}
          color="primary"
        />
        <MetricCard
          title="Satellites"
          value={
            vehicle.lastPosition
              ? `${vehicle.lastPosition.satelliteCount}`
              : "0"
          }
          icon={Satellite}
          color="primary"
          trend={
            vehicle.lastPosition && vehicle.lastPosition.satelliteCount < 6
              ? { value: vehicle.lastPosition.satelliteCount, label: "low" }
              : null
          }
        />
        <MetricCard
          title="Last Update"
          value={
            vehicle.lastPosition
              ? formatRelativeTime(vehicle.lastPosition.timestamp)
              : "Never"
          }
          icon={Clock}
          color="secondary"
        />
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Position & Detection */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Position */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Current Position</CardTitle>
              {vehicle.lastPosition && (
                <Badge variant="secondary">
                  {vehicle.lastPosition.satelliteCount} satellites
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {vehicle.lastPosition ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Coordinates</p>
                    <p className="font-mono text-lg">
                      {formatCoordinates(
                        vehicle.lastPosition.latitude,
                        vehicle.lastPosition.longitude,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Altitude</p>
                    <p className="font-mono text-lg">
                      {vehicle.lastPosition.altitude.toFixed(1)} m
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Accuracy</p>
                    <p className="font-mono text-lg">
                      {formatDistance(vehicle.lastPosition.accuracy)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Last Update</p>
                    <p className="font-mono text-lg">
                      {formatTimestamp(vehicle.lastPosition.timestamp)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">
                  No position data available
                </p>
              )}
            </CardContent>
          </Card>

          {/* DOP Values */}
          {vehicle.lastPosition && (
            <Card>
              <CardHeader>
                <CardTitle>Dilution of Precision (DOP)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <DopMetric
                    label="PDOP"
                    value={vehicle.lastPosition.pdop.toFixed(1)}
                    threshold={6}
                  />
                  <DopMetric
                    label="HDOP"
                    value={vehicle.lastPosition.hdop.toFixed(1)}
                    threshold={4}
                  />
                  <DopMetric
                    label="VDOP"
                    value={vehicle.lastPosition.vdop.toFixed(1)}
                    threshold={5}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Spoofing Detection Details */}
          {vehicle.lastDetection && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Spoofing Detection Analysis</CardTitle>
                <Badge
                  className={getRiskLevelBadgeClass(
                    vehicle.lastDetection.riskLevel,
                  )}
                >
                  {vehicle.lastDetection.riskLevel}
                </Badge>
              </CardHeader>
              <CardContent>
                {vehicle.lastDetection.isSpoofed ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <p className="font-medium text-destructive">
                        ⚠️ SPOOFING DETECTED - Confidence:{" "}
                        {(vehicle.lastDetection.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-medium">Detected Anomalies</h4>
                      {vehicle.lastDetection.anomalies.map((anomaly, index) => (
                        <AnomalyCard key={index} anomaly={anomaly} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Shield className="h-12 w-12 text-safe mx-auto mb-4" />
                    <h4 className="font-medium text-safe">
                      No Spoofing Detected
                    </h4>
                    <p className="text-muted-foreground mt-1">
                      All signals appear authentic
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Detection Details Tabs */}
          {vehicle.lastDetection && (
            <Card>
              <CardHeader>
                <CardTitle>Detection Details</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="signal">
                  <TabsList>
                    <TabsTrigger value="signal">Signal Power</TabsTrigger>
                    <TabsTrigger value="doppler">Doppler</TabsTrigger>
                    <TabsTrigger value="consistency">Consistency</TabsTrigger>
                    <TabsTrigger value="geometry">Geometry</TabsTrigger>
                    <TabsTrigger value="time">Time</TabsTrigger>
                  </TabsList>
                  <TabsContent value="signal">
                    <DetailSection
                      data={vehicle.lastDetection.details.signalPowerAnalysis}
                    />
                  </TabsContent>
                  <TabsContent value="doppler">
                    <DetailSection
                      data={vehicle.lastDetection.details.dopplerAnalysis}
                    />
                  </TabsContent>
                  <TabsContent value="consistency">
                    <DetailSection
                      data={vehicle.lastDetection.details.consistencyCheck}
                    />
                  </TabsContent>
                  <TabsContent value="geometry">
                    <DetailSection
                      data={vehicle.lastDetection.details.geometryAnalysis}
                    />
                  </TabsContent>
                  <TabsContent value="time">
                    <DetailSection
                      data={vehicle.lastDetection.details.timeAnalysis}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - History & Charts */}
        <div className="space-y-6">
          {/* Risk History Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Risk History (24h)</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskHistoryChart history={history} />
            </CardContent>
          </Card>

          {/* Recent Detections */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Detections</CardTitle>
            </CardHeader>
            <CardContent>
              <DetectionHistoryList history={history} />
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full justify-start" variant="outline">
                <Database className="mr-2 h-4 w-4" />
                Export Data
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Activity className="mr-2 h-4 w-4" />
                View Live Stream
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <MapPin className="mr-2 h-4 w-4" />
                View on Map
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <TrendingUp className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Helper Components
function DetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 bg-muted rounded w-1/4" />
      <div className="grid gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="h-24" />
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="h-48" />
            </Card>
          ))}
        </div>
        <div className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="h-48" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon: Icon,
  color,
  trend,
}: {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  trend?: { value: number; label: string } | null;
}) {
  const colorMap: Record<string, string> = {
    primary: "text-primary bg-primary/10",
    safe: "text-safe bg-safe/10",
    warning: "text-warning bg-warning/10",
    danger: "text-danger bg-danger/10",
    critical: "text-critical bg-critical/10",
    secondary: "text-muted-foreground bg-muted",
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {trend && (
              <p className="text-xs text-muted-foreground mt-1">
                <TrendingUp className="inline h-3 w-3 mr-1" /> {trend.value}%{" "}
                {trend.label}
              </p>
            )}
          </div>
          <div
            className={cn(
              "p-3 rounded-xl",
              colorMap[color] || colorMap.primary,
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DopMetric({
  label,
  value,
  threshold,
}: {
  label: string;
  value: string;
  threshold: number;
}) {
  const val = parseFloat(value);
  const isGood = val <= threshold;
  return (
    <div className="text-center p-4 rounded-lg bg-muted/50">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p
        className={cn(
          "text-3xl font-bold mt-1",
          isGood ? "text-safe" : "text-warning",
        )}
      >
        {value}
      </p>
      <p className="text-xs text-muted-foreground">Threshold: {threshold}</p>
    </div>
  );
}

function AnomalyCard({ anomaly }: { anomaly: Anomaly }) {
  return (
    <div className="p-3 rounded-lg border bg-muted/50">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Badge variant={anomaly.severity as any}>{anomaly.severity}</Badge>
            <span className="font-medium">
              {anomaly.type.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {anomaly.description}
          </p>
          <div className="flex items-center gap-4 mt-2 text-sm">
            <span>
              Value:{" "}
              <span className="font-mono">{anomaly.value.toFixed(2)}</span>
            </span>
            <span>
              Threshold:{" "}
              <span className="font-mono">{anomaly.threshold.toFixed(2)}</span>
            </span>
            {anomaly.satelliteId && (
              <span>
                Satellite:{" "}
                <span className="font-mono">{anomaly.satelliteId}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type AnalysisData =
  | SignalPowerAnalysis
  | DopplerAnalysis
  | ConsistencyCheck
  | GeometryAnalysis
  | TimeAnalysis;

function DetailSection({ data }: { data: AnalysisData }) {
  if (!data || Object.keys(data).length === 0) {
    return (
      <p className="text-muted-foreground text-center py-8">
        No data available
      </p>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 mt-4">
      {Object.entries(data).map(([key, value]) => (
        <div key={key} className="p-3 rounded-lg bg-muted/50">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {key
              .replace(/([A-Z])/g, " $1")
              .replace(/^./, (str) => str.toUpperCase())}
          </p>
          <p className="font-mono text-lg mt-1">
            {typeof value === "number"
              ? value.toFixed(4)
              : Array.isArray(value)
                ? `[${value.length} items]`
                : String(value)}
          </p>
        </div>
      ))}
    </div>
  );
}

function RiskHistoryChart({
  history,
}: {
  history: Array<{
    timestamp: number;
    detection?: SpoofingDetectionResult | null;
  }>;
}) {
  return (
    <div className="h-64 flex items-end justify-between gap-1 p-2">
      {history.map((entry, index) => {
        const riskLevel = entry.detection?.riskLevel || "safe";
        const confidence = entry.detection?.confidence || 0;
        const height = Math.max(20, confidence * 100);
        const colors: Record<string, string> = {
          safe: "hsl(var(--safe))",
          warning: "hsl(var(--warning))",
          danger: "hsl(var(--danger))",
          critical: "hsl(var(--critical))",
        };
        return (
          <div
            key={index}
            className="flex-1 flex flex-col items-center"
            style={{ height: "100%" }}
          >
            <div
              className="w-full rounded-t transition-all duration-300"
              style={{
                height: `${height}%`,
                backgroundColor: colors[riskLevel],
                minHeight: "4px",
              }}
            />
            <span className="text-xs text-muted-foreground mt-1">
              {new Date(entry.timestamp).getHours()}:00
            </span>
          </div>
        );
      })}
    </div>
  );
}

function DetectionHistoryList({
  history,
}: {
  history: Array<{
    timestamp: number;
    detection?: SpoofingDetectionResult | null;
  }>;
}) {
  const recent = history
    .filter((h) => h.detection)
    .slice(-10)
    .reverse();

  if (recent.length === 0) {
    return (
      <p className="text-muted-foreground text-center py-4">
        No detection history
      </p>
    );
  }

  return (
    <div className="space-y-2 max-h-64 overflow-y-auto">
      {recent.map((entry, index) => {
        const detection = entry.detection!;
        const riskClass = getRiskLevelBadgeClass(detection.riskLevel);
        return (
          <div
            key={index}
            className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
          >
            <div className="flex items-center gap-2">
              <Badge className={riskClass}>{detection.riskLevel}</Badge>
              <span className="text-sm font-medium">
                {(detection.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <span className="text-xs text-muted-foreground">
              {formatRelativeTime(entry.timestamp)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
