import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";

import { scrollToElement, scrollToTop } from "@/utils/scroll";

type Phase = "idle" | "orange-in" | "black-in" | "covered" | "black-out";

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

/**
 * Two-layer cinematic wipe:
 * orange enters from the left; when its leading edge hits 50vw the black layer
 * starts from the same left edge and overtakes it. Once black fills the screen
 * the route changes underneath, then black exits right to reveal the new page.
 */
const EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

const OFFSCREEN_LEFT = -100;
const HALF_VIEWPORT = -50;
const COVERING = 0;
const OFFSCREEN_RIGHT = 100;

const ORANGE_DURATION_S = 0.95;
const BLACK_DURATION_S = 0.95;
const BLACK_EXIT_DURATION_S = 0.75;
const HOLD_MS = 90;

/**
 * Absolute upper bound for one wipe. If any animation callback is lost (tab
 * throttling, a thrown error during the route swap, a hot-reload that tears
 * the animation down), this still lifts the curtain and unlocks navigation.
 * Normal wipes take ~2.8s, so it never fires in practice.
 */
const FAILSAFE_MS = 5000;

type AnimationHandle = { stop: () => void };

export function PageTransitionOverlay({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>("idle");

  const orangeX = useMotionValue(OFFSCREEN_LEFT);
  const blackX = useMotionValue(OFFSCREEN_LEFT);
  const orangeXPercent = useTransform(orangeX, (value) => `${value}%`);
  const blackXPercent = useTransform(blackX, (value) => `${value}%`);

  const orangeAnimationRef = useRef<AnimationHandle | null>(null);
  const blackAnimationRef = useRef<AnimationHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const frameRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const blackStartedRef = useRef(false);
  const pendingRef = useRef<PendingNavigation | null>(null);
  // The path this in-flight wipe is heading to. `window.location` still points
  // at the old route until the curtain fully covers, so same-path comparisons
  // must use this while a wipe is running (otherwise a click on "Home" during a
  // wipe to /about matches the stale URL and gets swallowed).
  const activeTargetRef = useRef<string | null>(null);

  // Latest `finish` / `runTransition`, swapped in by an effect below. They call
  // each other through these refs, which keeps both callbacks referentially
  // stable (and therefore keeps every listener that depends on `transitionTo`
  // from re-subscribing on each render).
  const finishRef = useRef<() => void>(() => {});
  const startRef = useRef<(to: string, options?: TransitionOptions) => void>(
    () => {}
  );

  const addTimer = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(callback, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const cancelFrame = useCallback(() => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const clearFailsafe = useCallback(() => {
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }
  }, []);

  const stopAnimations = useCallback(() => {
    orangeAnimationRef.current?.stop();
    blackAnimationRef.current?.stop();
    orangeAnimationRef.current = null;
    blackAnimationRef.current = null;
  }, []);

  /**
   * The single exit point of a wipe: layers home, app unlocked, and any
   * navigation requested while the curtain was up runs immediately after.
   */
  const finish = useCallback(() => {
    clearTimers();
    cancelFrame();
    clearFailsafe();
    stopAnimations();

    orangeX.set(OFFSCREEN_LEFT);
    blackX.set(OFFSCREEN_LEFT);
    blackStartedRef.current = false;
    busyRef.current = false;
    activeTargetRef.current = null;
    setPhase("idle");

    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending) startRef.current(pending.to, pending.options);
  }, [cancelFrame, clearFailsafe, clearTimers, orangeX, blackX, stopAnimations]);

  const runTransition = useCallback(
    (nextPath: string, options?: TransitionOptions) => {
      clearTimers();
      cancelFrame();
      clearFailsafe();
      stopAnimations();

      busyRef.current = true;
      blackStartedRef.current = false;
      activeTargetRef.current = nextPath;
      orangeX.set(OFFSCREEN_LEFT);
      blackX.set(OFFSCREEN_LEFT);
      setPhase("orange-in");

      failsafeRef.current = window.setTimeout(() => {
        failsafeRef.current = null;
        finishRef.current();
      }, FAILSAFE_MS);

      const startBlackLayer = () => {
        if (blackStartedRef.current) return;
        blackStartedRef.current = true;
        setPhase("black-in");

        blackAnimationRef.current = animate(blackX, COVERING, {
          duration: BLACK_DURATION_S,
          ease: EASE,
          onComplete: () => {
            // Black now fully covers the viewport. Swap the page while hidden,
            // then park orange off-screen right before black peels away.
            try {
              setPhase("covered");
              navigate(nextPath, options);
              scrollToTop();
              orangeX.set(OFFSCREEN_RIGHT);
            } finally {
              // Wait one paint so the new route is committed underneath, then
              // reveal. The finally block guarantees the reveal is scheduled
              // even if the route swap throws.
              frameRef.current = window.requestAnimationFrame(() => {
                frameRef.current = null;
                addTimer(() => {
                  setPhase("black-out");
                  blackAnimationRef.current = animate(blackX, OFFSCREEN_RIGHT, {
                    duration: BLACK_EXIT_DURATION_S,
                    ease: EASE,
                    onComplete: () => finishRef.current(),
                  });
                }, HOLD_MS);
              });
            }
          },
        });
      };

      orangeAnimationRef.current = animate(orangeX, COVERING, {
        duration: ORANGE_DURATION_S,
        ease: EASE,
        onUpdate: (latest) => {
          if (!blackStartedRef.current && latest >= HALF_VIEWPORT) {
            startBlackLayer();
          }
        },
        onComplete: () => {
          // Safety net: the black layer must never be skipped, otherwise the
          // screen would stay orange forever.
          startBlackLayer();
        },
      });
    },
    [addTimer, blackX, cancelFrame, clearFailsafe, clearTimers, navigate, orangeX, stopAnimations]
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
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;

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

  useEffect(
    () => () => {
      clearTimers();
      cancelFrame();
      clearFailsafe();
      stopAnimations();
      busyRef.current = false;
      pendingRef.current = null;
      activeTargetRef.current = null;
    },
    [cancelFrame, clearFailsafe, clearTimers, stopAnimations]
  );

  const isBusy = phase !== "idle";

  // Only block input while the screen is actually covered. The moment the
  // curtain starts peeling away the page below is live again, so the next
  // click is queued rather than eaten.
  const blocksPointer = isBusy && phase !== "black-out";

  return (
    <PageTransitionContext.Provider
      value={{ transitionTo, isTransitioning: isBusy }}
    >
      {children}

      <motion.div
        aria-hidden="true"
        data-page-transition-layer="orange"
        className="fixed inset-0 will-change-transform"
        style={{
          x: orangeXPercent,
          zIndex: 99998,
          backgroundColor: "#FF4500",
          pointerEvents: blocksPointer ? "auto" : "none",
          touchAction: "none",
        }}
      />

      <motion.div
        aria-hidden="true"
        data-page-transition-layer="black"
        className="fixed inset-0 will-change-transform"
        style={{
          x: blackXPercent,
          zIndex: 99999,
          backgroundColor: "#161716",
          pointerEvents: blocksPointer ? "auto" : "none",
          touchAction: "none",
        }}
      />
    </PageTransitionContext.Provider>
  );
}
