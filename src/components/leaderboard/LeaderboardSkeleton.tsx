export default function LeaderboardSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="w-full"
    >
      <span className="sr-only">Loading leaderboard&hellip;</span>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-2xl border border-[#cccccc] bg-[#fafafa]"
          />
        ))}
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-[#cccccc] bg-[#fafafa]">
        <div className="h-12 border-b border-[#cccccc] bg-[#eae9e5]/60" />
        <ul>
          {Array.from({ length: 5 }).map((_, index) => (
            <li
              key={index}
              className="flex items-center gap-4 border-b border-[#cccccc]/70 px-5 py-4 last:border-b-0"
            >
              <div className="h-6 w-8 animate-pulse rounded bg-[#eae9e5]" />
              <div className="h-4 flex-1 animate-pulse rounded bg-[#eae9e5]" />
              <div className="h-6 w-24 animate-pulse rounded-full bg-[#eae9e5]" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}