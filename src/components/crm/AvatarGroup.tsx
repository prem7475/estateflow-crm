import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function AvatarGroup({
  items,
  max = 4,
  className,
}: {
  items: { label: string }[];
  max?: number;
  className?: string;
}) {
  const shown = items.slice(0, max);
  const rest = Math.max(0, items.length - shown.length);
  return (
    <div className={cn("flex -space-x-2", className)}>
      {shown.map((i) => (
        <Avatar key={i.label} className="h-8 w-8 border bg-card">
          <AvatarFallback className="text-xs">{i.label.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
      ))}
      {rest > 0 ? (
        <Avatar className="h-8 w-8 border bg-card">
          <AvatarFallback className="text-xs">+{rest}</AvatarFallback>
        </Avatar>
      ) : null}
    </div>
  );
}

