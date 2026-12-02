import { useCallback, useEffect, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  RefreshCw,
  Users,
  UsersRound,
} from "lucide-react";
import { ActivityFeed, Panel, StatusPill } from "@/components/dashboard/ui";
import EventSchedulePanel from "@/components/EventSchedulePanel";
import OverviewCards from "../components/OverviewCards";
import TeamCard from "../components/TeamCard";
import {
  fetchVolunteerDashboard,
  type VolunteerDashboardData,
} from "../services/volunteerApi";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function VolunteerOverviewView() {
  const [data, setData] = useState<VolunteerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchVolunteerDashboard(controller.signal)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load volunteer dashboard.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Volunteer workspace
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Dashboard Overview
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Manage participants and record live event scores exclusively for your assigned teams.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex h-10 items-center gap-2 rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] transition-colors hover:bg-[#eae9e5]"
        >
          <RefreshCw className="h-4 w-4 text-[#ff4500]" />
          Refresh
        </button>
      </header>

      <OverviewCards stats={data?.stats ?? null} loading={loading} />

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-[#410002]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="rounded border border-[#410002]/20 px-3 py-1 text-xs font-semibold text-[#410002] hover:bg-white/40"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Assigned Teams */}
      <Panel
        id="assigned-teams"
        title="Assigned Teams"
        subtitle="Teams assigned to your coordination"
        action={`${data?.assigned_teams.length ?? 0} assigned`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading assigned teams…
          </div>
        ) : !data || data.assigned_teams.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <UsersRound className="h-7 w-7 text-[#ff4500]" />
            <p className="m-0 text-sm font-semibold text-[#161716]">
              No teams assigned yet
            </p>
            <p className="m-0 max-w-md text-xs text-[#817f79]">
              An administrator has not assigned any teams to your account yet. Refresh after assignment to start managing participants and scores.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.assigned_teams.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
        )}
      </Panel>

      {/* Event Schedule */}
      <Panel
        title="Event Schedule"
        subtitle="Official Day 1 & Day 2 round itinerary"
        action="4–5 Dec 2026"
      >
        <EventSchedulePanel />
      </Panel>

      {/* Recently Updated Participants & Recent Activity */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Recently Updated Participants"
          subtitle="Latest participant updates across your assigned teams"
          action={`${data?.recent_participants.length ?? 0} recent`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !data || data.recent_participants.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Users className="h-6 w-6 text-[#ff4500]" />
              <p className="m-0 text-sm font-semibold text-[#161716]">
                No participants yet
              </p>
              <p className="m-0 text-xs text-[#817f79]">
                Participants from assigned teams will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recent_participants.map((p) => (
                <div
                  key={`${p.team_id}-${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold text-[#161716]">
                      {p.full_name}
                    </p>
                    <p className="mt-0.5 mb-0 truncate font-mono text-[11px] text-[#817f79]">
                      {p.usn} · {p.team_name} · {formatDate(p.updated_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill
                      label={p.role_in_team === "LEADER" ? "Leader" : "Member 2"}
                      tone="neutral"
                    />
                    <Link
                      to={`/dashboard/volunteer/teams/${p.team_id}`}
                      className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/15 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                    >
                      Open <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Team Activity"
          subtitle="Audit trail for your assigned teams"
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !data || data.recent_activity.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#817f79]">
              No activity recorded yet for your assigned teams.
            </p>
          ) : (
            <ActivityFeed items={data.recent_activity} />
          )}
        </Panel>
      </div>
    </div>
  );
}
