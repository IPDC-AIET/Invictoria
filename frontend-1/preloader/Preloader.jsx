"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import styles from "./Preloader.module.css";

/**
 * Generates an SVG polygon clip-path representing a liquid surface wave.
 * @param {number} level - Fill percentage (0 to 100).
 * @param {boolean} isText - If true, maps percentage accurately to font cap-height bounds.
 * @returns {string} CSS polygon string.
 */
function generateWaveClip(level, isText = false) {
  const clamped = Math.max(0, Math.min(100, level));
  // In standard sans-serif fonts with line-height 1, glyphs occupy from bottom 15% (baseline) to 85% (cap-height)
  // We calibrate text so level 0% -> baseline (15%), level 100% -> cap-height (85%)
  const effectiveLevel = isText
    ? 15 + (clamped / 100) * 70
    : clamped;
  const topY = 100 - effectiveLevel;

  return `polygon(
    0% 120%,
    100% 120%,
    100% ${topY}%,
    87.5% ${topY + 2.5}%,
    75% ${topY}%,
    62.5% ${topY - 2.5}%,
    50% ${topY}%,
    37.5% ${topY + 2.5}%,
    25% ${topY}%,
    12.5% ${topY - 2.5}%,
    0% ${topY}%
  )`;
}

export default function Preloader({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const assetsLoadedRef = useRef(false);

  useEffect(() => {
    // 1. Preload and track document fonts, images, and DOM readiness
    const checkAssetsReady = async () => {
      if (typeof document !== "undefined" && document.fonts) {
        try {
          await document.fonts.ready;
        } catch (_) {}
      }

      const images = Array.from(document.images);
      const imagePromises = images.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      });

      await Promise.all(imagePromises);

      if (document.readyState !== "complete") {
        await new Promise((resolve) => {
          window.addEventListener("load", resolve, { once: true });
        });
      }

      assetsLoadedRef.current = true;
    };

    checkAssetsReady();

    // 2. Smooth progress ticker:
    // - 0% to 50%: Image and counter fill with vivid orange
    // - 50% to 100%: Solid black fills directly over the orange
    // - 100%: Trigger zoom explosion transition before unmounting
    const intervalTime = 25;
    const baseDuration = 3600; // 3.6 seconds total
    const normalStep = 100 / (baseDuration / intervalTime);

    const timer = setInterval(() => {
      setProgress((prev) => {
        // Hold briefly at high 80s / 90s if assets are still buffering
        if (!assetsLoadedRef.current && prev >= 88) {
          return Math.min(94, prev + 0.05);
        }

        const step = assetsLoadedRef.current && prev >= 85 ? normalStep * 1.8 : normalStep;
        const next = prev + step;

        if (next >= 100) {
          clearInterval(timer);

          // Trigger smooth zoom explosion transition at 100%
          setIsZooming(true);
          setTimeout(() => {
            setIsDone(true);
            setTimeout(() => {
              setIsRemoved(true);
              if (onComplete) onComplete();
            }, 1200);
          }, 1500);

          return 100;
        }

        return next;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [onComplete]);

  // Derived progress values
  const rounded = Math.min(100, Math.floor(progress));
  const formattedNumber = String(rounded).padStart(3, "0");

  // Fill levels:
  // - Number black fill: scaled 1:1 with counter progress (0% -> 0% fill, 100% -> 100% fill)
  // - Image Orange: 0 to 50 of counter fills image completely (0 -> 0%, 50 -> 100%, stays 100% afterwards)
  // - Image Black: starts at 51 (or > 50), at 60 is 20%, at 70 is 40%, at 100 is 100% (formula: (progress - 50) * 2)
  const numberFillLevel = Math.min(100, Math.max(0, progress));
  const imageOrangeLevel = Math.min(100, Math.max(0, progress * 2));
  const imageBlackLevel = Math.max(0, Math.min(100, (progress - 50) * 2));

  // Compute wave clip paths
  const orangeWaveClip = useMemo(() => generateWaveClip(imageOrangeLevel), [imageOrangeLevel]);
  const blackWaveClip = useMemo(() => generateWaveClip(imageBlackLevel), [imageBlackLevel]);
  // Numbers fill with Black matching counter progress 0 -> 100%
  const numberWaveClip = useMemo(() => generateWaveClip(numberFillLevel, true), [numberFillLevel]);

  if (isRemoved) return null;

  return (
    <div
      className={`${styles.preloaderOverlay} ${isZooming ? styles.zoomOutStage : ""} ${
        isDone ? styles.fadeOut : ""
      }`}
    >
      {/* Top Header */}
      <header className={styles.topBar}>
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
        <div className={styles.mascotWrapper}>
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

      {/* Bottom Counter Display: Fills with Black color matching progress 0 -> 100 */}
      <section className={styles.counterContainer}>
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
