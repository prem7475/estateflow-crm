import { formatDistanceToNowStrict, format } from "date-fns";

export function formatINR(value: number) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
  } catch {
    return `₹${Math.round(value).toLocaleString("en-IN")}`;
  }
}

export function formatBudgetRange(min: number | null, max: number | null) {
  if (min == null && max == null) return null;
  if (min != null && max != null) return `${formatINR(min)} – ${formatINR(max)}`;
  if (min != null) return `From ${formatINR(min)}`;
  return `Up to ${formatINR(max as number)}`;
}

export function formatRelative(ts?: string | null) {
  if (!ts) return null;
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  return formatDistanceToNowStrict(d, { addSuffix: true });
}

export function formatDayTime(ts?: string | null) {
  if (!ts) return null;
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  return format(d, "eee, d MMM • h:mm a");
}

