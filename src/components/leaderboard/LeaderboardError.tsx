import { AlertTriangle, RotateCw } from "lucide-react";

interface LeaderboardErrorProps {
  message: string;
  onRetry: () => void;
}

export default function LeaderboardError({ message, onRetry }: LeaderboardErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#cccccc] bg-[#fafafa] px-6 py-20 text-center"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ff4500]/10 text-[#ff4500]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-6 text-xl font-bold tracking-tight text-[#161716] sm:text-2xl">
        Couldn&apos;t load the leaderboard
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#817f79]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="btn-primary mt-6 h-11 px-5 text-sm font-bold"
      >
        <RotateCw className="mr-2 h-4 w-4" aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}