"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  RefreshCw,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/dashboard/DashboardShell";
import {
  ActivityFeed,
  DataTable,
  Panel,
  ProgressList,
  StatCard,
} from "@/components/dashboard/ui";
import type {
  ActivityItem,
  ProgressItem,
  StatCardData,
  StatusTone,
  TableRow,
} from "@/components/dashboard/types";
import { api } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";

type User = {
  id: string;
  full_name: string;
  email: string;
  usn: string | null;
  department: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
};

type Team = {
  id: string;
  name: string;
  event_title: string | null;
  team_size: number;
  approval_status: string;
  payment_status: string;
};

type Payment = {
  id: string;
  status: string;
  amount_paise: number;
};

type DashboardSummary = {
  stats: {
    payments_to_review: number;
    payments_uploaded_today: number;
    teams_awaiting_approval: number;
    confirmed_revenue_paise: number;
    confirmed_revenue_display: string;
    published_events: number;
  };
};

type Paginated<T> = { count?: number; results?: T[] } | T[];

function asList<T>(payload: Paginated<T>): T[] {
  if (Array.isArray(payload)) return payload;
  return payload.results ?? [];
}

function total<T>(payload: Paginated<T>): number {
  if (Array.isArray(payload)) return payload.length;
  return payload.count ?? payload.results?.length ?? 0;
}

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function pct(part: number, whole: number) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

function statusTone(status: string): StatusTone {
  const s = status.toUpperCase();
  if (["APPROVED", "VERIFIED", "ACTIVE", "PUBLISHED"].includes(s)) return "success";
  if (["PENDING", "SUBMITTED", "DRAFT"].includes(s)) return "warning";
  if (["REJECTED", "FAILED", "INACTIVE"].includes(s)) return "danger";
  return "info";
}

