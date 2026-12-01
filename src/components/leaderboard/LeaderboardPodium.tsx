import { Crown } from "lucide-react";
import { StatusPill } from "@/components/dashboard/ui";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { formatStatusLabel, statusToTone } from "./status";

interface LeaderboardPodiumProps {
  entries: LeaderboardEntry[];
}

const PODIUM_STYLES: Record<
  number,
  { ring: string; badge: string; label: string; order: string }
> = {
  1: {
    ring: "border-[#ff4500] bg-[#fafafa]",
    badge: "bg-[#ff4500] text-white",
    label: "text-[#ff4500]",
    order: "sm:order-2",
  },
  2: {
    ring: "border-[#cccccc] bg-[#fafafa]",
    badge: "bg-[#161716] text-[#fefcf6]",
    label: "text-[#817f79]",
    order: "sm:order-1",
  },
  3: {
    ring: "border-[#cccccc] bg-[#fafafa]",
    badge: "bg-[#161716] text-[#fefcf6]",
    label: "text-[#817f79]",
    order: "sm:order-3",
  },
};

// Neutral, non-ranked styling for any unexpected rank value so it is never
// mistaken for a specific podium position.
const FALLBACK_PODIUM_STYLE = {
  ring: "border-[#cccccc] bg-[#fafafa]",
  badge: "bg-[#eae9e5] text-[#161716]",
  label: "text-[#817f79]",
  order: "",
};

export default function LeaderboardPodium({ entries }: LeaderboardPodiumProps) {
  const top = entries.slice(0, 3);
  if (top.length === 0) return null;

  return (
    <section aria-labelledby="podium-heading" className="mt-14">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2
          id="podium-heading"
          className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#817f79]"
        >
          Leading teams
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]">
          Top {top.length}
        </span>
      </div>

      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
        {top.map((entry) => {
          const style = PODIUM_STYLES[entry.rank] ?? FALLBACK_PODIUM_STYLE;
          const isFirst = entry.rank === 1;
          return (
            <li
              key={entry.team_id}
              className={`${style.order} relative flex flex-col rounded-2xl border ${style.ring} p-6 ${
                isFirst ? "sm:pb-8 sm:pt-8" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2 font-mono text-sm font-bold ${style.badge}`}
                >
                  {entry.rank}
                </span>
                {isFirst ? (
                  <Crown className="h-5 w-5 text-[#ff4500]" aria-hidden="true" />
                ) : null}
              </div>

              <h3
                className={`mt-5 text-2xl font-bold leading-tight tracking-tight text-[#161716] ${
                  isFirst ? "sm:text-3xl" : ""
                }`}
              >
                {entry.team_name}
              </h3>

              <div className="mt-4">
                <StatusPill
                  label={formatStatusLabel(entry.status)}
                  tone={statusToTone(entry.status)}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}