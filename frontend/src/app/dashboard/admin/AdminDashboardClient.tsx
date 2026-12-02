"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ClipboardCheck,
  ReceiptText,
  RefreshCw,
  UsersRound,
  Wallet,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { ActivityFeed, DataTable, NoteList, Panel, StatCard } from "@/components/dashboard/ui";
import type { ActivityItem, NoteItem, StatCardData, TableRow } from "@/components/dashboard/types";
import { api } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { useRouter } from "next/navigation";

type Payment = {
  id: string;
  status: string;
  amount_paise: number;
  payment_type: string;
  submitted_at: string | null;
  created_at: string;
  team_id?: string;
  user_id?: string;
};

type Team = {
  id: string;
  name: string;
  institution: string;
  team_size: number;
  approval_status: string;
  created_at: string;
  leader?: { full_name?: string; email?: string } | null;
  event_id?: string;
};

type Announcement = {
  id: string;
  title: string;
  status: string;
  published_at: string | null;
  created_at: string;
  audience: string;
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

type Paginated<T> = { count?: number; next?: string | null; previous?: string | null; results: T[] } | T[];

function asList<T>(payload: Paginated<T>): T[] {
  if (Array.isArray(payload)) return payload;
  return payload.results ?? [];
}

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function money(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

function statusTone(status: string) {
  const s = status.toUpperCase();
  if (["VERIFIED", "APPROVED", "PUBLISHED", "SUCCESS", "ACTIVE"].includes(s)) return "success" as const;
  if (["SUBMITTED", "PENDING", "DRAFT", "WARNING"].includes(s)) return "warning" as const;
  if (["REJECTED", "FAILED", "DANGER"].includes(s)) return "danger" as const;
  return "info" as const;
}

export default function AdminDashboardClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<StatCardData[]>([]);
  const [payments, setPayments] = useState<TableRow[]>([]);
  const [teams, setTeams] = useState<TableRow[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [announcements, setAnnouncements] = useState<NoteItem[]>([]);
  const [counts, setCounts] = useState({ payments: 0, teams: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summary, paymentsRes, teamsRes, announcementsRes, activityRes] = await Promise.all([
        api.get<DashboardSummary>("/api/v1/admin/dashboard/summary"),
        api.get<Paginated<Payment>>("/api/v1/admin/payments?status=SUBMITTED"),
        api.get<Paginated<Team>>("/api/v1/admin/teams?status=PENDING"),
        api.get<Paginated<Announcement>>("/api/v1/admin/announcements"),
        api.get<{ results: ActivityItem[] }>("/api/v1/admin/dashboard/activity?limit=8"),
      ]);

      const paymentList = asList(paymentsRes);
      const teamList = asList(teamsRes);
      const announcementList = asList(announcementsRes);

      setCounts({ payments: paymentList.length, teams: teamList.length });
      setStats([
        {
          label: "Payments to review",
          value: String(summary.stats.payments_to_review),
          hint: `${summary.stats.payments_uploaded_today} uploaded today`,
          trend: summary.stats.payments_to_review > 0 ? "up" : "flat",
          icon: ReceiptText,
        },
        {
          label: "Teams awaiting approval",
          value: String(summary.stats.teams_awaiting_approval),
          hint: "Pending admin decision",
          trend: summary.stats.teams_awaiting_approval > 0 ? "up" : "flat",
          icon: ClipboardCheck,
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
          hint: "Platform events",
          trend: "flat",
          icon: UsersRound,
        },
      ]);

      setPayments(
        paymentList.slice(0, 8).map((p) => ({
          id: p.id,
          cells: [p.team_id ? p.team_id.slice(0, 8) : "—", p.payment_type, fmtDate(p.submitted_at || p.created_at), money(p.amount_paise)],
          status: { label: p.status.replace(/_/g, " "), tone: statusTone(p.status) },
        })),
      );

      setTeams(
        teamList.slice(0, 8).map((t) => ({
          id: t.id,
          cells: [t.name, t.leader?.full_name || "—", `${t.team_size} / 2`, fmtDate(t.created_at)],
          status: { label: t.approval_status, tone: statusTone(t.approval_status) },
        })),
      );

      setActivity(
        (activityRes.results || []).map((a) => ({
          id: a.id,
          title: a.title,
          detail: a.detail || "—",
          time: a.time || "",
          tone: a.tone || "neutral",
        })),
      );

      setAnnouncements(
        announcementList.slice(0, 6).map((a) => ({
          id: a.id,
          title: a.title,
          meta: `${a.status} · ${a.audience} · ${fmtDate(a.published_at || a.created_at)}`,
          tag: a.status === "PUBLISHED" ? "Published" : "Draft",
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
    // Defer to avoid synchronous setState inside the effect body (react-hooks/set-state-in-effect).
    queueMicrotask(() => {
      void load();
    });
  }, [load, router]);

  return (
    <DashboardShell role="admin">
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
        {(stats.length ? stats : [
          { label: "Payments to review", value: "—", hint: "Loading", trend: "flat" as const, icon: ReceiptText },
          { label: "Teams awaiting approval", value: "—", hint: "Loading", trend: "flat" as const, icon: ClipboardCheck },
          { label: "Confirmed revenue", value: "—", hint: "Loading", trend: "flat" as const, icon: Wallet },
          { label: "Published events", value: "—", hint: "Loading", trend: "flat" as const, icon: UsersRound },
        ]).map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="payments"
          title="Payment reviews"
          subtitle="Proof uploads waiting for an admin decision"
          action={`${counts.payments} pending`}
        >
          <DataTable columns={["Team", "Type", "Submitted", "Amount"]} rows={payments} />
        </Panel>

        <Panel id="activity" title="Recent activity" subtitle="Latest actions and platform events">
          <ActivityFeed items={activity} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="teams"
          title="Team approvals"
          subtitle="Registrations that need a final check"
          action={`${counts.teams} in queue`}
        >
          <DataTable columns={["Team", "Leader", "Slots", "Submitted"]} rows={teams} />
        </Panel>

        <Panel id="announcements" title="Announcements" subtitle="Recently published updates" action="Live">
          <NoteList items={announcements.length ? announcements : [{ id: "empty", title: "No announcements yet", meta: "Create announcements from admin APIs", tag: "Info" }]} />
        </Panel>
      </div>
    </DashboardShell>
  );
}