export default function SuperAdminDashboardClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<StatCardData[]>([]);
  const [users, setUsers] = useState<TableRow[]>([]);
  const [teams, setTeams] = useState<TableRow[]>([]);
  const [progress, setProgress] = useState<ProgressItem[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [counts, setCounts] = useState({ users: 0, teams: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [
        summary,
        usersRes,
        teamsRes,
        paymentsRes,
        verifiedRes,
        approvedTeamsRes,
        activeUsersRes,
        activityRes,
      ] = await Promise.all([
        api.get<DashboardSummary>("/api/v1/admin/dashboard/summary"),
        api.get<Paginated<User>>("/api/v1/admin/users"),
        api.get<Paginated<Team>>("/api/v1/admin/teams"),
        api.get<Paginated<Payment>>("/api/v1/admin/payments"),
        api.get<Paginated<Payment>>("/api/v1/admin/payments?status=VERIFIED"),
        api.get<Paginated<Team>>("/api/v1/admin/teams?status=APPROVED"),
        api.get<Paginated<User>>("/api/v1/admin/users?is_active=true"),
        api.get<{ results: ActivityItem[] }>("/api/v1/admin/dashboard/activity?limit=8"),
      ]);

      const userList = asList(usersRes);
      const teamList = asList(teamsRes);
      const totalUsers = total(usersRes);
      const totalTeams = total(teamsRes);
      const totalPayments = total(paymentsRes);
      const verifiedPayments = total(verifiedRes);
      const approvedTeams = total(approvedTeamsRes);
      const activeUsers = total(activeUsersRes);

      setCounts({ users: totalUsers, teams: totalTeams });
      setStats([
        {
          label: "Total users",
          value: String(totalUsers),
          hint: `${activeUsers} active accounts`,
          trend: totalUsers > 0 ? "up" : "flat",
          icon: Users,
        },
        {
          label: "Teams",
          value: String(totalTeams),
          hint: `${summary.stats.teams_awaiting_approval} awaiting approval`,
          trend: totalTeams > 0 ? "up" : "flat",
          icon: UsersRound,
        },
        {
          label: "Confirmed revenue",
          value: summary.stats.confirmed_revenue_display,
          hint: "Verified payments",
          trend: "up",
          icon: Wallet,
        },
        {
          label: "Published events",
          value: String(summary.stats.published_events),
          hint: "Across the platform",
          trend: "flat",
          icon: CalendarDays,
        },
      ]);

      setUsers(
        userList.slice(0, 8).map((user) => ({
          id: user.id,
          cells: [
            user.full_name,
            `${user.usn || "—"} / ${user.department || "—"}`,
            user.role,
            fmtDate(user.created_at),
          ],
          status: {
            label: user.is_active ? "ACTIVE" : "INACTIVE",
            tone: user.is_active ? "success" : "danger",
          },
        })),
      );

      setTeams(
        teamList.slice(0, 8).map((team) => ({
          id: team.id,
          cells: [
            team.name,
            team.event_title || "—",
            `${team.team_size} / 2`,
            team.payment_status.replace(/_/g, " "),
          ],
          status: {
            label: team.approval_status,
            tone: statusTone(team.approval_status),
          },
        })),
      );

      setProgress([
        {
          label: "Payments verified",
          value: `${verifiedPayments} / ${totalPayments}`,
          detail: `${pct(verifiedPayments, totalPayments)}% of payment obligations cleared`,
          progress: pct(verifiedPayments, totalPayments),
        },
        {
          label: "Teams approved",
          value: `${approvedTeams} / ${totalTeams}`,
          detail: `${pct(approvedTeams, totalTeams)}% of registrations approved`,
          progress: pct(approvedTeams, totalTeams),
        },
        {
          label: "Active accounts",
          value: `${activeUsers} / ${totalUsers}`,
          detail: `${pct(activeUsers, totalUsers)}% of users active`,
          progress: pct(activeUsers, totalUsers),
        },
      ]);

      setActivity(
        (activityRes.results || []).map((item) => ({
          id: item.id,
          title: item.title,
          detail: item.detail || "—",
          time: item.time || "",
          tone: item.tone || "neutral",
        })),
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to load dashboard data.";
      setError(message);
      if (/401|403|unauthorized|forbidden/i.test(message)) {
        router.replace("/signin");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const session = getAuthSession();
    if (!session?.access) {
      router.replace("/signin");
      return;
    }
    const role = (session.user.role || "").toUpperCase();
    if (!["ADMIN", "SUPER_ADMIN"].includes(role)) {
      router.replace("/signin");
      return;
    }
    void load();
  }, [load, router]);

  return (
    <DashboardShell role="super-admin">
      <div className="mb-4 flex items-center justify-end">
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 py-2 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div id="overview" className="grid scroll-mt-28 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(stats.length
          ? stats
          : [
              { label: "Total users", value: "—", hint: "Loading", trend: "flat" as const, icon: Users },
              { label: "Teams", value: "—", hint: "Loading", trend: "flat" as const, icon: UsersRound },
              { label: "Confirmed revenue", value: "—", hint: "Loading", trend: "flat" as const, icon: Wallet },
              { label: "Published events", value: "—", hint: "Loading", trend: "flat" as const, icon: CalendarDays },
            ]
        ).map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="users"
          title="Recent users"
          subtitle="Latest accounts created across the platform"
          action={`${counts.users} total`}
        >
          <DataTable
            columns={["User", "USN / Department", "Role", "Joined"]}
            rows={users}
          />
        </Panel>

        <Panel
          id="revenue"
          title="Platform pulse"
          subtitle="Progress towards this fest's targets"
          action="Live"
        >
          <ProgressList items={progress} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="teams"
          title="Team registrations"
          subtitle="Newest teams and their payment state"
          action={`${counts.teams} teams`}
        >
          <DataTable
            columns={["Team", "Event", "Slots", "Payment"]}
            rows={teams}
          />
        </Panel>

        <Panel
          id="activity"
          title="Recent activity"
          subtitle="What happened across the platform today"
        >
          {activity.length ? (
            <ActivityFeed items={activity} />
          ) : (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No recent activity recorded.
            </p>
          )}
        </Panel>
      </div>
    </DashboardShell>
  );
}
