"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Truck,
  Search,
  AlertTriangle,
  Loader2,
  Eye,
  MapPin,
  History,
  Download,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  cn,
  formatDistance,
  formatCoordinates,
  formatRelativeTime,
} from "@/lib/utils";
import { Vehicle, VehicleStatus } from "@gnss-detector/shared";
import { useI18n } from "@/hooks/use-i18n";

// Mock API
async function fetchVehicles(params: {
  page: number;
  limit: number;
  status?: string;
  search?: string;
}) {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const mockVehicles: Vehicle[] = [
    {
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
        riskLevel: "critical",
        anomalies: [],
        details: {
          signalPowerAnalysis: {
            meanCn0: 0,
            stdCn0: 0,
            outliers: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 0,
            dopplerSpread: 0,
            unexpectedShifts: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [],
            carrierPhaseResiduals: [],
            inconsistencyScore: 0,
            spoofingIndicator: 0,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 0,
            hdop: 0,
            vdop: 0,
            satelliteDistribution: 0,
            geometryAnomaly: false,
            spoofingIndicator: 0,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0,
            timeDrift: 0,
            leapSecondAnomaly: false,
            spoofingIndicator: 0,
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
    {
      id: "VHC-003",
      name: "Van Beta",
      imei: "861234056789014",
      status: "warning",
      lastPosition: {
        latitude: 41.8781,
        longitude: -87.6298,
        altitude: 8,
        accuracy: 7,
        timestamp: Date.now() - 1000 * 60 * 15,
        satelliteCount: 8,
        hdop: 1.8,
        vdop: 2.1,
        pdop: 2.5,
      },
      lastDetection: {
        vehicleId: "VHC-003",
        timestamp: Date.now() - 1000 * 60 * 15,
        isSpoofed: true,
        confidence: 0.78,
        riskLevel: "danger",
        anomalies: [],
        details: {
          signalPowerAnalysis: {
            meanCn0: 0,
            stdCn0: 0,
            outliers: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 0,
            dopplerSpread: 0,
            unexpectedShifts: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [],
            carrierPhaseResiduals: [],
            inconsistencyScore: 0,
            spoofingIndicator: 0,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 0,
            hdop: 0,
            vdop: 0,
            satelliteDistribution: 0,
            geometryAnomaly: false,
            spoofingIndicator: 0,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0,
            timeDrift: 0,
            leapSecondAnomaly: false,
            spoofingIndicator: 0,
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
      status: "online",
      lastPosition: {
        latitude: 29.7604,
        longitude: -95.3698,
        altitude: 5,
        accuracy: 2,
        timestamp: Date.now() - 1000 * 60 * 1,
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
      status: "online",
      lastPosition: {
        latitude: 33.4484,
        longitude: -112.074,
        altitude: 12,
        accuracy: 4,
        timestamp: Date.now() - 1000 * 60 * 3,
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
      status: "online",
      lastPosition: {
        latitude: 47.6062,
        longitude: -122.3321,
        altitude: 20,
        accuracy: 3,
        timestamp: Date.now() - 1000 * 60 * 10,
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
      status: "online",
      lastPosition: {
        latitude: 32.7157,
        longitude: -117.1611,
        altitude: 10,
        accuracy: 5,
        timestamp: Date.now() - 1000 * 60 * 30,
        satelliteCount: 10,
        hdop: 1.2,
        vdop: 1.4,
        pdop: 1.7,
      },
      lastDetection: {
        vehicleId: "VHC-007",
        timestamp: Date.now() - 1000 * 60 * 30,
        isSpoofed: false,
        confidence: 0.12,
        riskLevel: "safe",
        anomalies: [],
        details: {
          signalPowerAnalysis: {
            meanCn0: 0,
            stdCn0: 0,
            outliers: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 0,
            dopplerSpread: 0,
            unexpectedShifts: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [],
            carrierPhaseResiduals: [],
            inconsistencyScore: 0,
            spoofingIndicator: 0,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 0,
            hdop: 0,
            vdop: 0,
            satelliteDistribution: 0,
            geometryAnomaly: false,
            spoofingIndicator: 0,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0,
            timeDrift: 0,
            leapSecondAnomaly: false,
            spoofingIndicator: 0,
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
      status: "online",
      lastPosition: {
        latitude: 39.9526,
        longitude: -75.1652,
        altitude: 8,
        accuracy: 3,
        timestamp: Date.now() - 1000 * 60 * 45,
        satelliteCount: 11,
        hdop: 1.1,
        vdop: 1.3,
        pdop: 1.5,
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
      updatedAt: Date.now(),
    },
    {
      id: "VHC-009",
      name: "Truck Theta",
      imei: "861234056789020",
      status: "offline",
      lastPosition: {
        latitude: 37.7749,
        longitude: -122.4194,
        altitude: 15,
        accuracy: 10,
        timestamp: Date.now() - 1000 * 60 * 60 * 2,
        satelliteCount: 0,
        hdop: 0,
        vdop: 0,
        pdop: 0,
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 120,
      updatedAt: Date.now() - 1000 * 60 * 60 * 2,
    },
    {
      id: "VHC-010",
      name: "Van Iota",
      imei: "861234056789021",
      status: "online",
      lastPosition: {
        latitude: 40.7589,
        longitude: -73.9851,
        altitude: 12,
        accuracy: 4,
        timestamp: Date.now() - 1000 * 60 * 20,
        satelliteCount: 12,
        hdop: 1.0,
        vdop: 1.2,
        pdop: 1.5,
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
      updatedAt: Date.now(),
    },
    {
      id: "VHC-011",
      name: "Car Kappa",
      imei: "861234056789022",
      status: "warning",
      lastPosition: {
        latitude: 34.0522,
        longitude: -118.2437,
        altitude: 8,
        accuracy: 6,
        timestamp: Date.now() - 1000 * 60 * 25,
        satelliteCount: 7,
        hdop: 2.1,
        vdop: 2.5,
        pdop: 3.0,
      },
      lastDetection: {
        vehicleId: "VHC-011",
        timestamp: Date.now() - 1000 * 60 * 25,
        isSpoofed: true,
        confidence: 0.55,
        riskLevel: "warning",
        anomalies: [],
        details: {
          signalPowerAnalysis: {
            meanCn0: 0,
            stdCn0: 0,
            outliers: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          dopplerAnalysis: {
            meanDoppler: 0,
            dopplerSpread: 0,
            unexpectedShifts: [],
            spoofingIndicator: 0,
            anomalies: [],
          },
          consistencyCheck: {
            pseudorangeResiduals: [],
            carrierPhaseResiduals: [],
            inconsistencyScore: 0,
            spoofingIndicator: 0,
            anomalies: [],
          },
          geometryAnalysis: {
            pdop: 0,
            hdop: 0,
            vdop: 0,
            satelliteDistribution: 0,
            geometryAnomaly: false,
            spoofingIndicator: 0,
            anomalies: [],
          },
          timeAnalysis: {
            timeOffset: 0,
            timeDrift: 0,
            leapSecondAnomaly: false,
            spoofingIndicator: 0,
            anomalies: [],
          },
        },
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
      updatedAt: Date.now(),
    },
    {
      id: "VHC-012",
      name: "Truck Lambda",
      imei: "861234056789023",
      status: "online",
      lastPosition: {
        latitude: 41.8781,
        longitude: -87.6298,
        altitude: 10,
        accuracy: 3,
        timestamp: Date.now() - 1000 * 60 * 5,
        satelliteCount: 11,
        hdop: 1.1,
        vdop: 1.3,
        pdop: 1.6,
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 60,
      updatedAt: Date.now(),
    },
  ];

  let filtered = mockVehicles;

  if (params.search) {
    const search = params.search.toLowerCase();
    filtered = filtered.filter(
      (v) =>
        v.name.toLowerCase().includes(search) ||
        v.id.toLowerCase().includes(search) ||
        v.imei.includes(search),
    );
  }

  if (params.status && params.status !== "all") {
    filtered = filtered.filter((v) => v.status === params.status);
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

export function Vehicles() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "all">(
    "all",
  );

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["vehicles", page, search, statusFilter],
    queryFn: () =>
      fetchVehicles({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        search,
      }),
  });

  const statusOptions: { value: VehicleStatus | "all"; label: string }[] = [
    { value: "all", label: t("vehicles.status.all") },
    { value: "online", label: t("vehicles.status.online") },
    { value: "warning", label: t("vehicles.status.warning") },
    { value: "danger", label: t("vehicles.status.danger") },
    { value: "offline", label: t("vehicles.status.offline") },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse cyber-grid">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight text-gradient-cyber">
              {t("vehicles.title")}
            </h1>
            <p className="text-cyber-cyan/70 font-mono text-sm mt-1">
              {t("vehicles.subtitle", { count: 0 })}
            </p>
          </div>
        </div>
        <div className="cyber-card">
          <div className="h-64 animate-pulse" />
        </div>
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
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {t("common.retry")}
        </Button>
      </div>
    );
  }

  const { data: vehicles = [], total = 0, totalPages = 1 } = data || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-cyber-green/5 via-transparent to-cyber-cyan/5 rounded-xl" />
          <div className="relative z-10">
            <h1 className="text-3xl font-display font-bold tracking-tight text-gradient-cyber">
              {t("vehicles.title")}
            </h1>
            <p className="text-cyber-cyan/70 font-mono text-sm mt-1">
              {t("vehicles.subtitle", { count: total })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Truck className="h-4 w-4" />
            {t("vehicles.add_vehicle")}
          </Button>
          <Button
            variant="cyan"
            size="sm"
            onClick={() => refetch()}
            className="glow-cyan"
          >
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {t("common.refresh")}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="cyber-card">
        <div className="p-4 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm cyber-input-wrapper">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyber-green/50" />
            <input
              placeholder={t("vehicles.search_placeholder")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="cyber-input h-10 pl-10"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 bg-cyber-green/20 rounded-full animate-pulse" />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as any);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px] cyber-input-wrapper">
              <SelectValue placeholder={t("vehicles.filter_status")} />
            </SelectTrigger>
            <SelectContent className="cyber-card">
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(opt.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Vehicles Table */}
      <div className="cyber-card overflow-hidden">
        <div className="overflow-x-auto cyber-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>{t("vehicles.columns.status")}</TableHead>
                <TableHead>{t("vehicles.columns.vehicle")}</TableHead>
                <TableHead>{t("vehicles.columns.imei")}</TableHead>
                <TableHead>{t("vehicles.columns.last_position")}</TableHead>
                <TableHead>{t("vehicles.columns.risk_level")}</TableHead>
                <TableHead>{t("vehicles.columns.last_update")}</TableHead>
                <TableHead className="w-40">
                  {t("vehicles.columns.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicles.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center py-12 text-muted-foreground"
                  >
                    <Truck className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>{t("vehicles.no_vehicles")}</p>
                  </TableCell>
                </TableRow>
              ) : (
                vehicles.map((vehicle) => (
                  <VehicleRow key={vehicle.id} vehicle={vehicle} />
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="border-t border-border/30 p-4">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function VehicleRow({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useI18n();

  return (
    <TableRow className="transition-colors duration-200 hover:bg-cyber-green/5">
      <TableCell className="w-10">
        <div className="relative">
          <div
            className={cn(
              "h-2 w-2 rounded-full",
              vehicle.status === "online" && "bg-cyber-green animate-pulse",
              vehicle.status === "warning" && "bg-cyber-orange",
              vehicle.status === "danger" && "bg-cyber-red animate-blink",
              vehicle.status === "offline" && "bg-muted",
            )}
          />
          {vehicle.status === "online" && (
            <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-cyber-green animate-pulse" />
          )}
        </div>
      </TableCell>
      <TableCell>
        <div>
          <p className="font-medium font-display text-foreground">
            {vehicle.name}
          </p>
          <p className="text-xs font-mono text-muted-foreground">
            {vehicle.id}
          </p>
        </div>
      </TableCell>
      <TableCell className="font-mono text-sm text-muted-foreground">
        {vehicle.imei}
      </TableCell>
      <TableCell>
        {vehicle.lastPosition && vehicle.lastPosition.satelliteCount > 0 ? (
          <div>
            <p className="text-sm font-mono text-foreground">
              {formatCoordinates(
                vehicle.lastPosition!.latitude,
                vehicle.lastPosition!.longitude,
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {vehicle.lastPosition!.satelliteCount} sats •{" "}
              {formatDistance(vehicle.lastPosition!.accuracy)}
            </p>
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">
            {t("vehicles.no_position")}
          </span>
        )}
      </TableCell>
      <TableCell>
        <Badge
          className={getRiskLevelClass(
            vehicle.lastDetection?.riskLevel || "safe",
          )}
        >
          {(vehicle.lastDetection?.riskLevel || "safe").toUpperCase()}
        </Badge>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {vehicle.lastPosition
          ? formatRelativeTime(vehicle.lastPosition.timestamp)
          : t("common.never")}
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="text-cyber-cyan hover:text-cyber-green"
            >
              {t("vehicles.actions")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="cyber-card">
            <DropdownMenuItem
              asChild
              className="text-cyber-green hover:bg-cyber-green/10"
            >
              <a href={`/vehicles/${vehicle.id}`}>
                <Eye className="h-4 w-4 mr-2" />
                {t("vehicles.actions.view_details")}
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem className="text-cyber-cyan hover:bg-cyber-cyan/10 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {t("vehicles.actions.view_on_map")}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-cyber-cyan hover:bg-cyber-cyan/10 flex items-center gap-2">
              <History className="h-4 w-4" />
              {t("vehicles.actions.view_history")}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-cyber-cyan hover:bg-cyber-cyan/10 flex items-center gap-2">
              <Download className="h-4 w-4" />
              {t("vehicles.actions.export_data")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

function getRiskLevelClass(riskLevel: string) {
  const classes = {
    safe: "cyber-badge-safe",
    warning: "cyber-badge-warning",
    danger: "cyber-badge-danger",
    critical: "cyber-badge-critical",
  };
  return classes[riskLevel as keyof typeof classes] || "cyber-badge-safe";
}
