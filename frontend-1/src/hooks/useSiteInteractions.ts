import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAboutCursorTrail } from "@/hooks/useAboutCursorTrail";
import { useBunnyLightbox } from "@/hooks/useBunnyLightbox";
import { useCursorBubble } from "@/hooks/useCursorBubble";
import { useNavAnimations } from "@/hooks/useNavAnimations";
import { scrollToTop } from "@/utils/scroll";
import {
  AUTH_CHANGE_EVENT,
  clearAuthSession,
  getAuthSession,
  getDashboardPathForRole,
} from "@/utils/auth";
import { usePageTransition } from "@/components/PageTransitionOverlay";
import { DOT_CONFIG, DOT_PATTERNS, DotIconAnimator } from "@/utils/dotIcons";

const BLOCKED_PROJECT_IDS = new Set(["replit"]);

function updateClock() {
  const timezone = "Asia/Kolkata";
  const now = new Date();

  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(now);
  const period = time.match(/AM|PM/i)?.[0] ?? "";
  const [hours = "00", minutes = "00"] = time.replace(/[\s\u202f]*(AM|PM)/i, "").trim().split(":");

  document.querySelectorAll<HTMLElement>("[data-footer-time]").forEach((element) => {
    element.innerHTML = `${hours}<span className="blinking-colon">:</span>${minutes}<span className="footer_time_period">${period}</span>`;
  });

  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "long" }).format(now);
  const month = new Intl.DateTimeFormat("en-US", { timeZone: timezone, month: "short" }).format(now);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: timezone, day: "numeric" }).format(now);

  document.querySelectorAll<HTMLElement>("[data-footer-date]").forEach((element) => {
    element.textContent = `${weekday}, ${month} ${day} (GMT+05:30)`;
  });

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false,
  }).formatToParts(now);
  const partMap = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const hour = Number(partMap.hour ?? 0) % 12;
  const minute = Number(partMap.minute ?? 0);
  const second = Number(partMap.second ?? 0);

  document.querySelectorAll<HTMLElement>("[data-analog-clock-hour]").forEach((element) => {
    element.style.transform = `rotate(${hour * 30 + minute * 0.5}deg)`;
  });
  document.querySelectorAll<HTMLElement>("[data-analog-clock-minute]").forEach((element) => {
    element.style.transform = `rotate(${minute * 6 + second * 0.1}deg)`;
  });
  document.querySelectorAll<HTMLElement>("[data-analog-clock-second]").forEach((element) => {
    element.style.transform = `rotate(${second * 6}deg)`;
  });
}

