import type { Metadata } from "next";
import SuperAdminDashboardClient from "./SuperAdminDashboardClient";

export const metadata: Metadata = {
  title: "Super Admin Dashboard | Invictoria",
  description:
    "Platform-wide overview of users, teams, revenue and activity for the Invictoria super admin.",
};

export default function SuperAdminDashboardPage() {
  return <SuperAdminDashboardClient />;
}
