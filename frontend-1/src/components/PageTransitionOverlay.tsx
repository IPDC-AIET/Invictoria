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

type Phase = "idle" | "orange-in" | "black-in" | "covered" | "black-out";

type TransitionOptions = {
  replace?: boolean;
  state?: unknown;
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
  const busyRef = useRef(false);
  const blackStartedRef = useRef(false);

  const addTimer = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(callback, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const stopAnimations = useCallback(() => {
    orangeAnimationRef.current?.stop();
    blackAnimationRef.current?.stop();
    orangeAnimationRef.current = null;
    blackAnimationRef.current = null;
  }, []);

  const transitionTo = useCallback(
    (to: string, options?: TransitionOptions) => {
      if (busyRef.current) return;

      let url: URL;
      try {
        url = new URL(to, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const nextPath = `${url.pathname}${url.search}${url.hash}`;
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;

      if (nextPath === currentPath) {
        if (url.hash.length > 1) {
          try {
            document.querySelector(url.hash)?.scrollIntoView({ behavior: "smooth" });
          } catch {
            // Ignore malformed selectors.
          }
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        navigate(nextPath, options);
        window.scrollTo(0, 0);
        return;
      }

      clearTimers();
      stopAnimations();
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }

      busyRef.current = true;
      blackStartedRef.current = false;
      orangeX.set(OFFSCREEN_LEFT);
      blackX.set(OFFSCREEN_LEFT);
      setPhase("orange-in");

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
            setPhase("covered");
            navigate(nextPath, options);
            window.scrollTo(0, 0);
            orangeX.set(OFFSCREEN_RIGHT);

            // Wait one paint so the new route is committed underneath.
            frameRef.current = window.requestAnimationFrame(() => {
              frameRef.current = null;
              addTimer(() => {
                setPhase("black-out");
                blackAnimationRef.current = animate(blackX, OFFSCREEN_RIGHT, {
                  duration: BLACK_EXIT_DURATION_S,
                  ease: EASE,
                  onComplete: () => {
                    // Both layers are off-screen right; reset invisibly left.
                    orangeX.set(OFFSCREEN_LEFT);
                    blackX.set(OFFSCREEN_LEFT);
                    setPhase("idle");
                    busyRef.current = false;
                    blackStartedRef.current = false;
                    clearTimers();
                  },
                });
              }, HOLD_MS);
            });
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
      });
    },
    [addTimer, blackX, clearTimers, navigate, orangeX, stopAnimations]
  );

  useEffect(
    () => () => {
      stopAnimations();
      clearTimers();
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    },
    [clearTimers, stopAnimations]
  );

  const isBusy = phase !== "idle";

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
          pointerEvents: isBusy ? "auto" : "none",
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
          pointerEvents: isBusy ? "auto" : "none",
          touchAction: "none",
        }}
      />
    </PageTransitionContext.Provider>
  );
}