function useLiveClock() {
  const { pathname } = useLocation();

  useEffect(() => {
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [pathname]);
}

function useActiveNav() {
  const { pathname } = useLocation();

  useEffect(() => {
    const links = document.querySelectorAll<HTMLAnchorElement>(".navbar_links_li a.button-032, .menu_links_li a.button-032");
    const isNotFoundPage = Boolean(document.querySelector('.page_wrap[data-barba-namespace="not-found"]'));

    if (isNotFoundPage) {
      links.forEach((link) => {
        link.classList.remove("w--current");
        link.removeAttribute("aria-current");
      });
      return;
    }

    const current = pathname.replace(/\/$/, "") || "/";
    links.forEach((link) => {
      const href = link.getAttribute("href");
      const linkPath = (href ?? "/").replace(/\/$/, "") || "/";
      const isActive = linkPath === current || (linkPath !== "/" && current.startsWith(linkPath));
      link.classList.toggle("w--current", isActive);
      if (isActive) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }, [pathname]);
}

function useMenu() {
  const { pathname } = useLocation();

  useEffect(() => {
    const buttons = Array.from(document.querySelectorAll<HTMLElement>("[data-menu-btn]"));
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".menu_links_li a"));

    if (!buttons.length) return;

    const close = () => {
      document.body.dataset.navigationStatus = "is-closed";
      document.body.removeAttribute("data-lenis-prevent");
      document.body.classList.remove("overflow-hidden");
    };
    const toggle = () => {
      const isOpen = document.body.dataset.navigationStatus === "is-active";
      if (isOpen) close();
      else {
        document.body.dataset.navigationStatus = "is-active";
        document.body.setAttribute("data-lenis-prevent", "true");
        document.body.classList.add("overflow-hidden");
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    document.body.dataset.navigationStatus = "is-closed";
    buttons.forEach((button) => button.addEventListener("click", toggle));
    links.forEach((link) => link.addEventListener("click", close));
    document.addEventListener("keydown", onKeyDown);

    return () => {
      buttons.forEach((button) => button.removeEventListener("click", toggle));
      links.forEach((link) => link.removeEventListener("click", close));
      document.removeEventListener("keydown", onKeyDown);
      close();
    };
  }, [pathname]);
}

function useHeroCycle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const video = document.querySelector<HTMLVideoElement>("[data-hero-reel] video");
    if (!video) return;

    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    void video.play().catch(() => undefined);

    const onVisibilityChange = () => {
      if (!document.hidden) void video.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname]);
}

function useHomeProjectSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    const wrap = document.querySelector<HTMLElement>(".projects_home_contain");
    const items = Array.from(wrap?.querySelectorAll<HTMLElement>(".projects_home_item") ?? []);
    const videos = Array.from(wrap?.querySelectorAll<HTMLElement>(".projects_home_video") ?? []);
    if (!items.length || !videos.length) return;

    let currentIndex = -1;
    let lastY = window.scrollY;

    const render = (index: number) => {
      if (index === currentIndex || !items[index]) return;
      currentIndex = index;

      items.forEach((item, itemIndex) => {
        const isCurrent = itemIndex === index;
        item.setAttribute("aria-hidden", isCurrent ? "false" : "true");
        item.style.display = isCurrent ? "flex" : "none";
        item.style.opacity = isCurrent ? "1" : "0";
        item.style.visibility = isCurrent ? "visible" : "hidden";
        item.style.pointerEvents = isCurrent ? "auto" : "none";
      });

      videos.forEach((video, videoIndex) => {
        const isCurrent = videoIndex === index;
        video.classList.toggle("is-active", isCurrent);
        video.style.opacity = isCurrent ? "1" : "0.55";
        video.style.transform = "none";
        video.style.transition = "opacity 350ms ease";
        const media = video.querySelector("video");
        if (media) {
          if (isCurrent) void media.play().catch(() => undefined);
          else media.pause();
        }
      });
    };

    const onScroll = () => {
      const target = window.innerHeight * 0.45;
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      videos.forEach((video, index) => {
        const rect = video.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - target);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });
      void lastY;
      lastY = window.scrollY;
      render(bestIndex);
    };

    render(0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);
}

function useSocialModal() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname !== "/social-content") return;

    const modals = new Map<string, HTMLElement>();
    document.querySelectorAll<HTMLElement>("[data-modal-wrap]").forEach((container) => {
      const id = container.dataset.itemIdentifier;
      if (id) modals.set(id, container);
    });
    if (!modals.size) return;

    let activeId: string | null = null;

    const setUrl = (id: string | null, replace = false) => {
      const url = new URL(window.location.href);
      if (id) url.searchParams.set("project", id);
      else url.searchParams.delete("project");
      window.history[replace ? "replaceState" : "pushState"]({ socialProject: id }, "", url);
    };

    const close = (updateUrl = true) => {
      if (!activeId) return;
      modals.get(activeId)?.classList.remove("is-active");
      activeId = null;
      document.body.dataset.socialStatus = "is-closed";
      if (updateUrl) setUrl(null);
    };

    const open = (rawId: string, updateUrl = true) => {
      const id = rawId.trim();
      if (!id || BLOCKED_PROJECT_IDS.has(id.toLowerCase()) || !modals.has(id)) return;
      if (activeId === id) return;
      close(false);
      activeId = id;
      modals.get(id)?.classList.add("is-active");
      document.body.dataset.socialStatus = "is-open";
      if (updateUrl) setUrl(id);
    };

    const openButtons = Array.from(document.querySelectorAll<HTMLElement>("[data-open-modal]"));
    const closeButtons = Array.from(document.querySelectorAll<HTMLElement>("[data-close-modal]"));
    const overlay = document.querySelector<HTMLElement>("[data-overlay-close]");

    const onOpenClick = (event: Event) => {
      event.preventDefault();
      const id = (event.currentTarget as HTMLElement).dataset.itemIdentifier;
      if (id) open(id);
    };
    const onCloseClick = () => close();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    openButtons.forEach((button) => button.addEventListener("click", onOpenClick));
    closeButtons.forEach((button) => button.addEventListener("click", onCloseClick));
    overlay?.addEventListener("click", onCloseClick);
    document.addEventListener("keydown", onKeyDown);

    const params = new URLSearchParams(search);
    const initialId = params.get("project");
    if (initialId) {
      if (BLOCKED_PROJECT_IDS.has(initialId.toLowerCase())) {
        setUrl(null, true);
        navigate("/", { replace: true });
        return;
      }
      open(initialId, false);
    }

    return () => {
      openButtons.forEach((button) => button.removeEventListener("click", onOpenClick));
      closeButtons.forEach((button) => button.removeEventListener("click", onCloseClick));
      overlay?.removeEventListener("click", onCloseClick);
      document.removeEventListener("keydown", onKeyDown);
      close(false);
      document.body.dataset.socialStatus = "is-closed";
    };
  }, [pathname, search, navigate]);
}

