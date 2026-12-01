import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import gsap from "gsap";

import { HeroContent } from "./HeroContent";
import "./BlindHero.css";

const SLAT_COUNT = 10;
const FLIP_IN_DURATION = 0.6;
const FLIP_OUT_DURATION = 0.5;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);

    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export function BlindHero() {
  const stageRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<ReturnType<typeof gsap.context> | null>(null);
  const activeSlatsRef = useRef<Set<number>>(new Set());
  const activeIndexRef = useRef<number | null>(null);

  const reducedMotion = usePrefersReducedMotion();
  const [flipped, setFlipped] = useState(false);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    activeSlatsRef.current.clear();
    activeIndexRef.current = null;
    setFlipped(false);

    const slats = gsap.utils.toArray<HTMLElement>(".blind-slat", stage);
    const seams = gsap.utils.toArray<HTMLElement>(".blind-hero__seam", stage);

    const context = gsap.context(() => {
      gsap.set(slats, { rotateX: 0, x: 0, transformOrigin: "center center" });
      gsap.set(seams, { opacity: 0 });
      if (glowRef.current) gsap.set(glowRef.current, { opacity: 0 });
    }, stage);

    contextRef.current = context;
    return () => {
      context.revert();
      contextRef.current = null;
    };
  }, [reducedMotion]);

  /**
   * Flip the group of four slats nearest the cursor. Moving to another part of
   * the hero swaps the active group; leaving resets every slat.
   */
  const activate = useCallback(
    (index: number | null, pointer?: { x: number; y: number }) => {
      if (reducedMotion) {
        setFlipped(index !== null);
        return;
      }

      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const slatHeight = rect.height / SLAT_COUNT;
      const slats = gsap.utils.toArray<HTMLElement>(".blind-slat", stage);
      const seams = gsap.utils.toArray<HTMLElement>(".blind-hero__seam", stage);
      const previous = activeSlatsRef.current;

      const active = new Set<number>();
      let groupStart = 0;
      if (index !== null) {
        groupStart = Math.min(Math.max(index - 1, 0), SLAT_COUNT - 4);
        for (let i = groupStart; i < groupStart + 4; i += 1) active.add(i);
      }

      const run = () => {
        slats.forEach((slat, i) => {
          const inside = active.has(i);
          if (previous.has(i) === inside) return;

          gsap.to(slat, {
            rotateX: inside ? 180 : 0,
            duration: inside ? FLIP_IN_DURATION : FLIP_OUT_DURATION,
            ease: "power3.inOut",
            overwrite: "auto",
          });

          if (inside) {
            gsap.fromTo(
              slat,
              { x: i % 2 === 0 ? 5 : -5 },
              {
                x: 0,
                duration: 0.2,
                delay: 0.1,
                ease: "power2.out",
                overwrite: "auto",
              }
            );
          } else {
            gsap.to(slat, {
              x: 0,
              duration: 0.2,
              ease: "power2.out",
              overwrite: "auto",
            });
          }
        });

        seams.forEach((seam, i) => {
          // Seam i+1 sits at the top of slat i+1, so this lights the seams
          // across the active four-slat group plus its lower edge.
          const boundary = i + 1;
          const target =
            index !== null && boundary >= groupStart && boundary <= groupStart + 4
              ? 1
              : 0;
          if (Number(gsap.getProperty(seam, "opacity")) === target) return;

          gsap.to(seam, {
            opacity: target,
            duration: 0.25,
            overwrite: "auto",
          });
        });

        const glow = glowRef.current;
        if (glow) {
          glow.style.left = `${pointer?.x ?? rect.width * 0.75}px`;
          glow.style.top = `${
            pointer?.y ??
            (index === null ? rect.height * 0.3 : (index + 0.5) * slatHeight)
          }px`;

          const targetOpacity = index === null ? 0 : 0.9;
          if (Number(gsap.getProperty(glow, "opacity")) !== targetOpacity) {
            gsap.to(glow, {
              opacity: targetOpacity,
              duration: 0.28,
              overwrite: "auto",
            });
          }
        }

        previous.clear();
        active.forEach((i) => previous.add(i));
      };

      if (contextRef.current) contextRef.current.add(run);
      else run();
    },
    [reducedMotion]
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const y = Math.min(rect.height - 1, Math.max(0, event.clientY - rect.top));
      const index = Math.min(
        SLAT_COUNT - 1,
        Math.floor(y / (rect.height / SLAT_COUNT))
      );

      activeIndexRef.current = index;
      activate(index, { x: event.clientX - rect.left, y });
    },
    [activate]
  );

  const reset = useCallback(() => {
    activeIndexRef.current = null;
    activate(null);
  }, [activate]);

  const handlePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse") reset();
    },
    [reset]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        reset();
        return;
      }

      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();

      const current = activeIndexRef.current;
      const next =
        event.key === "ArrowDown"
          ? current === null
            ? 0
            : (current + 1) % SLAT_COUNT
          : current === null
            ? SLAT_COUNT - 1
            : (current - 1 + SLAT_COUNT) % SLAT_COUNT;

      activeIndexRef.current = next;
      activate(next);
    },
    [activate, reset]
  );

  return (
    <section
      className="blind-hero"
      aria-label="The Blindside — a venetian blind page transition"
    >
      <div
        ref={stageRef}
        className={`blind-hero__stage${
          reducedMotion ? " blind-hero__stage--reduced" : ""
        }`}
        style={{ "--blind-slats": SLAT_COUNT } as CSSProperties}
        role="group"
        tabIndex={0}
        aria-label="Hover over the blinds to flip the four slats under your cursor. Use the arrow keys to move, Escape to reset."
        onPointerMove={handlePointerMove}
        onPointerLeave={reset}
        onPointerUp={handlePointerUp}
        onPointerCancel={reset}
        onKeyDown={handleKeyDown}
      >
        {reducedMotion ? (
          <>
            <HeroContent
              variant="dark"
              ariaHidden={flipped}
              style={{ opacity: flipped ? 0 : 1 }}
            />
            <HeroContent
              variant="orange"
              ariaHidden={!flipped}
              style={{ opacity: flipped ? 1 : 0 }}
            />
          </>
        ) : (
          <>
            {Array.from({ length: SLAT_COUNT }, (_, index) => (
              <div
                key={index}
                className="blind-slat"
                style={{ "--slat-index": index } as CSSProperties}
                aria-hidden="true"
              >
                <div className="blind-slat__face blind-slat__face--front">
                  <div
                    className="blind-slat__content"
                    style={{ "--slat-index": index } as CSSProperties}
                  >
                    <HeroContent variant="dark" />
                  </div>
                </div>
                <div className="blind-slat__face blind-slat__face--back">
                  <div
                    className="blind-slat__content"
                    style={{ "--slat-index": index } as CSSProperties}
                  >
                    <HeroContent variant="orange" />
                  </div>
                </div>
              </div>
            ))}

            <div className="blind-hero__seams" aria-hidden="true">
              {Array.from({ length: SLAT_COUNT - 1 }, (_, index) => (
                <span
                  key={index}
                  className="blind-hero__seam"
                  style={{ "--seam-index": index + 1 } as CSSProperties}
                />
              ))}
            </div>

            <div ref={glowRef} className="blind-hero__glow" aria-hidden="true" />
          </>
        )}
      </div>
    </section>
  );
}

export default BlindHero;
