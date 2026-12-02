import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2, Save, Trophy } from "lucide-react";
import { StatusPill } from "@/components/dashboard/ui";
import {
  createVolunteerScore,
  updateVolunteerScore,
  type VolunteerRound,
  type VolunteerRoundCriterion,
  type VolunteerScore,
  type VolunteerTeam,
} from "../services/volunteerApi";

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

interface DraftValue {
  points: string;
  feedback: string;
}

export default function ScoreManagementPanel({
  teams,
  rounds,
  scores,
  fixedTeamId,
  onSaved,
}: {
  teams: VolunteerTeam[];
  rounds: VolunteerRound[];
  scores: VolunteerScore[];
  fixedTeamId?: string;
  onSaved: () => void;
}) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    fixedTeamId ?? teams[0]?.id ?? "",
  );
  const effectiveTeamId = fixedTeamId ?? selectedTeamId;
  const activeTeam = useMemo(
    () => teams.find((t) => t.id === effectiveTeamId) ?? teams[0] ?? null,
    [teams, effectiveTeamId],
  );

  const eventRounds = useMemo(
    () =>
      activeTeam
        ? rounds.filter((r) => r.event_id === activeTeam.event_id)
        : rounds,
    [rounds, activeTeam],
  );

  const [selectedRoundId, setSelectedRoundId] = useState<string>(
    eventRounds[0]?.id ?? "",
  );
  const activeRound = useMemo(
    () =>
      eventRounds.find((r) => r.id === selectedRoundId) ?? eventRounds[0] ?? null,
    [eventRounds, selectedRoundId],
  );

  const [drafts, setDrafts] = useState<Record<string, DraftValue>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const scoreLookup = useMemo(() => {
    const map = new Map<string, VolunteerScore>();
    for (const s of scores) {
      map.set(`${s.team_id}:${s.round_id}:${s.criterion_id}`, s);
    }
    return map;
  }, [scores]);

  if (!activeTeam) {
    return (
      <div className="py-10 text-center">
        <Trophy className="mx-auto h-6 w-6 text-[#ff4500]" />
        <p className="mt-2 mb-0 text-sm font-semibold text-[#161716]">
          No assigned teams available for scoring
        </p>
        <p className="mt-1 mb-0 text-xs text-[#817f79]">
          Once an administrator assigns teams to you, their scoring criteria will appear here.
        </p>
      </div>
    );
  }

  const teamEligible =
    activeTeam.approval_status === "APPROVED" &&
    activeTeam.payment_status === "VERIFIED";

  const getDraft = (
    criterion: VolunteerRoundCriterion,
    existing?: VolunteerScore,
  ): DraftValue => {
    const key = `${activeTeam.id}:${activeRound?.id}:${criterion.id}`;
    return (
      drafts[key] ?? {
        points: existing ? String(existing.points) : "",
        feedback: existing ? existing.feedback : "",
      }
    );
  };

  const setDraftField = (
    key: string,
    field: keyof DraftValue,
    value: string,
    fallback: DraftValue,
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? fallback), [field]: value },
    }));
    setRowError((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSaveCriterion = async (
    criterion: VolunteerRoundCriterion,
    existing?: VolunteerScore,
  ) => {
    if (!activeRound) return;
    const key = `${activeTeam.id}:${activeRound.id}:${criterion.id}`;
    const draft = getDraft(criterion, existing);
    const numericPoints = Number(draft.points);

    if (draft.points.trim() === "" || Number.isNaN(numericPoints)) {
      setRowError((prev) => ({ ...prev, [key]: "Enter a valid numeric score." }));
      return;
    }
    if (numericPoints < 0) {
      setRowError((prev) => ({ ...prev, [key]: "Score cannot be negative." }));
      return;
    }
    if (numericPoints > criterion.max_score) {
      setRowError((prev) => ({
        ...prev,
        [key]: `Score cannot exceed criterion maximum (${criterion.max_score}).`,
      }));
      return;
    }

    setSavingKey(key);
    setNotice(null);
    setRowError((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });

    try {
      if (existing) {
        await updateVolunteerScore(existing.id, {
          points: numericPoints,
          feedback: draft.feedback.trim(),
        });
        setNotice(
          `Updated ${criterion.label} score for ${activeTeam.name} (${numericPoints} pts).`,
        );
      } else {
        await createVolunteerScore({
          team_id: activeTeam.id,
          round_id: activeRound.id,
          criterion_id: criterion.id,
          points: numericPoints,
          feedback: draft.feedback.trim(),
        });
        setNotice(
          `Recorded ${criterion.label} score for ${activeTeam.name} (${numericPoints} pts).`,
        );
      }
      onSaved();
    } catch (err) {
      setRowError((prev) => ({
        ...prev,
        [key]: err instanceof Error ? err.message : "Could not save score.",
      }));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Team & Round selectors */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
        {!fixedTeamId ? (
          <label className="min-w-[210px] flex-1">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
              Assigned Team
            </span>
            <select
              value={activeTeam.id}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fefcf6] px-3 text-sm font-semibold text-[#161716] outline-none focus:border-[#ff4500]"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (#{t.identifier})
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="min-w-[210px] flex-1">
          <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Published Round
          </span>
          {eventRounds.length === 0 ? (
            <div className="flex h-10 items-center rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs text-[#817f79]">
              No published rounds for this event yet
            </div>
          ) : (
            <select
              value={activeRound?.id ?? ""}
              onChange={(e) => setSelectedRoundId(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fefcf6] px-3 text-sm font-semibold text-[#161716] outline-none focus:border-[#ff4500]"
            >
              {eventRounds.map((r) => (
                <option key={r.id} value={r.id}>
                  Round {r.sequence} · {r.name}
                </option>
              ))}
            </select>
          )}
        </label>

        {activeRound ? (
          <div className="flex items-center gap-2 pb-1">
            <StatusPill
              label={activeRound.can_score_now ? "Scoring Open" : "Scoring Closed"}
              tone={activeRound.can_score_now ? "success" : "neutral"}
            />
          </div>
        ) : null}
      </div>

      {/* Team eligibility & round window banners */}
      {!teamEligible ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Team <strong>{activeTeam.name}</strong> has status{" "}
            <strong>{activeTeam.approval_status}</strong> and payment{" "}
            <strong>{activeTeam.payment_status}</strong>. Existing scoring rules require an{" "}
            <strong>APPROVED</strong> team with <strong>VERIFIED</strong> payment before scores can be saved.
          </span>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#161716]/10 bg-[#fafafa] px-4 py-3 text-xs font-semibold text-[#161716]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ff4500]" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Criteria table / cards */}
      {!activeRound ? null : activeRound.criteria.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#817f79]">
          No active scoring criteria configured for {activeRound.name}.
        </div>
      ) : (
        <div className="space-y-3">
          {activeRound.criteria.map((criterion) => {
            const key = `${activeTeam.id}:${activeRound.id}:${criterion.id}`;
            const existing = scoreLookup.get(key);
            const draft = getDraft(criterion, existing);
            const isSaving = savingKey === key;
            const err = rowError[key];

            return (
              <div
                key={criterion.id}
                className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="m-0 text-sm font-bold text-[#161716]">
                        {criterion.label}
                      </h4>
                      <span className="rounded-full border border-[#161716]/15 px-2 py-0.5 font-mono text-[10px] text-[#817f79]">
                        Max {criterion.max_score} · Weight {criterion.weight}
                      </span>
                    </div>
                    {existing ? (
                      <p className="mt-1 mb-0 font-mono text-[11px] text-[#817f79]">
                        Current: <strong className="text-[#161716]">{existing.points}</strong>{" "}
                        · Updated {formatTimestamp(existing.updated_at)} by{" "}
                        <strong className="text-[#161716]">
                          {existing.updated_by_name}
                        </strong>{" "}
                        ({existing.updated_by_role})
                      </p>
                    ) : (
                      <p className="mt-1 mb-0 font-mono text-[11px] text-[#817f79]">
                        No score recorded yet
                      </p>
                    )}
                  </div>

                  <StatusPill
                    label={existing ? "Recorded" : "Pending"}
                    tone={existing ? "success" : "warning"}
                  />
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr_auto]">
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#817f79]">
                      Points (0–{criterion.max_score})
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={criterion.max_score}
                      value={draft.points}
                      onChange={(e) =>
                        setDraftField(key, "points", e.target.value, draft)
                      }
                      placeholder="0.00"
                      className="h-10 w-full rounded border border-[#161716]/15 bg-[#fefcf6] px-3 font-mono text-sm font-semibold text-[#161716] outline-none focus:border-[#ff4500]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#817f79]">
                      Feedback / Remarks (optional)
                    </span>
                    <input
                      type="text"
                      value={draft.feedback}
                      onChange={(e) =>
                        setDraftField(key, "feedback", e.target.value, draft)
                      }
                      placeholder="Judge notes or argument feedback…"
                      className="h-10 w-full rounded border border-[#161716]/15 bg-[#fefcf6] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={isSaving || !activeRound.can_score_now || !teamEligible}
                      onClick={() => handleSaveCriterion(criterion, existing)}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded bg-[#161716] px-4 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      {existing ? "Update Score" : "Save Score"}
                    </button>
                  </div>
                </div>

                {err ? (
                  <div
                    role="alert"
                    className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#ba1a1a]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{err}</span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
