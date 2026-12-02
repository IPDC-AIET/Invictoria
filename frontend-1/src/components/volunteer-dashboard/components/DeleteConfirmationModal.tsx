import { useState } from "react";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import type { VolunteerParticipant } from "../services/volunteerApi";

export default function DeleteConfirmationModal({
  participant,
  onClose,
  onConfirm,
}: {
  participant: VolunteerParticipant;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete participant record.",
      );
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
        aria-label="Confirm participant removal"
        className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-[#ba1a1a]" />
          <div>
            <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
              Remove participant from team?
            </h3>
            <p className="mt-2 mb-0 text-sm text-[#817f79]">
              Remove <strong className="text-[#161716]">{participant.full_name}</strong> (
              {participant.usn}) from team{" "}
              <strong className="text-[#161716]">{participant.team_name}</strong>?
            </p>
            {participant.role_in_team === "LEADER" ? (
              <p className="mt-2 mb-0 text-xs font-medium text-[#ba1a1a]">
                Note: This participant is the team leader. Teams require a leader, so removal will be blocked unless handled by an administrator.
              </p>
            ) : null}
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
            className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="inline-flex h-10 items-center gap-2 rounded bg-[#ba1a1a] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Confirm Remove
          </button>
        </div>
      </div>
    </div>
  );
}
