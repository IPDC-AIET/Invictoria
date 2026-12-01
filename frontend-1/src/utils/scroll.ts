import { getLenis } from "@/utils/lenis";

type ScrollBehavior = "auto" | "smooth";

/**
 * Scroll helpers that always go through Lenis when it is active.
 *
 * Calling `window.scrollTo` directly while Lenis is running leaves Lenis'
 * `animatedScroll` / `targetScroll` untouched, so the next animation frame
 * snaps the page straight back to the previous offset — which is what made
 * page switches feel like they were getting stuck at the old position.
 */
export function scrollToTop(behavior: ScrollBehavior = "auto") {
  const lenis = getLenis();

  if (lenis) {
    if (behavior === "smooth") lenis.scrollTo(0, { duration: 1 });
    else lenis.scrollTo(0, { immediate: true });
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
    else lenis.scrollTo(element, { immediate: true });
    return true;
  }

  element.scrollIntoView({
    behavior,
    block: "start",
  });
  return true;
}
