"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LeadSource, LeadStatus, LeadTemperature } from "@/lib/leads/constants";

type FilterState = {
  status: LeadStatus[];
  temperature: LeadTemperature[];
  source: LeadSource[];
};

const statusOptions: Array<[LeadStatus, string]> = [
  ["new", "New"],
  ["call_pending", "Call pending"],
  ["contacted", "Contacted"],
  ["interested", "Interested"],
  ["site_visit_scheduled", "Site visit"],
  ["negotiation", "Negotiation"],
  ["won", "Won"],
  ["lost", "Lost"],
  ["not_responding", "Not responding"],
];

const temperatureOptions: Array<[LeadTemperature, string]> = [
  ["hot", "Hot"],
  ["warm", "Warm"],
  ["cold", "Cold"],
];

const sourceOptions: Array<[LeadSource, string]> = [
  ["36_acre", "36 Acre"],
  ["magicbricks", "MagicBricks"],
  ["housing", "Housing"],
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["website", "Website"],
  ["referral", "Referral"],
  ["manual", "Manual"],
  ["other", "Other"],
];

const quickViews: Array<{ label: string; description: string; preset: FilterState }> = [
  {
    label: "Hot queue",
    description: "High intent leads ready for action.",
    preset: { status: [], temperature: ["hot"], source: [] },
  },
  {
    label: "Overdue follow-ups",
    description: "Catch leads before they cool off.",
    preset: { status: ["contacted", "interested", "site_visit_scheduled"], temperature: [], source: [] },
  },
  {
    label: "Inbound only",
    description: "Focus on platform-sourced leads.",
    preset: { status: ["new"], temperature: [], source: ["36_acre", "magicbricks", "housing", "facebook", "instagram", "website"] },
  },
];

export function LeadFilterSheet({
  open,
  onOpenChange,
  filters,
  onChange,
  onReset,
  onApplyView,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: FilterState;
  onChange: (next: Partial<FilterState>) => void;
  onReset: () => void;
  onApplyView: (preset: FilterState) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
        <div className="border-b px-5 py-4">
          <SheetHeader>
            <SheetTitle>Filter leads</SheetTitle>
          </SheetHeader>
        </div>

        <div className="max-h-[78dvh] overflow-y-auto px-5 py-4">
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Saved views</div>
              <div className="grid gap-3">
                {quickViews.map((view) => (
                  <button
                    key={view.label}
                    type="button"
                    onClick={() => onApplyView(view.preset)}
                    className="rounded-3xl border bg-muted/20 p-4 text-left transition-colors hover:bg-muted/30"
                  >
                    <div className="text-sm font-semibold">{view.label}</div>
                    <div className="mt-1 text-sm text-muted-foreground">{view.description}</div>
                  </button>
                ))}
              </div>
            </div>

            <FilterGroup title="Status" options={statusOptions} value={filters.status} onChange={(next) => onChange({ status: next })} />
            <FilterGroup
              title="Temperature"
              options={temperatureOptions}
              value={filters.temperature}
              onChange={(next) => onChange({ temperature: next })}
            />
            <FilterGroup title="Source" options={sourceOptions} value={filters.source} onChange={(next) => onChange({ source: next })} />
          </div>
        </div>

        <div className="sticky bottom-0 border-t bg-background/95 px-5 py-4 backdrop-blur">
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 rounded-2xl" onClick={onReset}>
              Reset
            </Button>
            <Button className="flex-1 rounded-2xl" onClick={() => onOpenChange(false)}>
              Apply filters
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function FilterGroup<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: Array<[T, string]>;
  value: T[];
  onChange: (next: T[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold">{title}</div>
        <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
          {value.length} selected
        </Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map(([key, label]) => {
          const active = value.includes(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(active ? value.filter((item) => item !== key) : [...value, key])}
              className={cn(
                "rounded-full border px-3 py-2 text-sm transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/40",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
