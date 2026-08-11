// Grouped admin nav data for the Client Acquisition OS repositioning.
// Consumed by admin-sidebar.tsx. Replaces the old flat NAV_ITEMS array — see
// docs/architecture.md for why nav is grouped by acquisition-loop stage
// (Acquisition -> Conversations -> Bookings -> Automation -> Intelligence ->
// Growth) rather than by feature area.
import type { LucideIcon } from "lucide-react";
import {
  Award,
  Bot,
  BookOpen,
  Brain,
  Calendar,
  CalendarClock,
  Database,
  DollarSign,
  FileText,
  KanbanSquare,
  LayoutDashboard,
  LineChart,
  Megaphone,
  MessageSquare,
  MessageSquareText,
  Phone,
  PhoneCall,
  Plug,
  Radio,
  RefreshCcw,
  Repeat,
  Route,
  Settings,
  Sparkles,
  Star,
  Target,
  TrendingDown,
  Users,
  Workflow,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    id: "command-center",
    label: "",
    items: [{ href: "/admin", label: "Command Center", icon: LayoutDashboard }],
  },
  {
    id: "acquisition",
    label: "Acquisition",
    items: [
      { href: "/admin/leads", label: "Leads", icon: Users },
      { href: "/admin/pipeline", label: "Pipeline", icon: KanbanSquare },
      { href: "/admin/opportunities", label: "Opportunities", icon: Target },
      { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone },
      { href: "/admin/landing-pages", label: "Landing Pages", icon: FileText },
    ],
  },
  {
    id: "conversations",
    label: "Conversations",
    items: [
      { href: "/admin/live-calls", label: "AI Voice", icon: Radio },
      { href: "/admin/web-conversations", label: "Web Concierge", icon: MessageSquareText },
      { href: "/admin/sms", label: "SMS", icon: MessageSquare },
      { href: "/admin/calls", label: "Calls", icon: PhoneCall },
    ],
  },
  {
    id: "bookings",
    label: "Bookings",
    items: [
      { href: "/admin/appointments", label: "Appointments", icon: CalendarClock },
      { href: "/admin/calendar", label: "Calendar", icon: Calendar },
    ],
  },
  {
    id: "automation",
    label: "Automation",
    items: [
      { href: "/admin/follow-ups", label: "Follow-Ups", icon: Repeat },
      { href: "/admin/reactivation", label: "Reactivation", icon: RefreshCcw },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/workflows", label: "Workflows", icon: Workflow },
    ],
  },
  {
    id: "intelligence",
    label: "Intelligence",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: LineChart },
      { href: "/admin/attribution", label: "Attribution", icon: Route },
      { href: "/admin/revenue", label: "Revenue", icon: DollarSign },
      { href: "/admin/call-intelligence", label: "Call Intelligence", icon: Brain },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    items: [
      // "Reputation" and "Reviews" are the same concept in this build (see
      // build-status.md) — one page, reachable from two nav sections.
      { href: "/admin/reviews", label: "Reputation", icon: Award },
      { href: "/admin/lost-leads", label: "Lost Leads", icon: TrendingDown },
      { href: "/admin/database-reactivation", label: "Database Reactivation", icon: Database },
      { href: "/admin/growth-ai", label: "Growth AI", icon: Sparkles },
    ],
  },
  {
    // Settings is a single read-only page (see build-status.md) — these are
    // anchors into it rather than separate routes, since there's no
    // per-section editable state yet to justify splitting them apart.
    id: "settings",
    label: "Settings",
    items: [
      { href: "/admin/settings#business", label: "Business", icon: Settings },
      { href: "/admin/settings#ai-agents", label: "AI Agents", icon: Bot },
      { href: "/admin/settings#integrations", label: "Integrations", icon: Plug },
      { href: "/admin/settings#phone-numbers", label: "Phone Numbers", icon: Phone },
      { href: "/admin/knowledge", label: "Knowledge", icon: BookOpen },
    ],
  },
];
