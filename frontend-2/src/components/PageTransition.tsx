"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import styles from "./PageTransition.module.css";

type Phase = "idle" | "covering" | "uncovering";

type PageTransitionContextValue = {
  transitionTo: (href: string) => void;
  isTransitioning: boolean;
};

const PageTransitionContext = createContext<PageTransitionContextValue>({
  transitionTo: () => {},
  isTransitioning: false,
});

/**
 * Access the full-page orange/black curtain transition from any client
 * component rendered inside the root layout.
 */
export function usePageTransition() {
  return useContext(PageTransitionContext);
}

function resolveUrl(href: string) {
  try {
    return new URL(href, window.location.href);
  } catch {
    return null;
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Routes that are React pages rather than raw Webflow/barba pages. On a raw
 * page, barba owns internal navigation, so we only take over when the click
 * targets one of these auth routes.
 */
const AUTH_ROUTES = new Set(["/signin", "/login", "/signup", "/register"]);

function isRawWebflowPage() {
  return document.querySelector('[data-barba="container"]') !== null;
}

export default function PageTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [orangePhase, setOrangePhase] = useState<Phase>("idle");
  const [blackPhase, setBlackPhase] = useState<Phase>("idle");

  const busyRef = useRef(false);
  const revealStartedRef = useRef(false);
  const pendingPathRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const addTimer = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(callback, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const beginReveal = useCallback(() => {
    if (!busyRef.current || revealStartedRef.current) return;

    revealStartedRef.current = true;
    pendingPathRef.current = null;

    // Layer 1 (orange) slides out to the right first, then layer 2 (black)
    // follows just behind it, revealing the new page.
    setOrangePhase("uncovering");
    addTimer(() => setBlackPhase("uncovering"), 150);

    addTimer(() => {
      setOrangePhase("idle");
      setBlackPhase("idle");
      busyRef.current = false;
      revealStartedRef.current = false;
    }, 850);
  }, [addTimer]);

  const transitionTo = useCallback(
    (href: string) => {
      const target = resolveUrl(href);
      if (!target || target.origin !== window.location.origin) return;
      if (busyRef.current) return;

      const nextPath = `${target.pathname}${target.search}${target.hash}`;
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextPath === currentPath) return;

      if (prefersReducedMotion()) {
        router.push(nextPath);
        return;
      }

      busyRef.current = true;
      revealStartedRef.current = false;
      pendingPathRef.current = target.pathname;

      // 1. Orange curtain slides in from the left.
      setOrangePhase("covering");

      // 2. Black curtain follows over the orange once it has mostly covered.
      addTimer(() => setBlackPhase("covering"), 400);

      // 3. Navigate while the screen is fully covered.
      addTimer(() => {
        router.push(nextPath);

        // Safety net: if the pathname never changes (slow route, redirect,
        // interrupted navigation) reveal the page instead of trapping it.
        addTimer(() => beginReveal(), 4000);
      }, 1050);
    },
    [beginReveal, addTimer, router]
  );

  // Reveal only once the destination route has actually rendered.
  useEffect(() => {
    if (pendingPathRef.current === null) return;
    if (pathname !== pendingPathRef.current) return;
    beginReveal();
  }, [beginReveal, pathname]);

  // Intercept same-origin anchor clicks on React pages (and auth-route clicks
  // from raw pages). Raw Webflow pages keep their barba-driven navigation.
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const element = event.target;
      if (!(element instanceof Element)) return;

      const anchor = element.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.dataset.noTransition !== undefined) return;

      const href = anchor.getAttribute("href");
      if (!href) return;
      if (
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      ) {
        return;
      }

      const target = resolveUrl(href);
      if (!target || target.origin !== window.location.origin) return;

      // Same page (including search) — let Next/the browser handle it.
      if (
        target.pathname === window.location.pathname &&
        target.search === window.location.search
      ) {
        return;
      }

      // Raw Webflow pages are navigated by barba. Don't hijack their links,
      // except when heading to a React auth route so the curtain can play.
      if (isRawWebflowPage() && !AUTH_ROUTES.has(target.pathname)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      transitionTo(target.href);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [transitionTo]);

  useEffect(() => clearTimers, [clearTimers]);

  const isTransitioning = orangePhase !== "idle" || blackPhase !== "idle";

  const value = useMemo(
    () => ({ transitionTo, isTransitioning }),
    [isTransitioning, transitionTo]
  );

  return (
    <PageTransitionContext.Provider value={value}>
      {children}

      {/* Layer 1: orange curtain */}
      <div
        aria-hidden="true"
        className={`${styles.curtain} ${styles.orange} ${styles[orangePhase]}`}
      />

      {/* Layer 2: black curtain with brand wordmark */}
      <div
        aria-hidden="true"
        className={`${styles.curtain} ${styles.black} ${styles[blackPhase]}`}
      >
        <span
          className={`${styles.wordmark} ${
            blackPhase === "covering" ? styles.wordmarkVisible : ""
          }`}
        >
          INVICTORIA
        </span>
      </div>
    </PageTransitionContext.Provider>
  );
}
