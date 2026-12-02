"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Clock, MapPin, Radio } from "lucide-react";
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
        { opacity: 0, y: 18 },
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

  const statusLabel = reconnecting
    ? "Reconnecting\u2026"
    : phase === "error"
      ? "Service unavailable"
      : phase === "initial-loading"
        ? "Connecting\u2026"
        : "Live \u00b7 Auto-refreshes every 2s";

  const statusDot = reconnecting
    ? "bg-amber-500"
    : phase === "error"
      ? "bg-red-500"
      : "animate-pulse bg-emerald-500";

  return (
    <div className="w-full">
      <section
        ref={heroRef}
        aria-labelledby="leaderboard-title"
        className="relative overflow-hidden border-b border-[#cccccc]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.5]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(22,23,22,0.08) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative mx-auto w-full max-w-[1380px] px-4 py-14 sm:px-6 sm:py-20">
          <div data-reveal className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ff4500]/30 bg-[#ff4500]/5 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff4500]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff4500]" />
              IPDC &middot; Invictoria
            </span>
            <span
              className="inline-flex items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fefcf6] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#817f79]"
              aria-live="polite"
            >
              <span className={`h-2 w-2 rounded-full ${statusDot}`} />
              {statusLabel}
            </span>
          </div>

          <h1
            id="leaderboard-title"
            data-reveal
            className="u-text-display mt-7 max-w-4xl text-[#161716]"
          >
            THE LEADERBOARD<span className="text-[#ff4500]">.</span>
          </h1>

          <p
            data-reveal
            className="mt-6 max-w-2xl text-lg font-semibold leading-relaxed text-[#817f79] sm:text-xl"
          >
            The leading teams competing in the Invictoria technical debate at IPDC,
            ranked live as results are published.
          </p>

          <div
            data-reveal
            className="mt-8 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#161716]"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
              <CalendarDays className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
              4&ndash;5 December
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
              <MapPin className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
              Alva&apos;s (AIET)
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
              <MapPin className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
              Mijar
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
              <Radio className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
              Public rankings
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#817f79]">
              <Clock className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
              {lastUpdated
                ? `Updated ${formatUpdatedTime(lastUpdated)} IST`
                : "Awaiting first update"}
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16">
        {phase === "initial-loading" ? <LeaderboardSkeleton /> : null}

        {phase === "error" ? (
          <LeaderboardErrorState
            message={errorMessage ?? "The leaderboard is temporarily unavailable."}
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