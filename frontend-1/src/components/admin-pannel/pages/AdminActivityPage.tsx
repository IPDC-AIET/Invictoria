import { useCallback, useEffect, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import {
  Activity,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import {
  fetchAdminActivityLogs,
  type AdminActivityLogItem,
} from "../adminService";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminActivityPage() {
  const [items, setItems] = useState<AdminActivityLogItem[]>([]);
  const [availableActions, setAvailableActions] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const [entityFilter, setEntityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminActivityLogs(
      {
        page,
        entityType: entityFilter || undefined,
        action: actionFilter || undefined,
        actor: actorFilter || undefined,
        search: search || undefined,
      },
      controller.signal,
    )
      .then((res) => {
        if (cancelled) return;
        setItems(res.results);
        setTotalCount(res.count ?? res.results.length);
        setHasNext(Boolean(res.next));
        if (res.available_actions) setAvailableActions(res.available_actions);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load activity logs.",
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
  }, [page, entityFilter, actionFilter, actorFilter, search, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(totalCount / 20));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Immutable audit trail
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Admin Activity &amp; Audit Logs
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Inspect administrative and volunteer actions across users, roles, team assignments, participants, events, payments, and scores.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex h-10 items-center gap-2 rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
        >
          <RefreshCw className="h-4 w-4 text-[#ff4500]" />
          Refresh
        </button>
      </header>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3 text-sm font-medium text-[#410002]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
          <span>{error}</span>
        </div>
      ) : null}

      <Panel
        title="Audit Log Entries"
        subtitle="Sensitive credentials, tokens, and password hashes are excluded"
        action={`${totalCount} total`}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search details, entity…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-xs"
            />
          </div>
          <select
            value={entityFilter}
            onChange={(e) => {
              setEntityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by entity type"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-xs font-medium"
          >
            <option value="">All Entities</option>
            <option value="USER">Users &amp; Roles</option>
            <option value="TEAM">Teams &amp; Assignments</option>
            <option value="SCORE">Scores</option>
            <option value="EVENT">Events &amp; Rounds</option>
            <option value="PAYMENT">Payments</option>
          </select>
          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by action"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-xs font-medium"
          >
            <option value="">All Actions</option>
            {availableActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by actor name…"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-xs"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading logs…
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center">
            <Activity className="mx-auto h-6 w-6 text-[#ff4500]" />
            <p className="mt-2 mb-0 text-xs text-[#817f79]">
              No audit log entries match your filters.
            </p>
          </div>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Action
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Actor
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Affected Entity
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Details
                  </th>
                  <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Timestamp
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3 align-top first:pl-0">
                      <StatusPill label={log.title} tone={log.tone} />
                      <p className="m-0 mt-1 font-mono text-[10px] text-[#817f79]">
                        {log.action}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-xs">
                      <p className="m-0 font-semibold text-[#161716]">
                        {log.actor}
                      </p>
                      <p className="m-0 font-mono text-[10px] text-[#817f79]">
                        {log.actor_role ?? "SYSTEM"}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-xs">
                      <p className="m-0 font-semibold text-[#161716]">
                        {log.entity_label || "Platform"}
                      </p>
                      <p className="m-0 font-mono text-[10px] text-[#817f79]">
                        {log.entity_type}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#817f79]">
                      {log.detail || "—"}
                    </td>
                    <td className="px-3 py-3 pr-0 align-top text-right text-xs text-[#817f79]">
                      {formatDate(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
          <span className="font-mono text-[11px] text-[#817f79]">
            {totalCount} total · page {page} of {totalPages}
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
              onClick={() => setPage((p) => p + 1)}
              disabled={!hasNext && page >= totalPages}
              className="inline-flex h-9 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
