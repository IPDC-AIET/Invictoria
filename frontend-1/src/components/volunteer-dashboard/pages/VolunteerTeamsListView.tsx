import { useCallback, useEffect, useMemo, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { AlertCircle, Loader2, RefreshCw, Search, UsersRound } from "lucide-react";
import { Panel } from "@/components/dashboard/ui";
import TeamCard from "../components/TeamCard";
import { fetchVolunteerTeams, type VolunteerTeam } from "../services/volunteerApi";

export default function VolunteerTeamsListView() {
  const [teams, setTeams] = useState<VolunteerTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchVolunteerTeams({}, controller.signal)
      .then((res) => {
        if (!cancelled) setTeams(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Could not load assigned teams.",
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((t) => {
      if (statusFilter !== "ALL" && t.approval_status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.identifier.toLowerCase().includes(q) ||
        t.institution.toLowerCase().includes(q) ||
        (t.event_title ?? "").toLowerCase().includes(q) ||
        t.leader.full_name.toLowerCase().includes(q) ||
        (t.member_2?.full_name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [teams, search, statusFilter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Assigned scope
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Assigned Teams
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Select a team to manage participants, inspect event status, and enter or edit round scores.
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

      <Panel
        title="Team Roster"
        subtitle="Only teams explicitly assigned to you by an administrator are visible"
        action={`${filtered.length} of ${teams.length}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-[#817f79]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team name, ID, institution or participant…"
              className="w-full bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79]"
            />
          </label>
          <select
            aria-label="Filter by approval status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
          >
            <option value="ALL">All statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading assigned teams…
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-[#ba1a1a]" />
            <p className="m-0 text-sm font-semibold text-[#161716]">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-2 rounded border border-[#161716]/15 px-3 py-1.5 text-xs font-semibold hover:bg-[#eae9e5]"
            >
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <UsersRound className="h-7 w-7 text-[#ff4500]" />
            <p className="m-0 text-sm font-semibold text-[#161716]">
              {teams.length === 0 ? "No teams assigned" : "No matching teams"}
            </p>
            <p className="m-0 text-xs text-[#817f79]">
              {teams.length === 0
                ? "Ask an administrator to assign teams to your volunteer account."
                : "Try clearing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
