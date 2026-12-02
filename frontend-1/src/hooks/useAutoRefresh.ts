import { useEffect, useRef } from "react";

export interface UseAutoRefreshOptions {
  /** Polling interval in ms. Defaults to 10000. */
  intervalMs?: number;
  /** Whether auto-refresh is active. Defaults to true. */
  enabled?: boolean;
  /** Refetch when the window regains focus. Defaults to true. */
  refetchOnFocus?: boolean;
  /** Refetch when the document becomes visible. Defaults to true. */
  refetchOnVisibility?: boolean;
}

/**
 * Calls `onRefresh` on an interval and when the user returns to the tab.
 * The callback should perform a silent/background refresh (no loading spinner).
 */
export function useAutoRefresh(
  onRefresh: () => void,
  options: UseAutoRefreshOptions = {},
) {
  const {
    intervalMs = 10000,
    enabled = true,
    refetchOnFocus = true,
    refetchOnVisibility = true,
  } = options;

  const refreshRef = useRef(onRefresh);
  const lastRunRef = useRef(0);
  useEffect(() => {
    refreshRef.current = onRefresh;
  });

  useEffect(() => {
    if (!enabled) return;

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      // Focus + visibilitychange often fire together; run only once.
      if (now - lastRunRef.current < 750) return;
      lastRunRef.current = now;
      refreshRef.current();
    };

    const id = window.setInterval(tick, intervalMs);

    const onFocus = () => {
      if (refetchOnFocus) tick();
    };
    const onVisibility = () => {
      if (refetchOnVisibility && document.visibilityState === "visible") {
        tick();
      }
    };

    if (refetchOnFocus) window.addEventListener("focus", onFocus);
    if (refetchOnVisibility)
      document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(id);
      if (refetchOnFocus) window.removeEventListener("focus", onFocus);
      if (refetchOnVisibility)
        document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, intervalMs, refetchOnFocus, refetchOnVisibility]);
}