function useFilters() {
  const { pathname } = useLocation();

  useEffect(() => {
    const groups = Array.from(document.querySelectorAll<HTMLElement>("[data-filter-group]"));

    const cleanups = groups.map((group) => {
      const buttons = Array.from(group.querySelectorAll<HTMLElement>("[data-filter-target]"));
      const items = Array.from(group.querySelectorAll<HTMLElement>("[data-filter-name]"));
      const tokens = new Map<HTMLElement, Set<string>>();

      items.forEach((item) => {
        const collected = Array.from(item.querySelectorAll<HTMLElement>("[data-filter-name-collect]"))
          .map((element) => (element.dataset.filterNameCollect ?? "").trim().toLowerCase())
          .filter(Boolean);
        const names = collected.length ? collected : (item.dataset.filterName ?? "").toLowerCase().split(/\s+/).filter(Boolean);
        tokens.set(item, new Set(names));
      });

      const apply = (rawTarget: string) => {
        const target = (rawTarget || "all").trim().toLowerCase() || "all";
        items.forEach((item) => {
          const matches = target === "all" || (tokens.get(item)?.has(target) ?? false);
          item.dataset.filterStatus = matches ? "active" : "not-active";
          item.setAttribute("aria-hidden", matches ? "false" : "true");
        });
        buttons.forEach((button) => {
          const buttonTarget = (button.dataset.filterTarget ?? "").trim().toLowerCase();
          const isActive = (target === "all" && buttonTarget === "all") || buttonTarget === target;
          button.dataset.filterStatus = isActive ? "active" : "not-active";
          button.setAttribute("aria-pressed", isActive ? "true" : "false");
        });
      };

      const onClick = (event: Event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>("[data-filter-target]");
        if (button && group.contains(button)) apply(button.dataset.filterTarget ?? "all");
      };

      group.addEventListener("click", onClick);
      apply("all");

      return () => group.removeEventListener("click", onClick);
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [pathname]);
}

function useInternalLinks() {
  const { transitionTo, isTransitioning } = usePageTransition();

  useEffect(() => {
    const closeMenu = () => {
      document.body.dataset.navigationStatus = "is-closed";
      document.body.removeAttribute("data-lenis-prevent");
      document.body.classList.remove("overflow-hidden");
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      if (anchor.dataset.noTransition !== undefined) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      ) {
        return;
      }

      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;

      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const nextPath = `${url.pathname}${url.search}${url.hash}`;

      // While a wipe is in flight the URL still points at the *old* route, so
      // a "same path" match may be wrong (e.g. clicking Home mid-wipe to
      // /about). Let transitionTo decide — it compares against the in-flight
      // target and queues the navigation instead of swallowing the click.
      if (nextPath === currentPath && !isTransitioning) {
        if (url.hash) return;
        event.preventDefault();
        scrollToTop("smooth");
        return;
      }

      // Same page, only the hash changes - let the browser scroll to it.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        !isTransitioning
      ) {
        return;
      }

      // Every internal page switch plays the orange -> black curtain wipe.
      event.preventDefault();
      closeMenu();
      transitionTo(nextPath);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [transitionTo, isTransitioning]);
}

function setButtonLabel(anchor: HTMLAnchorElement, label: string) {
  const button097Labels = anchor.querySelectorAll<HTMLElement>(".button-097__text");
  if (button097Labels.length > 0) {
    button097Labels.forEach((node) => {
      node.textContent = label;
    });
    return;
  }

  const button032Text = anchor.querySelector<HTMLElement>("[data-button-032-text]");
  if (button032Text) {
    // Clear split-char spans before useNavAnimations re-splits the updated text.
    delete button032Text.dataset.navSplit;
    button032Text.textContent = label;
    return;
  }

  anchor.textContent = label;
}

function syncAuthLinks() {
  const session = getAuthSession();
  const dashboardPath = getDashboardPathForRole(session?.user?.role);

  document
    .querySelectorAll<HTMLAnchorElement>('a[href="/signin"], a[data-auth-link="signin"]')
    .forEach((anchor) => {
      if (!anchor.dataset.authLink) {
        anchor.dataset.authLink = "signin";
      }
      if (session?.user) {
        anchor.setAttribute("href", dashboardPath);
        setButtonLabel(anchor, "Dashboard");
      } else {
        anchor.setAttribute("href", "/signin");
        setButtonLabel(anchor, "Sign In");
      }
    });
}

function useAuthNavSync() {
  const { pathname } = useLocation();
  const { transitionTo } = usePageTransition();

  useEffect(() => {
    syncAuthLinks();

    const handleAuthChange = () => syncAuthLinks();
    const handleSignOutClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>(
        'a[href="#signout"]'
      );
      if (!anchor) return;
      event.preventDefault();
      clearAuthSession();
      transitionTo("/signin");
    };

    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    window.addEventListener("storage", handleAuthChange);
    document.addEventListener("click", handleSignOutClick);

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
      document.removeEventListener("click", handleSignOutClick);
    };
  }, [pathname, transitionTo]);
}

function useTestimonialsSlider() {
  const { pathname } = useLocation();

  useEffect(() => {
    const track = document.querySelector<HTMLElement>(".testimonials_home_list");
    const viewport = document.querySelector<HTMLElement>(".testimonials_home_collection");
    const prevBtn = document.querySelector<HTMLButtonElement>("[data-testimonial-prev]");
    const nextBtn = document.querySelector<HTMLButtonElement>("[data-testimonial-next]");
    const progress = document.querySelector<HTMLElement>("[data-testimonial-progress]");
    if (!track || !viewport) return;

    track.querySelectorAll('[data-testimonial-clone="true"]').forEach((el) => el.remove());

    const originals = Array.from(
      track.querySelectorAll<HTMLElement>(":scope > .testimonials_home_item")
    );
    if (!originals.length) return;

    const clones: HTMLElement[] = [];
    const appendCloneSet = () => {
      const setFirstClones: HTMLElement[] = [];
      originals.forEach((item) => {
        const clone = item.cloneNode(true) as HTMLElement;
        clone.dataset.testimonialClone = "true";
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
        clones.push(clone);
        setFirstClones.push(clone);
      });
      return setFirstClones[0];
    };

    const firstClone = appendCloneSet();

    let loopWidth = 0;
    let step = 380;
    let offset = 0;
    let pendingDelta = 0;
    let isHovered = false;
    let isFocused = false;
    let manualPauseUntil = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SPEED_PX_PER_SEC = 55;

    const measure = () => {
      const prevRatio = loopWidth > 0 ? offset / loopWidth : 0;
      const firstOriginal = originals[0];
      const measuredLoop = firstClone
        ? firstClone.offsetLeft - firstOriginal.offsetLeft
        : 0;
      const gap =
        parseFloat(
          window.getComputedStyle(track).columnGap ||
            window.getComputedStyle(track).gap ||
            "20"
        ) || 20;

      loopWidth =
        measuredLoop > 0
          ? measuredLoop
          : originals.reduce((sum, el) => sum + el.offsetWidth + gap, 0);
      step = loopWidth / originals.length;

      // Ensure enough cloned sets to keep the viewport filled on ultrawide screens.
      let safety = 0;
      while (loopWidth > 0 && track.scrollWidth < viewport.clientWidth + loopWidth && safety < 3) {
        appendCloneSet();
        safety += 1;
      }

      if (loopWidth > 0) {
        offset = ((prevRatio * loopWidth) % loopWidth + loopWidth) % loopWidth;
      }
    };

    track.style.transition = "none";
    if (prevBtn) prevBtn.disabled = false;
    if (nextBtn) nextBtn.disabled = false;
    measure();

    const applyTransform = () => {
      if (loopWidth <= 0) return;
      offset = ((offset % loopWidth) + loopWidth) % loopWidth;
      track.style.transform = `translate3d(-${offset.toFixed(2)}px, 0, 0)`;
      if (progress) {
        const ratio = offset / loopWidth;
        progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (loopWidth > 0) {
        if (Math.abs(pendingDelta) > 0.25) {
          const slice = pendingDelta * (1 - Math.exp(-10 * dt));
          offset += slice;
          pendingDelta -= slice;
        } else {
          if (pendingDelta !== 0) {
            offset += pendingDelta;
            pendingDelta = 0;
          }
          if (!prefersReducedMotion && !isHovered && !isFocused && now >= manualPauseUntil) {
            offset += SPEED_PX_PER_SEC * dt;
          }
        }
        applyTransform();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onPrev = () => {
      pendingDelta -= step;
      manualPauseUntil = performance.now() + 1200;
    };

    const onNext = () => {
      pendingDelta += step;
      manualPauseUntil = performance.now() + 1200;
    };

    const onMouseEnter = () => {
      isHovered = true;
    };
    const onMouseLeave = () => {
      isHovered = false;
    };
    const onTouchStart = () => {
      isHovered = true;
    };
    const onTouchEnd = () => {
      isHovered = false;
    };
    const onFocusIn = () => {
      isFocused = true;
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!viewport.contains(event.relatedTarget as Node | null)) {
        isFocused = false;
      }
    };

    prevBtn?.addEventListener("click", onPrev);
    nextBtn?.addEventListener("click", onNext);
    viewport.addEventListener("mouseenter", onMouseEnter);
    viewport.addEventListener("mouseleave", onMouseLeave);
    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchend", onTouchEnd, { passive: true });
    viewport.addEventListener("touchcancel", onTouchEnd, { passive: true });
    viewport.addEventListener("focusin", onFocusIn);
    viewport.addEventListener("focusout", onFocusOut);

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(viewport);
    window.addEventListener("resize", measure, { passive: true });

    applyTransform();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      prevBtn?.removeEventListener("click", onPrev);
      nextBtn?.removeEventListener("click", onNext);
      viewport.removeEventListener("mouseenter", onMouseEnter);
      viewport.removeEventListener("mouseleave", onMouseLeave);
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchend", onTouchEnd);
      viewport.removeEventListener("touchcancel", onTouchEnd);
      viewport.removeEventListener("focusin", onFocusIn);
      viewport.removeEventListener("focusout", onFocusOut);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measure);
      clones.forEach((clone) => clone.remove());
      track.style.transform = "";
      track.style.transition = "";
      if (progress) progress.style.transform = "";
    };
  }, [pathname]);
}

function useBackToTop() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const button = target.closest("#to-top, .g_footer_to-top");
      if (!button) return;

      event.preventDefault();
      scrollToTop("smooth");
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}

