import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Mirrors dotIcons in frontend-2/public/odyn-bundle.js.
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

const DOT_BASE_COLOR = "#EAE9E5";
const DOT_ACCENT_COLOR = "#FF4500";

function paintDotIcon(icon: HTMLElement, key: string) {
  const pattern = DOT_PATTERNS[key];
  if (!pattern) return;

  const bits = pattern.replace(/,/g, "");
  const dots = Array.from(icon.querySelectorAll<HTMLElement>(".g_brand_dot"));
  if (bits.length !== dots.length) return;

  dots.forEach((dot, index) => {
    dot.style.setProperty("--vp-dot-color", bits[index] === "1" ? DOT_ACCENT_COLOR : DOT_BASE_COLOR);
    dot.style.setProperty("--vp-dot-index", String(index));
    dot.style.backgroundColor = "var(--vp-dot-color)";
  });
  icon.dataset.iconGenerate = key;

  // Restart the short generate flicker whenever the pattern changes.
  icon.classList.remove("is-generating");
  void icon.offsetWidth;
  icon.classList.add("is-generating");
}

function updateCursorPosition(cursor: HTMLElement, x: number, y: number) {
  cursor.style.transform = `translate3d(${x}px, ${y}px, 0) scale(var(--vp-press-scale, 1))`;
}

export function useCursorBubble() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const cursor = document.querySelector<HTMLElement>(".cursor_wrap");
    if (!cursor) return;

    const textTarget = cursor.querySelector<HTMLElement>("[data-cursor-text-target]");
    const iconTarget = cursor.querySelector<HTMLElement>("[data-icon-generate]");

    let x = -200;
    let y = -200;
    let raf = 0;
    let currentIconKey = iconTarget?.dataset.iconGenerate ?? "";

    updateCursorPosition(cursor, x, y);

    const update = () => {
      // elementFromPoint re-checks the actual element under the pointer, so this
      // keeps working during scroll and with overlapping layers.
      const hoverItem = document
        .elementFromPoint(x, y)
        ?.closest<HTMLElement>("[data-cursor-hover]");

      const isEdge = cursor.getBoundingClientRect().right >= window.innerWidth;
      cursor.dataset.cursor = hoverItem ? (isEdge ? "active-edge" : "active") : "";

      if (!hoverItem) return;

      const text = hoverItem.dataset.cursorText;
      if (text && textTarget) textTarget.textContent = text;

      const iconKey = hoverItem.dataset.cursorIcon;
      if (iconKey && iconKey !== currentIconKey && iconTarget) {
        paintDotIcon(iconTarget, iconKey);
        currentIconKey = iconKey;
      }
    };

    const scheduleUpdate = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    };

    const onMove = (event: MouseEvent) => {
      x = event.clientX;
      y = event.clientY;
      updateCursorPosition(cursor, x, y);
      scheduleUpdate();
    };
    const onDown = () => {
      cursor.dataset.cursorPressed = "";
      cursor.style.setProperty("--vp-press-scale", "0.9");
    };
    const onUp = () => {
      delete cursor.dataset.cursorPressed;
      cursor.style.setProperty("--vp-press-scale", "1");
    };
    const onLeave = () => {
      cursor.dataset.cursor = "";
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      cursor.dataset.cursor = "";
      delete cursor.dataset.cursorPressed;
      cursor.style.removeProperty("transform");
      cursor.style.removeProperty("--vp-press-scale");
      iconTarget?.classList.remove("is-generating");
    };
  }, [pathname]);
}
