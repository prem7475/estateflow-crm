import {
  BarChart3,
  Building2,
  CalendarCheck2,
  LayoutDashboard,
  ListChecks,
  Menu,
  MessagesSquare,
  PhoneCall,
  Users,
  Settings,
  Megaphone,
} from "lucide-react";
import type { ComponentType } from "react";

export type NavItem = { href: string; label: string; icon: ComponentType<{ className?: string }> };

export const primaryNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: ListChecks },
  { href: "/calls", label: "Calls", icon: PhoneCall },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/followups", label: "Follow-ups", icon: CalendarCheck2 },
  { href: "/more", label: "More", icon: Menu },
];

export const moreNav: NavItem[] = [
  { href: "/communications", label: "Communications", icon: MessagesSquare },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck2 },
  { href: "/social", label: "Social Media", icon: Megaphone },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/reports", label: "Reports", icon: BarChart3 },
];
