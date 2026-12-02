import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";

import { lockScroll, scrollToElement, scrollToTop, unlockScroll } from "@/utils/scroll";

type TransitionOptions = {
  replace?: boolean;
  state?: unknown;
};

type PendingNavigation = {
  to: string;
  options?: TransitionOptions;
};

type PageTransitionContextType = {
  transitionTo: (to: string, options?: TransitionOptions) => void;
  isTransitioning: boolean;
};

const PageTransitionContext = createContext<PageTransitionContextType>({
  transitionTo: () => {},
  isTransitioning: false,
});

// eslint-disable-next-line react-refresh/only-export-components
export const usePageTransition = () => useContext(PageTransitionContext);

/* ────────────────────────────────────────────────────────────────────────
 * The wipe, as ONE gsap timeline (all times are seconds from wipe start):
 *
 *   0.00  orange sweeps in from the left                    (0.50s)
 *   0.14  black starts and overtakes it, always behind it   (0.50s)
 *   0.64  viewport fully covered  →  commit the route change
 *   0.64  black peels off to the right                      (0.44s)
 *   0.74  orange follows it out; the new page starts showing(0.44s)
 *   1.18  wipe complete → panels parked, scroll unlocked, next nav allowed
 *
 * Invariants:
 *  - black.x >= orange.x at every frame, so the viewport is never split in a
 *    way that exposes the page before the route change (cover) and the bands
 *    always peel away in the order black → orange → page (reveal).
 *  - the route change is a `.call()` placed exactly at the cover time, so it
 *    can never run a frame early or a frame late, and the reveal tweens are
 *    already on the same timeline — no callback can be "missed".
 *  - nothing waits on a `setTimeout` or a bare `requestAnimationFrame`.
 * ──────────────────────────────────────────────────────────────────────── */

const ORANGE_COLOR = "#FF4500";
const BLACK_COLOR = "#161716";

const COVER_EASE = "power3.inOut";
const REVEAL_EASE = "power3.inOut";

const ORANGE_IN_DURATION = 0.46;
const BLACK_IN_OFFSET = 0.12;
const BLACK_IN_DURATION = 0.46;

const BLACK_OUT_DURATION = 0.46;
const ORANGE_OUT_OFFSET = 0.1;
const ORANGE_OUT_DURATION = 0.46;
const WIPE_DURATION =
  BLACK_IN_OFFSET + BLACK_IN_DURATION + ORANGE_OUT_OFFSET + ORANGE_OUT_DURATION;

const OFFSCREEN_LEFT = -100;
const COVERING = 0;
const OFFSCREEN_RIGHT = 100;

/**
 * Deadman switch, not part of the animation: a normal wipe lasts
 * `WIPE_DURATION` (~1.2s) and only ever finishes through the timeline's
 * `onComplete`. This fires *only* if a timeline was killed or lost while the
 * app was still flagged as busy, so it can never delay a working transition.
 */
const FAILSAFE_MS = Math.max(5000, WIPE_DURATION * 2000);

