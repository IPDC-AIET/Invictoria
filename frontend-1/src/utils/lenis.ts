import type Lenis from "lenis";

/**
 * Shared registry for the single Lenis instance created by
 * `SmoothScrollProvider`. Kept in its own module so both the provider and the
 * scroll helpers can reach it without import cycles (and so
 * `smoothScroll.tsx` only exports components for fast refresh).
 */
let instance: Lenis | null = null;

export function setLenis(next: Lenis | null): void {
  instance = next;
}

export function getLenis(): Lenis | null {
  return instance;
}
