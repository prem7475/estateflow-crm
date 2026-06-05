import {
  BarChart3,
  Building2,
  CalendarCheck2,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  Megaphone,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import type { NavItem } from "@/types/navigation";

export const bottomNav: NavItem[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "leads", href: "/leads", label: "Leads", icon: ListChecks },
  { key: "properties", href: "/properties", label: "Properties", icon: Building2 },
  { key: "followups", href: "/followups", label: "Follow-ups", icon: CalendarCheck2 },
  { key: "more", href: "/more", label: "More", icon: ClipboardList },
];

export const sidebarNavPrimary: NavItem[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, shortcut: "G D" },
  { key: "leads", href: "/leads", label: "Leads", icon: ListChecks, shortcut: "G L" },
  { key: "properties", href: "/properties", label: "Properties", icon: Building2, shortcut: "G P" },
  { key: "followups", href: "/followups", label: "Follow-ups", icon: CalendarCheck2, shortcut: "G F" },
  { key: "notifications", href: "/notifications", label: "Notifications", icon: Shield, shortcut: "G N" },
];

export const sidebarNavMore: NavItem[] = [
  { key: "communications", href: "/communications", label: "Communications", icon: MessagesSquare },
  { key: "attendance", href: "/attendance", label: "Attendance", icon: CalendarCheck2 },
  { key: "social", href: "/social", label: "Social Media", icon: Megaphone },
  { key: "team", href: "/team", label: "Team", icon: Users },
  { key: "reports", href: "/reports", label: "Reports", icon: BarChart3 },
  { key: "integrations", href: "/settings/integrations", label: "Integrations", icon: Settings },
];
