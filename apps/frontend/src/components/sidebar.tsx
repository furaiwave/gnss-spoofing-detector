"use client";

import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Truck,
  AlertTriangle,
  Settings,
  MapPin,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/use-i18n";

const navigation = [
  { name: "navigation.dashboard", href: "/", icon: LayoutDashboard },
  { name: "navigation.vehicles", href: "/vehicles", icon: Truck },
  { name: "navigation.map", href: "/map", icon: MapPin },
  { name: "navigation.alerts", href: "/alerts", icon: AlertTriangle },
  { name: "navigation.settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const { t } = useI18n();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <>
      <Button
        className="lg:hidden fixed top-4 left-4 z-50"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        variant="ghost"
        size="icon"
        aria-label={t("common.toggle_menu")}
      >
        <Activity className="h-5 w-5 text-cyber-green" />
      </Button>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 bg-card border-r border-border/30 transition-all duration-300 cyber-grid",
          isCollapsed ? "w-16" : "w-64",
          isMobileOpen
            ? "w-64 translate-x-0"
            : "-translate-x-full lg:translate-x-0",
        )}
        aria-label={t("common.sidebar")}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-border/30 relative">
          <div className="absolute inset-0 bg-gradient-to-b from-cyber-green/5 to-transparent opacity-50" />
          {!isCollapsed && (
            <NavLink
              to="/"
              className="relative flex items-center gap-2 font-semibold text-lg text-cyber-green font-display z-10"
            >
              <div className="relative h-8 w-8 rounded-lg bg-gradient-to-br from-cyber-green to-cyber-green-glow flex items-center justify-center glow-green">
                <Activity className="h-5 w-5 text-background" />
                <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyber-green to-cyber-green-glow opacity-20 blur" />
              </div>
              <span className="text-glow-green whitespace-nowrap">
                {t("common.app_name")}
              </span>
            </NavLink>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="lg:hidden text-cyber-green hover:text-cyber-green-glow"
            aria-label={
              isCollapsed
                ? t("common.expand_sidebar")
                : t("common.collapse_sidebar")
            }
          >
            <Activity
              className={cn("h-5 w-5", isCollapsed ? "rotate-180" : "")}
            />
          </Button>
        </div>

        <nav
          className="flex-1 p-4 space-y-1 overflow-y-auto relative"
          aria-label={t("common.main_navigation")}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-cyber-green/5 via-transparent to-cyber-cyan/5 pointer-events-none" />
          {navigation.map((item) => {
            const isActive =
              location.pathname === item.href ||
              (item.href !== "/" && location.pathname.startsWith(item.href));
            return (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => setIsMobileOpen(false)}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-300 overflow-hidden",
                  isActive
                    ? "bg-gradient-to-r from-cyber-green/10 to-cyber-cyan/10 text-cyber-green border-l-2 border-cyber-green"
                    : "text-muted-foreground hover:bg-cyber-green/5 hover:text-cyber-green",
                  isCollapsed && "justify-center px-2",
                )}
                title={isCollapsed ? t(item.name) : undefined}
                aria-current={isActive ? "page" : undefined}
              >
                <span
                  className={cn(
                    "h-5 w-5 flex-shrink-0 transition-colors duration-300",
                    isActive ? "text-cyber-green" : "text-muted-foreground",
                  )}
                >
                  <item.icon aria-hidden="true" />
                </span>
                {!isCollapsed && (
                  <span className="whitespace-nowrap transition-opacity duration-200">
                    {t(item.name)}
                  </span>
                )}
                {isActive && !isCollapsed && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-cyber-green animate-blink" />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/30 relative">
          <div className="absolute inset-0 bg-gradient-to-t from-cyber-cyan/5 to-transparent" />
          <div
            className={cn(
              "relative flex items-center gap-3",
              isCollapsed && "justify-center",
            )}
          >
            <div className="relative flex items-center gap-2">
              <div className="relative flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-cyber-green animate-pulse relative">
                  <span
                    className="absolute inset-0 rounded-full bg-cyber-green opacity-30 animate-pulse"
                    style={{ animationDuration: "1.5s" }}
                  />
                </div>
                {!isCollapsed && (
                  <span className="text-xs font-mono text-cyber-green/80">
                    System Operational
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/80 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}
