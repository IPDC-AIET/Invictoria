import { useCallback, useEffect, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Panel } from "@/components/dashboard/ui";
import ScoreManagementPanel from "../components/ScoreManagementPanel";
import {
  fetchVolunteerScores,
  type VolunteerScoresResponse,
} from "../services/volunteerApi";

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function VolunteerScoresView() {
  const [data, setData] = useState<VolunteerScoresResponse | null>(null);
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

    fetchVolunteerScores({}, controller.signal)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load scoring data.",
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
            Live scoring
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Event Score Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Enter and update criterion scores for your assigned teams using the official round scoring rules.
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

      <Panel
        title="Score Entry & Updates"
        subtitle="Select an assigned team and published round to enter or modify criterion marks"
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading rounds &amp; scores…
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-[#ba1a1a]" />
            <p className="m-0 text-sm font-semibold text-[#161716]">{error}</p>
          </div>
        ) : data ? (
          <ScoreManagementPanel
            teams={data.teams}
            rounds={data.rounds}
            scores={data.results}
            onSaved={refresh}
          />
        ) : null}
      </Panel>

      <Panel
        title="Recorded Scores Log"
        subtitle="All scores currently saved across your assigned teams"
        action={`${data?.results.length ?? 0} entries`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : !data || data.results.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#817f79]">
            No scores recorded yet for your assigned teams.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  {["Team", "Round", "Criterion", "Points", "Updated By", "Updated At"].map(
                    (h) => (
                      <th
                        key={h}
                        className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {data.results.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3 pl-0 text-sm font-semibold text-[#161716]">
                      {s.team_name}
                    </td>
                    <td className="px-3 py-3 text-sm text-[#817f79]">
                      {s.round_name}
                    </td>
                    <td className="px-3 py-3 text-sm text-[#161716]">
                      {s.criterion_label}
                      {s.feedback ? (
                        <span className="block text-xs text-[#817f79]">
                          {s.feedback}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 font-mono text-sm font-bold text-[#161716]">
                      {s.points} / {s.max_score ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#817f79]">
                      <strong className="text-[#161716]">
                        {s.updated_by_name}
                      </strong>{" "}
                      ({s.updated_by_role})
                    </td>
                    <td className="px-3 py-3 pr-0 font-mono text-xs text-[#817f79]">
                      {formatTimestamp(s.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
