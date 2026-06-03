"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LeadBulkActionBar({
  visible,
  count,
  onMarkContacted,
  onClear,
}: {
  visible: boolean;
  count: number;
  onMarkContacted: () => void;
  onClear: () => void;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-x-0 bottom-0 z-[60]"
        >
          <div className="mx-auto w-full max-w-6xl px-4 pb-4 md:px-6">
            <div className="rounded-3xl border bg-popover/90 p-3 shadow-[0_20px_50px_rgba(15,23,42,0.16)] backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{count} selected</div>
                  <div className="text-xs text-muted-foreground">Keep momentum with one-tap bulk actions.</div>
                </div>

                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" className="rounded-2xl" onClick={onMarkContacted}>
                    <CheckCheck className="h-4 w-4" />
                    Mark contacted
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-2xl" onClick={onClear}>
                    <Trash2 className="h-4 w-4" />
                    Clear
                  </Button>
                  <Button size="sm" className="hidden rounded-2xl sm:inline-flex">
                    <Sparkles className="h-4 w-4" />
                    More
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
