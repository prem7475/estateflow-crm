"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types/notifications";

export function NotificationCard({
  n,
  onOpen,
}: {
  n: AppNotification;
  onOpen: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      className={cn(
        "rounded-2xl border bg-card p-3 ef-elevation-1 hover:ef-elevation-2 transition-shadow",
        !n.read && "border-primary/30",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium">{n.title}</div>
          {n.body ? <div className="mt-1 text-sm text-muted-foreground line-clamp-2">{n.body}</div> : null}
          <div className="mt-2 text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</div>
        </div>
        <Badge variant={n.read ? "secondary" : "default"} className="rounded-full text-[10px]">
          {n.read ? "read" : "new"}
        </Badge>
      </div>
      {n.href ? (
        <div className="mt-3">
          <Link href={n.href} onClick={onOpen} className="text-sm font-medium text-primary hover:underline">
            Open
          </Link>
        </div>
      ) : null}
    </motion.div>
  );
}

