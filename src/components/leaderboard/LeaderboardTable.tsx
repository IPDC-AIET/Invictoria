import { StatusPill } from "@/components/dashboard/ui";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { formatStatusLabel, statusToTone } from "./status";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
}

export default function LeaderboardTable({ entries }: LeaderboardTableProps) {
  return (
    <section aria-labelledby="rankings-heading" className="mt-12">
      <div className="mb-6 flex items-baseline justify-between gap-4">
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

      {/* Desktop / tablet: semantic table */}
      <div className="hidden overflow-hidden rounded-2xl border border-[#cccccc] bg-[#fafafa] sm:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Complete public leaderboard rankings. Rank, team name and public status only.
          </caption>
          <thead>
            <tr className="border-b border-[#cccccc] bg-[#eae9e5]/60">
              <th
                scope="col"
                className="w-24 px-5 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]"
              >
                Rank
              </th>
              <th
                scope="col"
                className="px-5 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]"
              >
                Team
              </th>
              <th
                scope="col"
                className="w-48 px-5 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]"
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
                  className="border-b border-[#cccccc]/70 transition-colors last:border-b-0 hover:bg-[#eae9e5]/40"
                >
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 font-mono text-sm font-bold ${
                        isTop
                          ? "bg-[#ff4500] text-white"
                          : "bg-[#eae9e5] text-[#161716]"
                      }`}
                    >
                      {entry.rank}
                    </span>
                  </td>
                  <th
                    scope="row"
                    className="px-5 py-4 text-base font-semibold tracking-tight text-[#161716]"
                  >
                    {entry.team_name}
                  </th>
                  <td className="px-5 py-4 text-right">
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

      {/* Mobile: stacked list, no horizontal overflow */}
      <ul className="overflow-hidden rounded-2xl border border-[#cccccc] bg-[#fafafa] sm:hidden">
        {entries.map((entry) => {
          const isTop = entry.rank <= 3;
          return (
            <li
              key={entry.team_id}
              className="flex items-center gap-3 border-b border-[#cccccc]/70 px-4 py-4 last:border-b-0"
            >
              <span
                className={`inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 font-mono text-sm font-bold ${
                  isTop ? "bg-[#ff4500] text-white" : "bg-[#eae9e5] text-[#161716]"
                }`}
              >
                {entry.rank}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold tracking-tight text-[#161716]">
                  {entry.team_name}
                </p>
                <div className="mt-1.5">
                  <StatusPill
                    label={formatStatusLabel(entry.status)}
                    tone={statusToTone(entry.status)}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}