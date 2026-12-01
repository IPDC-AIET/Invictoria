import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Mirrors the original Webflow cursor dot configuration.
const DOT_PATTERNS: Record<string, string> = {
  arrow: "0000000,0000100,0000110,1111111,0000110,0000100,0000000",
  heart: "0110110,1111111,1111111,1111111,0111110,0011100,0001000",
  play: "0000000,0011000,0011100,0011110,0011100,0011000,0000000",
  saved: "0111110,0111110,0111110,0111110,0111110,0110110,0100010",
  person: "0011100,0011100,0011100,0111110,1011101,0010100,0010100",
  grow: "0000001,0000011,0000111,0001111,0011111,0111111,1111111",
  diamond: "0001000,0011100,0111110,1111111,0111110,0011100,0001000",
  sparkle: "1001001,0101010,0011100,1110111,0011100,0101010,1001001",
  send: "0000010,0000110,0001110,0011110,0111110,1100110,0000010",
  wave: "1000001,1100101,1100111,1101111,1111111,1111111,1111111",
  cross: "0011100,0100010,1010101,1001001,1010101,0100010,0011100",
  circle: "0111110,1000001,1011101,1010101,1011101,1000001,0111110",
  search: "0111000,1000100,1000100,1000100,0111100,0000010,0000001",
};

// Exact configuration from odyn-bundle.js DOT_ICON_CONFIG
const DOT_CONFIG = {
  noiseDuration: 0.7, // seconds
  noiseTick: 0.065, // interval in seconds
  noiseDensity: 0.55,
  colors: {
    base: "#EAE9E5",
    lock: "#161716",
    accent: "#FF4500",
  },
  accentRamp: ["#FFE3D6", "#FFC3A8", "#FF9466", "#FF6A33", "#FF4500", "#D63A00"],
};

class DotIconAnimator {
  private noiseTimer: number | null = null;
  private settleTimers: number[] = [];
  public isAnimating = false;
  private dots: HTMLElement[] = [];

  constructor(private icon: HTMLElement) {
    this.dots = Array.from(this.icon.querySelectorAll<HTMLElement>(".g_brand_dot"));
  }

  public stop() {
    if (this.noiseTimer !== null) {
      clearInterval(this.noiseTimer);
      this.noiseTimer = null;
    }
    this.settleTimers.forEach((t) => clearTimeout(t));
    this.settleTimers = [];
    this.isAnimating = false;
  }

  public play(key: string) {
    const pattern = DOT_PATTERNS[key];
    if (!pattern) return;
    const bits = pattern.replace(/,/g, "");
    if (bits.length !== this.dots.length) return;

    this.stop();
    this.isAnimating = true;
    this.icon.dataset.iconGenerate = key;

    const C = DOT_CONFIG;
    const totalFrames = Math.round(C.noiseDuration / C.noiseTick);
    let frame = 0;

    // Phase 1: Noise / flickering ramp (shifting multi-colored dots as seen in the video)
    this.noiseTimer = window.setInterval(() => {
      frame++;
      const ramp = 0.5 + (frame / totalFrames) * 0.5;

      this.dots.forEach((dot) => {
        dot.style.transition = `background-color ${C.noiseTick * 0.9}s ease`;
        if (Math.random() < C.noiseDensity * ramp) {
          const randomColor = C.accentRamp[Math.floor(Math.random() * C.accentRamp.length)];
          dot.style.backgroundColor = randomColor;
        } else {
          dot.style.backgroundColor = C.colors.base;
        }
      });

      if (frame >= totalFrames) {
        if (this.noiseTimer !== null) {
          clearInterval(this.noiseTimer);
          this.noiseTimer = null;
        }
        this.resolve(bits);
      }
    }, C.noiseTick * 1000);
  }

  // Phase 2: Resolving into the final arrow pattern with lock & settle
  private resolve(bits: string) {
    const C = DOT_CONFIG;
    this.dots.forEach((dot, index) => {
      const active = bits[index] === "1";
      const randomDelay = Math.random() * 250; // stagger up to 250ms

      if (active) {
        // Step 1: flash lock color (dark)
        const t1 = window.setTimeout(() => {
          dot.style.transition = "background-color 0.08s ease";
          dot.style.backgroundColor = C.colors.lock;

          // Step 2: settle into final accent (#FF4500)
          const t2 = window.setTimeout(() => {
            dot.style.transition = "background-color 0.15s ease-out";
            dot.style.backgroundColor = C.colors.accent;
          }, 80 + Math.random() * 80);
          this.settleTimers.push(t2);
        }, randomDelay);
        this.settleTimers.push(t1);
      } else {
        // Fade inactive dots back to base grey
        const t = window.setTimeout(() => {
          dot.style.transition = "background-color 0.15s ease-out";
          dot.style.backgroundColor = C.colors.base;
        }, Math.random() * 150);
        this.settleTimers.push(t);
      }
    });

    const completionTimer = window.setTimeout(() => {
      this.isAnimating = false;
    }, 450);
    this.settleTimers.push(completionTimer);
  }

  public setDirect(key: string) {
    const pattern = DOT_PATTERNS[key];
    if (!pattern) return;
    const bits = pattern.replace(/,/g, "");
    this.dots.forEach((dot, index) => {
      dot.style.transition = "none";
      dot.style.backgroundColor = bits[index] === "1" ? DOT_CONFIG.colors.accent : DOT_CONFIG.colors.base;
    });
    this.icon.dataset.iconGenerate = key;
  }
}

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
          const text = hoverItem.dataset.cursorText || "View project";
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
