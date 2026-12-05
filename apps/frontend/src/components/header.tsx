"use client";

import { Bell, Search, Moon, Sun, Shield, Zap, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

export function Header() {
  const { t } = useI18n();
  const [isDark, setIsDark] = useState(true);
  const [notifications] = useState([
    {
      id: "1",
      title: t("alerts.types.spoofing_detected"),
      message: "Vehicle VHC-001",
      time: "2 min ago",
      unread: true,
      severity: "critical",
      type: "spoofing_detected",
    },
    {
      id: "2",
      title: t("alerts.types.signal_anomaly"),
      message: "Vehicle VHC-003",
      time: "15 min ago",
      unread: true,
      severity: "danger",
      type: "signal_anomaly",
    },
    {
      id: "3",
      title: t("alerts.types.vehicle_offline"),
      message: "Vehicle VHC-007",
      time: "1 hour ago",
      unread: false,
      severity: "warning",
      type: "vehicle_offline",
    },
  ]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-20 h-16 bg-background/95 backdrop-blur-xl border-b border-border/30 relative">
      <div className="absolute inset-0 bg-gradient-to-r from-cyber-green/5 via-transparent to-cyber-cyan/5" />
      <div className="relative flex h-full items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-4 relative z-10">
          <div className="relative hidden sm:block cyber-input-wrapper">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyber-green/50" />
            <input
              type="search"
              placeholder={t("common.search")}
              className="cyber-input h-10 w-72"
              aria-label={t("common.search")}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 bg-cyber-green/20 rounded-full animate-pulse" />
          </div>
        </div>

        <div className="flex items-center gap-2 relative z-10">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsDark(!isDark)}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="text-cyber-green hover:text-cyber-green-glow relative overflow-hidden"
          >
            <span className="relative z-10">
              {isDark ? (
                <Sun className="h-5 w-5 text-cyber-orange" />
              ) : (
                <Moon className="h-5 w-5 text-cyber-cyan" />
              )}
            </span>
            <span className="absolute inset-0 bg-gradient-to-r from-cyber-green/10 to-cyber-cyan/10 opacity-0 hover:opacity-100 transition-opacity duration-300" />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative text-cyber-green hover:text-cyber-green-glow"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-cyber-red text-[10px] font-mono font-bold text-white animate-pulse">
                    {unreadCount > 9 ? "9+" : unreadCount}
                    <span className="absolute inset-0 bg-cyber-red/30 rounded-full animate-pulse" />
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-88 cyber-card">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
                <h4 className="font-display font-semibold text-cyber-green text-sm">
                  {t("common.notifications")}
                </h4>
                <span className="cyber-badge-cyan text-xs">
                  {unreadCount} {t("common.new")}
                </span>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    className="relative p-3 hover:bg-cyber-green/5 transition-colors group"
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "relative h-2.5 w-2.5 rounded-full mt-1.5 flex-shrink-0",
                          notification.unread
                            ? "bg-cyber-green animate-pulse"
                            : "bg-muted",
                        )}
                      >
                        {notification.unread && (
                          <span className="absolute inset-0 rounded-full bg-cyber-green/30 animate-pulse" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p
                            className={cn(
                              "text-sm font-semibold font-mono",
                              notification.unread
                                ? "font-bold text-foreground"
                                : "text-muted-foreground",
                            )}
                          >
                            {t(`alerts.types.${notification.type}`)}
                          </p>
                          <span
                            className={cn(
                              "cyber-badge text-xs",
                              notification.severity === "critical" &&
                                "cyber-badge-critical",
                              notification.severity === "danger" &&
                                "cyber-badge-danger",
                              notification.severity === "warning" &&
                                "cyber-badge-warning",
                              notification.severity === "info" &&
                                "cyber-badge-cyan",
                            )}
                          >
                            {t(`common.${notification.severity}`)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate group-hover:text-cyber-cyan/80 transition-colors">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground/60">
                          {notification.time}
                        </p>
                      </div>
                    </div>
                  </DropdownMenuItem>
                ))}
                {notifications.length === 0 && (
                  <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                    {t("common.no_notifications")}
                  </div>
                )}
              </div>
              <DropdownMenuSeparator className="border-border/30" />
              <DropdownMenuItem className="px-4 py-3 text-center text-cyber-cyan hover:bg-cyber-cyan/5 font-medium">
                {t("common.view_all_notifications")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-9 w-9 rounded-full overflow-hidden"
                aria-label="User menu"
              >
                <Avatar className="h-9 w-9 border border-border/30">
                  <AvatarImage src="" alt="User" />
                  <AvatarFallback className="text-cyber-green font-display font-bold">
                    U
                  </AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 bg-gradient-to-br from-cyber-green/10 to-cyber-cyan/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="cyber-card w-48">
              <DropdownMenuItem className="text-cyber-green hover:bg-cyber-green/10 flex items-center gap-2">
                <Shield className="h-4 w-4" />
                {t("common.profile")}
              </DropdownMenuItem>
              <DropdownMenuItem className="text-cyber-cyan hover:bg-cyber-cyan/10 flex items-center gap-2">
                <Settings className="h-4 w-4" />
                {t("common.settings")}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="border-border/30" />
              <DropdownMenuItem className="text-cyber-red hover:bg-cyber-red/10 flex items-center gap-2">
                <Zap className="h-4 w-4" />
                {t("common.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

function markAsRead(id: string) {
  // In a real app, this would update the notification state
  console.log("Mark as read:", id);
}
