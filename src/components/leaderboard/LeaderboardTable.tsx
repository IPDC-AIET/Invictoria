import { StatusPill } from "@/components/dashboard/ui";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { teamInitials } from "./monogram";
import { formatStatusLabel, statusToTone } from "./status";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
}

export default function LeaderboardTable({ entries }: LeaderboardTableProps) {
  return (
    <section aria-labelledby="rankings-heading" className="mt-16">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h2
          id="rankings-heading"
          className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#817f79]"
        >
          Complete rankings
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]">
          {entries.length} {entries.length === 1 ? "team" : "teams"}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#cccccc] bg-[#fafafa]">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Complete public leaderboard rankings. Rank, team name and public status
            only.
          </caption>
          <thead className="hidden! sm:table-header-group!">
            <tr className="border-b border-[#cccccc] bg-[#eae9e5]/60">
              <th
                scope="col"
                className="w-24 px-6 py-4 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]"
              >
                Rank
              </th>
              <th
                scope="col"
                className="px-6 py-4 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]"
              >
                Team
              </th>
              <th
                scope="col"
                className="w-56 px-6 py-4 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]"
              >
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const isTop = entry.rank <= 3;
              return (
                <tr
                  key={entry.team_id}
                  className="flex flex-col gap-3 border-b border-[#cccccc]/70 px-5 py-5 last:border-b-0 sm:table-row sm:items-center sm:gap-0 sm:px-0 sm:py-0 sm:hover:bg-[#eae9e5]/40"
                >
                  <td className="sm:table-cell sm:px-6 sm:py-5">
                    <span
                      className={`inline-flex h-10 min-w-10 items-center justify-center rounded-lg px-2 font-mono text-sm font-bold ${
                        isTop ? "bg-[#ff4500] text-white" : "bg-[#eae9e5] text-[#161716]"
                      }`}
                    >
                      {entry.rank}
                    </span>
                  </td>
                  <td className="sm:table-cell sm:px-6 sm:py-5">
                    <span className="flex min-w-0 items-center gap-4">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold ${
                          isTop ? "bg-[#161716] text-[#fefcf6]" : "bg-[#eae9e5] text-[#161716]"
                        }`}
                        aria-hidden="true"
                      >
                        {teamInitials(entry.team_name)}
                      </span>
                      <span className="min-w-0 text-lg font-semibold tracking-tight text-[#161716]">
                        {entry.team_name}
                      </span>
                    </span>
                  </td>
                  <td className="sm:table-cell sm:px-6 sm:py-5 sm:text-right">
                    <StatusPill
                      label={formatStatusLabel(entry.status)}
                      tone={statusToTone(entry.status)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}