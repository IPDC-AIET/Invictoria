import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { DotIconAnimator } from "@/utils/dotIcons";

export function useCursorBubble() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const cursor = document.querySelector<HTMLElement>(".cursor_wrap");
    if (!cursor) return;

    const textTarget = cursor.querySelector<HTMLElement>("[data-cursor-text-target]");
    const iconTarget = cursor.querySelector<HTMLElement>("[data-icon-generate]");

    let animator: DotIconAnimator | null = null;
    if (iconTarget) {
      animator = new DotIconAnimator(iconTarget);
    }

    let targetX = -200;
    let targetY = -200;
    let currentX = -200;
    let currentY = -200;
    let isMoving = false;
    let raf = 0;
    let currentHoverTarget: HTMLElement | null = null;

    // Smooth inertia interpolation (matching GSAP quickTo duration: 0.3, ease-transition)
    const renderLoop = () => {
      // Linear interpolation factor for ultra-smooth trailing follow
      const lerp = 0.22;
      currentX += (targetX - currentX) * lerp;
      currentY += (targetY - currentY) * lerp;

      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) scale(var(--vp-press-scale, 1))`;

      // Check element under pointer
      const hoverItem =
        document
          .elementFromPoint(targetX, targetY)
          ?.closest<HTMLElement>("[data-cursor-hover]") ?? null;

      const isEdge = cursor.getBoundingClientRect().right >= window.innerWidth;
      cursor.dataset.cursor = hoverItem ? (isEdge ? "active-edge" : "active") : "";

      if (hoverItem !== currentHoverTarget) {
        currentHoverTarget = hoverItem;

        if (hoverItem) {
          const text = hoverItem.dataset.cursorText || "Watch round";
          if (textTarget) textTarget.textContent = text;

          const iconKey = hoverItem.dataset.cursorIcon || "arrow";
          if (animator) {
            animator.play(iconKey);
          }
        } else if (animator) {
          animator.stop();
        }
      }

      if (isMoving || Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        raf = requestAnimationFrame(renderLoop);
      } else {
        raf = 0;
      }
    };

    const scheduleRender = () => {
      if (!raf) {
        raf = requestAnimationFrame(renderLoop);
      }
    };

    const onMove = (event: MouseEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      isMoving = true;
      scheduleRender();
    };

    const onDown = () => {
      cursor.dataset.cursorPressed = "";
      cursor.style.setProperty("--vp-press-scale", "0.9");
      scheduleRender();
    };

    const onUp = () => {
      delete cursor.dataset.cursorPressed;
      cursor.style.setProperty("--vp-press-scale", "1");
      scheduleRender();
    };

    const onLeave = () => {
      cursor.dataset.cursor = "";
      currentHoverTarget = null;
      if (animator) animator.stop();
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener("resize", scheduleRender, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", scheduleRender);
      window.removeEventListener("resize", scheduleRender);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      if (animator) animator.stop();
      cursor.dataset.cursor = "";
      delete cursor.dataset.cursorPressed;
      cursor.style.removeProperty("transform");
      cursor.style.removeProperty("--vp-press-scale");
    };
  }, [pathname]);
}
