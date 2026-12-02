import { useEffect, useRef, useState } from "react";
import styles from "./Preloader.module.css";

/**
 * Generates an SVG polygon clip-path representing a dynamic liquid surface wave.
 * @param {number} level - Fill percentage (0 to 100).
 * @param {boolean} isText - If true, maps percentage accurately to font cap-height bounds.
 * @param {number} phase - Horizontal wave motion phase in radians.
 * @returns {string} CSS polygon string.
 */
function generateWaveClip(level: number, isText = false, phase = 0) {
  const clamped = Math.max(0, Math.min(100, level));
  // In standard sans-serif fonts with line-height 1, glyphs occupy from bottom 15% (baseline) to 85% (cap-height)
  const effectiveLevel = isText ? 15 + (clamped / 100) * 70 : clamped;
  const topY = 100 - effectiveLevel;
  const amplitude = isText ? 4.5 : 2.5;

  const points: string[] = ["0% 120%", "100% 120%"];

  const steps = 12;
  for (let i = steps; i >= 0; i--) {
    const x = (i / steps) * 100;
    const waveSin = Math.sin((x / 100) * Math.PI * 3 + phase);
    const y = topY + waveSin * amplitude;
    points.push(`${x.toFixed(1)}% ${y.toFixed(2)}%`);
  }

  return `polygon(${points.join(", ")})`;
}

const INITIAL_MASCOT_CLIP = generateWaveClip(0, false, 0);
const INITIAL_TEXT_CLIP = generateWaveClip(0, true, 0);

/**
 * @param {{ onComplete?: () => void }} props
 */
