import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import memberImages from "virtual:member-images";

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MAX_ACTIVE_TRAIL = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Spawns discrete polaroid snapshots in order from start to end at spaced
 * cursor intervals inside `.cta_about_wrap` on `/about`, floating in the
 * cursor's travel direction for ~2 seconds before fading out.
 */
export function useAboutCursorTrail() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (!window.matchMedia(FINE_POINTER_QUERY).matches) return undefined;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return undefined;

    const section = document.querySelector<HTMLElement>(".cta_about_wrap");
    const mediasLayer = section?.querySelector<HTMLElement>(".cta_about_medias");
    if (!section || !mediasLayer) return undefined;

    const templateSources: string[] =
      memberImages.length > 0
        ? memberImages
        : Array.from(mediasLayer.querySelectorAll<HTMLImageElement>("img.cta_about_stickers"))
            .map((img) => img.getAttribute("src"))
            .filter((src): src is string => Boolean(src));

    if (!templateSources.length) return undefined;

    // Preload member polaroids so trail spawns render immediately without flicker.
    templateSources.forEach((src) => {
      const preload = new Image();
      preload.decoding = "async";
      preload.src = src;
    });

    let queueIndex = 0;

    const nextImageSrc = (): string => {
      const src = templateSources[queueIndex];
      queueIndex = (queueIndex + 1) % templateSources.length;
      return src;
    };

    let lastSpawnX: number | null = null;
    let lastSpawnY: number | null = null;
    let prevClientX: number | null = null;
    let prevClientY: number | null = null;
    let zIndexCounter = 1;

    const activeItems = new Set<HTMLImageElement>();
    const activeTimelines = new Map<HTMLImageElement, gsap.core.Timeline>();

    const removeItem = (img: HTMLImageElement) => {
      activeItems.delete(img);
      activeTimelines.delete(img);
      gsap.killTweensOf(img);
      img.remove();
      if (activeItems.size === 0) {
        zIndexCounter = 1;
      }
    };

    const trimOldestIfNeeded = () => {
      while (activeItems.size >= MAX_ACTIVE_TRAIL) {
        const oldest = activeItems.values().next().value;
        if (!oldest) break;
        activeItems.delete(oldest);
        activeTimelines.get(oldest)?.kill();
        activeTimelines.delete(oldest);
        gsap.to(oldest, {
          opacity: 0,
          scale: 0.75,
          duration: 0.16,
          ease: "power2.out",
          onComplete: () => oldest.remove(),
        });
      }
    };

    const spawnTrailImage = (x: number, y: number, moveX: number, moveY: number) => {
      trimOldestIfNeeded();

      const img = document.createElement("img");
      img.className = "cta_about_trail_img";
      img.src = nextImageSrc();
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      img.draggable = false;

      mediasLayer.appendChild(img);
      activeItems.add(img);

      const zIndex = zIndexCounter;
      zIndexCounter += 1;

      const moveLen = Math.hypot(moveX, moveY);
      const dirX = moveLen > 0.5 ? moveX / moveLen : 0;
      const dirY = moveLen > 0.5 ? moveY / moveLen : -1;
      const floatDistance = clamp(24 + moveLen * 0.45, 26, 56);
      const floatX = dirX * floatDistance;
      const floatY = dirY * floatDistance;

      const tiltBias = clamp(dirX * 6, -6, 6);
      const baseRotation = (Math.random() - 0.5) * 20 + tiltBias;
      const endRotation = baseRotation + dirX * 5 + (Math.random() - 0.5) * 4;

      gsap.set(img, {
        left: x,
        top: y,
        xPercent: -50,
        yPercent: -50,
        x: 0,
        y: 0,
        scale: 0.72,
        opacity: 0,
        rotation: baseRotation,
        zIndex,
      });

      const tl = gsap.timeline({
        onComplete: () => removeItem(img),
      });

      tl.to(img, {
        scale: 1,
        opacity: 1,
        duration: 0.24,
        ease: "power3.out",
      })
        .to(
          img,
          {
            x: floatX,
            y: floatY,
            rotation: endRotation,
            duration: 2.0,
            ease: "power1.out",
          },
          "<"
        )
        .to(img, {
          opacity: 0,
          scale: 0.78,
          duration: 0.3,
          ease: "power2.in",
        });

      activeTimelines.set(img, tl);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      const rect = mediasLayer.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const stepDx = prevClientX !== null ? event.clientX - prevClientX : 0;
      const stepDy = prevClientY !== null ? event.clientY - prevClientY : 0;
      prevClientX = event.clientX;
      prevClientY = event.clientY;

      const distanceThreshold = clamp(window.innerWidth * 0.095, 125, 180);

      let moveX = stepDx;
      let moveY = stepDy;

      if (lastSpawnX !== null && lastSpawnY !== null) {
        const spanX = x - lastSpawnX;
        const spanY = y - lastSpawnY;
        const dist = Math.hypot(spanX, spanY);
        if (dist < distanceThreshold) return;
        if (Math.hypot(moveX, moveY) < 1) {
          moveX = spanX;
          moveY = spanY;
        }
      }

      lastSpawnX = x;
      lastSpawnY = y;
      spawnTrailImage(x, y, moveX, moveY);
    };

    const onPointerLeave = () => {
      lastSpawnX = null;
      lastSpawnY = null;
      prevClientX = null;
      prevClientY = null;
    };

    section.addEventListener("pointermove", onPointerMove, { passive: true });
    section.addEventListener("pointerleave", onPointerLeave, { passive: true });

    return () => {
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      activeTimelines.forEach((tl) => tl.kill());
      activeTimelines.clear();
      activeItems.forEach((img) => {
        gsap.killTweensOf(img);
        img.remove();
      });
      activeItems.clear();
      mediasLayer.querySelectorAll("img.cta_about_trail_img").forEach((node) => node.remove());
    };
  }, [pathname]);
}
