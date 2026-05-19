"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function MultiSelect({
  label,
  values,
  placeholder = "Select…",
  className,
}: {
  label: string;
  values: string[];
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("space-y-2", className)}>
      <div className="text-sm font-medium">{label}</div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-full items-center justify-between rounded-2xl border bg-card px-3 text-sm ef-elevation-1"
      >
        <span className="truncate text-muted-foreground">{values.length ? values.join(", ") : placeholder}</span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>
      {open ? (
        <div className="rounded-2xl border bg-popover p-3 text-sm text-muted-foreground">
          Multi-select UI placeholder.
        </div>
      ) : null}
    </div>
  );
}

