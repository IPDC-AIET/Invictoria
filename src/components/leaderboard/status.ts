import type { StatusTone } from "@/components/dashboard/types";

const SUCCESS_STATUSES = new Set([
  "approved",
  "verified",
  "paid",
  "confirmed",
  "active",
  "qualified",
  "accepted",
]);

const WARNING_STATUSES = new Set([
  "pending",
  "submitted",
  "awaiting",
  "review",
  "provisional",
  "conditionally_qualified",
]);

const DANGER_STATUSES = new Set([
  "rejected",
  "failed",
  "disqualified",
  "cancelled",
  "canceled",
]);

export function statusToTone(status: string): StatusTone {
  const normalized = status.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (SUCCESS_STATUSES.has(normalized)) return "success";
  if (WARNING_STATUSES.has(normalized)) return "warning";
  if (DANGER_STATUSES.has(normalized)) return "danger";
  return "neutral";
}

export function formatStatusLabel(status: string): string {
  const trimmed = status.trim().replace(/[_-]+/g, " ");
  if (trimmed === "") return "Unknown";
  return trimmed
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}