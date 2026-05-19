import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "Won" || status === "won"
      ? "default"
      : status === "Lost" || status === "lost"
        ? "secondary"
        : "secondary";
  return (
    <Badge variant={variant} className="rounded-full px-2.5 py-0.5 text-[11px]">
      {status}
    </Badge>
  );
}

