"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/lib/stores/ui-store";

export function SmartSearchBar({
  placeholder = "Search…",
  className,
}: {
  placeholder?: string;
  className?: string;
}) {
  const setOpen = useUiStore((s) => s.setCommandOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        "w-full rounded-2xl border bg-card px-3 py-2 text-left text-sm ef-elevation-1 hover:ef-elevation-2 transition-shadow",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">{placeholder}</span>
        <span className="ml-auto text-xs text-muted-foreground/70 hidden sm:block">⌘ K</span>
      </div>
    </button>
  );
}

