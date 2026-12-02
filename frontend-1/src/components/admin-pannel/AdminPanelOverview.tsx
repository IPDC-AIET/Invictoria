import { useCallback, useEffect, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Clock,
  Loader2,
  ReceiptText,
  RefreshCw,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { ActivityFeed, Panel, StatusPill } from "@/components/dashboard/ui";
import EventSchedulePanel from "@/components/EventSchedulePanel";
import type { IconComponent, StatusTone } from "@/components/dashboard/types";
import { ADMIN_PANEL_OVERVIEW, buildAdminHref } from "./adminPannel.constants";
import {
  fetchAdminActivityLogs,
  fetchAdminDashboardSummary,
  type AdminActivityLogItem,
  type AdminDashboardSummary,
} from "./adminService";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

const ROLE_TONE: Record<string, StatusTone> = {
  VOLUNTEER: "info",
  PARTICIPANT: "success",
  USER: "neutral",
};

const TEAM_TONE: Record<string, StatusTone> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
};

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  to,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: IconComponent;
  to?: string;
}) {
  const inner = (
    <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5 transition-colors hover:border-[#ff4500]/40">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
          {label}
        </span>
        <Icon className="h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
      </div>
      <div className="mt-4 text-3xl font-bold tracking-tight text-[#161716]">
        {value}
      </div>
      <div className="mt-2 text-xs leading-relaxed text-[#817f79]">{hint}</div>
    </div>
  );

  return to ? (
    <Link to={to} className="block no-underline">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export default function AdminPanelOverview({
  basePath = "/dashboard/admin",
}: {
  basePath?: string;
}) {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [activity, setActivity] = useState<AdminActivityLogItem[]>([]);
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

    Promise.all([
      fetchAdminDashboardSummary(controller.signal),
      fetchAdminActivityLogs({ limit: 8 }, controller.signal),
    ])
      .then(([sumRes, actRes]) => {
        if (cancelled) return;
        setSummary(sumRes);
        setActivity(actRes.results);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load admin overview.",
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

  const stats = summary?.stats;

  return (
    <section id="overview" className="space-y-6 scroll-mt-28">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            {ADMIN_PANEL_OVERVIEW.eyebrow}
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            {ADMIN_PANEL_OVERVIEW.title}
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            {ADMIN_PANEL_OVERVIEW.subtitle}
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

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Registered Users"
          value={loading ? "—" : (stats?.total_users ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.active_users ?? 0} active · ${stats?.total_participants ?? 0} participants`
          }
          icon={Users}
          to={buildAdminHref(basePath, "users")}
        />
        <StatTile
          label="Volunteers"
          value={loading ? "—" : (stats?.total_volunteers ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.active_volunteers ?? 0} active · ${stats?.assigned_teams ?? 0} assigned teams`
          }
          icon={UserCheck}
          to={buildAdminHref(basePath, "volunteers")}
        />
        <StatTile
          label="Teams & Approvals"
          value={loading ? "—" : (stats?.total_teams ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.active_teams ?? 0} approved · ${stats?.teams_awaiting_approval ?? 0} pending`
          }
          icon={UsersRound}
          to={buildAdminHref(basePath, "teams")}
        />
        <StatTile
          label="Participants"
          value={loading ? "—" : (stats?.total_participants ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.pending_join_requests ?? 0} pending join requests`
          }
          icon={Users}
          to={buildAdminHref(basePath, "participants")}
        />
        <StatTile
          label="Events & Rounds"
          value={loading ? "—" : (stats?.total_events ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.active_events ?? 0} active · ${stats?.published_rounds ?? 0}/${stats?.total_rounds ?? 0} published · ${stats?.draft_rounds ?? 0} draft`
          }
          icon={CalendarDays}
          to={buildAdminHref(basePath, "events")}
        />
        <StatTile
          label="Scores Recorded"
          value={loading ? "—" : (stats?.total_scores_recorded ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.open_scoring_rounds ?? 0} rounds open for scoring`
          }
          icon={ClipboardList}
          to={buildAdminHref(basePath, "scores")}
        />
        <StatTile
          label="Payment Queue"
          value={loading ? "—" : (stats?.payments_to_review ?? 0)}
          hint={
            loading
              ? "Loading…"
              : `${stats?.payments_uploaded_today ?? 0} uploaded today · ${stats?.payments_verified ?? 0} verified`
          }
          icon={Clock}
          to={buildAdminHref(basePath, "payments")}
        />
        <StatTile
          label="Confirmed Revenue"
          value={loading ? "—" : (stats?.confirmed_revenue_display ?? "₹0")}
          hint={
            loading
              ? "Loading…"
              : `${stats?.payments_rejected ?? 0} rejected submissions`
          }
          icon={ReceiptText}
          to={buildAdminHref(basePath, "payments")}
        />
      </div>

      {/* Event Schedule */}
      <Panel
        title="Event Schedule"
        subtitle="Official Day 1 & Day 2 round itinerary"
        action="4–5 Dec 2026"
      >
        <EventSchedulePanel />
      </Panel>

      {/* Team Overview & Recent Activity */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel
          title="Team Overview"
          subtitle={`Volunteer coverage: ${stats?.assigned_teams ?? 0} assigned · ${stats?.unassigned_teams ?? 0} unassigned`}
          action={`${stats?.total_teams ?? 0} total`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading teams…
            </div>
          ) : !summary || summary.team_overview.recent_teams.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#817f79]">
              No teams registered yet.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="-mx-2 overflow-x-auto px-2">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#161716]/10">
                      <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                        Team
                      </th>
                      <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                        Event
                      </th>
                      <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                        Volunteer
                      </th>
                      <th className="px-3 py-2 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.team_overview.recent_teams.map((t) => (
                      <tr
                        key={t.id}
                        className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                      >
                        <td className="px-3 py-3 first:pl-0">
                          <Link
                            to={buildAdminHref(basePath, `teams/${t.id}`)}
                            className="text-sm font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                          >
                            {t.name}
                          </Link>
                          <p className="m-0 text-xs text-[#817f79]">
                            {t.institution} · {t.team_size}/2 members
                          </p>
                        </td>
                        <td className="px-3 py-3 text-xs text-[#817f79]">
                          {t.event_title ?? "—"}
                        </td>
                        <td className="px-3 py-3 text-xs text-[#161716]">
                          {t.assigned_volunteer_name ?? (
                            <span className="text-[#817f79]">Unassigned</span>
                          )}
                        </td>
                        <td className="px-3 py-3 pr-0 text-right">
                          <StatusPill
                            label={t.approval_status}
                            tone={TEAM_TONE[t.approval_status] ?? "neutral"}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end pt-1">
                <Link
                  to={buildAdminHref(basePath, "teams")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                >
                  Manage all teams <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Administrative Activity"
          subtitle="Latest recorded actions across the platform"
          action={`${activity.length} shown`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading logs…
            </div>
          ) : activity.length === 0 ? (
            <div className="py-8 text-center">
              <Activity className="mx-auto h-6 w-6 text-[#ff4500]" />
              <p className="mt-2 mb-0 text-xs text-[#817f79]">
                No audit activity recorded yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <ActivityFeed items={activity} />
              <div className="flex justify-end border-t border-[#161716]/10 pt-3">
                <Link
                  to={buildAdminHref(basePath, "activity")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                >
                  View full audit log <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Panel>
      </div>

      {/* Recent Registrations & Volunteer Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Recent Registrations"
          subtitle="Latest accounts added to the platform"
          action={`${stats?.total_users ?? 0} total`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !summary || summary.recent_registrations.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No users registered yet.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.recent_registrations.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold text-[#161716]">
                      {u.full_name}{" "}
                      <span className="font-mono text-[11px] font-normal text-[#817f79]">
                        ({u.usn})
                      </span>
                    </p>
                    <p className="m-0 truncate text-xs text-[#817f79]">
                      {u.email} · {formatDate(u.created_at)}
                    </p>
                  </div>
                  <StatusPill
                    label={u.role}
                    tone={ROLE_TONE[u.role] ?? "neutral"}
                  />
                </div>
              ))}
              <div className="flex justify-end pt-1">
                <Link
                  to={buildAdminHref(basePath, "users")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                >
                  Open User Management <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Volunteer Activity"
          subtitle="Active volunteers and their current team load"
          action={`${stats?.total_volunteers ?? 0} volunteers`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !summary || summary.volunteer_activity.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No volunteer accounts yet. Promote a user in Volunteers or Users.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.volunteer_activity.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold text-[#161716]">
                      {v.full_name}
                    </p>
                    <p className="m-0 truncate text-xs text-[#817f79]">
                      {v.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#eae9e5] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#161716]">
                      {v.assigned_teams_count} team
                      {v.assigned_teams_count === 1 ? "" : "s"}
                    </span>
                    <StatusPill
                      label={v.is_active ? "Active" : "Inactive"}
                      tone={v.is_active ? "success" : "danger"}
                    />
                  </div>
                </div>
              ))}
              <div className="flex justify-end pt-1">
                <Link
                  to={buildAdminHref(basePath, "volunteers")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                >
                  Manage volunteers &amp; assignments{" "}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Panel>
      </div>

      {/* Event Progress & Recent Score Updates */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Event Progress"
          subtitle="Teams, published rounds, and recorded scores per event"
          action={`${stats?.total_events ?? 0} events`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !summary || summary.event_progress.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No events configured yet.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.event_progress.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        {ev.title}
                      </p>
                      <p className="mt-0.5 mb-0 text-xs text-[#817f79]">
                        {ev.venue || "Venue TBD"} · {formatDate(ev.starts_at)}
                      </p>
                    </div>
                    <StatusPill
                      label={ev.is_completed ? "Completed" : "Active"}
                      tone={ev.is_completed ? "neutral" : "success"}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-3 font-mono text-[11px] text-[#817f79]">
                    <span>
                      Teams:{" "}
                      <strong className="text-[#161716]">
                        {ev.approved_teams_count}/{ev.teams_count}
                      </strong>
                    </span>
                    <span>
                      Participants:{" "}
                      <strong className="text-[#161716]">
                        {ev.participants_count}
                      </strong>
                    </span>
                    <span>
                      Rounds:{" "}
                      <strong className="text-[#161716]">
                        {ev.published_rounds_count}/{ev.rounds_count}
                      </strong>
                    </span>
                    <span>
                      Scores:{" "}
                      <strong className="text-[#161716]">
                        {ev.scores_count}
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
              <div className="flex justify-end pt-1">
                <Link
                  to={buildAdminHref(basePath, "events")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                >
                  Manage events &amp; rounds{" "}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Score Updates"
          subtitle="Latest criterion scores entered by admins or volunteers"
          action={`${stats?.total_scores_recorded ?? 0} total`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !summary || summary.recent_scores.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No scores recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.recent_scores.map((sc) => (
                <div
                  key={sc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold text-[#161716]">
                      {sc.team_name} · {sc.criterion_label}
                    </p>
                    <p className="m-0 truncate text-xs text-[#817f79]">
                      {sc.round_name} · by {sc.updated_by_name} ·{" "}
                      {formatDate(sc.updated_at)}
                    </p>
                  </div>
                  <span className="rounded bg-[#eae9e5] px-2.5 py-1 font-mono text-xs font-bold text-[#161716]">
                    {sc.points}
                    {sc.max_score != null ? ` / ${sc.max_score}` : ""}
                  </span>
                </div>
              ))}
              <div className="flex justify-end pt-1">
                <Link
                  to={buildAdminHref(basePath, "scores")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                >
                  Open Score Management <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </section>
  );
}
