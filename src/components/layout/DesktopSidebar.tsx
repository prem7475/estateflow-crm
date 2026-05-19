"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { sidebarNavMore, sidebarNavPrimary } from "@/lib/design-system/navigation";
import { useUiStore } from "@/lib/stores/ui-store";
import { Button } from "@/components/ui/button";
import { PanelLeft } from "lucide-react";

export function DesktopSidebar() {
  const pathname = usePathname();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);

  const width = collapsed ? "w-[72px]" : "w-[272px]";

  return (
    <aside className={cn("hidden md:flex md:flex-col md:border-r md:sticky md:top-0 md:h-dvh", width)}>
      <div className="flex items-center justify-between px-3 py-3">
        <AnimatePresence initial={false}>
          {!collapsed ? (
            <motion.div
              key="brand"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              className="font-semibold tracking-tight"
            >
              EstateFlow
            </motion.div>
          ) : (
            <div className="font-semibold">EF</div>
          )}
        </AnimatePresence>
        <Button size="icon-sm" variant="ghost" onClick={toggle} aria-label="Toggle sidebar">
          <PanelLeft className="h-4 w-4" />
        </Button>
      </div>

      <nav className="flex-1 overflow-auto px-2 pb-4">
        <div className="space-y-1">
          {sidebarNavPrimary.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "group flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
                title={item.label}
              >
                <Icon className="h-4 w-4" />
                {!collapsed ? (
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                ) : null}
                {!collapsed && item.shortcut ? (
                  <span className="text-[10px] text-muted-foreground/70 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.shortcut}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>

        <div className="my-4 h-px bg-border/70" />

        <div className="space-y-1">
          {sidebarNavMore.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
                title={item.label}
              >
                <Icon className="h-4 w-4" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="px-3 pb-4 text-xs text-muted-foreground/70">
        {!collapsed ? "Premium mobile-first CRM shell" : "v0"}
      </div>
    </aside>
  );
}

