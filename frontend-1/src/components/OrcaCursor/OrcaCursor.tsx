import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { OrcaSVG, type OrcaSVGRefs } from "./OrcaSVG";
import { WaterRipple } from "./WaterRipple";
import "./OrcaCursor.css";

const HTML_ACTIVE_CLASS = "has-orca-cursor";
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]), textarea, [contenteditable="true"], [contenteditable=""]';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], select, summary, label, [data-cursor-hover], [tabindex]:not([tabindex="-1"])';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeAngle(rad: number): number {
  let angle = rad;
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function evaluateCursorAvailability(): boolean {
  if (typeof window === "undefined") return false;
  const hasFinePointer = window.matchMedia(FINE_POINTER_QUERY).matches;
  const prefersReducedMotion = window.matchMedia(REDUCED_MOTION_QUERY).matches;
  return hasFinePointer && !prefersReducedMotion;
}

/**
 * Custom interactive Orca cursor + click water-ripple layer.
 *
 * All continuous motion (cursor follow, heading rotation, body counter-yaw,
 * pectoral fin feathering, and two-stage articulated tail swimming) runs
 * inside a single requestAnimationFrame loop mutating DOM/SVG transforms
 * directly via refs — zero React re-renders on mouse movement.
 */
export function OrcaCursor() {
  const [isEnabled, setIsEnabled] = useState<boolean>(evaluateCursorAvailability);

  const trackerRef = useRef<HTMLDivElement | null>(null);
  const rotorRef = useRef<HTMLDivElement | null>(null);
  const bobRef = useRef<HTMLDivElement | null>(null);
  const svgPartsRef = useRef<OrcaSVGRefs>({
    bodyGroup: null,
    leftFin: null,
    rightFin: null,
    tailPeduncle: null,
    tailFluke: null,
    dorsalFin: null,
  });

  // Subscribe to pointer capability and reduced-motion preference changes
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const fineQuery = window.matchMedia(FINE_POINTER_QUERY);
    const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);

    const syncAvailability = () => {
      setIsEnabled(fineQuery.matches && !motionQuery.matches);
    };

    syncAvailability();
    fineQuery.addEventListener("change", syncAvailability);
    motionQuery.addEventListener("change", syncAvailability);

    return () => {
      fineQuery.removeEventListener("change", syncAvailability);
      motionQuery.removeEventListener("change", syncAvailability);
    };
  }, []);

  // Main physics, tracking, and articulated SVG animation loop
  useEffect(() => {
    if (!isEnabled) {
      document.documentElement.classList.remove(HTML_ACTIVE_CLASS);
      return undefined;
    }

    const tracker = trackerRef.current;
    const rotor = rotorRef.current;
    const bob = bobRef.current;
    if (!tracker || !rotor || !bob) return undefined;

    document.documentElement.classList.add(HTML_ACTIVE_CLASS);

    // Kinematic state (kept entirely outside React state)
    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let lastSampleX = mouseX;
    let lastSampleY = mouseY;
    let posX = mouseX;
    let posY = mouseY;

    let vx = 0;
    let vy = 0;
    let energy = 0;
    let currentAngle = (-140 * Math.PI) / 180; // natural pointer-like resting angle
    let targetAngle = currentAngle;
    let turnMomentum = 0;
    let tailPhase = 0;
    let swimBobPhase = 0;

    let isVisible = false;
    let isPressed = false;
    let isInteractive = false;
    let isTextInput = false;
    let currentScale = 1;

    let rafId: number | null = null;
    let lastTime = performance.now();

    const setVisibility = (visible: boolean) => {
      if (isVisible === visible) return;
      isVisible = visible;
      tracker.classList.toggle("is-visible", visible);
    };

    const updateTargetFlags = (target: EventTarget | null) => {
      const element = target instanceof Element ? target : null;
      const nextTextInput = Boolean(element?.closest(TEXT_INPUT_SELECTOR));
      const nextInteractive =
        !nextTextInput && Boolean(element?.closest(INTERACTIVE_SELECTOR));

      if (nextTextInput !== isTextInput) {
        isTextInput = nextTextInput;
        tracker.classList.toggle("is-text-input", isTextInput);
      }
      if (nextInteractive !== isInteractive) {
        isInteractive = nextInteractive;
        tracker.classList.toggle("is-interactive", isInteractive);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const renderFrame = (now: number) => {
      // Clamp dt to prevent huge jumps after tab switch or frame hiccups
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;

      if (!isVisible || document.hidden) {
        rafId = null;
        return;
      }

      // 1. Sample pointer velocity & apply smooth exponential low-pass filter
      const instVx = (mouseX - lastSampleX) / dt;
      const instVy = (mouseY - lastSampleY) / dt;
      lastSampleX = mouseX;
      lastSampleY = mouseY;

      const velAlpha = 1 - Math.exp(-15 * dt);
      vx += (instVx - vx) * velAlpha;
      vy += (instVy - vy) * velAlpha;

      const speed = Math.hypot(vx, vy);

      // 2. Smooth energy envelope: fast attack on sweep, gentle glide-out on stop
      const rawEnergy = clamp(speed / 1200, 0, 1);
      const shapedEnergy = Math.pow(rawEnergy, 0.78);
      const energyRate = shapedEnergy > energy ? 11 : 3.1;
      energy += (shapedEnergy - energy) * (1 - Math.exp(-energyRate * dt));

      // 3. Tight, responsive cursor tracking (snout stays locked to pointer)
      const followAlpha = 1 - Math.exp(-26 * dt);
      posX += (mouseX - posX) * followAlpha;
      posY += (mouseY - posY) * followAlpha;

      // 4. Smooth heading rotation along direction of movement
      if (speed > 26) {
        targetAngle = Math.atan2(vy, vx);
      }
      const angleDiff = normalizeAngle(targetAngle - currentAngle);
      const turnRate = 5.5 + energy * 10.5;
      const prevAngle = currentAngle;
      currentAngle = normalizeAngle(
        currentAngle + angleDiff * (1 - Math.exp(-turnRate * dt))
      );

      const angularVelocity = normalizeAngle(currentAngle - prevAngle) / dt;
      turnMomentum +=
        (clamp(angularVelocity, -8, 8) - turnMomentum) *
        (1 - Math.exp(-10 * dt));

      // 5. Continuous articulated swimming phase (energetic on move -> calm idle)
      const tailFreq = 5.2 + energy * 18.5; // rad/s (~0.83 Hz idle -> ~3.77 Hz fast)
      tailPhase = (tailPhase + tailFreq * dt) % (Math.PI * 200);
      swimBobPhase = (swimBobPhase + (2.3 + energy * 3.8) * dt) % (Math.PI * 200);

      // Two-stage traveling wave across peduncle -> notched tail flukes
      const peduncleAmp = 5.2 + energy * 14.8; // deg
      const flukeAmp = 7.4 + energy * 19.6; // deg
      const rudderBias = clamp(-turnMomentum * 1.45, -12, 12);

      const peduncleDeg =
        rudderBias * 0.55 + Math.sin(tailPhase) * peduncleAmp;
      const flukeDeg =
        rudderBias * 0.45 + Math.sin(tailPhase - 0.84) * flukeAmp;

      // Subtle body counter-yaw & organic vertical float
      const bodyCounterYawDeg =
        Math.sin(tailPhase + 0.45) * (1.2 + energy * 2.0);
      const headingDeg = (currentAngle * 180) / Math.PI + bodyCounterYawDeg;

      // Keep bob amplitude minuscule when moving fast so clicking stays pinpoint
      const bobAmp = 1.25 - energy * 0.7;
      const swimBobY = Math.sin(swimBobPhase) * bobAmp;

      // Pectoral flipper feathering into turns & idle balance
      const turnBank = clamp(turnMomentum * 1.75, -10, 10);
      const finBeat = Math.sin(swimBobPhase) * (1.6 + energy * 2.6);
      const leftFinDeg = turnBank + finBeat;
      const rightFinDeg = turnBank - finBeat;

      // Interactive / press / text-input scale interpolation
      const targetScale = isPressed
        ? 0.9
        : isTextInput
          ? 0.82
          : isInteractive
            ? 1.07
            : 1;
      currentScale += (targetScale - currentScale) * (1 - Math.exp(-16 * dt));

      // 6. Commit transforms directly to GPU-composited wrappers & SVG joints
      tracker.style.transform = `translate3d(${posX.toFixed(2)}px, ${posY.toFixed(2)}px, 0)`;
      rotor.style.transform = `rotate(${headingDeg.toFixed(2)}deg)`;
      bob.style.transform = `translate3d(0, ${swimBobY.toFixed(2)}px, 0) scale(${currentScale.toFixed(3)})`;

      const { tailPeduncle, tailFluke, leftFin, rightFin, dorsalFin } =
        svgPartsRef.current;

      if (tailPeduncle) {
        tailPeduncle.setAttribute(
          "transform",
          `rotate(${peduncleDeg.toFixed(2)} -51 0)`
        );
      }
      if (tailFluke) {
        tailFluke.setAttribute(
          "transform",
          `rotate(${flukeDeg.toFixed(2)} -69 0)`
        );
      }
      if (leftFin) {
        leftFin.setAttribute(
          "transform",
          `rotate(${leftFinDeg.toFixed(2)} -22 -9)`
        );
      }
      if (rightFin) {
        rightFin.setAttribute(
          "transform",
          `rotate(${rightFinDeg.toFixed(2)} -22 9)`
        );
      }
      if (dorsalFin) {
        const dorsalTilt = clamp(-turnMomentum * 0.45, -3.5, 3.5);
        dorsalFin.setAttribute(
          "transform",
          `rotate(${dorsalTilt.toFixed(2)} -29 0)`
        );
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (rafId === null && isVisible && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        setVisibility(false);
        stopLoop();
        return;
      }

      mouseX = event.clientX;
      mouseY = event.clientY;

      if (!isVisible) {
        // Snap onto pointer immediately when entering so it never streaks from stale coordinates
        posX = mouseX;
        posY = mouseY;
        lastSampleX = mouseX;
        lastSampleY = mouseY;
        vx = 0;
        vy = 0;
        setVisibility(true);
      }

      updateTargetFlags(event.target);
      startLoop();
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      updateTargetFlags(event.target);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (event.button === 0) {
        isPressed = true;
      }
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!isVisible) {
        posX = mouseX;
        posY = mouseY;
        lastSampleX = mouseX;
        lastSampleY = mouseY;
        setVisibility(true);
      }
      updateTargetFlags(event.target);
      startLoop();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      isPressed = false;
      updateTargetFlags(event.target);
    };

    const onPointerCancel = () => {
      isPressed = false;
    };

    const onDocumentMouseLeave = () => {
      isPressed = false;
      setVisibility(false);
      stopLoop();
    };

    const onWindowBlur = () => {
      isPressed = false;
      setVisibility(false);
      stopLoop();
    };

    const onResize = () => {
      mouseX = clamp(mouseX, 0, window.innerWidth);
      mouseY = clamp(mouseY, 0, window.innerHeight);
      posX = clamp(posX, 0, window.innerWidth);
      posY = clamp(posY, 0, window.innerHeight);
      lastSampleX = mouseX;
      lastSampleY = mouseY;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible) {
        startLoop();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointerup", onPointerUp, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    window.addEventListener("contextmenu", onPointerCancel, { passive: true });
    document.addEventListener("mouseleave", onDocumentMouseLeave);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopLoop();
      document.documentElement.classList.remove(HTML_ACTIVE_CLASS);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("pointerup", onPointerUp, { capture: true });
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("contextmenu", onPointerCancel);
      document.removeEventListener("mouseleave", onDocumentMouseLeave);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isEnabled]);

  if (!isEnabled || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      <WaterRipple enabled={isEnabled} />
      <div className="orca-cursor-layer" aria-hidden="true">
        <div ref={trackerRef} className="orca-cursor__tracker">
          <div ref={rotorRef} className="orca-cursor__rotor">
            <div ref={bobRef} className="orca-cursor__bob">
              <OrcaSVG className="orca-cursor__svg" partsRef={svgPartsRef} />
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
