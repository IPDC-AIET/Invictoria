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

/**
 * Wave geometry for the curtain. The SVG is 200vw wide and uses a viewBox of
 * 200 × 100, so one viewBox unit maps to one viewport pixel on either axis.
 * The filled shape ends in a sine-wave edge that travels left → right as the
 * whole SVG slides from -55% to 55%. Keeping the front between x=100 and x=110
 * means the viewport is fully covered at 0% and completely clear at 55%.
 */
const WAVE_VIEWBOX_WIDTH = 200;
const WAVE_VIEWBOX_HEIGHT = 100;
const WAVE_FRONT = 105;
const WAVE_AMPLITUDE = 5;
const WAVE_SAMPLES = 120;

function buildWavePoints() {
  const points: string[] = [];
  for (let index = 0; index <= WAVE_SAMPLES; index += 1) {
    const progress = index / WAVE_SAMPLES;
    const y = progress * WAVE_VIEWBOX_HEIGHT;
    const x = WAVE_FRONT + Math.sin(progress * Math.PI * 6) * WAVE_AMPLITUDE;
    points.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return points;
}

const WAVE_POINTS = buildWavePoints();
const WAVE_FILL_PATH = `M 0 0 L ${WAVE_POINTS.join(" L ")} L 0 ${WAVE_VIEWBOX_HEIGHT} Z`;
const WAVE_EDGE_PATH = `M ${WAVE_POINTS.join(" L ")}`;

function phaseTransform(phase: Phase) {
  if (phase === "covering") return "translateX(0%)";
  if (phase === "uncovering") return "translateX(55%)";
  return "translateX(-55%)";
}

type WaveCurtainProps = {
  phase: Phase;
  color: string;
  edgeColor: string;
  zIndex: number;
  interactive: boolean;
};

function WaveCurtain({ phase, color, edgeColor, zIndex, interactive }: WaveCurtainProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WAVE_VIEWBOX_WIDTH} ${WAVE_VIEWBOX_HEIGHT}`}
      preserveAspectRatio="none"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "200vw",
        height: "100vh",
        zIndex,
        pointerEvents: interactive ? "all" : "none",
        transform: phaseTransform(phase),
        transition:
          phase === "idle" ? "none" : "transform 0.65s cubic-bezier(0.76, 0, 0.24, 1)",
        willChange: "transform",
      }}
    >
      <path d={WAVE_FILL_PATH} fill={color} />
      <path
        d={WAVE_EDGE_PATH}
        fill="none"
        stroke={edgeColor}
        strokeWidth={0.45}
        opacity={0.95}
      />
      <path
        d={WAVE_EDGE_PATH}
        fill="none"
        stroke={edgeColor}
        strokeWidth={1.4}
        opacity={0.28}
        transform="translate(-2 0)"
      />
    </svg>
  );
}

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

  // Reveal the new page: both waves keep travelling right, orange first.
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

      // 1. Orange wave sweeps in from the left.
      setOrangePhase("covering");

      // 2. Charcoal wave follows over the orange once it has mostly covered.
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

      {/* Layer 1: orange water wave, always travelling left → right. */}
      <WaveCurtain
        phase={orangePhase}
        color="#ff4500"
        edgeColor="#ffb59b"
        zIndex={99998}
        interactive={isBusy}
      />

      {/* Layer 2: charcoal wave follows the orange one. */}
      <WaveCurtain
        phase={blackPhase}
        color="#161716"
        edgeColor="#ff4500"
        zIndex={99999}
        interactive={isBusy}
      />

      {/* Brand wordmark shown while the charcoal wave covers the screen. */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 100000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: blackPhase === "covering" ? 1 : 0,
          transition: "opacity 0.25s ease",
          pointerEvents: "none",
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
    </PageTransitionContext.Provider>
  );
}
