import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { isValidEmail, isValidPhone, sanitizePhoneInput } from "@/utils/validation";
import type {
  ParticipantFormPayload,
  VolunteerParticipant,
  VolunteerTeam,
} from "../services/volunteerApi";

export default function ParticipantFormModal({
  mode,
  participant,
  teams,
  fixedTeamId,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  participant?: VolunteerParticipant | null;
  teams: VolunteerTeam[];
  fixedTeamId?: string;
  onClose: () => void;
  onSubmit: (
    teamId: string,
    payload: ParticipantFormPayload,
    userId?: string,
  ) => Promise<void>;
}) {
  const openTeams = teams.filter((t) => t.team_size < 2);
  const [teamId, setTeamId] = useState(
    fixedTeamId ?? participant?.team_id ?? openTeams[0]?.id ?? "",
  );
  const [fullName, setFullName] = useState(participant?.full_name ?? "");
  const [email, setEmail] = useState(participant?.email ?? "");
  const [usn, setUsn] = useState(participant?.usn ?? "");
  const [department, setDepartment] = useState(participant?.department ?? "");
  const [contactNumber, setContactNumber] = useState(
    participant?.contact_number ?? "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "create" && !teamId) {
      setError("Please select an assigned team with an open slot.");
      return;
    }
    if (!fullName.trim() || !email.trim() || !usn.trim() || !department.trim()) {
      setError("All participant fields are required.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!isValidPhone(contactNumber)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        teamId,
        {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          usn: usn.trim().toUpperCase(),
          department: department.trim(),
          contact_number: contactNumber.trim(),
        },
        participant?.id,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save participant details.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Add participant" : "Edit participant"}
        className="w-full max-w-lg rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <div>
            <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ff4500]">
              {mode === "create" ? "New team member" : "Update participant"}
            </p>
            <h3 className="mt-1 mb-0 text-lg font-bold tracking-tight text-[#161716]">
              {mode === "create"
                ? "Add Participant to Assigned Team"
                : `Edit ${participant?.full_name ?? "Participant"}`}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === "create" && !fixedTeamId ? (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Assigned Team (1/2 slot open)
              </span>
              {openTeams.length === 0 ? (
                <p className="m-0 rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-xs text-[#817f79]">
                  All assigned teams already have 2 participants.
                </p>
              ) : (
                <select
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                >
                  {openTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.team_size}/2) · {t.event_title ?? "Event"}
                    </option>
                  ))}
                </select>
              )}
            </label>
          ) : null}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Full Name *
            </span>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                USN *
              </span>
              <input
                required
                value={usn}
                onChange={(e) => setUsn(e.target.value.toUpperCase())}
                placeholder="4AL23CS001"
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Department *
              </span>
              <input
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="CSE"
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Email *
              </span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Contact Number *
              </span>
              <input
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(sanitizePhoneInput(e.target.value))}
                placeholder="9876543210"
                maxLength={10}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-3 py-2 text-xs font-medium text-[#410002]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ba1a1a]" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (mode === "create" && !fixedTeamId && openTeams.length === 0)}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:opacity-40"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Add Participant" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