const PROMO_AUDIO_SRC = "/audio/InVictoria_Promo_audio.mp3.mp3";
const PROMO_AUDIO_START_SEC = 10;

let isNavbarWaveActive = false;
let promoAudio: HTMLAudioElement | null = null;
let hasSeekedInitialStart = false;

function seekToPromoStart(audio: HTMLAudioElement) {
  const target =
    Number.isFinite(audio.duration) && audio.duration <= PROMO_AUDIO_START_SEC
      ? 0
      : PROMO_AUDIO_START_SEC;
  audio.currentTime = target;
}

function getPromoAudio(): HTMLAudioElement {
  if (!promoAudio) {
    const audio = new Audio(PROMO_AUDIO_SRC);
    audio.preload = "auto";
    audio.addEventListener(
      "loadedmetadata",
      () => {
        if (!hasSeekedInitialStart) {
          seekToPromoStart(audio);
          hasSeekedInitialStart = true;
        }
      },
      { once: true }
    );
    promoAudio = audio;
  }
  return promoAudio;
}

function buildWavePath(phase: number, amplitude: number): string {
  if (amplitude < 0.02) {
    return "M 1 8 L 27 8";
  }

  const startX = 1;
  const endX = 27;
  const span = endX - startX;
  const parts: string[] = [];

  for (let x = startX; x <= endX; x += 1) {
    const t = (x - startX) / span;
    const envelope = Math.sin(t * Math.PI);
    const y = 8 + Math.sin(t * Math.PI * 3 - phase) * amplitude * envelope;
    parts.push(`${x === startX ? "M" : "L"} ${x} ${y.toFixed(2)}`);
  }

  return parts.join(" ");
}

