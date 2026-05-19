"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Sparkles, UserPlus, Building2, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const actions = [
  { href: "/leads/new", label: "New lead", icon: ListChecks },
  { href: "/properties/new", label: "New property", icon: Building2 },
  { href: "/followups", label: "New follow-up", icon: Sparkles },
  { href: "/settings/team", label: "Invite user", icon: UserPlus },
] as const;

export function FloatingActionButton() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-24 right-4 z-50 md:hidden">
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="mb-3 w-56 rounded-2xl border bg-card/90 p-2 backdrop-blur ef-elevation-2"
          >
            {actions.map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.href}
                  href={a.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-foreground/90 hover:bg-muted/60",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  )}
                >
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{a.label}</span>
                </Link>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Button
        size="icon-lg"
        className="rounded-2xl ef-elevation-2"
        onClick={() => setOpen((v) => !v)}
        aria-label="Quick actions"
      >
        <Plus className={cn("h-5 w-5 transition-transform", open && "rotate-45")} />
      </Button>
    </div>
  );
}

