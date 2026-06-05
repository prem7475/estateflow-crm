"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { Bell, Command, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUiStore } from "@/lib/stores/ui-store";
import { useNotificationStore } from "@/lib/stores/notification-store";

function titleFromPath(pathname: string) {
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  if (pathname.startsWith("/leads")) return "Leads";
  if (pathname.startsWith("/communications")) return "Communication Hub";
  if (pathname.startsWith("/properties")) return "Properties";
  if (pathname.startsWith("/followups")) return "Follow-ups";
  if (pathname.startsWith("/notifications")) return "Notifications";
  if (pathname.startsWith("/attendance")) return "Attendance";
  if (pathname.startsWith("/social")) return "Social Media";
  if (pathname.startsWith("/team")) return "Team";
  if (pathname.startsWith("/reports")) return "Reports";
  if (pathname.startsWith("/settings")) return "Settings";
  return "EstateFlow";
}

export function TopHeader({ userLabel, roleLabel }: { userLabel: string; roleLabel: string }) {
  const pathname = usePathname();
  const title = useMemo(() => titleFromPath(pathname), [pathname]);
  const { setTheme, theme } = useTheme();
  const openCommand = useUiStore((s) => s.setCommandOpen);
  const openNotifications = useUiStore((s) => s.setNotificationsOpen);
  const unread = useNotificationStore((s) => s.unread);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/55">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight md:hidden">{title}</div>
          <div className="hidden md:block">
            <div className="text-sm font-semibold tracking-tight">{title}</div>
            <div className="text-xs text-muted-foreground">{roleLabel}</div>
          </div>
        </div>

        <div className="hidden md:flex md:flex-1 md:justify-center">
          <button
            type="button"
            onClick={() => openCommand(true)}
            className={cn(
              "group relative flex w-full max-w-xl items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-left text-sm",
              "ef-elevation-1 hover:ef-elevation-2 transition-shadow",
            )}
          >
            <Command className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Search leads, properties, actions…</span>
            <span className="ml-auto text-xs text-muted-foreground/70">
              <kbd className="rounded-md border bg-muted px-2 py-1">⌘</kbd> <kbd className="rounded-md border bg-muted px-2 py-1">K</kbd>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button size="icon-sm" variant="ghost" className="md:hidden" onClick={() => openCommand(true)} aria-label="Search">
            <Command className="h-4 w-4" />
          </Button>

          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => openNotifications(true)}
            aria-label="Notifications"
            className="relative"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 h-4 min-w-4 rounded-full bg-primary px-1 text-[10px] font-medium leading-4 text-primary-foreground">
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </Button>

          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          <div className="hidden sm:flex items-center gap-2 rounded-2xl border bg-card px-2 py-1 ef-elevation-1">
            <Avatar className="h-8 w-8">
              <AvatarFallback>{userLabel.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 pr-1">
              <div className="max-w-[140px] truncate text-sm font-medium">{userLabel}</div>
              <div className="text-xs text-muted-foreground">{roleLabel}</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
