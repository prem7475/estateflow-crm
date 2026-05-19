"use client";

import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

export function DateRangePicker({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("space-y-2", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-full items-center gap-2 rounded-2xl border bg-card px-3 text-sm ef-elevation-1"
      >
        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">Pick date range (placeholder)</span>
      </button>
      {open ? (
        <div className="rounded-2xl border bg-popover p-2">
          <Calendar mode="single" />
        </div>
      ) : null}
    </div>
  );
}

