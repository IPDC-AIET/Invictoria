export default function LeaderboardSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="w-full">
      <span className="sr-only">Loading leaderboard&hellip;</span>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:items-end">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className={`animate-pulse rounded-2xl border border-[#cccccc] bg-[#fafafa] ${
              index === 1 ? "sm:min-h-[300px]" : "sm:min-h-[240px]"
            } min-h-[180px]`}
          />
        ))}
      </div>

      <div className="mt-12 overflow-hidden rounded-2xl border border-[#cccccc] bg-[#fafafa]">
        <div className="h-14 border-b border-[#cccccc] bg-[#eae9e5]/60" />
        <ul>
          {Array.from({ length: 6 }).map((_, index) => (
            <li
              key={index}
              className="flex items-center gap-4 border-b border-[#cccccc]/70 px-6 py-5 last:border-b-0"
            >
              <div className="h-9 w-9 animate-pulse rounded-lg bg-[#eae9e5]" />
              <div className="h-11 w-11 animate-pulse rounded-xl bg-[#eae9e5]" />
              <div className="h-5 flex-1 animate-pulse rounded bg-[#eae9e5]" />
              <div className="h-7 w-24 animate-pulse rounded-full bg-[#eae9e5]" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}