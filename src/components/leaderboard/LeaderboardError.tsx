import { AlertTriangle, RotateCw } from "lucide-react";

interface LeaderboardErrorProps {
  message: string;
  onRetry: () => void;
}

export default function LeaderboardError({ message, onRetry }: LeaderboardErrorProps) {
  return (
    <div
      role="alert"
      className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-[#cccccc] bg-[#fafafa] px-6 py-24 text-center"
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ff4500]/10 text-[#ff4500]">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-7 text-2xl font-bold tracking-tight text-[#161716] sm:text-3xl">
        Service temporarily unavailable
      </h2>
      <p className="mt-3 max-w-md text-base leading-relaxed text-[#817f79]">{message}</p>
      <p className="mt-2 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]">
        This page retries automatically every 2 seconds
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="btn-primary mt-8 h-12 px-6 text-sm font-bold"
      >
        <RotateCw className="mr-2 h-4 w-4" aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}