export default function Preloader({ onComplete }: { onComplete?: () => void }) {
  const [isZooming, setIsZooming] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);

  const assetsLoadedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const orangeClipRef = useRef<HTMLDivElement | null>(null);
  const blackClipRef = useRef<HTMLDivElement | null>(null);
  const digitsClipRef = useRef<HTMLDivElement | null>(null);
  const percentClipRef = useRef<HTMLDivElement | null>(null);
  const digitsOutlineRef = useRef<HTMLSpanElement | null>(null);
  const digitsFillRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let rafId: number | null = null;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let removeTimer: ReturnType<typeof setTimeout> | null = null;

    // 1. Preload and track document fonts, images, and DOM readiness
    const checkAssetsReady = async () => {
      try {
        if (typeof document !== "undefined" && document.fonts) {
          try {
            await document.fonts.ready;
          } catch {
            /* ignore */
          }
        }

        const images = Array.from(document.images || []);
        if (images.length > 0) {
          const imagePromises = images.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
              setTimeout(resolve, 1500);
            });
          });
          await Promise.race([
            Promise.all(imagePromises),
            new Promise((res) => setTimeout(res, 2000)),
          ]);
        }
      } catch {
        /* ignore */
      }

      assetsLoadedRef.current = true;
    };

    void checkAssetsReady();

    // Safety timeout: Ensure assets are marked ready after max 2.2s under any condition
    const safetyTimer = setTimeout(() => {
      assetsLoadedRef.current = true;
    }, 2200);

    // 2. rAF-driven progress ticker & wave ripples (zero React re-renders during fill)
    const baseDurationMs = 2400;
    const baseRatePerMs = 100 / baseDurationMs;
    const waveRatePerMs = 0.01; // matches 0.2 rad per 20ms

    let progress = 0;
    let wavePhase = 0;
    let lastRounded = -1;
    let blackShown = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (cancelled) return;

      const dt = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;

      wavePhase += dt * waveRatePerMs;
      const rate = assetsLoadedRef.current && progress >= 80 ? baseRatePerMs * 1.8 : baseRatePerMs;
      progress = Math.min(100, progress + dt * rate);

      const rounded = Math.min(100, Math.floor(progress));
      if (rounded !== lastRounded) {
        lastRounded = rounded;
        const formatted = String(rounded).padStart(3, "0");
        if (digitsOutlineRef.current) digitsOutlineRef.current.textContent = formatted;
        if (digitsFillRef.current) digitsFillRef.current.textContent = formatted;
      }

      const imageOrangeLevel = Math.min(100, Math.max(0, progress * 2));
      const imageBlackLevel = Math.max(0, Math.min(100, (progress - 50) * 2));

      if (orangeClipRef.current) {
        orangeClipRef.current.style.clipPath = generateWaveClip(imageOrangeLevel, false, wavePhase);
      }

      if (blackClipRef.current) {
        if (imageBlackLevel > 0) {
          if (!blackShown) {
            blackShown = true;
            blackClipRef.current.style.display = "";
          }
          blackClipRef.current.style.clipPath =
            progress >= 100 ? "none" : generateWaveClip(imageBlackLevel, false, wavePhase);
        }
      }

      const numberWaveClip = generateWaveClip(progress, true, wavePhase);
      if (digitsClipRef.current) digitsClipRef.current.style.clipPath = numberWaveClip;
      if (percentClipRef.current) percentClipRef.current.style.clipPath = numberWaveClip;

      if (progress >= 100) {
        clearTimeout(safetyTimer);
        if (blackClipRef.current) {
          blackClipRef.current.style.display = "";
          blackClipRef.current.style.clipPath = "none";
        }

        // Phase 1: Trigger mascot zoom explosion
        setIsZooming(true);

        // Phase 2: Fade out overlay into the website smoothly
        fadeTimer = setTimeout(() => {
          if (cancelled) return;
          setIsDone(true);
          removeTimer = setTimeout(() => {
            if (cancelled) return;
            setIsRemoved(true);
            onCompleteRef.current?.();
          }, 700);
        }, 900);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (removeTimer) clearTimeout(removeTimer);
    };
  }, []);

  if (isRemoved) return null;

  return (
    <div
      className={`${styles.preloaderOverlay} ${isZooming ? styles.zoomOutStage : ""} ${
        isDone ? styles.fadeOut : ""
      }`}
    >
      {/* Top Header */}
      <header className={`${styles.topBar} ${isZooming ? styles.counterHiddenOnZoom : ""}`}>
        <div className={styles.brandGroup}>
          <span className={styles.brandDot} />
          <span className={styles.brandTitle}>INVICTORIA</span>
        </div>
        <div className={styles.tagPill}>
          <span className={styles.tagDot} />
          TECHNICAL DEBATE PLATFORM
        </div>
      </header>

      {/* Center Mascot Emblem */}
      <section className={styles.mascotCenterContainer}>
        <div className={`${styles.mascotWrapper} ${isZooming ? styles.mascotZoom1200 : ""}`}>
          {/* Base & Orange layers are hidden during zoom since Layer 2 covers 100% */}
          {!isZooming && (
            <>
              <div className={styles.mascotBaseWrapper}>
                <div className={`${styles.mascotSilhouetteMask} ${styles.maskBaseColor}`} />
              </div>

              <div
                ref={orangeClipRef}
                className={styles.mascotFillClip}
                style={{ clipPath: INITIAL_MASCOT_CLIP }}
              >
                <div className={`${styles.mascotSilhouetteMask} ${styles.maskOrangeColor}`} />
              </div>
            </>
          )}

          {/* Layer 2: Black Wave Fill (50% -> 100% of progress) */}
          <div
            ref={blackClipRef}
            className={styles.mascotFillClip}
            style={{ display: "none", zIndex: 3 }}
          >
            <div className={`${styles.mascotSilhouetteMask} ${styles.maskBlackColor}`} />
          </div>
        </div>
      </section>

      {/* Bottom Counter Display */}
      <section
        className={`${styles.counterContainer} ${
          isZooming ? styles.counterHiddenOnZoom : ""
        }`}
      >
        <div className={styles.counterWrapper}>
          {/* Outlined Digits Base */}
          <div className={styles.digitsBlock}>
            <span ref={digitsOutlineRef} className={styles.digitsOutline}>
              000
            </span>
            <div
              ref={digitsClipRef}
              className={styles.digitsFillClip}
              style={{ clipPath: INITIAL_TEXT_CLIP }}
            >
              <span ref={digitsFillRef} className={styles.digitsFill}>
                000
              </span>
            </div>
          </div>

          {/* Outlined Percent Base */}
          <div className={styles.percentBlock}>
            <span className={styles.percentOutline}>%</span>
            <div
              ref={percentClipRef}
              className={styles.percentFillClip}
              style={{ clipPath: INITIAL_TEXT_CLIP }}
            >
              <span className={styles.percentFill}>%</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
