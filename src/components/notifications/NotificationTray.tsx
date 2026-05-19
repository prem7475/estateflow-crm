"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "@/lib/stores/ui-store";
import { useNotificationStore } from "@/lib/stores/notification-store";
import { Button } from "@/components/ui/button";
import { NotificationCard } from "@/components/crm/NotificationCard";
import { cn } from "@/lib/utils";
import { useHotkeys } from "@/hooks/useHotkeys";

export function NotificationTray() {
  const open = useUiStore((s) => s.notificationsOpen);
  const setOpen = useUiStore((s) => s.setNotificationsOpen);
  const items = useNotificationStore((s) => s.items);
  const markAllRead = useNotificationStore((s) => s.markAllRead);

  useHotkeys([{ key: "Escape" }], () => setOpen(false), open);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="tray-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-[70]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="absolute inset-0 bg-black/10 backdrop-blur-sm dark:bg-black/30" />

          {/* Desktop: top-right dropdown; Mobile: bottom sheet */}
          <div className="absolute inset-x-0 top-16 md:inset-auto md:right-6 md:top-16">
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className={cn(
                "mx-auto w-[min(520px,calc(100%-1.5rem))]",
                "md:mx-0 md:w-[420px]",
              )}
            >
              <div className="rounded-3xl border bg-popover/85 p-3 backdrop-blur ef-elevation-2">
                <div className="flex items-center justify-between gap-3 px-1 pb-2">
                  <div className="text-sm font-semibold">Notifications</div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={markAllRead}>
                      Mark all read
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setOpen(false)}>
                      Close
                    </Button>
                  </div>
                </div>

                <div className="max-h-[65vh] space-y-2 overflow-auto p-1">
                  {items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
                      You’re all caught up.
                    </div>
                  ) : (
                    items.map((n) => (
                      <NotificationCard
                        key={n.id}
                        n={n}
                        onOpen={() => {
                          setOpen(false);
                        }}
                      />
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

