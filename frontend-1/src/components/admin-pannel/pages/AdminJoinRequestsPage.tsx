import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import { buildAdminHref } from "../adminPannel.constants";
import { AdminButton } from "../components/AdminButton";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import { useDocumentScrollLock } from "../components/useDocumentScrollLock";
import {
  fetchAdminEvents,
  fetchAdminJoinRequests,
  reviewTeamJoinRequest,
  type AdminEventItem,
  type AdminJoinRequestItem,
  type PaginatedResponse,
} from "../adminService";

const STATUS_TONE: Record<string, StatusTone> = {
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "danger",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminJoinRequestsPage({
  basePath = "/admin",
}: {
  basePath?: string;
}) {
  const [data, setData] = useState<PaginatedResponse<AdminJoinRequestItem> | null>(
    null,
  );
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PENDING" | "ACCEPTED" | "REJECTED"
  >("PENDING");
  const [eventFilter, setEventFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [acceptTarget, setAcceptTarget] = useState<AdminJoinRequestItem | null>(
    null,
  );
  const [rejectTarget, setRejectTarget] = useState<AdminJoinRequestItem | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [rejectBusy, setRejectBusy] = useState(false);
  const [rejectError, setRejectError] = useState<string | null>(null);
  useDocumentScrollLock(Boolean(rejectTarget));

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAdminJoinRequests(
        {
          status: statusFilter,
          eventId: eventFilter || undefined,
          search: search || undefined,
          page,
        },
        controller.signal,
      ),
      fetchAdminEvents({}, controller.signal).catch(() => ({
        results: [] as AdminEventItem[],
      })),
    ])
      .then(([reqRes, evRes]) => {
        if (cancelled) return;
        setData(reqRes);
        setEvents(evRes.results);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load team join requests.",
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
  }, [statusFilter, eventFilter, search, page, refreshKey]);

  const items = data?.results ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / 20));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Roster queue
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Team Join Requests
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Review and resolve pending partner join requests across all teams and events, or inspect full review history.
          </p>
        </div>
        <AdminButton variant="secondary" size="lg" onClick={refresh}>
          <RefreshCw className="h-4 w-4 text-[#ff4500]" />
          Refresh
        </AdminButton>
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
        title="Join Request Queue"
        subtitle="Accepting fills slot 2/2, promotes the requester to PARTICIPANT, and converts payment obligations"
        action={data ? `${data.count} total` : undefined}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search requester, USN, team, or leader…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(
                e.target.value as "ALL" | "PENDING" | "ACCEPTED" | "REJECTED",
              );
              setPage(1);
            }}
            aria-label="Filter by request status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716]"
          >
            <option value="PENDING">PENDING</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="ALL">All Statuses</option>
          </select>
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
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading join requests…
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center">
            <UserPlus className="mx-auto h-6 w-6 text-[#ff4500]" />
            <p className="mt-2 mb-0 text-xs text-[#817f79]">
              No join requests match your current filter.
            </p>
          </div>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Requester
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Target Team
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Event
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Status
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Review Audit
                  </th>
                  <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((req) => (
                  <tr
                    key={req.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3 align-top first:pl-0">
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        {req.requester.full_name}
                      </p>
                      <p className="m-0 font-mono text-xs text-[#817f79]">
                        {req.requester.usn} · {req.requester.department}
                      </p>
                      <p className="m-0 text-xs text-[#817f79]">{req.requester.email}</p>
                    </td>
                    <td className="px-3 py-3 align-top text-xs">
                      <Link
                        to={buildAdminHref(basePath, `teams/${req.team_id}`)}
                        className="text-sm font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                      >
                        {req.team_name}
                      </Link>
                      <p className="m-0 text-[#817f79]">
                        Leader: {req.leader_name} · {req.team_size}/2
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#817f79]">
                      <p className="m-0 font-medium text-[#161716]">
                        {req.event_title ?? "—"}
                      </p>
                      <p className="m-0">{formatDate(req.created_at)}</p>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <StatusPill
                        label={req.status}
                        tone={STATUS_TONE[req.status] ?? "neutral"}
                      />
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#817f79]">
                      {req.reviewed_at ? (
                        <>
                          <p className="m-0 font-medium text-[#161716]">
                            {req.reviewed_by_name ?? "Administrator"}
                          </p>
                          <p className="m-0">{formatDate(req.reviewed_at)}</p>
                          {req.rejection_reason ? (
                            <p className="m-0 mt-1 text-[#ba1a1a]">
                              Reason: {req.rejection_reason}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-3 pr-0 align-top text-right">
                      {req.status === "PENDING" ? (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <AdminButton
                            variant="approve"
                            size="sm"
                            onClick={() => setAcceptTarget(req)}
                          >
                            Accept
                          </AdminButton>
                          <AdminButton
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setRejectTarget(req);
                              setRejectReason("");
                              setRejectError(null);
                            }}
                          >
                            Reject
                          </AdminButton>
                        </div>
                      ) : (
                        <Link
                          to={buildAdminHref(basePath, `teams/${req.team_id}`)}
                          className="text-xs font-semibold text-[#ff4500] no-underline hover:underline"
                        >
                          View Team
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.count > 20 ? (
          <div className="mt-4 flex items-center justify-between border-t border-[#161716]/10 pt-3">
            <span className="text-xs text-[#817f79]">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <AdminButton
                variant="outline"
                size="md"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </AdminButton>
              <AdminButton
                variant="outline"
                size="md"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="h-4 w-4" />
              </AdminButton>
            </div>
          </div>
        ) : null}
      </Panel>

      {acceptTarget ? (
        <AdminConfirmDialog
          title={`Accept ${acceptTarget.requester.full_name} into ${acceptTarget.team_name}?`}
          description="This adds the requester as Member 2, promotes them to PARTICIPANT, and rejects competing pending requests for this team."
          confirmLabel="Accept Join Request"
          tone="primary"
          onClose={() => setAcceptTarget(null)}
          onConfirm={async () => {
            await reviewTeamJoinRequest(acceptTarget.id, { status: "ACCEPTED" });
            const name = acceptTarget.requester.full_name;
            setAcceptTarget(null);
            setNotice(`Accepted join request from ${name}.`);
            refresh();
          }}
        />
      ) : null}

      {rejectTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => !rejectBusy && setRejectTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reject join request"
            data-lenis-prevent=""
            className="max-h-[90vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
              Reject join request from {rejectTarget.requester.full_name}?
            </h3>
            <p className="mt-1 mb-0 text-xs text-[#817f79]">
              Team: {rejectTarget.team_name} ({rejectTarget.event_title ?? "Event"})
            </p>
            <label className="mt-4 block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Rejection Reason *
              </span>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason shared with the requester…"
                className="w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-sm text-[#161716]"
              />
            </label>
            {rejectError ? (
              <p role="alert" className="m-0 mt-2 text-xs font-semibold text-[#ba1a1a]">
                {rejectError}
              </p>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <AdminButton
                variant="outline"
                size="lg"
                disabled={rejectBusy}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </AdminButton>
              <AdminButton
                variant="destructive-solid"
                size="lg"
                loading={rejectBusy}
                onClick={async () => {
                  if (!rejectReason.trim()) {
                    setRejectError("A rejection reason is required.");
                    return;
                  }
                  setRejectBusy(true);
                  setRejectError(null);
                  try {
                    await reviewTeamJoinRequest(rejectTarget.id, {
                      status: "REJECTED",
                      rejection_reason: rejectReason.trim(),
                    });
                    const name = rejectTarget.requester.full_name;
                    setRejectTarget(null);
                    setNotice(`Rejected join request from ${name}.`);
                    refresh();
                  } catch (err) {
                    setRejectError(
                      err instanceof Error ? err.message : "Could not reject request.",
                    );
                  } finally {
                    setRejectBusy(false);
                  }
                }}
              >
                Reject Request
              </AdminButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
