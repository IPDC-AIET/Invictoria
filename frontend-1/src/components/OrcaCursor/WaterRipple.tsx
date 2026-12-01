import { useEffect, useRef, useState } from "react";
import "./WaterRipple.css";

interface RippleInstance {
  id: number;
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

interface WaterRippleProps {
  enabled: boolean;
}

const MAX_CONCURRENT_RIPPLES = 16;
const RIPPLE_LIFETIME_MS = 1620;

/**
 * Builds a closed smooth cubic-Bezier path around (cx, cy) with subtle
 * multi-harmonic radial perturbation so rings feel like real liquid surface
 * waves instead of sterile geometric circles.
 */
function buildOrganicRingPath(
  cx: number,
  cy: number,
  radius: number,
  phaseA: number,
  phaseB: number,
  wobbleAmp: number
): string {
  const segments = 24;
  const points: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const radialOffset =
      Math.sin(theta * 3 + phaseA) * wobbleAmp +
      Math.cos(theta * 5 + phaseB) * (wobbleAmp * 0.58) +
      Math.sin(theta * 2 - phaseA * 0.7) * (wobbleAmp * 0.42);
    const r = radius + radialOffset;
    points.push({
      x: cx + Math.cos(theta) * r,
      y: cy + Math.sin(theta) * r,
    });
  }

  const tension = 0.2;
  const commands: string[] = [];

  for (let i = 0; i < segments; i += 1) {
    const p0 = points[(i - 1 + segments) % segments];
    const p1 = points[i];
    const p2 = points[(i + 1) % segments];
    const p3 = points[(i + 2) % segments];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    if (i === 0) {
      commands.push(`M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`);
    }
    commands.push(
      `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
    );
  }

  commands.push("Z");
  return commands.join(" ");
}

const RING_PATHS = {
  outer1: buildOrganicRingPath(72, 72, 62, 0.4, 1.2, 1.8),
  crest1: buildOrganicRingPath(72, 72, 60.4, 0.4, 1.2, 1.6),
  outer2: buildOrganicRingPath(72, 72, 62, 1.9, 2.7, 2.1),
  crest2: buildOrganicRingPath(72, 72, 60.5, 1.9, 2.7, 1.8),
  outer3: buildOrganicRingPath(72, 72, 62, 3.3, 0.5, 1.7),
  crest3: buildOrganicRingPath(72, 72, 60.7, 3.3, 0.5, 1.5),
  outer4: buildOrganicRingPath(72, 72, 62, 4.6, 2.1, 1.4),
};

export function WaterRipple({ enabled }: WaterRippleProps) {
  const [ripples, setRipples] = useState<RippleInstance[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;

    if (!enabled) {
      return undefined;
    }

    const spawnRipple = (x: number, y: number) => {
      const id = nextIdRef.current++;
      const rotation = Math.round(Math.random() * 360);
      const scale = 0.94 + Math.random() * 0.14;

      setRipples((prev) => {
        const trimmed =
          prev.length >= MAX_CONCURRENT_RIPPLES
            ? prev.slice(prev.length - MAX_CONCURRENT_RIPPLES + 1)
            : prev;
        return [...trimmed, { id, x, y, rotation, scale }];
      });

      const timerId = window.setTimeout(() => {
        timers.delete(id);
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, RIPPLE_LIFETIME_MS);

      timers.set(id, timerId);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (event.button !== 0 && event.button !== 2) return;
      spawnRipple(event.clientX, event.clientY);
    };

    window.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true,
    });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, [enabled]);

  if (!enabled || ripples.length === 0) {
    return null;
  }

  return (
    <div className="orca-ripple-layer" aria-hidden="true">
      {ripples.map((ripple) => (
        <div
          key={ripple.id}
          className="orca-ripple"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
            transform: `rotate(${ripple.rotation}deg) scale(${ripple.scale.toFixed(3)})`,
          }}
        >
          <span className="orca-ripple__core" />
          <svg
            className="orca-ripple__svg"
            viewBox="0 0 144 144"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Ring 1: Primary outward water crest */}
            <g className="orca-ripple__ring orca-ripple__ring--1">
              <path
                d={RING_PATHS.outer1}
                stroke="rgba(18, 72, 94, 0.36)"
                strokeWidth="1.5"
              />
              <path
                d={RING_PATHS.crest1}
                stroke="rgba(242, 251, 255, 0.68)"
                strokeWidth="0.95"
              />
            </g>

            {/* Ring 2: Secondary harmonic surface wave */}
            <g className="orca-ripple__ring orca-ripple__ring--2">
              <path
                d={RING_PATHS.outer2}
                stroke="rgba(24, 88, 114, 0.30)"
                strokeWidth="1.25"
              />
              <path
                d={RING_PATHS.crest2}
                stroke="rgba(235, 249, 255, 0.56)"
                strokeWidth="0.8"
              />
            </g>

            {/* Ring 3: Trailing capillary ripple */}
            <g className="orca-ripple__ring orca-ripple__ring--3">
              <path
                d={RING_PATHS.outer3}
                stroke="rgba(32, 102, 128, 0.24)"
                strokeWidth="1.05"
              />
              <path
                d={RING_PATHS.crest3}
                stroke="rgba(228, 246, 255, 0.44)"
                strokeWidth="0.7"
              />
            </g>

            {/* Ring 4: Subtle lingering echo */}
            <g className="orca-ripple__ring orca-ripple__ring--4">
              <path
                d={RING_PATHS.outer4}
                stroke="rgba(48, 124, 150, 0.2)"
                strokeWidth="0.9"
              />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}