function useNavbarWaveButton() {
  const { pathname } = useLocation();

  useEffect(() => {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-wave-btn]"));
    if (!buttons.length) {
      if (promoAudio && !promoAudio.paused) {
        promoAudio.pause();
      }
      isNavbarWaveActive = false;
      return;
    }

    const audio = getPromoAudio();
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let amplitude = isNavbarWaveActive ? 4.5 : 0;
    let phase = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const syncButtons = () => {
      buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(isNavbarWaveActive));
        button.setAttribute(
          "aria-label",
          isNavbarWaveActive ? "Pause promo audio" : "Play promo audio"
        );
        button.classList.toggle("is-waving", isNavbarWaveActive);
      });
    };

    const renderPaths = (d: string) => {
      buttons.forEach((button) => {
        const path = button.querySelector<SVGPathElement>("[data-wave-path]");
        if (path) path.setAttribute("d", d);
      });
    };

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const targetAmplitude = isNavbarWaveActive ? 4.5 : 0;
      amplitude += (targetAmplitude - amplitude) * Math.min(1, dt * 10);
      phase += dt * 8;

      if (!isNavbarWaveActive && amplitude < 0.02) {
        amplitude = 0;
        renderPaths("M 1 8 L 27 8");
        rafId = null;
        return;
      }

      renderPaths(buildWavePath(phase, amplitude));
      rafId = window.requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (prefersReducedMotion) {
        renderPaths(isNavbarWaveActive ? buildWavePath(0, 3.8) : "M 1 8 L 27 8");
        return;
      }
      if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(step);
      }
    };

    const onClick = () => {
      const nextActive = !isNavbarWaveActive;
      isNavbarWaveActive = nextActive;
      syncButtons();
      startLoop();

      if (nextActive) {
        if (!hasSeekedInitialStart && audio.readyState >= 1) {
          seekToPromoStart(audio);
          hasSeekedInitialStart = true;
        }
        void audio
          .play()
          .then(() => {
            if (!hasSeekedInitialStart && audio.readyState >= 1) {
              seekToPromoStart(audio);
              hasSeekedInitialStart = true;
            }
          })
          .catch(() => {
            isNavbarWaveActive = false;
            syncButtons();
            startLoop();
          });
      } else {
        audio.pause();
      }
    };

    const onAudioEnded = () => {
      if (!isNavbarWaveActive) return;
      seekToPromoStart(audio);
      void audio.play().catch(() => {
        isNavbarWaveActive = false;
        syncButtons();
        startLoop();
      });
    };

    syncButtons();
    if (isNavbarWaveActive) {
      startLoop();
    } else {
      renderPaths("M 1 8 L 27 8");
    }

    audio.addEventListener("ended", onAudioEnded);
    buttons.forEach((button) => button.addEventListener("click", onClick));

    return () => {
      audio.removeEventListener("ended", onAudioEnded);
      buttons.forEach((button) => button.removeEventListener("click", onClick));
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [pathname]);
}

