import type { Metadata } from "next";
import VolunteerDashboardClient from "./VolunteerDashboardClient";

export const metadata: Metadata = {
  title: "Volunteer Dashboard | Invictoria",
  description:
    "Assigned teams, score entry queue and event schedule for volunteers.",
};

export default function VolunteerDashboardPage() {
  return <VolunteerDashboardClient />;
}
