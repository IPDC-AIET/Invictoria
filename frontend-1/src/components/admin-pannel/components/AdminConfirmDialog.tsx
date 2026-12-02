import { useState } from "react";
import { AlertCircle, AlertTriangle, Loader2, Trash2 } from "lucide-react";

export default function AdminConfirmDialog({
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          {tone === "danger" ? (
            <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-[#ba1a1a]" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4500]" />
          )}
          <div className="min-w-0">
            <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
              {title}
            </h3>
            <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79]">
              {description}
            </p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-3 py-2 text-xs font-medium text-[#410002]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ba1a1a]" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold text-white transition-colors disabled:opacity-40 ${
              tone === "danger"
                ? "bg-[#ba1a1a] hover:opacity-90"
                : "bg-[#161716] hover:bg-[#ff4500]"
            }`}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
