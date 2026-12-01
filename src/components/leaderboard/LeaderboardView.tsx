"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchLeaderboard, LeaderboardError } from "@/services/leaderboard";
import type { LeaderboardEntry, LeaderboardPhase } from "@/types/leaderboard";
import LeaderboardEmpty from "./LeaderboardEmpty";
import LeaderboardErrorState from "./LeaderboardError";
import LeaderboardPodium from "./LeaderboardPodium";
import LeaderboardSkeleton from "./LeaderboardSkeleton";
import LeaderboardTable from "./LeaderboardTable";

const POLL_INTERVAL_MS = 2000;

interface GsapLike {
  context: (fn: () => void, scope: Element | string) => { revert: () => void };
  fromTo: (
    target: Element | string | NodeListOf<Element>,
    from: Record<string, unknown>,
    to: Record<string, unknown>,
  ) => unknown;
}

function getGsap(): GsapLike | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { gsap?: GsapLike }).gsap;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatUpdatedTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof LeaderboardError) {
    switch (error.kind) {
      case "network":
        return "We couldn't reach the server. Check your connection and try again.";
      case "http":
        return "The leaderboard service is temporarily unavailable. Please try again shortly.";
      case "shape":
        return "The leaderboard returned data in an unexpected format.";
      default:
        return error.message;
    }
  }
  return "Something went wrong while loading the leaderboard.";
}

export default function LeaderboardView() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [phase, setPhase] = useState<LeaderboardPhase>("initial-loading");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const hasLoadedRef = useRef(false);

  const load = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await fetchLeaderboard(controller.signal);
      if (!mountedRef.current || controller.signal.aborted) return;

      // Order by ascending numeric rank once, so the podium and the full
      // rankings render from the same sequence. Array.prototype.sort is stable,
      // so equal ranks keep the backend order.
      const sorted = [...data].sort((a, b) => a.rank - b.rank);

      setEntries(sorted);
      setLastUpdated(new Date());
      setErrorMessage(null);
      setReconnecting(false);
      hasLoadedRef.current = true;
      setPhase(sorted.length === 0 ? "empty" : "live");
    } catch (error) {
      if (!mountedRef.current) return;
      if (error instanceof DOMException && error.name === "AbortError") return;

      if (hasLoadedRef.current) {
        // Preserve the last successful leaderboard; surface a subtle state only.
        setReconnecting(true);
        setPhase((current) =>
          current === "initial-loading" ? "error" : current === "empty" ? "empty" : "live",
        );
      } else {
        setErrorMessage(toErrorMessage(error));
        setPhase("error");
      }
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    let cancelled = false;
    let timerId = 0;

    // Self-scheduling loop: the next poll is queued only after the current one
    // settles, so requests can never overlap. The first run is scheduled at 0ms
    // to fetch immediately after mount without a synchronous setState in the
    // effect body.
    const tick = async () => {
      await load();
      if (!cancelled) {
        timerId = window.setTimeout(tick, POLL_INTERVAL_MS);
      }
    };

    timerId = window.setTimeout(tick, 0);

    return () => {
      cancelled = true;
      mountedRef.current = false;
      window.clearTimeout(timerId);
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [load]);

  useEffect(() => {
    const gsap = getGsap();
    const node = heroRef.current;
    if (!gsap || !node || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        node.querySelectorAll("[data-reveal]"),
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power3.out" },
      );
    }, node);

    return () => ctx.revert();
  }, []);

  const handleRetry = useCallback(() => {
    setErrorMessage(null);
    setReconnecting(false);
    if (!hasLoadedRef.current) {
      setPhase("initial-loading");
    }
    void load();
  }, [load]);

  return (
    <div className="w-full">
      <section
        ref={heroRef}
        aria-labelledby="leaderboard-title"
        className="border-b border-[#cccccc] pb-10"
      >
        <div data-reveal className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#ff4500]/30 bg-[#ff4500]/5 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff4500]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4500]" />
            IPDC &middot; Invictoria
          </span>
          <span
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]"
            aria-live="polite"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                reconnecting
                  ? "bg-amber-500"
                  : phase === "error"
                    ? "bg-red-500"
                    : "animate-pulse bg-emerald-500"
              }`}
            />
            {reconnecting
              ? "Reconnecting"
              : phase === "error"
                ? "Offline"
                : phase === "initial-loading"
                  ? "Connecting"
                  : "Live"}
          </span>
        </div>

        <h1
          id="leaderboard-title"
          data-reveal
          className="u-text-display mt-6 text-[#161716]"
        >
          THE LEADERBOARD<span className="text-[#ff4500]">.</span>
        </h1>

        <p
          data-reveal
          className="mt-5 max-w-xl text-base font-semibold leading-relaxed text-[#817f79] sm:text-lg"
        >
          Live public rankings for Invictoria. Standings update automatically every
          two seconds &mdash; no refresh needed.
        </p>

        <div
          data-reveal
          className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]"
        >
          <span>
            {lastUpdated
              ? `Last updated ${formatUpdatedTime(lastUpdated)} IST`
              : "Awaiting first update"}
          </span>
          <span aria-hidden="true" className="text-[#cccccc]">
            /
          </span>
          <span>Rank &middot; Team &middot; Status only</span>
        </div>
      </section>

      <div className="pt-10">
        {phase === "initial-loading" ? <LeaderboardSkeleton /> : null}

        {phase === "error" ? (
          <LeaderboardErrorState
            message={errorMessage ?? "The leaderboard is currently unavailable."}
            onRetry={handleRetry}
          />
        ) : null}

        {phase === "empty" ? <LeaderboardEmpty /> : null}

        {phase === "live" ? (
          <>
            <LeaderboardPodium entries={entries} />
            <LeaderboardTable entries={entries} />
          </>
        ) : null}
      </div>
    </div>
  );
}