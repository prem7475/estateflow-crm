import { cn } from "@/lib/utils";

export function LoadingSkeleton({ className }: { className?: string }) {
  return <div className={cn("h-4 w-full animate-pulse rounded-xl bg-muted", className)} />;
}

