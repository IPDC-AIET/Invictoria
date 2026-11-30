import type { Metadata } from "next";
import DashboardShell from "@/components/dashboard/DashboardShell";
import {
  ADMIN_ACTIVITY,
  ADMIN_ANNOUNCEMENTS,
  ADMIN_PAYMENTS,
  ADMIN_STATS,
  ADMIN_TEAMS,
} from "@/components/dashboard/mockData";
import {
  ActivityFeed,
  DataTable,
  NoteList,
  Panel,
  StatCard,
} from "@/components/dashboard/ui";

export const metadata: Metadata = {
  title: "Admin Dashboard | Invictoria",
  description:
    "Review payment proofs, approve teams and manage event announcements.",
};

export default function AdminDashboardPage() {
  return (
    <DashboardShell role="admin">
      <div
        id="overview"
        className="grid scroll-mt-28 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {ADMIN_STATS.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="payments"
          title="Payment reviews"
          subtitle="Proof uploads waiting for an admin decision"
          action="14 pending"
        >
          <DataTable
            columns={["Team", "Event", "Submitted", "Amount"]}
            rows={ADMIN_PAYMENTS}
          />
        </Panel>

        <Panel
          id="activity"
          title="Recent activity"
          subtitle="Your latest actions and platform events"
        >
          <ActivityFeed items={ADMIN_ACTIVITY} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="teams"
          title="Team approvals"
          subtitle="Registrations that need a final check"
          action="9 in queue"
        >
          <DataTable
            columns={["Team", "Leader", "Slots", "Submitted"]}
            rows={ADMIN_TEAMS}
          />
        </Panel>

        <Panel
          id="announcements"
          title="Announcements"
          subtitle="Recently published updates"
          action="Manage"
        >
          <NoteList items={ADMIN_ANNOUNCEMENTS} />
        </Panel>
      </div>
    </DashboardShell>
  );
}
