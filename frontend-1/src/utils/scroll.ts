import { getLenis } from "@/utils/lenis";

type ScrollBehavior = "auto" | "smooth";

/**
 * Scroll lock used by the page-transition overlay.
 *
 * Lenis is stopped (not the document) so wheel/touch input is swallowed without
 * touching `overflow` — toggling `overflow: hidden` would make the classic
 * scrollbar disappear and re-appear mid-wipe, shifting the layout of the page
 * that is being revealed underneath the curtain.
 *
 * `SmoothScrollProvider` re-starts Lenis on every route change, so it consults
 * `isScrollLocked()` before doing that — otherwise the provider would release
 * the lock one frame after the overlay set it.
 */
let scrollLockCount = 0;

export function isScrollLocked(): boolean {
  return scrollLockCount > 0;
}

export function lockScroll(): void {
  scrollLockCount += 1;
  getLenis()?.stop();
}

export function unlockScroll(): void {
  if (scrollLockCount === 0) return;
  scrollLockCount -= 1;
  if (scrollLockCount === 0) getLenis()?.start();
}

/**
 * Scroll helpers that always go through Lenis when it is active.
 *
 * Calling `window.scrollTo` directly while Lenis is running leaves Lenis'
 * `animatedScroll` / `targetScroll` untouched, so the next animation frame
 * snaps the page straight back to the previous offset — which is what made
 * page switches feel like they were getting stuck at the previous position.
 *
 * The immediate variant passes `force: true` because Lenis refuses
 * programmatic scrolls while it is stopped/locked — and it *is* stopped for
 * the whole duration of a page transition.
 */
export function scrollToTop(behavior: ScrollBehavior = "auto") {
  const lenis = getLenis();

  if (lenis) {
    if (behavior === "smooth") lenis.scrollTo(0, { duration: 1 });
    else lenis.scrollTo(0, { immediate: true, force: true });
    return;
  }

  window.scrollTo({ top: 0, behavior });
}

export function scrollToElement(
  target: Element | string,
  behavior: ScrollBehavior = "smooth"
): boolean {
  const element =
    typeof target === "string" ? document.querySelector(target) : target;

  if (!element) return false;

  const lenis = getLenis();

  if (lenis) {
    if (behavior === "smooth") lenis.scrollTo(element);
    else lenis.scrollTo(element, { immediate: true, force: true });
    return true;
  }

  element.scrollIntoView({
    behavior,
    block: "start",
  });
  return true;
}
