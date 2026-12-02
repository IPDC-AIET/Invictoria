import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { ActivityFeed, Panel, StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import { isValidEmail, isValidPhone, sanitizePhoneInput } from "@/utils/validation";
import { buildAdminHref } from "../adminPannel.constants";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import {
  addAdminParticipant,
  createAdminScore,
  fetchAdminTeamDetail,
  removeAdminParticipant,
  reviewTeamJoinRequest,
  updateAdminScore,
  updateAdminTeam,
  type AdminRoundCriterion,
  type AdminTeamDetailData,
  type AdminUserExtended,
} from "../adminService";
import { fetchAllVolunteers } from "../volunteerAdminApi";

const TEAM_TONE: Record<string, StatusTone> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
};

const PAY_TONE: Record<string, StatusTone> = {
  VERIFIED: "success",
  SUBMITTED: "warning",
  REJECTED: "danger",
  NOT_SUBMITTED: "neutral",
};

export default function AdminTeamDetailPage({
  basePath = "/dashboard/admin",
}: {
  basePath?: string;
}) {
  const { teamId } = useParams<{ teamId: string }>();
  const [detail, setDetail] = useState<AdminTeamDetailData | null>(null);
  const [volunteers, setVolunteers] = useState<AdminUserExtended[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "danger" | "primary";
    run: () => Promise<void>;
  } | null>(null);

  // Score drafts keyed by `${roundId}:${criterionId}`
  const [scoreDrafts, setScoreDrafts] = useState<
    Record<string, { points: string; feedback: string }>
  >({});
  const [savingScoreKey, setSavingScoreKey] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    if (!teamId) return;
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAdminTeamDetail(teamId, controller.signal),
      fetchAllVolunteers(controller.signal),
    ])
      .then(([teamRes, vols]) => {
        if (cancelled) return;
        setDetail(teamRes);
        setVolunteers(vols);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load team details.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [teamId, refreshKey]);

  const handleStatusChange = async (
    nextStatus: "PENDING" | "APPROVED" | "REJECTED",
  ) => {
    if (!detail) return;
    setError(null);
    try {
      await updateAdminTeam(detail.team.id, { approval_status: nextStatus });
      setNotice(`Team status updated to ${nextStatus}.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleVolunteerChange = async (nextVolId: string) => {
    if (!detail) return;
    setError(null);
    try {
      await updateAdminTeam(detail.team.id, {
        assigned_volunteer_id: nextVolId || null,
      });
      setNotice(
        nextVolId ? "Volunteer assignment updated." : "Volunteer unassigned.",
      );
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update assignment.",
      );
    }
  };

  const handleSaveCriterionScore = async (
    roundId: string,
    criterion: AdminRoundCriterion,
  ) => {
    if (!detail) return;
    const existing = detail.scores.find(
      (s) => s.round_id === roundId && s.criterion_id === criterion.id,
    );
    const key = `${roundId}:${criterion.id}`;
    const draft = scoreDrafts[key] ?? {
      points: existing ? String(existing.points) : "",
      feedback: existing ? existing.feedback : "",
    };
    const pts = Number(draft.points);
    if (draft.points.trim() === "" || Number.isNaN(pts) || pts < 0) {
      setError("Enter a valid non-negative numeric score.");
      return;
    }
    if (pts > criterion.max_score) {
      setError(`Score cannot exceed ${criterion.max_score}.`);
      return;
    }

    setSavingScoreKey(key);
    setError(null);
    try {
      if (existing) {
        await updateAdminScore(existing.id, {
          points: pts,
          feedback: draft.feedback,
        });
      } else {
        await createAdminScore({
          team_id: detail.team.id,
          round_id: roundId,
          criterion_id: criterion.id,
          points: pts,
          feedback: draft.feedback,
        });
      }
      setNotice(`Saved score for ${criterion.label}.`);
      setScoreDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save score.");
    } finally {
      setSavingScoreKey(null);
    }
  };

  if (loading && !detail) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#817f79]">
        <Loader2 className="h-5 w-5 animate-spin text-[#ff4500]" /> Loading team
        details…
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-6 text-center">
        <p className="m-0 text-sm font-semibold text-[#161716]">
          {error ?? "Team not found."}
        </p>
        <Link
          to={buildAdminHref(basePath, "teams")}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded bg-[#161716] px-4 text-xs font-semibold text-[#fefcf6] no-underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Teams
        </Link>
      </div>
    );
  }

  const { team, participants, join_requests, rounds, scores, recent_activity } =
    detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={buildAdminHref(basePath, "teams")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#817f79] no-underline hover:text-[#ff4500]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Teams
          </Link>
          <h1 className="m-0 mt-2 text-3xl font-bold tracking-tight text-[#161716]">
            {team.name}
          </h1>
          <p className="m-0 mt-1 text-sm text-[#817f79]">
            {team.institution} · {team.event_title ?? "Event"} ·{" "}
            <span className="font-mono text-xs">{team.id}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="inline-flex h-10 items-center gap-2 rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
        >
          <RefreshCw className="h-4 w-4 text-[#ff4500]" />
          Refresh
        </button>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3 text-sm font-medium text-[#410002]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-1 hover:bg-white/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Top Controls & Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-4">
          <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Approval Status
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <StatusPill
              label={team.approval_status}
              tone={TEAM_TONE[team.approval_status] ?? "neutral"}
            />
            <select
              value={team.approval_status}
              onChange={(e) =>
                handleStatusChange(
                  e.target.value as "PENDING" | "APPROVED" | "REJECTED",
                )
              }
              aria-label="Update team approval status"
              className="h-8 rounded border border-[#161716]/15 bg-[#fafafa] px-2 text-xs font-semibold text-[#161716]"
            >
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-4">
          <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Assigned Volunteer
          </p>
          <select
            value={team.assigned_volunteer?.id ?? ""}
            onChange={(e) => handleVolunteerChange(e.target.value)}
            aria-label="Assign volunteer"
            className="mt-2 h-9 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs font-semibold text-[#161716]"
          >
            <option value="">Unassigned</option>
            {volunteers
              .filter((v) => v.is_active)
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.full_name}
                </option>
              ))}
          </select>
        </div>

        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-4">
          <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Payment State
          </p>
          <div className="mt-2">
            <StatusPill
              label={team.payment_status ?? "NOT_SUBMITTED"}
              tone={PAY_TONE[team.payment_status ?? "NOT_SUBMITTED"] ?? "neutral"}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-4">
          <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Total Score
          </p>
          <p className="m-0 mt-2 text-2xl font-bold text-[#161716]">
            {detail.total_score}
          </p>
        </div>
      </div>

      {/* Participants */}
      <Panel
        title="Team Participants"
        subtitle={`${participants.length} of 2 member slots filled`}
        action={`${team.team_size}/2`}
      >
        <div className="mb-3 flex justify-end">
          {team.team_size < 2 ? (
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] hover:bg-[#ff4500]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Second Member
            </button>
          ) : null}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {participants.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#ff4500]">
                    {p.role_in_team}
                  </span>
                  <h3 className="m-0 mt-1 text-base font-bold text-[#161716]">
                    {p.full_name}
                  </h3>
                  <p className="m-0 font-mono text-xs text-[#817f79]">
                    {p.usn} · {p.department}
                  </p>
                </div>
                <StatusPill
                  label={p.payment_status}
                  tone={PAY_TONE[p.payment_status] ?? "neutral"}
                />
              </div>
              <p className="m-0 mt-2 text-xs text-[#817f79]">
                {p.email} · {p.contact_number}
              </p>
              {p.role_in_team === "MEMBER_2" ? (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: `Remove ${p.full_name} from ${team.name}?`,
                        description:
                          "Participants with submitted or verified payments cannot be removed.",
                        confirmLabel: "Remove Member",
                        tone: "danger",
                        run: async () => {
                          await removeAdminParticipant(team.id, p.id);
                          setConfirmState(null);
                          setNotice(`Removed ${p.full_name} from team.`);
                          refresh();
                        },
                      })
                    }
                    className="inline-flex h-8 items-center gap-1 rounded border border-[#ba1a1a]/30 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Member
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>

      {/* Join Requests if any */}
      {join_requests.length > 0 ? (
        <Panel
          title="Join Requests"
          subtitle="Requests submitted by users to join this team"
          action={`${join_requests.length} total`}
        >
          <div className="space-y-2">
            {join_requests.map((jr) => (
              <div
                key={jr.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3.5 py-2.5"
              >
                <div>
                  <p className="m-0 text-sm font-semibold text-[#161716]">
                    {jr.requester_name} ({jr.requester_usn})
                  </p>
                  <p className="m-0 text-xs text-[#817f79]">
                    {jr.requester_email}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill
                    label={jr.status}
                    tone={TEAM_TONE[jr.status] ?? "neutral"}
                  />
                  {jr.status === "PENDING" ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await reviewTeamJoinRequest(jr.id, {
                              status: "ACCEPTED",
                            });
                            setNotice("Join request accepted.");
                            refresh();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Could not accept request.",
                            );
                          }
                        }}
                        className="inline-flex h-8 items-center rounded bg-[#161716] px-2.5 text-xs font-semibold text-[#fefcf6] hover:bg-[#ff4500]"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await reviewTeamJoinRequest(jr.id, {
                              status: "REJECTED",
                              rejection_reason: "Rejected by admin",
                            });
                            setNotice("Join request rejected.");
                            refresh();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Could not reject request.",
                            );
                          }
                        }}
                        className="inline-flex h-8 items-center rounded border border-[#ba1a1a]/30 px-2.5 text-xs font-semibold text-[#ba1a1a]"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {/* Scores & Activity */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Round Scores"
          subtitle="View and edit criterion scores when the team is approved, paid, and round scoring is open"
          action={`${scores.length} recorded`}
        >
          {rounds.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No rounds configured for this event yet.
            </p>
          ) : (
            <div className="space-y-5">
              {rounds.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="m-0 text-sm font-bold text-[#161716]">
                        Round {r.sequence}: {r.name}
                      </p>
                      <p className="m-0 font-mono text-[11px] text-[#817f79]">
                        {r.status} ·{" "}
                        {r.is_scoring_open ? "Scoring Open" : "Scoring Closed"}
                      </p>
                    </div>
                  </div>
                  {r.criteria.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No criteria configured for this round.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {r.criteria.map((c) => {
                        const existing = scores.find(
                          (s) =>
                            s.round_id === r.id && s.criterion_id === c.id,
                        );
                        const key = `${r.id}:${c.id}`;
                        const draft = scoreDrafts[key] ?? {
                          points: existing ? String(existing.points) : "",
                          feedback: existing ? existing.feedback : "",
                        };
                        return (
                          <div
                            key={c.id}
                            className="flex flex-wrap items-center gap-2 rounded border border-[#161716]/10 bg-[#fefcf6] p-2.5"
                          >
                            <div className="min-w-[160px] flex-1">
                              <p className="m-0 text-xs font-semibold text-[#161716]">
                                {c.label}
                              </p>
                              <p className="m-0 font-mono text-[10px] text-[#817f79]">
                                Max {c.max_score} · Weight {c.weight}
                                {existing
                                  ? ` · Updated by ${existing.updated_by_name}`
                                  : ""}
                              </p>
                            </div>
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              max={c.max_score}
                              value={draft.points}
                              onChange={(e) =>
                                setScoreDrafts((prev) => ({
                                  ...prev,
                                  [key]: { ...draft, points: e.target.value },
                                }))
                              }
                              placeholder={`0-${c.max_score}`}
                              aria-label={`${c.label} points`}
                              className="h-9 w-24 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 font-mono text-xs text-[#161716]"
                            />
                            <input
                              type="text"
                              value={draft.feedback}
                              onChange={(e) =>
                                setScoreDrafts((prev) => ({
                                  ...prev,
                                  [key]: { ...draft, feedback: e.target.value },
                                }))
                              }
                              placeholder="Feedback (optional)"
                              aria-label={`${c.label} feedback`}
                              className="h-9 min-w-[140px] flex-1 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs text-[#161716]"
                            />
                            <button
                              type="button"
                              disabled={savingScoreKey === key}
                              onClick={() => handleSaveCriterionScore(r.id, c)}
                              className="inline-flex h-9 items-center gap-1 rounded bg-[#161716] px-3 text-xs font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
                            >
                              {savingScoreKey === key ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              Save
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Team Activity"
          subtitle="Audit history for this team"
          action={`${recent_activity.length} events`}
        >
          {recent_activity.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              No activity recorded for this team yet.
            </p>
          ) : (
            <ActivityFeed items={recent_activity} />
          )}
        </Panel>
      </div>

      {addMemberOpen ? (
        <AddSecondMemberModal
          teamId={team.id}
          teamName={team.name}
          onClose={() => setAddMemberOpen(false)}
          onSaved={(msg) => {
            setAddMemberOpen(false);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {confirmState ? (
        <AdminConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          tone={confirmState.tone}
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.run}
        />
      ) : null}
    </div>
  );
}

function AddSecondMemberModal({
  teamId,
  teamName,
  onClose,
  onSaved,
}: {
  teamId: string;
  teamName: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [usn, setUsn] = useState("");
  const [department, setDepartment] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !isValidEmail(email) || !usn.trim() || !department.trim()) {
      setError("All participant fields are required.");
      return;
    }
    if (!isValidPhone(contactNumber)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      await addAdminParticipant({
        team_id: teamId,
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        usn: usn.trim().toUpperCase(),
        department: department.trim(),
        contact_number: contactNumber.trim(),
      });
      onSaved(`Added ${fullName.trim()} to ${teamName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add participant.");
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
        aria-label="Add second member"
        className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold text-[#161716]">
            Add Participant to {teamName}
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Full Name *
            </span>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Email *
            </span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                USN *
              </span>
              <input
                required
                maxLength={20}
                value={usn}
                onChange={(e) => setUsn(e.target.value.toUpperCase())}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm"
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
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              10-digit Mobile *
            </span>
            <input
              required
              value={contactNumber}
              onChange={(e) => setContactNumber(sanitizePhoneInput(e.target.value))}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm"
            />
          </label>
          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Add Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
