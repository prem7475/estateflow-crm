"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  hint,
  icon,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
      <Card className={cn("rounded-2xl ef-elevation-1 hover:ef-elevation-2 transition-shadow", className)}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground">{label}</div>
              <div className="mt-1 text-2xl font-semibold tracking-tight">{value}</div>
              {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
            </div>
            {icon ? <div className="text-muted-foreground">{icon}</div> : null}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

