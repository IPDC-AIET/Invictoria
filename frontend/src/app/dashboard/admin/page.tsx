import type { Metadata } from "next";
import AdminDashboardClient from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Dashboard | Invictoria",
  description: "Review payment proofs, approve teams and manage event announcements.",
};

export default function AdminDashboardPage() {
  return <AdminDashboardClient />;
}
