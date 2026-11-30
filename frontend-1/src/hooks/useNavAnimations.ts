import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const NAV_BG_THRESHOLD = 200;

type SplitTextRecord = {
  element: HTMLElement;
  originalText: string;
};

function splitTextLinks(scope: Document = document) {
  const records: SplitTextRecord[] = [];

  scope.querySelectorAll<HTMLElement>("[data-button-032]").forEach((element) => {
    const text = element.querySelector<HTMLElement>("[data-button-032-text]");
    if (!text || text.dataset.navSplit === "true") return;

    const originalText = text.textContent ?? "";
    const chars = Array.from(originalText);
    text.textContent = "";

    chars.forEach((char, index) => {
      const span = document.createElement("span");
      span.className = "button-032__split-char";
      span.style.setProperty("--char", String(index));
      span.textContent = char === " " ? "\u00a0" : char;
      text.appendChild(span);
    });

    text.dataset.navSplit = "true";
    records.push({ element: text, originalText });

    const icon = element.querySelector<HTMLElement>("[data-button-032-icon]");
    if (!icon) return;

    const charCount = text.querySelectorAll(".button-032__split-char").length;
    const iconIsBeforeText = !!(icon.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING);
    const index = iconIsBeforeText ? 0 : charCount + 1;
    icon.style.setProperty("--index", String(index));
    element.style.setProperty("--button-032-index-offset", "0");
  });

  return () => {
    records.forEach(({ element, originalText }) => {
      element.textContent = originalText;
      delete element.dataset.navSplit;
    });
  };
}

function setMenuIndices(scope: Document = document) {
  const links = Array.from(scope.querySelectorAll<HTMLElement>(".menu_links_li"));
  links.forEach((link, index) => {
    link.style.setProperty("--menu-index", String(index));
  });

  return () => {
    links.forEach((link) => link.style.removeProperty("--menu-index"));
  };
}

function useNavbarBackground() {
  const { pathname } = useLocation();

  useEffect(() => {
    const update = () => {
      const isVisible = window.scrollY >= NAV_BG_THRESHOLD;
      document.body.dataset.navbarBg = isVisible ? "visible" : "hidden";
    };

    update();
    window.addEventListener("scroll", update, { passive: true });

    return () => {
      window.removeEventListener("scroll", update);
      delete document.body.dataset.navbarBg;
    };
  }, [pathname]);
}

export function useNavAnimations() {
  const { pathname } = useLocation();

  useEffect(() => {
    const restoreSplitText = splitTextLinks();
    const clearMenuIndices = setMenuIndices();

    return () => {
      restoreSplitText();
      clearMenuIndices();
    };
  }, [pathname]);

  useNavbarBackground();
}
