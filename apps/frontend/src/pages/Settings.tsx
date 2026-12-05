"use client";

import { useState } from "react";
import {
  Shield,
  Bell,
  Globe,
  Database,
  Key,
  Save,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const settingsSections = [
  { id: "general", label: "General", icon: Globe },
  { id: "security", label: "Security", icon: Shield },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "integrations", label: "Integrations", icon: Database },
  { id: "api", label: "API Keys", icon: Key },
];

export function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (section: string) => {
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSaving(false);
    toast({
      title: "Saved",
      description: `${section} settings updated successfully`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and system preferences
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-5">
          {settingsSections.map((section) => (
            <TabsTrigger
              key={section.id}
              value={section.id}
              className="flex items-center justify-center gap-2"
            >
              <section.icon className="h-4 w-4" />
              <span>{section.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>
                Configure basic application preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fleet-name">Fleet Name</Label>
                  <Input
                    id="fleet-name"
                    defaultValue="Global Logistics Fleet"
                    placeholder="Enter fleet name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select defaultValue="UTC">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">
                        Eastern Time
                      </SelectItem>
                      <SelectItem value="America/Chicago">
                        Central Time
                      </SelectItem>
                      <SelectItem value="America/Denver">
                        Mountain Time
                      </SelectItem>
                      <SelectItem value="America/Los_Angeles">
                        Pacific Time
                      </SelectItem>
                      <SelectItem value="Europe/London">London</SelectItem>
                      <SelectItem value="Europe/Paris">Paris</SelectItem>
                      <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date-format">Date Format</Label>
                  <Select defaultValue="ISO">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ISO">ISO 8601 (YYYY-MM-DD)</SelectItem>
                      <SelectItem value="US">US (MM/DD/YYYY)</SelectItem>
                      <SelectItem value="EU">EU (DD/MM/YYYY)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="map-provider">Default Map Provider</Label>
                  <Select defaultValue="openstreetmap">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="openstreetmap">
                        OpenStreetMap
                      </SelectItem>
                      <SelectItem value="mapbox">Mapbox</SelectItem>
                      <SelectItem value="google">Google Maps</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Data Retention</h4>
                <div className="grid gap-4 md:grid-cols-3">
                  <RetentionSetting
                    label="Telemetry Data"
                    defaultValue="90"
                    unit="days"
                  />
                  <RetentionSetting
                    label="Detection Results"
                    defaultValue="365"
                    unit="days"
                  />
                  <RetentionSetting
                    label="Alerts History"
                    defaultValue="730"
                    unit="days"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => handleSave("general")}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Configure detection thresholds and security policies
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Spoofing Detection Thresholds</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  <ThresholdSetting
                    label="Signal Power Anomaly"
                    defaultValue="3.5"
                    description="Modified Z-score threshold for C/N0 outliers"
                  />
                  <ThresholdSetting
                    label="Doppler Shift Anomaly"
                    defaultValue="3.0"
                    description="Standard deviations from mean Doppler"
                  />
                  <ThresholdSetting
                    label="Pseudorange Residual"
                    defaultValue="30"
                    unit="meters"
                    description="Maximum acceptable pseudorange residual"
                  />
                  <ThresholdSetting
                    label="Carrier Phase Jump"
                    defaultValue="0.3"
                    unit="meters"
                    description="Maximum carrier phase discontinuity"
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Risk Level Configuration</h4>
                <div className="space-y-3">
                  <RiskLevelConfig
                    label="Warning"
                    color="warning"
                    thresholds={{ anomalies: 1, confidence: 30 }}
                  />
                  <RiskLevelConfig
                    label="Danger"
                    color="danger"
                    thresholds={{ anomalies: 2, confidence: 60 }}
                  />
                  <RiskLevelConfig
                    label="Critical"
                    color="critical"
                    thresholds={{ anomalies: 3, confidence: 80 }}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Authentication & Access</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">
                      Require 2FA for all admin users
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Session Timeout</Label>
                    <p className="text-sm text-muted-foreground">
                      Auto-logout after inactivity
                    </p>
                  </div>
                  <Select defaultValue="30">
                    <SelectTrigger className="w-[150px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="240">4 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => handleSave("security")}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Settings */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>
                Configure how and when you receive alerts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Alert Channels</h4>
                <div className="space-y-3">
                  <NotificationChannel
                    label="Email Notifications"
                    description="Receive alerts via email"
                    defaultValue={true}
                  />
                  <NotificationChannel
                    label="Push Notifications"
                    description="Browser push notifications"
                    defaultValue={true}
                  />
                  <NotificationChannel
                    label="SMS Alerts"
                    description="Critical alerts via SMS"
                    defaultValue={false}
                  />
                  <NotificationChannel
                    label="Webhook"
                    description="Send alerts to external systems"
                    defaultValue={false}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Alert Rules</h4>
                <div className="space-y-3">
                  <AlertRule
                    label="Critical Spoofing"
                    description="Immediate notification for critical spoofing events"
                    severity="critical"
                    channels={["email", "push", "sms"]}
                  />
                  <AlertRule
                    label="Danger Level"
                    description="High confidence spoofing detection"
                    severity="danger"
                    channels={["email", "push"]}
                  />
                  <AlertRule
                    label="Warning Level"
                    description="Potential spoofing indicators"
                    severity="warning"
                    channels={["email"]}
                  />
                  <AlertRule
                    label="Vehicle Offline"
                    description="Vehicle stops transmitting"
                    severity="warning"
                    channels={["email", "push"]}
                  />
                  <AlertRule
                    label="Geometry Warning"
                    description="Poor satellite geometry detected"
                    severity="info"
                    channels={["email"]}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Notification Preferences</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Digest Mode</Label>
                    <p className="text-sm text-muted-foreground">
                      Group non-critical alerts into hourly digest
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Quiet Hours</Label>
                    <p className="text-sm text-muted-foreground">
                      Suppress non-critical notifications
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="quiet-start">Quiet Hours Start</Label>
                  <Input
                    id="quiet-start"
                    type="time"
                    defaultValue="22:00"
                    className="w-32"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="quiet-end">Quiet Hours End</Label>
                  <Input
                    id="quiet-end"
                    type="time"
                    defaultValue="07:00"
                    className="w-32"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => handleSave("notifications")}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Integrations Settings */}
        <TabsContent value="integrations">
          <Card>
            <CardHeader>
              <CardTitle>Integrations</CardTitle>
              <CardDescription>
                Connect with external systems and services
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Fleet Management Systems</h4>
                <IntegrationCard
                  name="FleetComplete"
                  description="Vehicle tracking and fleet management"
                  status="connected"
                  configUrl="/settings/integrations/fleetcomplete"
                />
                <IntegrationCard
                  name="Samsara"
                  description="IoT fleet platform"
                  status="available"
                  configUrl="/settings/integrations/samsara"
                />
                <IntegrationCard
                  name="Geotab"
                  description="Telematics and fleet management"
                  status="available"
                  configUrl="/settings/integrations/geotab"
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">SIEM / Security Platforms</h4>
                <IntegrationCard
                  name="Splunk"
                  description="Security information and event management"
                  status="connected"
                  configUrl="/settings/integrations/splunk"
                />
                <IntegrationCard
                  name="Elastic"
                  description="Elasticsearch-based observability"
                  status="available"
                  configUrl="/settings/integrations/elastic"
                />
                <IntegrationCard
                  name="Datadog"
                  description="Monitoring and analytics platform"
                  status="available"
                  configUrl="/settings/integrations/datadog"
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Webhook Endpoints</h4>
                <WebhookConfig />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* API Keys Settings */}
        <TabsContent value="api">
          <Card>
            <CardHeader>
              <CardTitle>API Keys</CardTitle>
              <CardDescription>
                Manage API keys for programmatic access
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Active Keys</h4>
                <Button onClick={() => createApiKey()}>
                  <Key className="mr-2 h-4 w-4" />
                  Create New Key
                </Button>
              </div>

              <div className="space-y-3">
                <ApiKeyRow
                  name="Production API"
                  key="gnss_live_abc123..."
                  created="2024-01-15"
                  lastUsed="2 hours ago"
                  status="active"
                />
                <ApiKeyRow
                  name="Development Key"
                  key="gnss_dev_xyz789..."
                  created="2024-02-20"
                  lastUsed="3 days ago"
                  status="active"
                />
                <ApiKeyRow
                  name="Legacy Key"
                  key="gnss_old_..."
                  created="2023-11-01"
                  lastUsed="Never"
                  status="revoked"
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Rate Limits</h4>
                <div className="grid gap-4 md:grid-cols-3">
                  <RateLimitSetting
                    label="Telemetry Ingest"
                    defaultValue="1000"
                    unit="req/min"
                  />
                  <RateLimitSetting
                    label="Detection Queries"
                    defaultValue="100"
                    unit="req/min"
                  />
                  <RateLimitSetting
                    label="Alert Webhooks"
                    defaultValue="50"
                    unit="req/min"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Helper Components
function RetentionSetting({
  label,
  defaultValue,
  unit,
}: {
  label: string;
  defaultValue: string;
  unit: string;
}) {
  return (
    <div className="space-y-2 p-4 rounded-lg border bg-muted/50">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <Input defaultValue={defaultValue} className="w-24" />
        <span className="text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

function ThresholdSetting({
  label,
  defaultValue,
  unit = "",
  description,
}: {
  label: string;
  defaultValue: string;
  unit?: string;
  description: string;
}) {
  return (
    <div className="space-y-2 p-4 rounded-lg border bg-muted/50">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <Input defaultValue={defaultValue} className="w-24" />
        {unit && <span className="text-muted-foreground">{unit}</span>}
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function RiskLevelConfig({
  label,
  color,
  thresholds,
}: {
  label: string;
  color: string;
  thresholds: { anomalies: number; confidence: number };
}) {
  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
      <div className="flex items-center gap-3">
        <Badge variant={color as any}>{label}</Badge>
        <div className="text-sm text-muted-foreground">
          ≥ {thresholds.anomalies} anomalies • ≥ {thresholds.confidence}%
          confidence
        </div>
      </div>
      <Button variant="outline" size="sm">
        Configure
      </Button>
    </div>
  );
}

function NotificationChannel({
  label,
  description,
  defaultValue = false,
}: {
  label: string;
  description: string;
  defaultValue?: boolean;
}) {
  const [checked, setChecked] = useState(defaultValue);
  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
      <div className="flex-1">
        <Label className="font-medium">{label}</Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={setChecked} />
    </div>
  );
}

function AlertRule({
  label,
  description,
  severity,
  channels,
}: {
  label: string;
  description: string;
  severity: string;
  channels: string[];
}) {
  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <Badge variant={severity as any}>{severity.toUpperCase()}</Badge>
          <Label className="font-medium">{label}</Label>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        {channels.map((ch) => (
          <Badge key={ch} variant="secondary" className="text-xs">
            {ch}
          </Badge>
        ))}
        <Button variant="ghost" size="sm">
          Edit
        </Button>
      </div>
    </div>
  );
}

function IntegrationCard({
  name,
  description,
  status,
  configUrl,
}: {
  name: string;
  description: string;
  status: "connected" | "available" | "error";
  configUrl: string;
}) {
  const statusConfig = {
    connected: { color: "text-safe bg-safe/10", label: "Connected", icon: "✓" },
    available: {
      color: "text-muted-foreground bg-muted",
      label: "Available",
      icon: "+",
    },
    error: {
      color: "text-destructive bg-destructive/10",
      label: "Error",
      icon: "!",
    },
  };
  const config = statusConfig[status];

  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
      <div className="flex-1">
        <Label className="font-medium">{name}</Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-3">
        <Badge className={cn(config.color, "flex items-center gap-1")}>
          <span>{config.icon}</span> {config.label}
        </Badge>
        <Button
          variant={status === "connected" ? "outline" : "default"}
          size="sm"
          asChild
        >
          <a href={configUrl}>
            {status === "connected" ? "Configure" : "Connect"}
          </a>
        </Button>
      </div>
    </div>
  );
}

function WebhookConfig() {
  const [webhooks] = useState([
    {
      id: "1",
      name: "Alert Webhook",
      url: "https://api.example.com/alerts",
      events: ["spoofing_detected", "signal_anomaly"],
      enabled: true,
    },
    {
      id: "2",
      name: "Telemetry Stream",
      url: "https://stream.example.com/gnss",
      events: ["all"],
      enabled: false,
    },
  ]);

  return (
    <div className="space-y-3">
      {webhooks.map((wh) => (
        <div
          key={wh.id}
          className="flex items-center justify-between p-4 rounded-lg border bg-muted/50"
        >
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Label className="font-medium">{wh.name}</Label>
              <Badge variant={wh.enabled ? "safe" : "secondary"}>
                {wh.enabled ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-mono">{wh.url}</p>
            <div className="flex items-center gap-1 mt-1">
              {wh.events.map((e) => (
                <Badge key={e} variant="secondary" className="text-xs">
                  {e}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              Test
            </Button>
            <Button variant="outline" size="sm">
              Edit
            </Button>
            <Button variant="ghost" size="sm" className="text-destructive">
              Delete
            </Button>
          </div>
        </div>
      ))}
      <Button variant="outline" className="w-full">
        <Key className="mr-2 h-4 w-4" />
        Add Webhook
      </Button>
    </div>
  );
}

function ApiKeyRow({
  name,
  key,
  created,
  lastUsed,
  status,
}: {
  name: string;
  key: string;
  created: string;
  lastUsed: string;
  status: "active" | "revoked";
}) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <Label className="font-medium">{name}</Label>
          <Badge variant={status === "active" ? "safe" : "secondary"}>
            {status}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground font-mono">
          {showKey ? key : "••••••••"}
        </p>
        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
          <span>Created: {created}</span>
          <span>Last used: {lastUsed}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => setShowKey(!showKey)}>
          {showKey ? "Hide" : "Show"}
        </Button>
        <Button variant="ghost" size="sm">
          Copy
        </Button>
        {status === "active" && (
          <Button variant="ghost" size="sm" className="text-destructive">
            Revoke
          </Button>
        )}
      </div>
    </div>
  );
}

function RateLimitSetting({
  label,
  defaultValue,
  unit,
}: {
  label: string;
  defaultValue: string;
  unit: string;
}) {
  return (
    <div className="space-y-2 p-4 rounded-lg border bg-muted/50">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <Input defaultValue={defaultValue} className="w-28" />
        <span className="text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

function createApiKey() {
  // In a real app, this would open a dialog to create a new key
  console.log("Create API key");
}
