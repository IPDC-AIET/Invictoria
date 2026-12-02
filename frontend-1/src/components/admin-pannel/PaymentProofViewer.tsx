import { useCallback, useEffect, useState } from "react";
import { ImageOff, Loader2, Maximize2, Minimize2, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useDocumentScrollLock } from "./components/useDocumentScrollLock";
import { fetchProofObjectUrl, PaymentApiError } from "./paymentApi";

/**
 * Reusable, authenticated payment-proof viewer (Payment Approval).
 *
 * The canonical proof endpoint `GET /api/v1/admin/payments/{id}/proof` is
 * PRIVATE (`IsAdmin` + `Authorization: Bearer`, `application/octet-stream`,
 * `X-Content-Type-Options: nosniff`, 404 if none, `proof_path` not exposed).
 * A bare `<img src>` cannot attach `Authorization`, so we `fetch` with the
 * admin token, read `blob`, and render a local object URL; it is revoked on
 * close. Proof is NEVER exposed publicly. No sample screenshots/fake records.
 *
 * Supports full-size viewing, zoom in/out, fit-to-screen, reset zoom, close
 * (`Esc`, overlay, button), responsive mobile, honest missing/inaccessible
 * proof states. NOT shown permanently when no record is selected.
 */
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 4;
const ZOOM_STEP = 0.25;

type Phase = "idle" | "loading" | "ready" | "error";

export default function PaymentProofViewer({
  paymentId,
  hasProof,
  proofLabel,
}: {
  paymentId: string;
  hasProof: boolean;
  proofLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState(true);
  useDocumentScrollLock(open);

  const release = useCallback(() => {
    setObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setPhase("idle");
    setError(null);
    setZoom(1);
    setFit(true);
    release();
  }, [release]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  // Revoke object URL on unmount.
  useEffect(() => () => release(), [release]);

  const openViewer = useCallback(async () => {
    setOpen(true);
    setPhase("loading");
    setError(null);
    try {
      const url = await fetchProofObjectUrl(paymentId);
      setObjectUrl(url);
      setPhase("ready");
    } catch (err) {
      setPhase("error");
      setError(err instanceof PaymentApiError ? err.message : "Could not load proof.");
    }
  }, [paymentId]);

  const zoomIn = () => {
    setFit(false);
    setZoom((z) => Math.min(ZOOM_MAX, Math.round((z + ZOOM_STEP) * 100) / 100));
  };
  const zoomOut = () => {
    setFit(false);
    setZoom((z) => Math.max(ZOOM_MIN, Math.round((z - ZOOM_STEP) * 100) / 100));
  };
  const resetZoom = () => {
    setZoom(1);
    setFit(false);
  };
  const toggleFit = () => setFit((f) => !f);

  const label = proofLabel ?? "Payment proof";

  return (
    <>
      <button
        type="button"
        onClick={openViewer}
        disabled={!hasProof}
        aria-disabled={!hasProof}
        title={hasProof ? "View private payment proof" : "No proof submitted"}
        className="inv-btn inv-btn--outline inv-btn--md"
      >
        <Maximize2 className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
        View proof
      </button>

      {!hasProof ? (
        <p className="mt-2 m-0 text-xs text-[#817f79]">No payment proof submitted.</p>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4 backdrop-blur-sm"
          onClick={close}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#161716]/10 bg-[#fefcf6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#161716]/10 px-4 py-3">
              <p className="m-0 truncate text-sm font-semibold tracking-tight text-[#161716]">{label}</p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={zoomOut} aria-label="Zoom out" disabled={phase !== "ready"} className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] disabled:opacity-40">
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-12 text-center font-mono text-[11px] text-[#817f79]">{fit ? "Fit" : `${Math.round(zoom * 100)}%`}</span>
                <button type="button" onClick={zoomIn} aria-label="Zoom in" disabled={phase !== "ready"} className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] disabled:opacity-40">
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button type="button" onClick={toggleFit} aria-label={fit ? "Exit fit to screen" : "Fit to screen"} aria-pressed={fit} disabled={phase !== "ready"} className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] disabled:opacity-40">
                  {fit ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button type="button" onClick={resetZoom} aria-label="Reset zoom" disabled={phase !== "ready"} className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] disabled:opacity-40">
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button type="button" onClick={close} aria-label="Close viewer" className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5]">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              data-lenis-prevent=""
              className="flex min-h-[40vh] items-center justify-center overflow-auto overscroll-contain bg-[#fafafa] p-4"
            >
              {phase === "loading" ? (
                <p className="flex items-center gap-2 text-sm text-[#817f79]"><Loader2 className="h-4 w-4 animate-spin" /> Loading proof…</p>
              ) : phase === "error" ? (
                <div className="text-center">
                  <ImageOff className="mx-auto h-6 w-6 text-[#817f79]" />
                  <p className="mt-2 text-sm font-semibold text-[#161716]">Proof unavailable</p>
                  <p className="mt-1 text-xs text-[#817f79]">{error}</p>
                </div>
              ) : objectUrl ? (
                <img
                  src={objectUrl}
                  alt={label}
                  className="mx-auto block h-auto max-w-full rounded-md transition-transform duration-150"
                  style={fit ? { maxHeight: "70vh", objectFit: "contain", width: "auto" } : { transform: `scale(${zoom})`, transformOrigin: "center top", maxWidth: "none" }}
                />
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
