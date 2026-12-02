import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import { buildAdminHref } from "../adminPannel.constants";
import {
  createAdminEvent,
  createAdminRound,
  createRoundCriterion,
  fetchAdminEventDetail,
  fetchAdminEvents,
  updateAdminEvent,
  updateAdminRound,
  updateRoundCriterion,
  type AdminEventDetail,
  type AdminEventItem,
  type AdminRoundCriterion,
  type AdminRoundItem,
} from "../adminService";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminEventsPage({
  basePath = "/dashboard/admin",
}: {
  basePath?: string;
}) {
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed">("all");
  const [search, setSearch] = useState("");

  const [eventModal, setEventModal] = useState<{
    mode: "create" | "edit";
    event?: AdminEventItem;
  } | null>(null);

  const [roundModal, setRoundModal] = useState<{
    mode: "create" | "edit";
    eventId: string;
    round?: AdminRoundItem;
    nextSequence?: number;
  } | null>(null);

  const [criterionModal, setCriterionModal] = useState<{
    mode: "create" | "edit";
    roundId: string;
    roundName: string;
    nextOrder: number;
    criterion?: AdminRoundCriterion;
  } | null>(null);

  const [detailEventId, setDetailEventId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<AdminEventDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const openEventDetail = useCallback((eventId: string) => {
    setDetailEventId(eventId);
    setDetailData(null);
    setDetailLoading(true);
  }, []);

  const closeEventDetail = useCallback(() => {
    setDetailEventId(null);
    setDetailData(null);
    setDetailLoading(false);
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    if (detailEventId) setDetailLoading(true);
    setRefreshKey((k) => k + 1);
  }, [detailEventId, setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminEvents({ status: statusFilter, search }, controller.signal)
      .then((res) => {
        if (!cancelled) setEvents(res.results);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load events.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [statusFilter, search, refreshKey]);

  useEffect(() => {
    if (!detailEventId) return;
    const controller = new AbortController();
    let cancelled = false;
    fetchAdminEventDetail(detailEventId, controller.signal)
      .then((res) => {
        if (!cancelled) setDetailData(res);
      })
      .catch(() => {
        /* ignore */
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [detailEventId, refreshKey]);

  const handleToggleScoring = async (round: AdminRoundItem) => {
    setError(null);
    try {
      await updateAdminRound(round.id, {
        is_scoring_open: !round.is_scoring_open,
      });
      setNotice(
        `${round.name}: scoring ${!round.is_scoring_open ? "opened" : "closed"}.`,
      );
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not toggle round scoring.",
      );
    }
  };

  const handleToggleEventCompleted = async (ev: AdminEventItem) => {
    setError(null);
    try {
      await updateAdminEvent(ev.id, { is_completed: !ev.is_completed });
      setNotice(
        `${ev.title} marked as ${!ev.is_completed ? "completed" : "active"}.`,
      );
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update event.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Competition schedule &amp; rounds
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Event &amp; Activity Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Configure competition events, monitor team and participant progress, publish rounds, and manage scoring criteria.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-10 items-center gap-2 rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <RefreshCw className="h-4 w-4 text-[#ff4500]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setEventModal({ mode: "create" })}
            className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500]"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        </div>
      </header>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3 text-sm font-medium text-[#410002]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-1 hover:bg-white/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title, venue, or description…"
            className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "completed")
          }
          aria-label="Filter events by status"
          className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium"
        >
          <option value="all">All Events</option>
          <option value="active">Active Only</option>
          <option value="completed">Completed Only</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading events…
        </div>
      ) : events.length === 0 ? (
        <Panel title="Events" subtitle="No events found">
          <div className="py-10 text-center">
            <CalendarDays className="mx-auto h-7 w-7 text-[#ff4500]" />
            <p className="mt-2 mb-0 text-sm font-semibold text-[#161716]">
              No events match your filters
            </p>
          </div>
        </Panel>
      ) : (
        <div className="space-y-6">
          {events.map((ev) => (
            <Panel
              key={ev.id}
              title={ev.title}
              subtitle={`${ev.venue || "Venue TBD"} · Starts ${formatDate(ev.starts_at)} · Ends ${formatDate(ev.ends_at)}`}
              action={ev.identifier}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#161716]/10 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill
                    label={ev.is_completed ? "Completed" : "Active"}
                    tone={ev.is_completed ? "neutral" : "success"}
                  />
                  <StatusPill
                    label={
                      ev.registration_is_open
                        ? "Registration Open"
                        : "Registration Closed"
                    }
                    tone={ev.registration_is_open ? "info" : "neutral"}
                  />
                  <span className="font-mono text-xs text-[#817f79]">
                    Teams: {ev.approved_teams_count}/{ev.teams_count} ·
                    Participants: {ev.participants_count} · Scores:{" "}
                    {ev.scores_count}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEventDetail(ev.id)}
                    className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventModal({ mode: "edit", event: ev })}
                    className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleEventCompleted(ev)}
                    className="inline-flex h-8 items-center rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                  >
                    {ev.is_completed ? "Reopen Event" : "Mark Completed"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRoundModal({
                        mode: "create",
                        eventId: ev.id,
                        nextSequence:
                          ev.rounds.length > 0
                            ? Math.max(...ev.rounds.map((r) => r.sequence)) + 1
                            : 1,
                      })
                    }
                    className="inline-flex h-8 items-center gap-1 rounded bg-[#161716] px-3 text-xs font-semibold text-[#fefcf6] hover:bg-[#ff4500]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Round
                  </button>
                </div>
              </div>

              {ev.description ? (
                <p className="mt-3 mb-0 text-xs leading-relaxed text-[#817f79]">
                  {ev.description}
                </p>
              ) : null}

              {/* Rounds */}
              <div className="mt-4 space-y-3">
                <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                  Rounds &amp; Activities ({ev.rounds.length})
                </p>
                {ev.rounds.length === 0 ? (
                  <p className="m-0 text-xs text-[#817f79]">
                    No rounds added yet.
                  </p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {ev.rounds.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="m-0 text-sm font-bold text-[#161716]">
                              Round {r.sequence}: {r.name}
                            </p>
                            <p className="m-0 mt-0.5 text-xs text-[#817f79]">
                              {formatDate(r.starts_at)} → {formatDate(r.ends_at)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <StatusPill
                              label={r.status}
                              tone={
                                r.status === "PUBLISHED" ? "success" : "warning"
                              }
                            />
                            <StatusPill
                              label={
                                r.is_scoring_open
                                  ? "Scoring Open"
                                  : "Scoring Closed"
                              }
                              tone={r.is_scoring_open ? "info" : "neutral"}
                            />
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {r.criteria.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() =>
                                setCriterionModal({
                                  mode: "edit",
                                  roundId: r.id,
                                  roundName: r.name,
                                  nextOrder: c.sort_order,
                                  criterion: c,
                                })
                              }
                              title="Click to edit criterion"
                              className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors hover:border-[#ff4500] ${
                                c.is_active === false
                                  ? "border-[#161716]/10 bg-[#eae9e5] text-[#817f79] line-through"
                                  : "border-[#161716]/10 bg-[#fefcf6] text-[#161716]"
                              }`}
                            >
                              {c.label} (max {c.max_score})
                            </button>
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#161716]/10 pt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setRoundModal({
                                mode: "edit",
                                eventId: ev.id,
                                round: r,
                              })
                            }
                            className="inline-flex h-7 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-[11px] font-semibold text-[#161716] hover:bg-[#eae9e5]"
                          >
                            Edit Round
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleScoring(r)}
                            className="inline-flex h-7 items-center rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-[11px] font-semibold text-[#161716] hover:bg-[#eae9e5]"
                          >
                            {r.is_scoring_open
                              ? "Close Scoring"
                              : "Open Scoring"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCriterionModal({
                                mode: "create",
                                roundId: r.id,
                                roundName: r.name,
                                nextOrder: r.criteria.length + 1,
                              })
                            }
                            className="inline-flex h-7 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-[11px] font-semibold text-[#161716] hover:bg-[#eae9e5]"
                          >
                            + Criterion
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}

      {/* Event Detail Drawer */}
      {detailEventId ? (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#161716]/40"
          onClick={closeEventDetail}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Event details"
            className="h-full w-full max-w-lg overflow-y-auto border-l border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#161716]/10 pb-4">
              <h2 className="m-0 text-lg font-bold text-[#161716]">
                Event Details
              </h2>
              <button
                type="button"
                onClick={closeEventDetail}
                aria-label="Close"
                className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {detailLoading || !detailData ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="m-0 text-base font-bold text-[#161716]">
                      {detailData.title}
                    </p>
                    <span className="font-mono text-[10px] uppercase text-[#817f79]">
                      {detailData.identifier}
                    </span>
                  </div>
                  {detailData.description ? (
                    <p className="m-0 mt-1.5 text-xs leading-relaxed text-[#817f79]">
                      {detailData.description}
                    </p>
                  ) : null}
                  <p className="m-0 mt-2 text-xs text-[#817f79]">
                    {detailData.venue || "Venue TBD"} · {formatDate(detailData.starts_at)} →{" "}
                    {formatDate(detailData.ends_at)}
                  </p>
                  <p className="m-0 mt-1 text-xs text-[#817f79]">
                    Registration closes: {formatDate(detailData.registration_closes_at)}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <StatusPill
                      label={detailData.is_completed ? "Completed" : "Active"}
                      tone={detailData.is_completed ? "neutral" : "success"}
                    />
                    <span className="font-mono text-xs text-[#161716]">
                      {detailData.teams_count} teams ·{" "}
                      {detailData.participants_count} participants ·{" "}
                      {detailData.scores_count} scores
                    </span>
                  </div>
                </div>

                <div>
                  <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                    Participating Teams ({detailData.teams.length})
                  </p>
                  {detailData.teams.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No teams registered for this event.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {detailData.teams.map((t) => (
                        <Link
                          key={t.id}
                          to={buildAdminHref(basePath, `teams/${t.id}`)}
                          onClick={closeEventDetail}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3 no-underline hover:border-[#ff4500]"
                        >
                          <div>
                            <p className="m-0 text-sm font-semibold text-[#161716]">
                              {t.name}
                            </p>
                            <p className="m-0 text-xs text-[#817f79]">
                              {t.institution} · {t.team_size}/2 members
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#161716]">
                            {t.total_score ?? 0} pts
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                    Event Scores ({detailData.scores.length})
                  </p>
                  {detailData.scores.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No scores recorded for this event yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {detailData.scores.slice(0, 12).map((sc) => (
                        <div
                          key={sc.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="m-0 font-semibold text-[#161716]">
                              {sc.team_name} · {sc.criterion_label}
                            </p>
                            <p className="m-0 text-[#817f79]">
                              {sc.round_name} · by {sc.updated_by_name}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-[#161716]">
                            {sc.points}
                            {sc.max_score != null ? ` / ${sc.max_score}` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                    Recent Activity ({detailData.recent_activity.length})
                  </p>
                  {detailData.recent_activity.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No activity recorded for this event yet.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {detailData.recent_activity.map((act) => (
                        <li
                          key={act.id}
                          className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-2.5 text-xs"
                        >
                          <p className="m-0 font-semibold text-[#161716]">
                            {act.title}{" "}
                            <span className="font-mono text-[10px] font-normal text-[#817f79]">
                              · {act.time}
                            </span>
                          </p>
                          <p className="m-0 mt-0.5 text-[#817f79]">
                            {act.detail} (by {act.actor})
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      ) : null}

      {eventModal ? (
        <EventFormModal
          mode={eventModal.mode}
          event={eventModal.event}
          onClose={() => setEventModal(null)}
          onSaved={(msg) => {
            setEventModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {roundModal ? (
        <RoundFormModal
          mode={roundModal.mode}
          eventId={roundModal.eventId}
          round={roundModal.round}
          nextSequence={roundModal.nextSequence ?? 1}
          onClose={() => setRoundModal(null)}
          onSaved={(msg) => {
            setRoundModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {criterionModal ? (
        <CriterionFormModal
          mode={criterionModal.mode}
          roundId={criterionModal.roundId}
          roundName={criterionModal.roundName}
          nextOrder={criterionModal.nextOrder}
          criterion={criterionModal.criterion}
          onClose={() => setCriterionModal(null)}
          onSaved={(msg) => {
            setCriterionModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function EventFormModal({
  mode,
  event,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  event?: AdminEventItem;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [title, setTitle] = useState(event?.title ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [startsAt, setStartsAt] = useState(toDatetimeLocal(event?.starts_at));
  const [endsAt, setEndsAt] = useState(toDatetimeLocal(event?.ends_at));
  const [regClosesAt, setRegClosesAt] = useState(
    toDatetimeLocal(event?.registration_closes_at),
  );
  const [isCompleted, setIsCompleted] = useState(event?.is_completed ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Event title is required.");
      return;
    }
    setBusy(true);
    const payload = {
      title: title.trim(),
      venue: venue.trim() || undefined,
      description: description.trim() || undefined,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      registration_closes_at: regClosesAt
        ? new Date(regClosesAt).toISOString()
        : null,
      is_completed: isCompleted,
    };

    try {
      if (mode === "create") {
        await createAdminEvent(payload);
        onSaved(`Created event ${title.trim()}.`);
      } else if (event) {
        await updateAdminEvent(event.id, payload);
        onSaved(`Updated event ${title.trim()}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save event.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Create Event" : "Edit Event"}
        className="w-full max-w-lg rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold text-[#161716]">
            {mode === "create" ? "Create Event" : `Edit ${event?.title}`}
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Title *
            </span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Venue
            </span>
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Description
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Starts At
              </span>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Ends At
              </span>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Registration Closes At
            </span>
            <input
              type="datetime-local"
              value={regClosesAt}
              onChange={(e) => setRegClosesAt(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs"
            />
          </label>
          <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#161716]">
            <input
              type="checkbox"
              checked={isCompleted}
              onChange={(e) => setIsCompleted(e.target.checked)}
              className="h-4 w-4 accent-[#ff4500]"
            />
            Event is completed
          </label>
          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create Event" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RoundFormModal({
  mode,
  eventId,
  round,
  nextSequence,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  eventId: string;
  round?: AdminRoundItem;
  nextSequence: number;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(round?.name ?? "");
  const [sequence, setSequence] = useState(
    String(round?.sequence ?? nextSequence),
  );
  const [description, setDescription] = useState(round?.description ?? "");
  const [startsAt, setStartsAt] = useState(toDatetimeLocal(round?.starts_at));
  const [endsAt, setEndsAt] = useState(toDatetimeLocal(round?.ends_at));
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">(
    round?.status ?? "DRAFT",
  );
  const [isScoringOpen, setIsScoringOpen] = useState(
    round?.is_scoring_open ?? false,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        sequence: Number(sequence),
        description: description.trim() || undefined,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        status,
        is_scoring_open: isScoringOpen,
      };
      if (mode === "create") {
        await createAdminRound({ event_id: eventId, ...payload });
        onSaved(`Created round ${name.trim()}.`);
      } else if (round) {
        await updateAdminRound(round.id, payload);
        onSaved(`Updated round ${name.trim()}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save round.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Create Round" : "Edit Round"}
        className="w-full max-w-lg rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold text-[#161716]">
            {mode === "create" ? "Add Round" : `Edit ${round?.name}`}
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Round Name *
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Sequence *
              </span>
              <input
                required
                type="number"
                min={1}
                value={sequence}
                onChange={(e) => setSequence(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm"
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Starts At
              </span>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Ends At
              </span>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs"
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Status
              </span>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "DRAFT" | "PUBLISHED")
                }
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </label>
            <label className="flex items-center gap-2 pt-6 text-xs font-semibold text-[#161716]">
              <input
                type="checkbox"
                checked={isScoringOpen}
                onChange={(e) => setIsScoringOpen(e.target.checked)}
                className="h-4 w-4 accent-[#ff4500]"
              />
              Open scoring now
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Description
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-sm"
            />
          </label>
          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create Round" : "Save Round"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CriterionFormModal({
  mode,
  roundId,
  roundName,
  nextOrder,
  criterion,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  roundId: string;
  roundName: string;
  nextOrder: number;
  criterion?: AdminRoundCriterion;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [label, setLabel] = useState(criterion?.label ?? "");
  const [key, setKey] = useState(criterion?.criterion_key ?? "");
  const [maxScore, setMaxScore] = useState(
    criterion ? String(criterion.max_score) : "20",
  );
  const [weight, setWeight] = useState(
    criterion ? String(criterion.weight) : "1",
  );
  const [sortOrder, setSortOrder] = useState(
    String(criterion?.sort_order ?? nextOrder),
  );
  const [isActive, setIsActive] = useState(criterion?.is_active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const payload = {
        label: label.trim(),
        criterion_key: (key || label).trim().toLowerCase().replace(/\s+/g, "_"),
        max_score: Number(maxScore),
        weight: Number(weight),
        sort_order: Number(sortOrder),
        is_active: isActive,
      };
      if (mode === "edit" && criterion) {
        await updateRoundCriterion(criterion.id, payload);
        onSaved(`Updated criterion ${label.trim()} in ${roundName}.`);
      } else {
        await createRoundCriterion(roundId, payload);
        onSaved(`Added criterion ${label.trim()} to ${roundName}.`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save criterion.",
      );
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "edit" ? "Edit Round Criterion" : "Add Round Criterion"}
        className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold text-[#161716]">
            {mode === "edit" ? "Edit Criterion" : "Add Criterion"} · {roundName}
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Label *
            </span>
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Argumentation"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Criterion Key *
            </span>
            <input
              required
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="e.g. argumentation"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm"
            />
          </label>
          <div className="grid gap-3 grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Max Score
              </span>
              <input
                required
                type="number"
                step="0.5"
                min="1"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 font-mono text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Weight
              </span>
              <input
                required
                type="number"
                step="0.1"
                min="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 font-mono text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Order
              </span>
              <input
                required
                type="number"
                min="0"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 font-mono text-sm"
              />
            </label>
          </div>
          {mode === "edit" ? (
            <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#161716]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#ff4500]"
              />
              Criterion is active
            </label>
          ) : null}
          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "edit" ? "Save Criterion" : "Add Criterion"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