function useTimelineDaySwitch() {
  const { pathname } = useLocation();

  useEffect(() => {
    const switcher = document.querySelector<HTMLElement>("[data-timeline-switcher]");
    const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-timeline-tab]"));
    const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-timeline-panel]"));
    const dateLabel = document.querySelector<HTMLElement>("[data-timeline-date-label]");
    if (!switcher || !tabs.length || !panels.length) return;

    const DAY_DATES: Record<string, string> = {
      day1: "4TH DECEMBER 2026 (FRIDAY)",
      day2: "5TH DECEMBER 2026 (SATURDAY)",
    };

    const setActiveDay = (day: string) => {
      switcher.dataset.activeDay = day;
      tabs.forEach((tab) => {
        const isCurrent = tab.dataset.timelineTab === day;
        tab.classList.toggle("is-active", isCurrent);
        tab.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });
      panels.forEach((panel) => {
        panel.classList.toggle("is-active", panel.dataset.timelinePanel === day);
      });
      if (dateLabel && DAY_DATES[day]) {
        dateLabel.textContent = DAY_DATES[day];
      }
    };

    const handlers = tabs.map((tab) => {
      const handler = () => {
        const day = tab.dataset.timelineTab;
        if (day) setActiveDay(day);
      };
      tab.addEventListener("click", handler);
      return { tab, handler };
    });

    setActiveDay(switcher.dataset.activeDay || "day1");

    return () => {
      handlers.forEach(({ tab, handler }) => tab.removeEventListener("click", handler));
    };
  }, [pathname]);
}

