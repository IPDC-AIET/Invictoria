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
import { isValidEmail, isValidPhone, sanitizePhoneInput } from "@/utils/validation";
import { buildAdminHref } from "../adminPannel.constants";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import {
  addAdminParticipant,
  fetchAdminEvents,
  fetchAdminParticipants,
  fetchAllAdminTeamsExtended,
  removeAdminParticipant,
  updateAdminParticipant,
  type AdminEventItem,
  type AdminParticipantItem,
  type AdminTeamExtended,
  type PaginatedResponse,
} from "../adminService";

const PAGE_SIZE = 20;

const PAY_TONE: Record<string, StatusTone> = {
  VERIFIED: "success",
  SUBMITTED: "warning",
  REJECTED: "danger",
  NOT_SUBMITTED: "neutral",
};

const TEAM_TONE: Record<string, StatusTone> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium" });
}

export default function AdminParticipantsPage({
  basePath = "/dashboard/admin",
}: {
  basePath?: string;
}) {
  const [pageData, setPageData] = useState<PaginatedResponse<AdminParticipantItem> | null>(null);
  const [teams, setTeams] = useState<AdminTeamExtended[]>([]);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [teamFilter, setTeamFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState<{
    mode: "create" | "edit";
    participant?: AdminParticipantItem;
  } | null>(null);

  const [detailParticipant, setDetailParticipant] =
    useState<AdminParticipantItem | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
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
      fetchAllAdminTeamsExtended(controller.signal),
      fetchAdminEvents({}, controller.signal),
    ])
      .then(([t, e]) => {
        if (cancelled) return;
        setTeams(t);
        setEvents(e.results);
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
    fetchAdminParticipants(
      {
        search,
        eventId: eventFilter || undefined,
        teamId: teamFilter || undefined,
        paymentStatus: paymentFilter,
        page,
      },
      controller.signal,
    )
      .then((res) => {
        if (!cancelled) setPageData(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load participants.",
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
  }, [search, eventFilter, teamFilter, paymentFilter, page, refreshKey]);

  const participants = pageData?.results ?? [];
  const totalPages = pageData
    ? Math.max(1, Math.ceil(pageData.count / PAGE_SIZE))
    : 1;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Global participant directory
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Participant Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Manage participants across every team—add members to open teams, edit details, move second members, or remove participants safely.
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
            onClick={() => setModal({ mode: "create" })}
            className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500]"
          >
            <Plus className="h-4 w-4" />
            Add Participant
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

      <Panel
        title="All Participants"
        subtitle="Global participant view across all events and teams"
        action={pageData ? `${pageData.count} total` : undefined}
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
              placeholder="Search name, USN, email, team…"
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
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716]"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={teamFilter}
            onChange={(e) => {
              setTeamFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by team"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716]"
          >
            <option value="">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716]"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="SUBMITTED">SUBMITTED</option>
            <option value="NOT_SUBMITTED">NOT_SUBMITTED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading participants…
          </div>
        ) : participants.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#817f79]">
            No participants match your filters.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Participant &amp; ID
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Team &amp; Role
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Contact
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Participation Status
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Score
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Registered
                  </th>
                  <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr
                    key={`${p.team_id}:${p.id}`}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3.5 align-top first:pl-0">
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        {p.full_name}
                      </p>
                      <p className="m-0 font-mono text-[11px] text-[#817f79]">
                        {p.usn} · {p.identifier}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <Link
                        to={buildAdminHref(basePath, `teams/${p.team_id}`)}
                        className="text-sm font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                      >
                        {p.team_name}
                      </Link>
                      <p className="m-0 font-mono text-[11px] text-[#817f79]">
                        {p.role_in_team} · {p.team_identifier}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs">
                      <p className="m-0 text-[#161716]">{p.email}</p>
                      <p className="m-0 text-[#817f79]">
                        {p.department} · {p.contact_number}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <p className="m-0 mb-1 text-xs text-[#817f79]">
                        {p.event_title ?? "—"}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        <StatusPill
                          label={p.team_approval_status}
                          tone={TEAM_TONE[p.team_approval_status] ?? "neutral"}
                        />
                        <StatusPill
                          label={p.payment_status}
                          tone={PAY_TONE[p.payment_status] ?? "neutral"}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-top font-mono text-xs font-bold text-[#161716]">
                      {p.team_score}
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs text-[#817f79]">
                      {formatDate(p.created_at)}
                    </td>
                    <td className="px-3 py-3.5 pr-0 align-top text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailParticipant(p)}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({ mode: "edit", participant: p })
                          }
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Remove ${p.full_name} from ${p.team_name}?`,
                              description:
                                p.role_in_team === "LEADER"
                                  ? "Team leaders cannot be removed from their team. Edit their details or delete the team instead."
                                  : "Removing this second member deletes unpaid payment rows and reverts the team to solo. Submitted or verified payments block removal.",
                              run: async () => {
                                await removeAdminParticipant(p.team_id, p.id);
                                setConfirmState(null);
                                setNotice(
                                  `Removed ${p.full_name} from ${p.team_name}.`,
                                );
                                refresh();
                              },
                            })
                          }
                          aria-label={`Remove ${p.full_name}`}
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
            {pageData?.count ?? 0} total · page {page} of {totalPages}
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

      {detailParticipant ? (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#161716]/40"
          onClick={() => setDetailParticipant(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Participant details"
            className="h-full w-full max-w-md overflow-y-auto border-l border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#161716]/10 pb-4">
              <h2 className="m-0 text-lg font-bold text-[#161716]">
                Participant Details
              </h2>
              <button
                type="button"
                onClick={() => setDetailParticipant(null)}
                aria-label="Close"
                className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3">
                <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#ff4500]">
                  {detailParticipant.role_in_team} · {detailParticipant.identifier}
                </p>
                <p className="m-0 mt-1 text-base font-bold text-[#161716]">
                  {detailParticipant.full_name}
                </p>
                <p className="m-0 font-mono text-xs text-[#817f79]">
                  {detailParticipant.usn}
                </p>
              </div>
              <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3 text-xs">
                <p className="m-0 font-semibold text-[#161716]">Contact</p>
                <p className="m-0 mt-1 text-[#817f79]">{detailParticipant.email}</p>
                <p className="m-0 text-[#817f79]">
                  {detailParticipant.department} · {detailParticipant.contact_number}
                </p>
              </div>
              <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3 text-xs">
                <p className="m-0 font-semibold text-[#161716]">Team &amp; Event</p>
                <Link
                  to={buildAdminHref(basePath, `teams/${detailParticipant.team_id}`)}
                  onClick={() => setDetailParticipant(null)}
                  className="mt-1 inline-block font-semibold text-[#ff4500] no-underline hover:underline"
                >
                  {detailParticipant.team_name} ({detailParticipant.team_identifier})
                </Link>
                <p className="m-0 mt-0.5 text-[#817f79]">
                  {detailParticipant.event_title ?? "—"} · {detailParticipant.team_institution}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusPill
                    label={detailParticipant.team_approval_status}
                    tone={TEAM_TONE[detailParticipant.team_approval_status] ?? "neutral"}
                  />
                  <StatusPill
                    label={detailParticipant.payment_status}
                    tone={PAY_TONE[detailParticipant.payment_status] ?? "neutral"}
                  />
                </div>
              </div>
              <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3 text-xs">
                <p className="m-0 font-semibold text-[#161716]">
                  Team Score: <span className="font-mono">{detailParticipant.team_score}</span>
                </p>
                <p className="m-0 mt-1 text-[#817f79]">
                  Registered: {formatDate(detailParticipant.created_at)}
                </p>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      {modal ? (
        <AdminParticipantModal
          mode={modal.mode}
          participant={modal.participant}
          teams={teams}
          onClose={() => setModal(null)}
          onSaved={(msg) => {
            setModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {confirmState ? (
        <AdminConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel="Confirm Remove"
          tone="danger"
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.run}
        />
      ) : null}
    </div>
  );
}

function AdminParticipantModal({
  mode,
  participant,
  teams,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  participant?: AdminParticipantItem;
  teams: AdminTeamExtended[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const openTeams = teams.filter((t) => t.team_size < 2);
  const [teamId, setTeamId] = useState(
    participant?.team_id ?? openTeams[0]?.id ?? "",
  );
  const [moveToTeamId, setMoveToTeamId] = useState(
    participant?.team_id ?? "",
  );
  const [fullName, setFullName] = useState(participant?.full_name ?? "");
  const [email, setEmail] = useState(participant?.email ?? "");
  const [usn, setUsn] = useState(participant?.usn ?? "");
  const [department, setDepartment] = useState(participant?.department ?? "");
  const [contactNumber, setContactNumber] = useState(
    participant?.contact_number ?? "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "create" && !teamId) {
      setError("Select an open team (1/2 slot).");
      return;
    }
    if (!fullName.trim() || !isValidEmail(email) || !usn.trim() || !department.trim()) {
      setError("All participant fields must be valid.");
      return;
    }
    if (!isValidPhone(contactNumber)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "create") {
        await addAdminParticipant({
          team_id: teamId,
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          usn: usn.trim().toUpperCase(),
          department: department.trim(),
          contact_number: contactNumber.trim(),
        });
        onSaved(`Added participant ${fullName.trim()}.`);
      } else if (participant) {
        await updateAdminParticipant(participant.id, {
          team_id: participant.team_id,
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          usn: usn.trim().toUpperCase(),
          department: department.trim(),
          contact_number: contactNumber.trim(),
          ...(participant.role_in_team === "MEMBER_2" &&
          moveToTeamId &&
          moveToTeamId !== participant.team_id
            ? { move_to_team_id: moveToTeamId }
            : {}),
        });
        onSaved(`Updated participant ${fullName.trim()}.`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save participant.",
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
        aria-label={mode === "create" ? "Add Participant" : "Edit Participant"}
        className="w-full max-w-lg rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold text-[#161716]">
            {mode === "create"
              ? "Add Participant to Team"
              : `Edit ${participant?.full_name}`}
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
                Target Open Team (1/2) *
              </span>
              {openTeams.length === 0 ? (
                <p className="m-0 rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-xs text-[#817f79]">
                  All existing teams already have 2 participants.
                </p>
              ) : (
                <select
                  required
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
                >
                  {openTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.team_size}/2) · {t.event_title ?? "Event"}
                    </option>
                  ))}
                </select>
              )}
            </label>
          ) : null}

          {mode === "edit" && participant?.role_in_team === "MEMBER_2" ? (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Team Association (Open Teams)
              </span>
              <select
                value={moveToTeamId}
                onChange={(e) => setMoveToTeamId(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              >
                <option value={participant.team_id}>
                  Keep in {participant.team_name}
                </option>
                {openTeams
                  .filter((t) => t.id !== participant.team_id)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      Move to {t.name} ({t.event_title ?? "Event"})
                    </option>
                  ))}
              </select>
            </label>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Full Name *
              </span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                USN *
              </span>
              <input
                required
                maxLength={20}
                value={usn}
                onChange={(e) => setUsn(e.target.value.toUpperCase())}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Email *
            </span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Department *
              </span>
              <input
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                10-digit Mobile *
              </span>
              <input
                required
                value={contactNumber}
                onChange={(e) =>
                  setContactNumber(sanitizePhoneInput(e.target.value))
                }
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm"
              />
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
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || (mode === "create" && openTeams.length === 0)}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Add Participant" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
