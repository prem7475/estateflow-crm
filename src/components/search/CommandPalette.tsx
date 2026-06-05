"use client";

import { useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Command as Cmdk } from "cmdk";
import { Building2, CalendarCheck2, Command, LayoutDashboard, ListChecks, MessagesSquare, Plus, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useUiStore } from "@/lib/stores/ui-store";

type Item = {
  key: string;
  label: string;
  description?: string;
  href?: string;
  icon?: React.ReactNode;
  keywords?: string[];
};

const mockLeads: Item[] = [
  { key: "lead-rahul", label: "Rahul Sharma", description: "Hot • Gurgaon • +91 99999 99999", href: "/leads" },
  { key: "lead-priya", label: "Priya Kapoor", description: "Warm • Noida • +91 88888 88888", href: "/leads" },
  { key: "lead-amit", label: "Amit Verma", description: "Cold • South Delhi • +91 77777 77777", href: "/leads" },
];

const mockProperties: Item[] = [
  { key: "prop-1", label: "Property 12 • 3BHK", description: "Gurgaon • ₹1.2Cr", href: "/properties" },
  { key: "prop-2", label: "Property 7 • Villa", description: "Sohna • ₹2.4Cr", href: "/properties" },
];

export function CommandPalette() {
  const router = useRouter();
  const open = useUiStore((s) => s.commandOpen);
  const setOpen = useUiStore((s) => s.setCommandOpen);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useHotkeys(
    [
      { key: "k", meta: true },
      { key: "k", ctrl: true },
    ],
    () => setOpen(true),
    true,
  );
  useHotkeys([{ key: "Escape" }], () => setOpen(false), open);

  const quickNav = useMemo<Item[]>(
    () => [
      { key: "nav-dashboard", label: "Go to Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
      { key: "nav-leads", label: "Go to Leads", href: "/leads", icon: <ListChecks className="h-4 w-4" /> },
      { key: "nav-properties", label: "Go to Properties", href: "/properties", icon: <Building2 className="h-4 w-4" /> },
      { key: "nav-followups", label: "Go to Follow-ups", href: "/followups", icon: <CalendarCheck2 className="h-4 w-4" /> },
      { key: "nav-communications", label: "Go to Communications", href: "/communications", icon: <MessagesSquare className="h-4 w-4" /> },
    ],
    [],
  );

  const quickCreate = useMemo<Item[]>(
    () => [
      { key: "create-lead", label: "Create lead", href: "/leads/new", icon: <Plus className="h-4 w-4" /> },
      { key: "create-property", label: "Create property", href: "/properties/new", icon: <Plus className="h-4 w-4" /> },
      { key: "create-followup", label: "Create follow-up", href: "/followups", icon: <CalendarCheck2 className="h-4 w-4" /> },
      { key: "create-sequence", label: "Open sequence builder", href: "/communications", icon: <Workflow className="h-4 w-4" /> },
    ],
    [],
  );

  function onSelect(item: Item) {
    if (item.href) router.push(item.href);
    setOpen(false);
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-[60]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="absolute inset-0 bg-black/10 backdrop-blur-sm dark:bg-black/30" />

          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative mx-auto mt-20 w-[min(720px,calc(100%-1.5rem))]"
          >
            <div className="rounded-3xl border bg-popover/85 p-2 backdrop-blur ef-elevation-2">
              <Cmdk className="w-full">
                <div className="flex items-center gap-2 rounded-2xl border bg-background px-3 py-2">
                  <Command className="h-4 w-4 text-muted-foreground" />
                  <Cmdk.Input
                    ref={inputRef}
                    autoFocus
                    placeholder="Search leads, properties, actions…"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                  <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground/70">
                    <kbd className="rounded-md border bg-muted px-2 py-1">esc</kbd>
                  </div>
                </div>

                <Cmdk.List className="max-h-[60vh] overflow-auto p-1">
                  <Group heading="Quick create">
                    {quickCreate.map((item) => (
                      <ItemRow key={item.key} item={item} onSelect={() => onSelect(item)} />
                    ))}
                  </Group>

                  <Group heading="Navigate">
                    {quickNav.map((item) => (
                      <ItemRow key={item.key} item={item} onSelect={() => onSelect(item)} />
                    ))}
                  </Group>

                  <Group heading="Leads">
                    {mockLeads.map((item) => (
                      <ItemRow key={item.key} item={item} onSelect={() => onSelect(item)} />
                    ))}
                  </Group>

                  <Group heading="Properties">
                    {mockProperties.map((item) => (
                      <ItemRow key={item.key} item={item} onSelect={() => onSelect(item)} />
                    ))}
                  </Group>

                  <Cmdk.Empty className="p-6 text-sm text-muted-foreground">No results.</Cmdk.Empty>
                </Cmdk.List>
              </Cmdk>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Cmdk.Group heading={heading} className="px-1 py-2">
      <div className="px-2 pb-2 text-[11px] font-medium tracking-wide text-muted-foreground">{heading}</div>
      {children}
    </Cmdk.Group>
  );
}

function ItemRow({ item, onSelect }: { item: Item; onSelect: () => void }) {
  return (
    <Cmdk.Item
      value={[item.label, item.description, ...(item.keywords ?? [])].filter(Boolean).join(" ")}
      onSelect={onSelect}
      className={cn(
        "flex cursor-default select-none items-start gap-3 rounded-2xl px-3 py-2 text-sm outline-none",
        "data-[selected=true]:bg-muted data-[selected=true]:text-foreground",
      )}
    >
      {item.icon ? (
        <div className="mt-0.5 rounded-xl border bg-muted/40 p-2 text-muted-foreground">{item.icon}</div>
      ) : (
        <div className="mt-0.5 h-9 w-9 rounded-xl border bg-muted/40" />
      )}
      <div className="min-w-0 flex-1">
        <div className="font-medium">{item.label}</div>
        {item.description ? <div className="mt-0.5 text-xs text-muted-foreground">{item.description}</div> : null}
      </div>
    </Cmdk.Item>
  );
}
