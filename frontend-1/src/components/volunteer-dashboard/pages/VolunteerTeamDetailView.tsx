import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Trophy,
  X,
} from "lucide-react";
import { ActivityFeed, Panel, StatusPill } from "@/components/dashboard/ui";
import DeleteConfirmationModal from "../components/DeleteConfirmationModal";
import ParticipantFormModal from "../components/ParticipantFormModal";
import ParticipantTable from "../components/ParticipantTable";
import ScoreManagementPanel from "../components/ScoreManagementPanel";
import {
  createVolunteerParticipant,
  deleteVolunteerParticipant,
  fetchVolunteerTeamDetail,
  updateVolunteerParticipant,
  updateVolunteerTeam,
  VolunteerApiError,
  type ParticipantFormPayload,
  type VolunteerParticipant,
  type VolunteerTeamDetailData,
} from "../services/volunteerApi";

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function VolunteerTeamDetailView() {
  const { teamId } = useParams<{ teamId: string }>();
  const [detail, setDetail] = useState<VolunteerTeamDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<VolunteerApiError | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();
  const [notice, setNotice] = useState<string | null>(null);

  // Team metadata edit modal
  const [editingTeam, setEditingTeam] = useState(false);
  const [teamNameDraft, setTeamNameDraft] = useState("");
  const [teamInstDraft, setTeamInstDraft] = useState("");
  const [savingTeam, setSavingTeam] = useState(false);
  const [teamEditError, setTeamEditError] = useState<string | null>(null);

  // Participant modals
  const [formModal, setFormModal] = useState<{
    mode: "create" | "edit";
    participant?: VolunteerParticipant | null;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VolunteerParticipant | null>(
    null,
  );

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    if (!teamId) return;
    const controller = new AbortController();
    let cancelled = false;

    fetchVolunteerTeamDetail(teamId, controller.signal)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        setError(
          err instanceof VolunteerApiError
            ? err
            : new VolunteerApiError(
                "http",
                err instanceof Error ? err.message : "Failed to load team details.",
              ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [teamId, refreshKey]);

  const handleOpenEditTeam = () => {
    if (!detail) return;
    setTeamNameDraft(detail.team.name);
    setTeamInstDraft(detail.team.institution);
    setTeamEditError(null);
    setEditingTeam(true);
  };

  const handleSaveTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSavingTeam(true);
    setTeamEditError(null);
    try {
      await updateVolunteerTeam(detail.team.id, {
        name: teamNameDraft.trim(),
        institution: teamInstDraft.trim(),
      });
      setEditingTeam(false);
      setNotice("Team details updated.");
      refresh();
    } catch (err) {
      setTeamEditError(
        err instanceof Error ? err.message : "Could not update team details.",
      );
    } finally {
      setSavingTeam(false);
    }
  };

  const handleParticipantSubmit = async (
    targetTeamId: string,
    payload: ParticipantFormPayload,
    userId?: string,
  ) => {
    if (formModal?.mode === "create") {
      await createVolunteerParticipant(targetTeamId, payload);
      setNotice(`Added ${payload.full_name} to the team.`);
    } else if (userId) {
      await updateVolunteerParticipant(userId, {
        ...payload,
        team_id: detail?.team.id,
      });
      setNotice(`Updated participant ${payload.full_name}.`);
    }
    setFormModal(null);
    refresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !detail) return;
    await deleteVolunteerParticipant(detail.team.id, deleteTarget.id);
    setNotice(`Removed ${deleteTarget.full_name} from ${detail.team.name}.`);
    setDeleteTarget(null);
    refresh();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#817f79]">
        <Loader2 className="h-5 w-5 animate-spin text-[#ff4500]" />
        Loading team details…
      </div>
    );
  }

  if (error) {
    const isDenied = error.kind === "forbidden" || error.kind === "unauthorized";
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-6 text-center">
        {isDenied ? (
          <Lock className="mx-auto h-8 w-8 text-[#ff4500]" />
        ) : (
          <AlertCircle className="mx-auto h-8 w-8 text-[#ba1a1a]" />
        )}
        <h2 className="mt-3 mb-0 text-xl font-bold tracking-tight text-[#161716]">
          {isDenied ? "Access Denied" : "Team Unavailable"}
        </h2>
        <p className="mt-2 mb-0 text-sm text-[#817f79]">{error.message}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link
            to="/dashboard/volunteer/teams"
            className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Assigned Teams
          </Link>
        </div>
      </div>
    );
  }

  if (!detail) return null;
  const { team, participants, rounds, scores, total_score, recent_activity } = detail;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/dashboard/volunteer/teams"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#817f79] hover:text-[#ff4500]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Assigned Teams
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-3xl font-bold tracking-tight text-[#161716]">
              {team.name}
            </h1>
            <span className="rounded-full border border-[#161716]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#817f79]">
              #{team.identifier}
            </span>
          </div>
          <p className="mt-1 mb-0 text-sm text-[#817f79]">
            {team.institution} · {team.event_title ?? "Competition Event"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenEditTeam}
            className="inline-flex h-10 items-center gap-1.5 rounded border border-[#161716]/15 bg-[#fefcf6] px-3.5 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Team Info
          </button>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-10 items-center gap-1.5 rounded border border-[#161716]/15 bg-[#fefcf6] px-3.5 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <RefreshCw className="h-4 w-4 text-[#ff4500]" /> Refresh
          </button>
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] px-4 py-3"
        >
          <div className="flex items-center gap-2 text-sm text-[#161716]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ff4500]" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
            className="rounded p-1 text-[#817f79] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Team Summary Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Team Approval
          </span>
          <div className="mt-2">
            <StatusPill
              label={team.approval_status}
              tone={
                team.approval_status === "APPROVED"
                  ? "success"
                  : team.approval_status === "REJECTED"
                    ? "danger"
                    : "warning"
              }
            />
          </div>
        </div>
        <div className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Payment Status
          </span>
          <div className="mt-2">
            <StatusPill
              label={team.payment_status}
              tone={
                team.payment_status === "VERIFIED"
                  ? "success"
                  : team.payment_status === "SUBMITTED"
                    ? "info"
                    : team.payment_status === "REJECTED"
                      ? "danger"
                      : "neutral"
              }
            />
          </div>
        </div>
        <div className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Participants
          </span>
          <p className="mt-2 mb-0 text-2xl font-bold text-[#161716]">
            {team.team_size} / 2
          </p>
        </div>
        <div className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            Total Event Score
          </span>
          <p className="mt-2 mb-0 flex items-center gap-2 text-2xl font-bold text-[#161716]">
            <Trophy className="h-5 w-5 text-[#ff4500]" />
            {scores.length > 0 ? total_score.toFixed(2) : "—"}
          </p>
        </div>
      </div>

      {/* Participant Management */}
      <Panel
        title="Team Participants"
        subtitle="Add, edit, or remove participant details for this assigned team (max 2 members per team)"
        action={`${team.team_size} / 2 slots`}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-xs text-[#817f79]">
            {team.team_size < 2
              ? "1 participant slot is open. You can add a second member to this team."
              : "Team roster is full (2 / 2 members)."}
          </p>
          <button
            type="button"
            disabled={team.team_size >= 2}
            onClick={() => setFormModal({ mode: "create" })}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Participant
          </button>
        </div>

        <ParticipantTable
          participants={participants}
          showTeamColumn={false}
          onEdit={(p) => setFormModal({ mode: "edit", participant: p })}
          onDelete={(p) => setDeleteTarget(p)}
        />
      </Panel>

      {/* Event Score Management */}
      <Panel
        title="Event Score Management"
        subtitle="Enter or update criterion scores for published rounds using the official scoring rules"
        action={`${scores.length} recorded`}
      >
        <ScoreManagementPanel
          teams={[team]}
          rounds={rounds}
          scores={scores}
          fixedTeamId={team.id}
          onSaved={refresh}
        />

        {scores.length > 0 ? (
          <div className="mt-6 border-t border-[#161716]/10 pt-5">
            <h3 className="m-0 mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#817f79]">
              Recorded Score History
            </h3>
            <div className="-mx-2 overflow-x-auto px-2">
              <table className="w-full min-w-[660px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#161716]/10">
                    {["Round", "Criterion", "Points", "Updated By", "Last Updated"].map(
                      (h) => (
                        <th
                          key={h}
                          className="whitespace-nowrap px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {scores.map((s) => (
                    <tr
                      key={s.id}
                      className="border-b border-[#161716]/5 last:border-0"
                    >
                      <td className="px-3 py-2.5 pl-0 text-sm font-semibold text-[#161716]">
                        {s.round_name}
                      </td>
                      <td className="px-3 py-2.5 text-sm text-[#161716]">
                        {s.criterion_label}
                        {s.feedback ? (
                          <span className="block text-xs text-[#817f79]">
                            {s.feedback}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-sm font-bold text-[#161716]">
                        {s.points} / {s.max_score ?? "—"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-[#817f79]">
                        <strong className="text-[#161716]">
                          {s.updated_by_name}
                        </strong>{" "}
                        ({s.updated_by_role})
                      </td>
                      <td className="px-3 py-2.5 pr-0 font-mono text-xs text-[#817f79]">
                        {formatTimestamp(s.updated_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Panel>

      {/* Recent Activity */}
      <Panel
        title="Team Activity Log"
        subtitle="Recent participant, assignment, and score events for this team"
      >
        {recent_activity.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#817f79]">
            No activity recorded yet for this team.
          </p>
        ) : (
          <ActivityFeed items={recent_activity} />
        )}
      </Panel>

      {/* Edit Team Modal */}
      {editingTeam ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => !savingTeam && setEditingTeam(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
              Edit Team Information
            </h3>
            <form onSubmit={handleSaveTeam} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Team Name
                </span>
                <input
                  required
                  value={teamNameDraft}
                  onChange={(e) => setTeamNameDraft(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Institution
                </span>
                <input
                  required
                  value={teamInstDraft}
                  onChange={(e) => setTeamInstDraft(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                />
              </label>
              {teamEditError ? (
                <p role="alert" className="text-xs font-semibold text-[#ba1a1a]">
                  {teamEditError}
                </p>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingTeam}
                  onClick={() => setEditingTeam(false)}
                  className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTeam}
                  className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
                >
                  {savingTeam ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save Team
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {formModal ? (
        <ParticipantFormModal
          mode={formModal.mode}
          participant={formModal.participant}
          teams={[team]}
          fixedTeamId={team.id}
          onClose={() => setFormModal(null)}
          onSubmit={handleParticipantSubmit}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteConfirmationModal
          participant={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}
