import { Link, Navigate } from "react-router-dom";
import { ArrowUpRight, ReceiptText, UserCog } from "lucide-react";
import { getAuthSession, getDashboardPathForRole } from "@/utils/auth";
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

export default function AdminDashboardPage() {
  const session = getAuthSession();
  const role = (session?.user?.role ?? "").toUpperCase();
  if (session?.user && role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return <Navigate to={getDashboardPathForRole(role)} replace />;
  }

  return (
    <DashboardShell role="admin">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#161716]/10 bg-[#fefcf6] px-5 py-3.5">
        <div className="text-xs text-[#817f79]">
          <span className="font-semibold text-[#161716]">Admin Operations</span> · Manage volunteer roles, team assignments, and payment approvals.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/roles"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
          >
            <UserCog className="h-3.5 w-3.5" />
            Volunteer &amp; Role Management
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/admin/payments"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3.5 text-xs font-semibold text-[#161716] transition-colors hover:bg-[#eae9e5]"
          >
            <ReceiptText className="h-3.5 w-3.5 text-[#ff4500]" />
            Payment Approvals
          </Link>
        </div>
      </div>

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
