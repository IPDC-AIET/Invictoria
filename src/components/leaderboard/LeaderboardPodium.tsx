import { Crown } from "lucide-react";
import { StatusPill } from "@/components/dashboard/ui";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { teamInitials, ordinal } from "./monogram";
import { formatStatusLabel, statusToTone } from "./status";

interface LeaderboardPodiumProps {
  entries: LeaderboardEntry[];
}

interface PodiumStyle {
  card: string;
  badge: string;
  monogram: string;
  name: string;
  order: string;
  height: string;
}

const PODIUM_STYLES: Record<number, PodiumStyle> = {
  1: {
    card: "border-[#ff4500] bg-[#fafafa] shadow-[0_0_0_1px_rgba(255,69,0,0.35)]",
    badge: "bg-[#ff4500] text-white",
    monogram: "bg-[#ff4500] text-white",
    name: "text-[#161716]",
    order: "sm:order-2",
    height: "sm:min-h-[340px]",
  },
  2: {
    card: "border-[#cccccc] bg-[#fafafa]",
    badge: "bg-[#161716] text-[#fefcf6]",
    monogram: "bg-[#eae9e5] text-[#161716]",
    name: "text-[#161716]",
    order: "sm:order-1",
    height: "sm:min-h-[270px]",
  },
  3: {
    card: "border-[#cccccc] bg-[#fafafa]",
    badge: "bg-[#161716] text-[#fefcf6]",
    monogram: "bg-[#eae9e5] text-[#161716]",
    name: "text-[#161716]",
    order: "sm:order-3",
    height: "sm:min-h-[240px]",
  },
};

// Neutral styling for any unexpected rank so it is never styled as a
// specific podium position.
const FALLBACK_PODIUM_STYLE: PodiumStyle = {
  card: "border-[#cccccc] bg-[#fafafa]",
  badge: "bg-[#eae9e5] text-[#161716]",
  monogram: "bg-[#eae9e5] text-[#161716]",
  name: "text-[#161716]",
  order: "",
  height: "sm:min-h-[240px]",
};

export default function LeaderboardPodium({ entries }: LeaderboardPodiumProps) {
  const top = entries.slice(0, 3);
  if (top.length === 0) return null;

  return (
    <section aria-labelledby="podium-heading">
      <div className="mb-8 flex items-baseline justify-between gap-4">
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

      <ol className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:items-end">
        {top.map((entry) => {
          const style = PODIUM_STYLES[entry.rank] ?? FALLBACK_PODIUM_STYLE;
          const isFirst = entry.rank === 1;
          return (
            <li
              key={entry.team_id}
              className={`${style.order} ${style.height} relative flex flex-col justify-between rounded-2xl border p-7 ${style.card}`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl font-mono text-lg font-bold ${style.monogram}`}
                    aria-hidden="true"
                  >
                    {teamInitials(entry.team_name)}
                  </span>
                  <div className="flex items-center gap-2">
                    {isFirst ? (
                      <Crown className="h-5 w-5 text-[#ff4500]" aria-hidden="true" />
                    ) : null}
                    <span
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 font-mono text-sm font-bold ${style.badge}`}
                    >
                      {ordinal(entry.rank)}
                    </span>
                  </div>
                </div>

                <h3
                  className={`mt-6 text-2xl font-bold leading-tight tracking-tight ${style.name} ${
                    isFirst ? "sm:text-3xl" : ""
                  }`}
                >
                  {entry.team_name}
                </h3>
              </div>

              <div className="mt-6">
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