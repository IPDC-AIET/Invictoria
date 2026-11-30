import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";

type Phase = "idle" | "covering" | "uncovering";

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

export const usePageTransition = () => useContext(PageTransitionContext);

export function PageTransitionOverlay({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Phase states for Orange (Layer 1) and Black (Layer 2)
  const [orangePhase, setOrangePhase] = useState<Phase>("idle");
  const [blackPhase, setBlackPhase] = useState<Phase>("idle");

  const busyRef = useRef(false);
  const revealStartedRef = useRef(false);
  const pendingPathRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const addTimer = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(callback, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Reveal the new page: orange slides out first, then the black layer follows.
  const beginReveal = useCallback(() => {
    if (!busyRef.current || revealStartedRef.current) return;

    revealStartedRef.current = true;
    pendingPathRef.current = null;

    setOrangePhase("uncovering");
    addTimer(() => setBlackPhase("uncovering"), 150);

    addTimer(() => {
      setOrangePhase("idle");
      setBlackPhase("idle");
      busyRef.current = false;
      revealStartedRef.current = false;
    }, 820);
  }, [addTimer]);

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

      busyRef.current = true;
      revealStartedRef.current = false;
      pendingPathRef.current = `${url.pathname}${url.search}`;

      // 1. Orange curtain slides in from the left.
      setOrangePhase("covering");

      // 2. Black curtain follows over the orange once it has mostly covered.
      addTimer(() => setBlackPhase("covering"), 400);

      // 3. Navigate while the screen is fully covered.
      addTimer(() => {
        navigate(nextPath, options);
        window.scrollTo(0, 0);

        // 4. Reveal once the new route has committed (the location effect
        // below normally wins; this is a fallback).
        addTimer(() => beginReveal(), 120);

        // Safety net: never trap the page behind the curtain.
        addTimer(() => beginReveal(), 2500);
      }, 1050);
    },
    [addTimer, beginReveal, navigate]
  );

  // Reveal as soon as the destination route is on screen.
  useEffect(() => {
    if (pendingPathRef.current === null) return;
    const current = `${location.pathname}${location.search}`;
    if (current !== pendingPathRef.current) return;

    const frame = window.requestAnimationFrame(() => beginReveal());
    return () => window.cancelAnimationFrame(frame);
  }, [beginReveal, location.pathname, location.search]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const isBusy = orangePhase !== "idle" || blackPhase !== "idle";

  return (
    <PageTransitionContext.Provider
      value={{ transitionTo, isTransitioning: isBusy }}
    >
      {children}

      {/* Layer 1: Orange Curtain */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "#FF4500", // Invictoria Orange
          zIndex: 99998,
          pointerEvents: isBusy ? "all" : "none",
          transform:
            orangePhase === "idle"
              ? "translateX(-101%)"
              : orangePhase === "covering"
              ? "translateX(0%)"
              : "translateX(101%)",
          transition:
            orangePhase === "idle"
              ? "none"
              : "transform 0.65s cubic-bezier(0.76, 0, 0.24, 1)",
          willChange: "transform",
        }}
      />

      {/* Layer 2: Black Curtain (slides over the orange layer) */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "#161716", // Deep Black/Dark Charcoal
          zIndex: 99999,
          pointerEvents: isBusy ? "all" : "none",
          transform:
            blackPhase === "idle"
              ? "translateX(-101%)"
              : blackPhase === "covering"
              ? "translateX(0%)"
              : "translateX(101%)",
          transition:
            blackPhase === "idle"
              ? "none"
              : "transform 0.65s cubic-bezier(0.76, 0, 0.24, 1)",
          willChange: "transform",
          boxShadow: "0 0 50px rgba(0,0,0,0.5)",
        }}
      >
        {/* Brand wordmark shown while the black layer covers the screen */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: blackPhase === "covering" ? 1 : 0,
            transition: "opacity 0.25s ease",
            color: "#ffffff",
            fontFamily: "sans-serif",
            fontWeight: 800,
            fontSize: "clamp(2rem, 5vw, 4rem)",
            letterSpacing: "-0.04em",
            userSelect: "none",
          }}
        >
          INVICTORIA
        </div>
      </div>
    </PageTransitionContext.Provider>
  );
}