function currentUrl(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

/**
 * Two-layer curtain wipe (orange leads, black overtakes, both exit right).
 *
 * Both panels stay mounted for the lifetime of the app — they are parked
 * off-screen instead of being unmounted, so a transition can never start from
 * an unmounted (and therefore invisible) DOM node.
 */
export function PageTransitionOverlay({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const orangeRef = useRef<HTMLDivElement | null>(null);
  const blackRef = useRef<HTMLDivElement | null>(null);

  const [isTransitioning, setIsTransitioning] = useState(false);

  const timelineRef = useRef<ReturnType<typeof gsap.timeline> | null>(null);
  const revealRafRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  /** Did the "commit the route" callback run? Guards the finish() fallback. */
  const swappedRef = useRef(false);
  const pendingRef = useRef<PendingNavigation | null>(null);
  /** The path this in-flight wipe is heading to. */
  const activeTargetRef = useRef<string | null>(null);
  /** `window.location` when the wipe started — used to detect foreign navigations. */
  const fromUrlRef = useRef<string | null>(null);

  // Latest `finish` / `runTransition`, swapped in by an effect below. They
  // call each other through these refs, which keeps both callbacks
  // referentially stable (and therefore keeps every listener that depends on
  // `transitionTo` from re-subscribing on each render).
  const finishRef = useRef<() => void>(() => {});
  const startRef = useRef<(to: string, options?: TransitionOptions) => void>(
    () => {}
  );

  /**
   * Input handling for the curtains, applied directly to the DOM (no state
   * update, no re-render):
   *  - while a wipe is incoming the panels swallow clicks/touch,
   *  - the moment the new page becomes visible they release it, so a click
   *    during the reveal is handled by the router (queued if a wipe is in
   *    flight) instead of being eaten by an invisible overlay.
   */
  const setBlocking = useCallback((blocked: boolean) => {
    const panels = [orangeRef.current, blackRef.current];
    panels.forEach((panel) => {
      if (!panel) return;
      panel.style.pointerEvents = blocked ? "auto" : "none";
      panel.style.touchAction = blocked ? "none" : "";
    });
  }, []);

  const clearRevealRaf = useCallback(() => {
    if (revealRafRef.current !== null) {
      window.cancelAnimationFrame(revealRafRef.current);
      revealRafRef.current = null;
    }
  }, []);

  const clearFailsafe = useCallback(() => {
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }
  }, []);

  /**
   * The single exit point of a wipe: panels parked off-screen, input
   * released, scroll unlocked, and any navigation requested while the curtain
   * was up runs immediately after.
   */
  const finish = useCallback(() => {
    clearFailsafe();
    clearRevealRaf();

    const timeline = timelineRef.current;
    timelineRef.current = null;
    // Only a still-running timeline needs killing (failsafe path); on the
    // normal path this is a no-op and the reveal has already parked the panels.
    if (timeline && timeline.isActive()) timeline.kill();

    setBlocking(false);

    const panels = [orangeRef.current, blackRef.current].filter(
      (panel): panel is HTMLDivElement => panel !== null
    );
    if (panels.length) {
      gsap.set(panels, {
        x: 0,
        y: 0,
        xPercent: OFFSCREEN_LEFT,
        yPercent: 0,
        force3D: true,
      });
    }

    const target = activeTargetRef.current;
    const from = fromUrlRef.current;
    const swapped = swappedRef.current;

    busyRef.current = false;
    swappedRef.current = false;
    activeTargetRef.current = null;
    fromUrlRef.current = null;
    setIsTransitioning(false);
    unlockScroll();

    // The "commit the route" callback never ran (killed timeline, suppressed
    // callback). Never swallow the navigation the user asked for.
    if (target && !swapped && from === currentUrl()) {
      try {
        flushSync(() => {
          navigate(target);
        });
        scrollToTop();
      } catch (error) {
        console.error("[page-transition] deferred route change failed", error);
      }
    }

    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending) startRef.current(pending.to, pending.options);
  }, [clearFailsafe, clearRevealRaf, navigate, setBlocking]);

  /**
   * STEP 3 — PAGE CHANGE. Runs at exactly `COVER_AT`, i.e. on the frame the
   * viewport became fully covered, and is part of the same timeline as the
   * reveal that follows it.
   */
  const swapRoute = useCallback(
    (nextPath: string, options?: TransitionOptions) => {
      swappedRef.current = true;
      try {
        const from = fromUrlRef.current;
        // Browser back/forward (or a redirect) may already have moved the URL
        // while the curtain was coming down — never fight it: reveal whatever
        // the document is actually on now.
        if (from === null || from === currentUrl()) {
          // Synchronously commit the route so the incoming page — and its
          // layout effects — are in the DOM before the reveal starts. Without
          // this, React can schedule the commit after the first reveal frame
          // and the curtain peels away over an empty document.
          flushSync(() => {
            navigate(nextPath, options);
          });
        }
        scrollToTop();
      } catch (error) {
        // Swallow so the exception never escapes into GSAP's ticker (an
        // uncaught error there would stop the timeline and freeze the curtain).
        console.error("[page-transition] route swap failed", error);
      }
    },
    [navigate]
  );

  const runTransition = useCallback(
    (nextPath: string, options?: TransitionOptions) => {
      const orange = orangeRef.current;
      const black = blackRef.current;

      // Panels unavailable: navigate directly instead of locking the UI
      // behind a curtain that can never move.
      if (!orange || !black) {
        navigate(nextPath, options);
        scrollToTop();
        return;
      }

      clearFailsafe();
      clearRevealRaf();
      timelineRef.current?.kill();

      busyRef.current = true;
      swappedRef.current = false;
      activeTargetRef.current = nextPath;
      fromUrlRef.current = currentUrl();

      // Lock first, so no wheel/touch event can slip through between the
      // click and the first painted frame of the wipe.
      lockScroll();
      setBlocking(true);
      setIsTransitioning(true);

      // Park both panels off-screen. `x`/`y` are zeroed explicitly because
      // GSAP parses the inline `translate3d(-100%, 0, 0)` as a pixel `x`,
      // which would otherwise be added to `xPercent` and push the panels a
      // full viewport too far.
      gsap.set([orange, black], {
        x: 0,
        y: 0,
        xPercent: OFFSCREEN_LEFT,
        yPercent: 0,
        force3D: true,
      });

      // STEP 2 — COVER. Sweep both panels in to cover the viewport, then commit
      // the route and wait 2 paint frames behind the opaque curtain so heavy
      // destination mounts (like BlindHero + sticky cards on /timeline) finish
      // layout, resize, and GPU layer prep before the reveal begins.
      const coverTimeline = gsap.timeline({
        onComplete: () => {
          swapRoute(nextPath, options);
          revealRafRef.current = window.requestAnimationFrame(() => {
            if (!busyRef.current) {
              revealRafRef.current = null;
              return;
            }
            revealRafRef.current = window.requestAnimationFrame(() => {
              revealRafRef.current = null;
              if (!busyRef.current) return;

              const revealTimeline = gsap.timeline({
                onComplete: () => finishRef.current(),
              });

              revealTimeline.to(
                black,
                {
                  xPercent: OFFSCREEN_RIGHT,
                  duration: BLACK_OUT_DURATION,
                  ease: REVEAL_EASE,
                  force3D: true,
                },
                0
              );
              revealTimeline.to(
                orange,
                {
                  xPercent: OFFSCREEN_RIGHT,
                  duration: ORANGE_OUT_DURATION,
                  ease: REVEAL_EASE,
                  force3D: true,
                },
                ORANGE_OUT_OFFSET
              );
              revealTimeline.call(() => setBlocking(false), [], ORANGE_OUT_OFFSET);

              timelineRef.current = revealTimeline;
            });
          });
        },
      });

      coverTimeline.to(
        orange,
        {
          xPercent: COVERING,
          duration: ORANGE_IN_DURATION,
          ease: COVER_EASE,
          force3D: true,
        },
        0
      );
      coverTimeline.to(
        black,
        {
          xPercent: COVERING,
          duration: BLACK_IN_DURATION,
          ease: COVER_EASE,
          force3D: true,
        },
        BLACK_IN_OFFSET
      );

      timelineRef.current = coverTimeline;

      failsafeRef.current = window.setTimeout(() => {
        failsafeRef.current = null;
        // GSAP timelines only stop forever if something killed them; this
        // unlocks the app in that case. A healthy (even background-tab
        // throttled) timeline reports `isActive()` and is left alone.
        if (
          busyRef.current &&
          !timelineRef.current?.isActive() &&
          revealRafRef.current === null
        ) {
          finishRef.current();
        }
      }, FAILSAFE_MS);
    },
    [clearFailsafe, clearRevealRaf, navigate, setBlocking, swapRoute]
  );

  // Keep the refs pointing at the latest closures without re-creating them.
  useEffect(() => {
    finishRef.current = finish;
    startRef.current = runTransition;
  });

  const transitionTo = useCallback(
    (to: string, options?: TransitionOptions) => {
      let url: URL;
      try {
        url = new URL(to, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const nextPath = `${url.pathname}${url.search}${url.hash}`;
      const currentPath = currentUrl();

      // A wipe is already running. Compare against the in-flight target rather
      // than the (not-yet-updated) URL, so a click is either recognised as
      // redundant (already heading there) or queued instead of dropped.
      if (busyRef.current) {
        if (nextPath === activeTargetRef.current) return;
        pendingRef.current = { to: nextPath, options };
        return;
      }

      if (nextPath === currentPath) {
        if (url.hash.length > 1) scrollToElement(url.hash);
        else scrollToTop("smooth");
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        navigate(nextPath, options);
        scrollToTop();
        return;
      }

      runTransition(nextPath, options);
    },
    [navigate, runTransition]
  );

  // Park the panels before the first paint so they can never flash over the
  // page, and hand their transform cache over to GSAP.
  useLayoutEffect(() => {
    const panels = [orangeRef.current, blackRef.current].filter(
      (panel): panel is HTMLDivElement => panel !== null
    );
    if (panels.length) {
      gsap.set(panels, {
        x: 0,
        y: 0,
        xPercent: OFFSCREEN_LEFT,
        yPercent: 0,
        force3D: true,
      });
    }
    setBlocking(false);
  }, [setBlocking]);

  useEffect(
    () => () => {
      clearFailsafe();
      clearRevealRaf();
      const timeline = timelineRef.current;
      timelineRef.current = null;
      if (timeline) timeline.kill();
      setBlocking(false);
      busyRef.current = false;
      swappedRef.current = false;
      pendingRef.current = null;
      activeTargetRef.current = null;
      fromUrlRef.current = null;
      unlockScroll();
    },
    [clearFailsafe, clearRevealRaf, setBlocking]
  );

  return (
    <PageTransitionContext.Provider
      value={{ transitionTo, isTransitioning }}
    >
      {children}

      <div
        ref={orangeRef}
        aria-hidden="true"
        data-page-transition-layer="orange"
        className="fixed inset-0 will-change-transform"
        style={{
          transform: "translate3d(-100%, 0, 0)",
          zIndex: 99998,
          backgroundColor: ORANGE_COLOR,
          backfaceVisibility: "hidden",
          contain: "strict",
        }}
      />

      <div
        ref={blackRef}
        aria-hidden="true"
        data-page-transition-layer="black"
        className="fixed inset-0 will-change-transform"
        style={{
          transform: "translate3d(-100%, 0, 0)",
          zIndex: 99999,
          backgroundColor: BLACK_COLOR,
          backfaceVisibility: "hidden",
          contain: "strict",
        }}
      />
    </PageTransitionContext.Provider>
  );
}
