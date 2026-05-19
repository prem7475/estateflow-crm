"use client";

import { LazyMotion, domAnimation, m } from "framer-motion";
import dynamic from "next/dynamic";
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { TopHeader } from "@/components/layout/TopHeader";
import { FloatingActionButton } from "@/components/mobile/FloatingActionButton";

const CommandPalette = dynamic(() => import("@/components/search/CommandPalette").then((m) => m.CommandPalette), {
  ssr: false,
});
const NotificationTray = dynamic(
  () => import("@/components/notifications/NotificationTray").then((m) => m.NotificationTray),
  { ssr: false },
);

export function AppShell({
  children,
  userLabel,
  roleLabel,
}: {
  children: React.ReactNode;
  userLabel: string;
  roleLabel: string;
}) {
  return (
    <LazyMotion features={domAnimation}>
      <div className="min-h-dvh bg-background text-foreground">
        <div className="mx-auto flex w-full max-w-6xl">
          <DesktopSidebar />
          <div className="min-w-0 flex-1">
            <TopHeader userLabel={userLabel} roleLabel={roleLabel} />
            <m.main
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="pb-28 md:pb-10"
            >
              {children}
            </m.main>
          </div>
        </div>

        <FloatingActionButton />
        <MobileBottomNav />
        <CommandPalette />
        <NotificationTray />
      </div>
    </LazyMotion>
  );
}