function useDotIcons() {
  const { pathname } = useLocation();

  useEffect(() => {
    const icons = Array.from(document.querySelectorAll<HTMLElement>("[data-icon-generate]")).filter(
      (element) => !element.closest(".cursor_wrap")
    );
    if (!icons.length) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const animators: DotIconAnimator[] = [];
    const entryTimers: number[] = [];
    const hoverCleanups: Array<() => void> = [];
    const pendingIcons = new Set<HTMLElement>();
    const scrollTargets = new Map<HTMLElement, { animator: DotIconAnimator; key: string }>();

    let observer: IntersectionObserver | null = null;
    if (!prefersReducedMotion && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const target = entry.target as HTMLElement;
            const item = scrollTargets.get(target);
            if (!item) return;
            pendingIcons.delete(target);
            item.animator.play(item.key, { guardWhilePlaying: true });
            observer?.unobserve(target);
            scrollTargets.delete(target);
          });
        },
        { threshold: 0.15 }
      );
    }

    icons.forEach((iconEl) => {
      const key = iconEl.dataset.iconGenerate ?? "";
      if (!DOT_PATTERNS[key]) return;

      const animator = new DotIconAnimator(iconEl, {
        baseColor: DOT_CONFIG.colors.inlineBase,
      });
      animators.push(animator);

      const isEntry = iconEl.matches('[data-enter="icon"]');
      const isScroll = iconEl.hasAttribute("data-scroll-icon");

      if (prefersReducedMotion) {
        animator.setDirect(key);
      } else if (isEntry) {
        const delaySec = Number(iconEl.getAttribute("data-enter-delay") || 0);
        const delayMs = Number.isFinite(delaySec) ? Math.max(0, delaySec * 1000) : 0;
        pendingIcons.add(iconEl);
        animator.clearToBase();
        const timer = window.setTimeout(() => {
          pendingIcons.delete(iconEl);
          animator.play(key, { guardWhilePlaying: true });
        }, delayMs);
        entryTimers.push(timer);
      } else if (isScroll && observer) {
        pendingIcons.add(iconEl);
        animator.clearToBase();
        scrollTargets.set(iconEl, { animator, key });
        observer.observe(iconEl);
      } else {
        animator.setDirect(key);
      }

      if (canHover) {
        const onMouseEnter = () => {
          if (pendingIcons.has(iconEl)) return;
          animator.play(key, { guardWhilePlaying: true });
        };
        iconEl.addEventListener("mouseenter", onMouseEnter);
        hoverCleanups.push(() => iconEl.removeEventListener("mouseenter", onMouseEnter));
      }
    });

    return () => {
      observer?.disconnect();
      entryTimers.forEach((timer) => window.clearTimeout(timer));
      hoverCleanups.forEach((cleanup) => cleanup());
      animators.forEach((animator) => animator.stop());
    };
  }, [pathname]);
}

export function useSiteInteractions() {
  useLiveClock();
  useActiveNav();
  useMenu();
  useAuthNavSync();
  useNavAnimations();
  useHeroCycle();
  useHomeProjectSync();
  useTestimonialsSlider();
  useCursorBubble();
  useDotIcons();
  useAboutCursorTrail();
  useBunnyLightbox();
  useSocialModal();
  useFilters();
  useBackToTop();
  useNavbarWaveButton();
  useTimelineDaySwitch();
  useInternalLinks();
}
