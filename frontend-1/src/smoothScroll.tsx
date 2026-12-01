import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";

import { getLenis, setLenis } from "@/utils/lenis";
import { isScrollLocked } from "@/utils/scroll";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Site-wide Lenis smooth scrolling.
 *
 * - keeps one instance alive for the whole app (`getLenis()`)
 * - resets the scroll position on every route change *through Lenis*, so its
 *   internal scroll state never fights the native position
 * - disables itself entirely when the user prefers reduced motion
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    // The browser must not restore the previous offset behind our back on
    // route changes; Lenis owns the scroll position instead.
    window.history.scrollRestoration = "manual";

    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const instance = new Lenis({
      duration: 1.1,
      easing: (time) => Math.min(1, 1.001 - Math.pow(2, -10 * time)),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
      // Let nested scroll areas (dashboard panels) scroll natively instead of
      // being hijacked by the window-level smoothing.
      allowNestedScroll: true,
      autoResize: true,
    });

    setLenis(instance);

    const resizeObserver = new ResizeObserver(() => {
      instance.resize();
    });
    resizeObserver.observe(document.body);

    let frameId = window.requestAnimationFrame(function raf(time) {
      instance.raf(time);
      frameId = window.requestAnimationFrame(raf);
    });

    return () => {
      resizeObserver.disconnect();
      window.cancelAnimationFrame(frameId);
      instance.destroy();
      if (getLenis() === instance) setLenis(null);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.navigationStatus = "is-closed";
    document.body.dataset.socialStatus = "is-closed";
    document.body.removeAttribute("data-lenis-prevent");
    document.body.classList.remove("overflow-hidden");

    const instance = getLenis();
    if (instance) {
      instance.resize();
      // `force` so the scroll still lands while the page-transition overlay
      // holds the lock; `isScrollLocked()` so this effect never releases it
      // again (the wipe owns the lock until the curtain is fully down).
      instance.scrollTo(0, { immediate: true, force: isScrollLocked() });
      if (!isScrollLocked()) instance.start();
      const frame = window.requestAnimationFrame(() => {
        instance.resize();
      });
      return () => window.cancelAnimationFrame(frame);
    }

    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  return <>{children}</>;
}
