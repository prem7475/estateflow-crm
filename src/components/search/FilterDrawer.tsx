"use client";

import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SlidersHorizontal } from "lucide-react";

export function FilterDrawer({
  title = "Filters",
}: {
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger>
        <Button variant="outline" size="sm">
          <SlidersHorizontal className="h-4 w-4" /> {title}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-4">
          <div className="text-sm text-muted-foreground">Premium filter UI placeholder (chips + ranges + multi-select).</div>
          <div className="flex flex-wrap gap-2">
            {["New", "Contacted", "Hot", "Today", "Assigned to me"].map((c) => (
              <Badge key={c} variant="secondary" className="rounded-full px-3 py-1">
                {c}
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Button className="flex-1">Apply</Button>
            <Button variant="outline" className="flex-1">
              Reset
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

