import {
  BarChart3,
  Building2,
  CalendarDays,
  CreditCard,
  Globe,
  LayoutDashboard,
  Megaphone,
  PhoneCall,
  Settings,
  Star,
  UserCog,
  Users,
  Inbox,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  roles?: UserRole[];
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/leads", label: "Leads", icon: Inbox, badge: "6" },
      { href: "/calls", label: "Calls", icon: PhoneCall },
      { href: "/appointments", label: "Appointments", icon: CalendarDays },
    ],
  },
  {
    title: "Marketing",
    items: [
      { href: "/campaigns", label: "Campaigns", icon: Megaphone },
      { href: "/websites", label: "Websites", icon: Globe },
      { href: "/reviews", label: "Reviews", icon: Star },
      { href: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/team", label: "Team", icon: Users },
      { href: "/billing", label: "Billing", icon: CreditCard },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    title: "Trade Fuel",
    items: [
      { href: "/clients", label: "Clients", icon: Building2, roles: ["ADMIN", "STAFF"] },
      { href: "/users", label: "Users", icon: UserCog, roles: ["ADMIN", "STAFF"] },
    ],
  },
];

export const visibleNav = (role: UserRole | undefined) =>
  NAV.map((s) => ({ ...s, items: s.items.filter((i) => !i.roles || (role && i.roles.includes(role))) })).filter(
    (s) => s.items.length > 0,
  );
