import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import { buildAdminHref } from "../adminPannel.constants";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import {
  createAdminTeam,
  deleteAdminTeam,
  fetchAdminEvents,
  fetchAdminTeamsList,
  updateAdminTeam,
  type AdminEventItem,
  type AdminTeamExtended,
  type AdminUserExtended,
  type PaginatedResponse,
} from "../adminService";
import { fetchAllVolunteers } from "../volunteerAdminApi";

const PAGE_SIZE = 20;

const TEAM_TONE: Record<string, StatusTone> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
};

const PAY_TONE: Record<string, StatusTone> = {
  VERIFIED: "success",
  SUBMITTED: "warning",
  REJECTED: "danger",
  NOT_SUBMITTED: "neutral",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminTeamsPage({
  basePath = "/dashboard/admin",
}: {
  basePath?: string;
}) {
  const [teamsPage, setTeamsPage] = useState<PaginatedResponse<AdminTeamExtended> | null>(null);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [volunteers, setVolunteers] = useState<AdminUserExtended[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [eventFilter, setEventFilter] = useState("");
  const [volunteerFilter, setVolunteerFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [formModal, setFormModal] = useState<{
    mode: "create" | "edit";
    team?: AdminTeamExtended;
  } | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "danger" | "primary";
    run: () => Promise<void>;
  } | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAdminEvents({}, controller.signal),
      fetchAllVolunteers(controller.signal),
    ])
      .then(([evRes, vols]) => {
        if (cancelled) return;
        setEvents(evRes.results);
        setVolunteers(vols);
      })
      .catch(() => {
        /* ignore */
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminTeamsList(
      {
        status: statusFilter,
        eventId: eventFilter || undefined,
        assignedVolunteerId: volunteerFilter,
        search,
        page,
      },
      controller.signal,
    )
      .then((res) => {
        if (!cancelled) setTeamsPage(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load teams.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [statusFilter, eventFilter, volunteerFilter, search, page, refreshKey]);

  const teams = teamsPage?.results ?? [];
  const totalPages = teamsPage
    ? Math.max(1, Math.ceil(teamsPage.count / PAGE_SIZE))
    : 1;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Global team registry
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Team Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Create, review, update, assign volunteers, and inspect every team regardless of volunteer assignments.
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
            onClick={() => setFormModal({ mode: "create" })}
            className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
          >
            <Plus className="h-4 w-4" />
            Create Team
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
            aria-label="Dismiss notice"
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
            aria-label="Dismiss error"
            className="rounded p-1 hover:bg-white/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <Panel
        title="All Registered Teams"
        subtitle="Filter by event, approval status, or assigned volunteer"
        action={teamsPage ? `${teamsPage.count} total` : undefined}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search team name, institution, member, or USN…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </div>
          <select
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by event"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by approval status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          <select
            value={volunteerFilter}
            onChange={(e) => {
              setVolunteerFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by volunteer"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Volunteers</option>
            <option value="unassigned">Unassigned Only</option>
            {volunteers.map((v) => (
              <option key={v.id} value={v.id}>
                {v.full_name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading teams…
          </div>
        ) : teams.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#817f79]">
            No teams match your filters.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Team &amp; ID
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Members
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Event &amp; Status
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Volunteer
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Score
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Created
                  </th>
                  <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {teams.map((team) => (
                  <tr
                    key={team.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3.5 align-top first:pl-0">
                      <Link
                        to={buildAdminHref(basePath, `teams/${team.id}`)}
                        className="text-sm font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                      >
                        {team.name}
                      </Link>
                      <p className="m-0 text-xs text-[#817f79]">
                        {team.institution}
                      </p>
                      <p className="m-0 font-mono text-[11px] text-[#817f79]">
                        {team.identifier ?? team.id.slice(0, 8).toUpperCase()}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs">
                      <p className="m-0 font-semibold text-[#161716]">
                        {team.team_size}/2 · {team.leader.full_name}
                      </p>
                      <p className="m-0 text-[#817f79]">
                        {team.member_2
                          ? `+ ${team.member_2.full_name}`
                          : "Solo slot open"}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <p className="m-0 mb-1 text-xs text-[#817f79]">
                        {team.event_title ?? "—"}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        <StatusPill
                          label={team.approval_status}
                          tone={TEAM_TONE[team.approval_status] ?? "neutral"}
                        />
                        {team.payment_status ? (
                          <StatusPill
                            label={`Pay: ${team.payment_status}`}
                            tone={PAY_TONE[team.payment_status] ?? "neutral"}
                          />
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs text-[#161716]">
                      {team.assigned_volunteer ? (
                        team.assigned_volunteer.full_name
                      ) : (
                        <span className="text-[#817f79]">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 align-top font-mono text-xs font-bold text-[#161716]">
                      {team.total_score ?? 0}
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs text-[#817f79]">
                      {formatDate(team.created_at)}
                    </td>
                    <td className="px-3 py-3.5 pr-0 align-top text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          to={buildAdminHref(basePath, `teams/${team.id}`)}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] no-underline hover:bg-[#eae9e5]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => setFormModal({ mode: "edit", team })}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Delete team ${team.name}?`,
                              description:
                                "Teams with recorded scores, submitted/verified payments, or issued certificates cannot be deleted.",
                              confirmLabel: "Delete Team",
                              tone: "danger",
                              run: async () => {
                                await deleteAdminTeam(team.id);
                                setConfirmState(null);
                                setNotice(`Deleted team ${team.name}.`);
                                refresh();
                              },
                            })
                          }
                          aria-label={`Delete ${team.name}`}
                          className="inline-flex h-8 items-center rounded border border-[#ba1a1a]/25 bg-[#fefcf6] px-2 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
          <span className="font-mono text-[11px] text-[#817f79]">
            {teamsPage?.count ?? 0} total · page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex h-9 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex h-9 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Panel>

      {formModal ? (
        <TeamFormModal
          mode={formModal.mode}
          team={formModal.team}
          events={events}
          volunteers={volunteers}
          onClose={() => setFormModal(null)}
          onSaved={(msg) => {
            setFormModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {confirmState ? (
        <AdminConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          tone={confirmState.tone}
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.run}
        />
      ) : null}
    </div>
  );
}

function TeamFormModal({
  mode,
  team,
  events,
  volunteers,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  team?: AdminTeamExtended;
  events: AdminEventItem[];
  volunteers: AdminUserExtended[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [eventId, setEventId] = useState(
    team?.event_id ?? events.find((e) => !e.is_completed)?.id ?? events[0]?.id ?? "",
  );
  const [name, setName] = useState(team?.name ?? "");
  const [institution, setInstitution] = useState(team?.institution ?? "");
  const [leaderEmail, setLeaderEmail] = useState(team?.leader.email ?? "");
  const [memberEmail, setMemberEmail] = useState(team?.member_2?.email ?? "");
  const [approvalStatus, setApprovalStatus] = useState<
    "PENDING" | "APPROVED" | "REJECTED"
  >(team?.approval_status ?? "PENDING");
  const [volunteerId, setVolunteerId] = useState(
    team?.assigned_volunteer?.id ?? "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !institution.trim()) {
      setError("Team name and institution are required.");
      return;
    }
    if (mode === "create" && (!eventId || !leaderEmail.trim())) {
      setError("Event and leader email are required.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "create") {
        await createAdminTeam({
          event_id: eventId,
          name: name.trim(),
          institution: institution.trim(),
          leader_email: leaderEmail.trim().toLowerCase(),
          member_email: memberEmail.trim()
            ? memberEmail.trim().toLowerCase()
            : undefined,
          assigned_volunteer_id: volunteerId || null,
          approval_status: approvalStatus,
        });
        onSaved(`Created team ${name.trim()}.`);
      } else if (team) {
        await updateAdminTeam(team.id, {
          name: name.trim(),
          institution: institution.trim(),
          approval_status: approvalStatus,
          assigned_volunteer_id: volunteerId || null,
        });
        onSaved(`Updated team ${name.trim()}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save team.");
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
        aria-label={mode === "create" ? "Create Team" : "Edit Team"}
        className="w-full max-w-lg rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
            {mode === "create" ? "Create Team" : `Edit ${team?.name}`}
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
          {mode === "create" ? (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Event *
              </span>
              <select
                required
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              >
                <option value="">Select event…</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} {ev.is_completed ? "(Completed)" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Team Name *
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Institution *
              </span>
              <input
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>

          {mode === "create" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Leader Email *
                </span>
                <input
                  required
                  type="email"
                  value={leaderEmail}
                  onChange={(e) => setLeaderEmail(e.target.value)}
                  placeholder="existing-user@example.com"
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Second Member Email (optional)
                </span>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="partner@example.com"
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                />
              </label>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Approval Status
              </span>
              <select
                value={approvalStatus}
                onChange={(e) =>
                  setApprovalStatus(
                    e.target.value as "PENDING" | "APPROVED" | "REJECTED",
                  )
                }
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              >
                <option value="PENDING">PENDING</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Assigned Volunteer
              </span>
              <select
                value={volunteerId}
                onChange={(e) => setVolunteerId(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              >
                <option value="">Unassigned</option>
                {volunteers
                  .filter((v) => v.is_active)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.full_name}
                    </option>
                  ))}
              </select>
            </label>
          </div>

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
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create Team" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
