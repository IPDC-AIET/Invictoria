import { Trophy } from "lucide-react";

export default function LeaderboardEmpty() {
  return (
    <div
      role="status"
      className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-dashed border-[#cccccc] bg-[#fafafa] px-6 py-24 text-center"
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eae9e5] text-[#817f79]">
        <Trophy className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-7 text-2xl font-bold tracking-tight text-[#161716] sm:text-3xl">
        No rankings yet
      </h2>
      <p className="mt-3 max-w-md text-base leading-relaxed text-[#817f79]">
        The leaderboard is live and will populate automatically once results are
        published. This page refreshes every 2 seconds.
      </p>
      <span className="mt-7 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff4500]" />
        Waiting for first results
      </span>
    </div>
  );
}