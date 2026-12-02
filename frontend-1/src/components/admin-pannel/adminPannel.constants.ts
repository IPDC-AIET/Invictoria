import {
  Activity,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Megaphone,
  ReceiptText,
  ShieldCheck,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import type { IconComponent } from "@/components/dashboard/types";

export interface AdminPanelNavItem {
  label: string;
  icon: IconComponent;
  /** Route segment relative to basePath (empty string = index). */
  segment: string;
}

export const ADMIN_PANEL_LABEL = "SUPER ADMIN";
export const ADMIN_PANEL_EYEBROW = "Admin panel · Operations";

export const ADMIN_NAV_DEFINITIONS: AdminPanelNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, segment: "" },
  { label: "Users & Roles", icon: ShieldCheck, segment: "users" },
  { label: "Volunteers", icon: UserCheck, segment: "volunteers" },
  { label: "Teams", icon: UsersRound, segment: "teams" },
  { label: "Participants", icon: Users, segment: "participants" },
  { label: "Events & Rounds", icon: CalendarDays, segment: "events" },
  { label: "Scores", icon: ClipboardList, segment: "scores" },
  { label: "Payments", icon: ReceiptText, segment: "payments" },
  { label: "Announcements", icon: Megaphone, segment: "announcements" },
  { label: "Activity Logs", icon: Activity, segment: "activity" },
];

export function buildAdminHref(basePath: string, segment: string): string {
  const cleanBase = basePath.replace(/\/$/, "");
  return segment ? `${cleanBase}/${segment}` : cleanBase;
}

export function resolveAdminSectionLabel(pathname: string): string {
  if (pathname.includes("/users")) return "User & Role Management";
  if (pathname.includes("/volunteers") || pathname.includes("/roles")) {
    return "Volunteer & Team Assignments";
  }
  if (pathname.includes("/teams/")) return "Team Details";
  if (pathname.includes("/teams")) return "Team Management";
  if (pathname.includes("/participants")) return "Participant Management";
  if (pathname.includes("/events")) return "Event & Round Management";
  if (pathname.includes("/scores")) return "Score Management";
  if (pathname.includes("/payments")) return "Payment Approval";
  if (pathname.includes("/announcements")) return "Announcements";
  if (pathname.includes("/activity")) return "Activity & Audit Logs";
  return "Overview";
}

export const ADMIN_PANEL_OVERVIEW = {
  eyebrow: "Admin control center",
  title: "Operations Overview",
  subtitle:
    "Live platform state across registered users, volunteers, teams, participants, events, scores, and audit trails.",
} as const;
