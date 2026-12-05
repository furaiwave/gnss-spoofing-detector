import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(6)}°${latDir}, ${Math.abs(lon).toFixed(6)}°${lonDir}`;
}

export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}

export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;

  if (diff < 1000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export function getRiskLevelColor(riskLevel: string): string {
  switch (riskLevel) {
    case "safe":
      return "text-safe bg-safe/10";
    case "warning":
      return "text-warning bg-warning/10";
    case "danger":
      return "text-danger bg-danger/10";
    case "critical":
      return "text-critical bg-critical/10";
    default:
      return "text-muted-foreground bg-muted";
  }
}

export function getRiskLevelBadgeClass(riskLevel: string): string {
  switch (riskLevel) {
    case "safe":
      return "bg-safe/10 text-safe border-safe/20";
    case "warning":
      return "bg-warning/10 text-warning border-warning/20";
    case "danger":
      return "bg-danger/10 text-danger border-danger/20";
    case "critical":
      return "bg-critical/10 text-critical border-critical/20 animate-blink";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function getSeverityColor(severity: string): string {
  switch (severity) {
    case "low":
      return "text-green-600 bg-green-100";
    case "medium":
      return "text-yellow-600 bg-yellow-100";
    case "high":
      return "text-orange-600 bg-orange-100";
    case "critical":
      return "text-red-600 bg-red-100";
    default:
      return "text-muted-foreground bg-muted";
  }
}

export function getVehicleStatusColor(status: string): string {
  switch (status) {
    case "online":
      return "text-safe bg-safe/10";
    case "warning":
      return "text-warning bg-warning/10";
    case "danger":
      return "text-danger bg-danger/10";
    case "offline":
      return "text-muted-foreground bg-muted";
    default:
      return "text-muted-foreground bg-muted";
  }
}
