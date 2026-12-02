"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  RefreshCw,
  Users,
  UsersRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { DataTable, NoteList, Panel, StatCard } from "@/components/dashboard/ui";
import type {
  NoteItem,
  StatCardData,
  StatusTone,
  TableRow,
} from "@/components/dashboard/types";
import { api } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";

type Participant = {
  id: string;
  full_name: string;
  role_in_team: string;
  payment_status: string;
};

type AssignedTeam = {
  id: string;
  identifier: string;
  name: string;
  institution: string;
  event_title: string | null;
  event_starts_at: string | null;
  event_ends_at: string | null;
  team_size: number;
  approval_status: string;
  payment_status: string;
  total_score: number;
  scores_count: number;
  leader: Participant | null;
};

type Round = {
  id: string;
  name: string;
  event_title: string | null;
  sequence: number;
  status: string;
  is_scoring_open: boolean;
  can_score_now: boolean;
  starts_at: string | null;
  ends_at: string | null;
  criteria: unknown[];
};

type VolunteerDashboard = {
  stats: {
    total_assigned_teams: number;
    total_participants: number;
    total_events: number;
    total_scores_recorded: number;
    active_rounds_count: number;
  };
  assigned_teams: AssignedTeam[];
  recent_participants: Participant[];
  recent_activity: unknown[];
  rounds: Round[];
};

type Announcement = {
  id: string;
  title: string;
  body?: string;
  status: string;
  published_at: string | null;
  created_at: string;
  audience: string;
};

type Paginated<T> = { count?: number; results?: T[] } | T[];

function asList<T>(payload: Paginated<T>): T[] {
  if (Array.isArray(payload)) return payload;
  return payload.results ?? [];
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

function fmtWindow(round: Round) {
  if (!round.starts_at && !round.ends_at) return "No time window";
  return `${fmtDate(round.starts_at)} – ${fmtDate(round.ends_at)}`;
}

function statusTone(status: string): StatusTone {
  const s = status.toUpperCase();
  if (["APPROVED", "VERIFIED", "OPEN", "PUBLISHED", "ACTIVE"].includes(s)) return "success";
  if (["SUBMITTED", "PENDING", "DRAFT"].includes(s)) return "warning";
  if (["REJECTED", "FAILED"].includes(s)) return "danger";
  return "info";
}

export default function VolunteerDashboardClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<StatCardData[]>([]);
  const [teams, setTeams] = useState<TableRow[]>([]);
  const [teamCount, setTeamCount] = useState(0);
  const [schedule, setSchedule] = useState<NoteItem[]>([]);
  const [scoreQueue, setScoreQueue] = useState<TableRow[]>([]);
  const [openRounds, setOpenRounds] = useState(0);
  const [announcements, setAnnouncements] = useState<NoteItem[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboard, announcementsRes] = await Promise.all([
        api.get<VolunteerDashboard>("/api/v1/volunteer/dashboard"),
        api.get<Paginated<Announcement>>("/api/v1/announcements"),
      ]);

      const announcementList = asList(announcementsRes);
      const rounds = dashboard.rounds ?? [];
      const open = rounds.filter((r) => r.can_score_now || r.is_scoring_open);

      setTeamCount(dashboard.stats.total_assigned_teams);
      setStats([
        {
          label: "Assigned teams",
          value: String(dashboard.stats.total_assigned_teams),
          hint: `${dashboard.stats.total_participants} participants`,
          trend: dashboard.stats.total_assigned_teams > 0 ? "up" : "flat",
          icon: UsersRound,
        },
        {
          label: "Participants",
          value: String(dashboard.stats.total_participants),
          hint: "Across your teams",
          trend: dashboard.stats.total_participants > 0 ? "up" : "flat",
          icon: Users,
        },
        {
          label: "Open rounds",
          value: String(dashboard.stats.active_rounds_count),
          hint: "Accepting scores now",
          trend: dashboard.stats.active_rounds_count > 0 ? "up" : "flat",
          icon: ClipboardList,
        },
        {
          label: "Scores recorded",
          value: String(dashboard.stats.total_scores_recorded),
          hint: `${dashboard.stats.total_events} event(s)`,
          trend: "flat",
          icon: CalendarDays,
        },
      ]);

      setTeams(
        (dashboard.assigned_teams ?? []).map((team) => ({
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

      setSchedule(
        rounds.length
          ? rounds.map((round) => ({
              id: round.id,
              title: `${round.sequence}. ${round.name}`,
              meta: `${round.event_title || "Event"} · ${fmtWindow(round)}`,
              tag: round.can_score_now ? "Open" : round.is_scoring_open ? "Queued" : "Round",
            }))
          : [
              {
                id: "no-rounds",
                title: "No published rounds yet",
                meta: "Round schedules appear once an admin publishes them",
                tag: "Info",
              },
            ],
      );

      setOpenRounds(open.length);
      setScoreQueue(
        rounds.map((round) => ({
          id: round.id,
          cells: [
            round.name,
            round.event_title || "—",
            String(round.criteria?.length ?? 0),
            fmtWindow(round),
          ],
          status: {
            label: round.can_score_now ? "OPEN" : round.is_scoring_open ? "QUEUED" : "CLOSED",
            tone: round.can_score_now
              ? "success"
              : round.is_scoring_open
                ? "warning"
                : "neutral",
          },
        })),
      );

      setAnnouncements(
        announcementList.length
          ? announcementList.slice(0, 6).map((item) => ({
              id: item.id,
              title: item.title,
              meta: `${item.audience} · ${fmtDate(item.published_at || item.created_at)}`,
              tag: "Update",
            }))
          : [
              {
                id: "no-announcements",
                title: "No announcements yet",
                meta: "Event updates will appear here",
                tag: "Info",
              },
            ],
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
    if (role !== "VOLUNTEER") {
      router.replace("/signin");
      return;
    }
    void load();
  }, [load, router]);

  return (
    <DashboardShell role="volunteer">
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
              { label: "Assigned teams", value: "—", hint: "Loading", trend: "flat" as const, icon: UsersRound },
              { label: "Participants", value: "—", hint: "Loading", trend: "flat" as const, icon: Users },
              { label: "Open rounds", value: "—", hint: "Loading", trend: "flat" as const, icon: ClipboardList },
              { label: "Scores recorded", value: "—", hint: "Loading", trend: "flat" as const, icon: CalendarDays },
            ]
        ).map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="teams"
          title="Assigned teams"
          subtitle="Teams under your coordination"
          action={`${teamCount} assigned`}
        >
          <DataTable
            columns={["Team", "Event", "Slots", "Payment"]}
            rows={teams}
          />
        </Panel>

        <Panel
          id="schedule"
          title="Schedule"
          subtitle="Published rounds and their time windows"
          action={`${schedule.length} slot${schedule.length === 1 ? "" : "s"}`}
        >
          <NoteList items={schedule} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="scores"
          title="Score entry queue"
          subtitle="Rounds available for score entry"
          action={`${openRounds} open`}
        >
          <DataTable
            columns={["Round", "Event", "Criteria", "Window"]}
            rows={scoreQueue}
          />
        </Panel>

        <Panel
          id="announcements"
          title="Event updates"
          subtitle="Latest posts from the operations team"
        >
          <NoteList items={announcements} />
        </Panel>
      </div>
    </DashboardShell>
  );
}
