"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AssignableAgent } from "@/lib/leads/models";

export function LeadReassignSheet({
  open,
  onOpenChange,
  agents,
  currentAgentId,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agents: AssignableAgent[];
  currentAgentId: string | null;
  onPick: (agentId: string) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
        <div className="border-b px-5 py-4">
          <SheetHeader>
            <SheetTitle>Reassign lead</SheetTitle>
          </SheetHeader>
        </div>

        <div className="max-h-[72dvh] overflow-y-auto px-5 py-4">
          <div className="space-y-3">
            {agents.map((agent) => {
              const active = agent.id === currentAgentId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => onPick(agent.id)}
                  className={cn(
                    "w-full rounded-3xl border p-4 text-left transition-colors",
                    active ? "border-primary bg-primary/5" : "bg-muted/15 hover:bg-muted/25",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold">{agent.full_name ?? agent.id}</div>
                      <div className="mt-1 text-sm text-muted-foreground">{agent.phone ?? "No phone"}</div>
                    </div>
                    <Badge variant={active ? "default" : "secondary"} className="rounded-full px-2.5 py-1 text-[11px]">
                      {active ? "Current" : "Assign"}
                    </Badge>
                  </div>
                </button>
              );
            })}
            {agents.length === 0 ? (
              <div className="rounded-3xl border border-dashed p-6 text-sm text-muted-foreground">
                No active agents found in this team.
              </div>
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
