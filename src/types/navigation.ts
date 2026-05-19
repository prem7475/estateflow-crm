import type { ComponentType } from "react";

export type NavItem = {
  key: string;
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  shortcut?: string;
};

export type NavSection = {
  key: string;
  label?: string;
  items: NavItem[];
};

