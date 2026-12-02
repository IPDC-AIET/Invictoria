import {
  LayoutDashboard,
  ReceiptText,
  Trophy,
  UserCog,
  Users,
} from "lucide-react";
import type { IconComponent } from "@/components/dashboard/types";

/**
 * Admin-only configuration for the dedicated Admin Panel shell.
 *
 * No fabricated data. Section entries list the intended Admin Panel structure;
 * only `implemented` sections are working links. Non-implemented sections are
 * rendered honestly (not clickable, no badge) and do NOT create pages.
 */

export interface AdminPanelNavItem {
  label: string;
  icon: IconComponent;
  /** Route for implemented sections. Omitted for not-yet-implemented sections. */
  href?: string;
  /** Whether the section has a real page in this phase. */
  implemented: boolean;
}

/** Subtle admin identifier, consistent with public website mono labels. */
export const ADMIN_PANEL_LABEL = "ADMIN";
export const ADMIN_PANEL_EYEBROW = "Admin panel · Operations";

/**
 * Intended Admin Panel sections (admin-only). Exactly these five; no extras.
 * Only Overview is implemented in this correction stage.
 */
export const ADMIN_PANEL_NAV_ITEMS: AdminPanelNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, href: "/admin", implemented: true },
  { label: "Payment Approval", icon: ReceiptText, href: "/admin/payments", implemented: true },
  { label: "Role Management", icon: UserCog, href: "/admin/roles", implemented: true },
  { label: "Members", icon: Users, implemented: false },
  { label: "Leaderboard", icon: Trophy, implemented: false },
];

export const ADMIN_PANEL_OVERVIEW = {
  eyebrow: "Admin panel",
  title: "Overview",
  subtitle: "Admin operations overview.",
} as const;
