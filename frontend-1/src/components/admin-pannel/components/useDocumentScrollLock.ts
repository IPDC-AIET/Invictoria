import { useEffect } from "react";
import { lockDocumentScroll } from "@/utils/scroll";

/** Locks document + Lenis smooth scroll while an overlay is open. */
export function useDocumentScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    return lockDocumentScroll();
  }, [active]);
}
