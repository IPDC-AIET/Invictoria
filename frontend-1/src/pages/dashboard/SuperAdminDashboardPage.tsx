import { Navigate } from "react-router-dom";
import { getAuthSession, getDashboardPathForRole } from "@/utils/auth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import {
  SUPER_ADMIN_ACTIVITY,
  SUPER_ADMIN_PROGRESS,
  SUPER_ADMIN_STATS,
  SUPER_ADMIN_TEAMS,
  SUPER_ADMIN_USERS,
} from "@/components/dashboard/mockData";
import {
  ActivityFeed,
  DataTable,
  Panel,
  ProgressList,
  StatCard,
} from "@/components/dashboard/ui";

export default function SuperAdminDashboardPage() {
  const session = getAuthSession();
  const role = (session?.user?.role ?? "").toUpperCase();
  if (session?.user && role !== "SUPER_ADMIN" && role !== "ADMIN") {
    return <Navigate to={getDashboardPathForRole(role)} replace />;
  }

  return (
    <DashboardShell role="super-admin">
      <div
        id="overview"
        className="grid scroll-mt-28 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {SUPER_ADMIN_STATS.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="users"
          title="Recent users"
          subtitle="Latest accounts created across the platform"
          action="1,284 total"
        >
          <DataTable
            columns={["User", "USN / Department", "Role", "Joined"]}
            rows={SUPER_ADMIN_USERS}
          />
        </Panel>

        <Panel
          id="revenue"
          title="Platform pulse"
          subtitle="Progress towards this fest's targets"
          action="Live"
        >
          <ProgressList items={SUPER_ADMIN_PROGRESS} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="teams"
          title="Team registrations"
          subtitle="Newest teams and their payment state"
          action="318 teams"
        >
          <DataTable
            columns={["Team", "Event", "Slots", "Fee"]}
            rows={SUPER_ADMIN_TEAMS}
          />
        </Panel>

        <Panel
          id="activity"
          title="Recent activity"
          subtitle="What happened across the platform today"
        >
          <ActivityFeed items={SUPER_ADMIN_ACTIVITY} />
        </Panel>
      </div>
    </DashboardShell>
  );
}
