import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import "./PageTransitionOverlay.css";

type Phase = "idle" | "sweeping";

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
 * A single uninterrupted left → right sweep. The SVG is wider than the
 * viewport and its wave face sits far to the right inside it. That gives a
 * genuine full-screen coverage window (40%–60% of the animation) instead of a
 * single instant where the face and the SVG edge line up at x=100vw. The route
 * changes in the middle of that window, so no half-covered white frame shows.
 */
const SWEEP_DURATION_MS = 1500;
const COVER_AT_MS = 750;
const WORDMARK_IN_MS = 620;
const WORDMARK_OUT_MS = 1020;

const VIEWBOX_WIDTH = 300;
const VIEWBOX_HEIGHT = 100;
const WAVE_SAMPLES = 120;

type WaveShape = {
  /** Horizontal position of the wave face in viewBox units (1 unit = 1vw). */
  front: number;
  amplitude: number;
  phaseShift: number;
};

function buildWavePaths({ front, amplitude, phaseShift }: WaveShape) {
  const points: string[] = [];

  for (let index = 0; index <= WAVE_SAMPLES; index += 1) {
    const progress = index / WAVE_SAMPLES;
    const y = progress * VIEWBOX_HEIGHT;
    const x =
      front +
      Math.sin(progress * Math.PI * 6 + phaseShift) * amplitude;
    points.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  return {
    fill: `M 0 0 L ${points.join(" L ")} L 0 ${VIEWBOX_HEIGHT} Z`,
    edge: `M ${points.join(" L ")}`,
  };
}

const ORANGE_WAVE = buildWavePaths({
  front: 166,
  amplitude: 6,
  phaseShift: 0,
});

const CHARCOAL_WAVE = buildWavePaths({
  front: 162,
  amplitude: 2,
  phaseShift: 1.1,
});

type WaveCurtainProps = {
  phase: Phase;
  paths: { fill: string; edge: string };
  color: string;
  edgeColor: string;
  zIndex: number;
  interactive: boolean;
};

function WaveCurtain({
  phase,
  paths,
  color,
  edgeColor,
  zIndex,
  interactive,
}: WaveCurtainProps) {
  return (
    <svg
      data-page-wave
      aria-hidden="true"
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      preserveAspectRatio="none"
      shapeRendering="geometricPrecision"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "300vw",
        height: "100vh",
        zIndex,
        pointerEvents: interactive ? "all" : "none",
        transform: phase === "idle" ? "translate3d(-60%, 0, 0)" : undefined,
        animation:
          phase === "sweeping"
            ? `page-wave-sweep ${SWEEP_DURATION_MS}ms cubic-bezier(0.65, 0, 0.35, 1) forwards`
            : "none",
        willChange: "transform",
      }}
    >
      <path d={paths.fill} fill={color} />
      <path
        d={paths.edge}
        fill="none"
        stroke={edgeColor}
        strokeWidth={0.5}
        opacity={0.95}
      />
      <path
        d={paths.edge}
        fill="none"
        stroke={edgeColor}
        strokeWidth={1.6}
        opacity={0.25}
        transform="translate(-2 0)"
      />
    </svg>
  );
}

export function PageTransitionOverlay({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>("idle");
  const [showWordmark, setShowWordmark] = useState(false);

  const busyRef = useRef(false);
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

  const finishSweep = useCallback(() => {
    setPhase("idle");
    setShowWordmark(false);
    busyRef.current = false;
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

      busyRef.current = true;
      setPhase("sweeping");
      setShowWordmark(false);

      // Both wave layers start together and keep travelling right in parallel.
      addTimer(() => setShowWordmark(true), WORDMARK_IN_MS);

      // Swap the page at the midpoint, while the wave fully covers the screen.
      addTimer(() => {
        navigate(nextPath, options);
        window.scrollTo(0, 0);
      }, COVER_AT_MS);

      addTimer(() => setShowWordmark(false), WORDMARK_OUT_MS);
      addTimer(finishSweep, SWEEP_DURATION_MS + 80);
    },
    [addTimer, finishSweep, navigate]
  );

  useEffect(() => () => clearTimers(), [clearTimers]);

  const isBusy = phase !== "idle";

  return (
    <PageTransitionContext.Provider
      value={{ transitionTo, isTransitioning: isBusy }}
    >
      {children}

      {/* Leading orange crest. */}
      <WaveCurtain
        phase={phase}
        paths={ORANGE_WAVE}
        color="#ff4500"
        edgeColor="#ffb59b"
        zIndex={99998}
        interactive={isBusy}
      />

      {/* Charcoal body of the water, offset slightly behind the orange crest. */}
      <WaveCurtain
        phase={phase}
        paths={CHARCOAL_WAVE}
        color="#161716"
        edgeColor="#ff4500"
        zIndex={99999}
        interactive={isBusy}
      />

      {/* Brand wordmark shown while the wave covers the viewport. */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 100000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: showWordmark ? 1 : 0,
          transition: "opacity 0.2s ease",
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
