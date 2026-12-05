"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Truck,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Activity,
  TrendingUp,
  Shield,
  Eye,
} from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Vehicle, SpoofingDetectionResult, Alert } from "@gnss-detector/shared";
import { useI18n } from "@/hooks/use-i18n";

// Mock data fetcher - replace with actual API calls
async function fetchDashboardData() {
  return {
    stats: {
      total: 24,
      online: 18,
      warning: 4,
      danger: 2,
      offline: 0,
    },
    recentDetections: [
      {
        vehicleId: "VHC-001",
        vehicleName: "Truck Alpha",
        timestamp: Date.now() - 1000 * 60 * 2,
        isSpoofed: true,
        confidence: 0.92,
        riskLevel: "critical" as const,
        anomalies: [
          {
            type: "replay_attack" as const,
            severity: "critical" as const,
            description: "Replay attack",
            value: 0.95,
            threshold: 0.9,
          },
        ],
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
      {
        vehicleId: "VHC-003",
        vehicleName: "Van Beta",
        timestamp: Date.now() - 1000 * 60 * 15,
        isSpoofed: true,
        confidence: 0.78,
        riskLevel: "danger" as const,
        anomalies: [
          {
            type: "signal_power_anomaly" as const,
            severity: "high" as const,
            description: "Signal power anomaly",
            value: 52.3,
            threshold: 45,
          },
        ],
        details: {
          signalPowerAnalysis: {
            meanCn0: 38.5,
            stdCn0: 6.2,
            outliers: [52.3],
            spoofingIndicator: 0.65,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 200,
            dopplerSpread: 400,
            unexpectedShifts: [],
            spoofingIndicator: 0.3,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [1.5, 2.8, 8.2],
            carrierPhaseResiduals: [0.01, 0.02, 0.08],
            inconsistencyScore: 0.45,
            spoofingIndicator: 0.5,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 2.1,
            hdop: 1.5,
            vdop: 1.8,
            satelliteDistribution: 0.3,
            geometryAnomaly: false,
            spoofingIndicator: 0.15,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0.002,
            timeDrift: 0.3,
            leapSecondAnomaly: false,
            spoofingIndicator: 0.08,
            anomalies: [],
          },
        },
      },
      {
        vehicleId: "VHC-007",
        vehicleName: "Truck Gamma",
        timestamp: Date.now() - 1000 * 60 * 45,
        isSpoofed: false,
        confidence: 0.12,
        riskLevel: "safe" as const,
        anomalies: [],
        details: {
          signalPowerAnalysis: {
            meanCn0: 45.2,
            stdCn0: 3.1,
            outliers: [],
            spoofingIndicator: 0.05,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 180,
            dopplerSpread: 150,
            unexpectedShifts: [],
            spoofingIndicator: 0.02,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [0.8, 1.2, 0.9],
            carrierPhaseResiduals: [0.005, 0.008, 0.006],
            inconsistencyScore: 0.1,
            spoofingIndicator: 0.05,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 1.5,
            hdop: 1.1,
            vdop: 1.3,
            satelliteDistribution: 0.15,
            geometryAnomaly: false,
            spoofingIndicator: 0.02,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0.0005,
            timeDrift: 0.1,
            leapSecondAnomaly: false,
            spoofingIndicator: 0.01,
            anomalies: [],
          },
        },
      },
      {
        vehicleId: "VHC-012",
        vehicleName: "Car Delta",
        timestamp: Date.now() - 1000 * 60 * 60,
        isSpoofed: true,
        confidence: 0.65,
        riskLevel: "warning" as const,
        anomalies: [
          {
            type: "doppler_shift_anomaly" as const,
            severity: "medium" as const,
            description: "Doppler shift anomaly",
            value: 800,
            threshold: 500,
          },
        ],
        details: {
          signalPowerAnalysis: {
            meanCn0: 41.8,
            stdCn0: 4.2,
            outliers: [],
            spoofingIndicator: 0.2,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 220,
            dopplerSpread: 600,
            unexpectedShifts: [800],
            spoofingIndicator: 0.55,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [1.2, 2.1, 3.5],
            carrierPhaseResiduals: [0.01, 0.015, 0.02],
            inconsistencyScore: 0.3,
            spoofingIndicator: 0.35,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 1.9,
            hdop: 1.3,
            vdop: 1.6,
            satelliteDistribution: 0.25,
            geometryAnomaly: false,
            spoofingIndicator: 0.1,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0.0015,
            timeDrift: 0.2,
            leapSecondAnomaly: false,
            spoofingIndicator: 0.05,
            anomalies: [],
          },
        },
      },
    ],
    recentAlerts: [
      {
        id: "1",
        vehicleId: "VHC-001",
        type: "spoofing_detected" as const,
        severity: "critical" as const,
        message: "Replay attack detected",
        detectionResult: {
          vehicleId: "VHC-001",
          timestamp: Date.now() - 1000 * 60 * 2,
          isSpoofed: true,
          confidence: 0.92,
          riskLevel: "critical" as const,
          anomalies: [],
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
        acknowledged: false,
        createdAt: Date.now() - 1000 * 60 * 2,
      },
      {
        id: "2",
        vehicleId: "VHC-003",
        type: "signal_anomaly" as const,
        severity: "danger" as const,
        message: "Signal power anomaly",
        detectionResult: {
          vehicleId: "VHC-003",
          timestamp: Date.now() - 1000 * 60 * 15,
          isSpoofed: true,
          confidence: 0.78,
          riskLevel: "danger" as const,
          anomalies: [],
          details: {
            signalPowerAnalysis: {
              meanCn0: 38.5,
              stdCn0: 6.2,
              outliers: [52.3],
              spoofingIndicator: 0.65,
              anomalies: [],
            },
            dopplerAnalysis: {
              meanDoppler: 200,
              dopplerSpread: 400,
              unexpectedShifts: [],
              spoofingIndicator: 0.3,
              anomalies: [],
            },
            consistencyCheck: {
              pseudorangeResiduals: [1.5, 2.8, 8.2],
              carrierPhaseResiduals: [0.01, 0.02, 0.08],
              inconsistencyScore: 0.45,
              spoofingIndicator: 0.5,
              anomalies: [],
            },
            geometryAnalysis: {
              pdop: 2.1,
              hdop: 1.5,
              vdop: 1.8,
              satelliteDistribution: 0.3,
              geometryAnomaly: false,
              spoofingIndicator: 0.15,
              anomalies: [],
            },
            timeAnalysis: {
              timeOffset: 0.002,
              timeDrift: 0.3,
              leapSecondAnomaly: false,
              spoofingIndicator: 0.08,
              anomalies: [],
            },
          },
        },
        acknowledged: false,
        createdAt: Date.now() - 1000 * 60 * 15,
      },
      {
        id: "3",
        vehicleId: "VHC-012",
        type: "spoofing_detected" as const,
        severity: "warning" as const,
        message: "Doppler shift anomaly",
        detectionResult: {
          vehicleId: "VHC-012",
          timestamp: Date.now() - 1000 * 60 * 60,
          isSpoofed: true,
          confidence: 0.65,
          riskLevel: "warning" as const,
          anomalies: [],
          details: {
            signalPowerAnalysis: {
              meanCn0: 41.8,
              stdCn0: 4.2,
              outliers: [],
              spoofingIndicator: 0.2,
              anomalies: [],
            },
            dopplerAnalysis: {
              meanDoppler: 220,
              dopplerSpread: 600,
              unexpectedShifts: [800],
              spoofingIndicator: 0.55,
              anomalies: [],
            },
            consistencyCheck: {
              pseudorangeResiduals: [1.2, 2.1, 3.5],
              carrierPhaseResiduals: [0.01, 0.015, 0.02],
              inconsistencyScore: 0.3,
              spoofingIndicator: 0.35,
              anomalies: [],
            },
            geometryAnalysis: {
              pdop: 1.9,
              hdop: 1.3,
              vdop: 1.6,
              satelliteDistribution: 0.25,
              geometryAnomaly: false,
              spoofingIndicator: 0.1,
              anomalies: [],
            },
            timeAnalysis: {
              timeOffset: 0.0015,
              timeDrift: 0.2,
              leapSecondAnomaly: false,
              spoofingIndicator: 0.05,
              anomalies: [],
            },
          },
        },
        acknowledged: true,
        createdAt: Date.now() - 1000 * 60 * 60,
      },
    ],
    vehicles: [
      {
        id: "VHC-001",
        name: "Truck Alpha",
        imei: "861234056789012",
        status: "danger" as const,
        lastPosition: {
          latitude: 40.7128,
          longitude: -74.006,
          altitude: 10,
          accuracy: 5,
          timestamp: Date.now(),
          satelliteCount: 12,
          hdop: 1.2,
          vdop: 1.5,
          pdop: 1.8,
        },
        lastDetection: {
          vehicleId: "VHC-001",
          timestamp: Date.now(),
          isSpoofed: true,
          confidence: 0.92,
          riskLevel: "critical" as const,
          anomalies: [],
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
      {
        id: "VHC-002",
        name: "Truck Beta",
        imei: "861234056789013",
        status: "online" as const,
        lastPosition: {
          latitude: 34.0522,
          longitude: -118.2437,
          altitude: 15,
          accuracy: 3,
          timestamp: Date.now(),
          satelliteCount: 10,
          hdop: 1.1,
          vdop: 1.3,
          pdop: 1.6,
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 15,
        updatedAt: Date.now(),
      },
      {
        id: "VHC-003",
        name: "Van Beta",
        imei: "861234056789014",
        status: "warning" as const,
        lastPosition: {
          latitude: 41.8781,
          longitude: -87.6298,
          altitude: 8,
          accuracy: 7,
          timestamp: Date.now(),
          satelliteCount: 8,
          hdop: 1.8,
          vdop: 2.1,
          pdop: 2.5,
        },
        lastDetection: {
          vehicleId: "VHC-003",
          timestamp: Date.now(),
          isSpoofed: true,
          confidence: 0.78,
          riskLevel: "danger" as const,
          anomalies: [],
          details: {
            signalPowerAnalysis: {
              meanCn0: 38.5,
              stdCn0: 6.2,
              outliers: [52.3],
              spoofingIndicator: 0.65,
              anomalies: [],
            },
            dopplerAnalysis: {
              meanDoppler: 200,
              dopplerSpread: 400,
              unexpectedShifts: [],
              spoofingIndicator: 0.3,
              anomalies: [],
            },
            consistencyCheck: {
              pseudorangeResiduals: [1.5, 2.8, 8.2],
              carrierPhaseResiduals: [0.01, 0.02, 0.08],
              inconsistencyScore: 0.45,
              spoofingIndicator: 0.5,
              anomalies: [],
            },
            geometryAnalysis: {
              pdop: 2.1,
              hdop: 1.5,
              vdop: 1.8,
              satelliteDistribution: 0.3,
              geometryAnomaly: false,
              spoofingIndicator: 0.15,
              anomalies: [],
            },
            timeAnalysis: {
              timeOffset: 0.002,
              timeDrift: 0.3,
              leapSecondAnomaly: false,
              spoofingIndicator: 0.08,
              anomalies: [],
            },
          },
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 7,
        updatedAt: Date.now(),
      },
      {
        id: "VHC-004",
        name: "Car Gamma",
        imei: "861234056789015",
        status: "online" as const,
        lastPosition: {
          latitude: 29.7604,
          longitude: -95.3698,
          altitude: 5,
          accuracy: 2,
          timestamp: Date.now(),
          satelliteCount: 11,
          hdop: 1.0,
          vdop: 1.2,
          pdop: 1.4,
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 60,
        updatedAt: Date.now(),
      },
      {
        id: "VHC-005",
        name: "Truck Delta",
        imei: "861234056789016",
        status: "online" as const,
        lastPosition: {
          latitude: 33.4484,
          longitude: -112.074,
          altitude: 12,
          accuracy: 4,
          timestamp: Date.now(),
          satelliteCount: 9,
          hdop: 1.3,
          vdop: 1.6,
          pdop: 1.9,
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 45,
        updatedAt: Date.now(),
      },
      {
        id: "VHC-006",
        name: "Van Epsilon",
        imei: "861234056789017",
        status: "online" as const,
        lastPosition: {
          latitude: 47.6062,
          longitude: -122.3321,
          altitude: 20,
          accuracy: 3,
          timestamp: Date.now(),
          satelliteCount: 13,
          hdop: 0.9,
          vdop: 1.1,
          pdop: 1.3,
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 20,
        updatedAt: Date.now(),
      },
      {
        id: "VHC-007",
        name: "Truck Gamma",
        imei: "861234056789018",
        status: "online" as const,
        lastPosition: {
          latitude: 32.7157,
          longitude: -117.1611,
          altitude: 10,
          accuracy: 5,
          timestamp: Date.now(),
          satelliteCount: 10,
          hdop: 1.2,
          vdop: 1.4,
          pdop: 1.7,
        },
        lastDetection: {
          vehicleId: "VHC-007",
          timestamp: Date.now(),
          isSpoofed: false,
          confidence: 0.12,
          riskLevel: "safe" as const,
          anomalies: [],
          details: {
            signalPowerAnalysis: {
              meanCn0: 45.2,
              stdCn0: 3.1,
              outliers: [],
              spoofingIndicator: 0.05,
              anomalies: [],
            },
            dopplerAnalysis: {
              meanDoppler: 180,
              dopplerSpread: 150,
              unexpectedShifts: [],
              spoofingIndicator: 0.02,
              anomalies: [],
            },
            consistencyCheck: {
              pseudorangeResiduals: [0.8, 1.2, 0.9],
              carrierPhaseResiduals: [0.005, 0.008, 0.006],
              inconsistencyScore: 0.1,
              spoofingIndicator: 0.05,
              anomalies: [],
            },
            geometryAnalysis: {
              pdop: 1.5,
              hdop: 1.1,
              vdop: 1.3,
              satelliteDistribution: 0.15,
              geometryAnomaly: false,
              spoofingIndicator: 0.02,
              anomalies: [],
            },
            timeAnalysis: {
              timeOffset: 0.0005,
              timeDrift: 0.1,
              leapSecondAnomaly: false,
              spoofingIndicator: 0.01,
              anomalies: [],
            },
          },
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 90,
        updatedAt: Date.now(),
      },
      {
        id: "VHC-008",
        name: "Car Eta",
        imei: "861234056789019",
        status: "online" as const,
        lastPosition: {
          latitude: 39.9526,
          longitude: -75.1652,
          altitude: 8,
          accuracy: 3,
          timestamp: Date.now(),
          satelliteCount: 11,
          hdop: 1.1,
          vdop: 1.3,
          pdop: 1.5,
        },
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
        updatedAt: Date.now(),
      },
    ],
  };
}

export function Dashboard() {
  const { t } = useI18n();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: fetchDashboardData,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse cyber-grid">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="cyber-card p-6 h-32" />
          ))}
        </div>
        <div className="cyber-card p-6 h-64" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 cyber-card">
        <AlertTriangle className="h-12 w-12 text-cyber-red mx-auto mb-4 animate-pulse" />
        <h3 className="text-lg font-mono text-cyber-red mb-2">
          {t("common.failed_to_load")}
        </h3>
        <Button
          variant="cyan"
          onClick={() => refetch()}
          className="mt-4 glow-cyan"
        >
          <Activity className="mr-2 h-4 w-4 animate-spin" />
          {t("common.retry")}
        </Button>
      </div>
    );
  }

  const { stats, recentDetections, recentAlerts, vehicles } = data!;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-cyber-green/5 via-transparent to-cyber-cyan/5 rounded-xl" />
          <div className="relative z-10">
            <h1 className="text-3xl font-display font-bold tracking-tight text-gradient-cyber">
              {t("dashboard.title")}
            </h1>
            <p className="text-cyber-cyan/70 font-mono text-sm mt-1">
              {t("dashboard.subtitle")}
            </p>
          </div>
        </div>
        <Button variant="cyan" onClick={() => refetch()} className="glow-cyan">
          <Activity className="mr-2 h-4 w-4 animate-spin" />
          {t("common.refresh")}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("dashboard.total_vehicles")}
          value={stats.total}
          icon={Truck}
          color="cyan"
          trend={{ value: 2, label: t("dashboard.added_this_week") }}
        />
        <StatCard
          title={t("dashboard.online")}
          value={stats.online}
          icon={CheckCircle}
          color="green"
          trend={{ value: 95, label: t("dashboard.uptime") }}
        />
        <StatCard
          title={t("dashboard.warnings")}
          value={stats.warning}
          icon={AlertTriangle}
          color="warning"
          trend={{ value: 3, label: t("dashboard.new_today") }}
        />
        <StatCard
          title={t("dashboard.critical")}
          value={stats.danger}
          icon={XCircle}
          color="danger"
          trend={{ value: 1, label: t("dashboard.requires_attention") }}
        />
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Detections */}
        <div className="cyber-card">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/30 pb-4">
            <CardTitle className="font-display text-cyber-green">
              {t("dashboard.recent_detections")}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-cyber-cyan hover:text-cyber-cyan-glow"
            >
              <a href="/vehicles">{t("common.view_all")}</a>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentDetections.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>{t("dashboard.no_detections")}</p>
                </div>
              ) : (
                recentDetections.map((detection) => (
                  <DetectionRow
                    key={detection.vehicleId}
                    detection={detection}
                  />
                ))
              )}
            </div>
          </CardContent>
        </div>

        {/* Recent Alerts */}
        <div className="cyber-card">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/30 pb-4">
            <CardTitle className="font-display text-cyber-red">
              {t("dashboard.recent_alerts")}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-cyber-cyan hover:text-cyber-cyan-glow"
            >
              <a href="/alerts">{t("common.view_all")}</a>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentAlerts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Shield className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>{t("dashboard.no_alerts")}</p>
                </div>
              ) : (
                recentAlerts.map((alert) => (
                  <AlertRow key={alert.id} alert={alert} />
                ))
              )}
            </div>
          </CardContent>
        </div>
      </div>

      {/* Vehicle Status Overview */}
      <div className="cyber-card">
        <CardHeader>
          <CardTitle className="font-display text-cyber-green">
            {t("dashboard.vehicle_overview")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto cyber-table-wrapper">
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>{t("common.vehicle")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("common.last_position")}</th>
                  <th>{t("common.risk_level")}</th>
                  <th>{t("common.last_update")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {vehicles.slice(0, 10).map((vehicle) => (
                  <VehicleTableRow key={vehicle.id} vehicle={vehicle} />
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({
  title,
  value,
  icon: Icon,
  color,
  trend,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: "cyan" | "green" | "warning" | "danger";
  trend?: { value: number; label: string };
}) {
  const colorClasses = {
    cyan: "text-cyber-cyan bg-cyber-cyan/10 border-cyber-cyan/20",
    green: "text-cyber-green bg-cyber-green/10 border-cyber-green/20",
    warning: "text-cyber-orange bg-cyber-orange/10 border-cyber-orange/20",
    danger: "text-cyber-red bg-cyber-red/10 border-cyber-red/20",
  };

  return (
    <div className="cyber-card p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-cyan/5 to-transparent" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">
            {title}
          </p>
          <p className="text-3xl font-display font-bold text-foreground">
            {value}
          </p>
          {trend && (
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <TrendingUp className="inline h-3 w-3 text-cyber-green" />{" "}
              {trend.value} {trend.label}
            </p>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", colorClasses[color])}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

// Detection Row Component
function DetectionRow({
  detection,
}: {
  detection: SpoofingDetectionResult & { vehicleName: string };
}) {
  const riskColors = {
    safe: "cyber-badge-safe",
    warning: "cyber-badge-warning",
    danger: "cyber-badge-danger",
    critical: "cyber-badge-critical",
  };

  return (
    <div className="relative flex items-center justify-between p-3 rounded-lg border border-border/30 bg-card/50 transition-all duration-300 hover:border-cyber-green/30 hover:bg-cyber-green/5">
      <div className="flex items-center gap-3">
        <div className={cn("p-2 rounded-lg", riskColors[detection.riskLevel])}>
          <Activity className="h-4 w-4" />
        </div>
        <div>
          <p className="font-medium font-display text-foreground">
            {detection.vehicleName}
          </p>
          <p className="text-xs font-mono text-muted-foreground">
            {detection.vehicleId}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Badge className={riskColors[detection.riskLevel]}>
          {detection.riskLevel.toUpperCase()}
        </Badge>
        <span className="text-xs font-mono text-muted-foreground">
          {formatRelativeTime(detection.timestamp)}
        </span>
        <span className="text-sm font-mono font-bold text-cyber-green">
          {(detection.confidence * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
}

// Alert Row Component
function AlertRow({ alert }: { alert: Alert }) {
  const { t } = useI18n();
  const severityClasses = {
    info: "cyber-badge-cyan",
    warning: "cyber-badge-warning",
    danger: "cyber-badge-danger",
    critical: "cyber-badge-critical",
  };

  return (
    <div className="relative flex items-center justify-between p-3 rounded-lg border border-border/30 bg-card/50 transition-all duration-300 hover:border-cyber-red/30 hover:bg-cyber-red/5">
      <div className="flex items-center gap-3">
        <Badge className={severityClasses[alert.severity]}>
          {alert.severity.toUpperCase()}
        </Badge>
        <div>
          <p className="font-medium text-foreground">{alert.message}</p>
          <p className="text-xs font-mono text-muted-foreground">
            {alert.vehicleId}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {alert.acknowledged && (
          <Badge variant="secondary" className="bg-muted/50 border-border/30">
            {t("common.acknowledged")}
          </Badge>
        )}
        <span className="text-xs font-mono text-muted-foreground">
          {formatRelativeTime(alert.createdAt)}
        </span>
      </div>
    </div>
  );
}

// Vehicle Table Row Component
function VehicleTableRow({ vehicle }: { vehicle: Vehicle }) {
  const riskLevel = vehicle.lastDetection?.riskLevel || "safe";
  const riskClasses = {
    safe: "cyber-badge-safe",
    warning: "cyber-badge-warning",
    danger: "cyber-badge-danger",
    critical: "cyber-badge-critical",
  };

  const statusClasses: Record<string, string> = {
    online: "cyber-badge-safe",
    warning: "cyber-badge-warning",
    danger: "cyber-badge-danger",
    offline: "cyber-badge text-muted-foreground border-muted/30 bg-muted/20",
  };

  return (
    <tr className="transition-colors duration-200 hover:bg-cyber-green/5">
      <td className="py-3">
        <div>
          <p className="font-medium font-display text-foreground">
            {vehicle.name}
          </p>
          <p className="text-xs font-mono text-muted-foreground">
            {vehicle.id}
          </p>
        </div>
      </td>
      <td className="py-3">
        <Badge className={statusClasses[vehicle.status]}>
          {vehicle.status}
        </Badge>
      </td>
      <td className="py-3 text-sm font-mono text-muted-foreground">
        {vehicle.lastPosition
          ? `${vehicle.lastPosition.latitude.toFixed(4)}, ${vehicle.lastPosition.longitude.toFixed(4)}`
          : "—"}
      </td>
      <td className="py-3">
        <Badge className={riskClasses[riskLevel]}>{riskLevel}</Badge>
      </td>
      <td className="py-3 text-sm font-mono text-muted-foreground">
        {vehicle.lastPosition
          ? formatRelativeTime(vehicle.lastPosition.timestamp)
          : "—"}
      </td>
      <td className="py-3 text-right">
        <Button
          variant="ghost"
          size="icon"
          asChild
          className="text-cyber-cyan hover:text-cyber-green"
        >
          <a href={`/vehicles/${vehicle.id}`}>
            <Eye className="h-4 w-4" />
          </a>
        </Button>
      </td>
    </tr>
  );
}
