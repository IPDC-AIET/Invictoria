

import React, { useEffect, useState, useRef, useMemo } from "react";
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
  const effectiveLevel = isText
    ? 15 + (clamped / 100) * 70
    : clamped;
  const topY = 100 - effectiveLevel;
  const amplitude = isText ? 4.5 : 2.5;

  const points = [];
  points.push(`0% 120%`);
  points.push(`100% 120%`);

  const steps = 12;
  for (let i = steps; i >= 0; i--) {
    const x = (i / steps) * 100;
    const waveSin = Math.sin((x / 100) * Math.PI * 3 + phase);
    const y = topY + waveSin * amplitude;
    points.push(`${x.toFixed(1)}% ${y.toFixed(2)}%`);
  }

  return `polygon(${points.join(", ")})`;
}

/**
 * @param {{ onComplete?: () => void }} props
 */
export default function Preloader({ onComplete }: { onComplete?: () => void }) {
  const [progress, setProgress] = useState(0);
  const [wavePhase, setWavePhase] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const assetsLoadedRef = useRef(false);

  useEffect(() => {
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

    checkAssetsReady();

    // Safety timeout: Ensure assets are marked ready after max 2.2s under any condition
    const safetyTimer = setTimeout(() => {
      assetsLoadedRef.current = true;
    }, 2200);

    // 2. Smooth progress ticker & dynamic wave ripples
    const intervalTime = 20;
    const baseDuration = 2400; // Snappy 2.4s initial experience
    const normalStep = 100 / (baseDuration / intervalTime);

    const timer = setInterval(() => {
      setWavePhase((prev) => prev + 0.2);

      setProgress((prev) => {
        const step = assetsLoadedRef.current && prev >= 80 ? normalStep * 1.8 : normalStep;
        const next = prev + step;

        if (next >= 100) {
          clearInterval(timer);
          clearTimeout(safetyTimer);

          // Phase 1: Trigger mascot zoom explosion
          setIsZooming(true);
          
          // Phase 2: Fade out overlay into the website smoothly
          setTimeout(() => {
            setIsDone(true);
            setTimeout(() => {
              setIsRemoved(true);
              if (onComplete) onComplete();
            }, 700);
          }, 900);

          return 100;
        }

        return next;
      });
    }, intervalTime);

    return () => {
      clearInterval(timer);
      clearTimeout(safetyTimer);
    };
  }, [onComplete]);

  // Derived progress values
  const rounded = Math.min(100, Math.floor(progress));
  const formattedNumber = String(rounded).padStart(3, "0");

  const numberFillLevel = Math.min(100, Math.max(0, progress));
  const imageOrangeLevel = Math.min(100, Math.max(0, progress * 2));
  const imageBlackLevel = Math.max(0, Math.min(100, (progress - 50) * 2));

  // Compute wave clip paths
  const orangeWaveClip = useMemo(() => generateWaveClip(imageOrangeLevel, false, wavePhase), [imageOrangeLevel, wavePhase]);
  const blackWaveClip = useMemo(() => generateWaveClip(imageBlackLevel, false, wavePhase), [imageBlackLevel, wavePhase]);
  const numberWaveClip = useMemo(() => generateWaveClip(numberFillLevel, true, wavePhase), [numberFillLevel, wavePhase]);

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
          {/* Base Unfilled Silhouette */}
          <div className={styles.mascotBaseWrapper}>
            <div className={`${styles.mascotSilhouetteMask} ${styles.maskBaseColor}`} />
          </div>

          {/* Layer 1: Orange Wave Fill (0% -> 50% of progress) */}
          <div className={styles.mascotFillClip} style={{ clipPath: orangeWaveClip }}>
            <div className={`${styles.mascotSilhouetteMask} ${styles.maskOrangeColor}`} />
          </div>

          {/* Layer 2: Black Wave Fill: starts at 51 (2%), at 60 is 20%, at 70 is 40%, at 100 is 100% */}
          {imageBlackLevel > 0 && (
            <div
              className={styles.mascotFillClip}
              style={{ clipPath: blackWaveClip, zIndex: 3 }}
            >
              <div className={`${styles.mascotSilhouetteMask} ${styles.maskBlackColor}`} />
            </div>
          )}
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
            <span className={styles.digitsOutline}>{formattedNumber}</span>
            <div className={styles.digitsFillClip} style={{ clipPath: numberWaveClip }}>
              <span className={styles.digitsFill}>{formattedNumber}</span>
            </div>
          </div>

          {/* Outlined Percent Base */}
          <div className={styles.percentBlock}>
            <span className={styles.percentOutline}>%</span>
            <div className={styles.percentFillClip} style={{ clipPath: numberWaveClip }}>
              <span className={styles.percentFill}>%</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
