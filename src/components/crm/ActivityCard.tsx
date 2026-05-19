"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ActivityCard({
  type,
  title,
  description,
  time,
  className,
}: {
  type: string;
  title: string;
  description?: string;
  time: string;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      className={cn("rounded-2xl border bg-card p-3 ef-elevation-1 hover:ef-elevation-2 transition-shadow", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="rounded-full text-[10px]">
              {type}
            </Badge>
            <div className="text-sm font-medium truncate">{title}</div>
          </div>
          {description ? <div className="mt-1 text-sm text-muted-foreground line-clamp-2">{description}</div> : null}
        </div>
        <div className="text-xs text-muted-foreground">{time}</div>
      </div>
    </motion.div>
  );
}

