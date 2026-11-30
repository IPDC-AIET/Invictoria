import type { ComponentType } from "react";

export type DashboardRole = "user" | "super-admin" | "admin" | "volunteer";

export type Trend = "up" | "down" | "flat";

export type IconComponent = ComponentType<{ className?: string }>;

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface RoleOption {
  id: DashboardRole;
  label: string;
  badge: string;
  description: string;
  href: string;
  icon: IconComponent;
}

export interface NavItem {
  label: string;
  href: string;
  icon: IconComponent;
  soon?: boolean;
  badge?: number | string;
}

export interface StatCardData {
  label: string;
  value: string;
  hint: string;
  trend: Trend;
  icon: IconComponent;
}

export interface TableRow {
  id: string;
  cells: string[];
  status?: {
    label: string;
    tone: StatusTone;
  };
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: StatusTone;
}

export interface ProgressItem {
  label: string;
  value: string;
  detail: string;
  progress: number;
}

export interface NoteItem {
  id: string;
  title: string;
  meta: string;
  tag?: string;
}
