import { useCallback, useEffect, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { AlertCircle, CheckCircle2, Loader2, Plus, RefreshCw, X } from "lucide-react";
import { Panel } from "@/components/dashboard/ui";
import DeleteConfirmationModal from "../components/DeleteConfirmationModal";
import ParticipantFormModal from "../components/ParticipantFormModal";
import ParticipantTable from "../components/ParticipantTable";
import {
  createVolunteerParticipant,
  deleteVolunteerParticipant,
  fetchVolunteerParticipants,
  fetchVolunteerTeams,
  updateVolunteerParticipant,
  type ParticipantFormPayload,
  type VolunteerParticipant,
  type VolunteerTeam,
} from "../services/volunteerApi";

export default function VolunteerParticipantsView() {
  const [participants, setParticipants] = useState<VolunteerParticipant[]>([]);
  const [teams, setTeams] = useState<VolunteerTeam[]>([]);
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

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
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchVolunteerParticipants(
        { teamId: teamFilter === "ALL" ? undefined : teamFilter },
        controller.signal,
      ),
      fetchVolunteerTeams({}, controller.signal),
    ])
      .then(([pList, tList]) => {
        if (!cancelled) {
          setParticipants(pList);
          setTeams(tList);
        }
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load participants.",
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
  }, [teamFilter, refreshKey]);

  const handleFormSubmit = async (
    targetTeamId: string,
    payload: ParticipantFormPayload,
    userId?: string,
  ) => {
    if (formModal?.mode === "create") {
      await createVolunteerParticipant(targetTeamId, payload);
      setNotice(`Added participant ${payload.full_name}.`);
    } else if (userId) {
      await updateVolunteerParticipant(userId, {
        ...payload,
        team_id: formModal?.participant?.team_id,
      });
      setNotice(`Updated participant ${payload.full_name}.`);
    }
    setFormModal(null);
    refresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteVolunteerParticipant(deleteTarget.team_id, deleteTarget.id);
    setNotice(
      `Removed ${deleteTarget.full_name} from ${deleteTarget.team_name}.`,
    );
    setDeleteTarget(null);
    refresh();
  };

  const hasOpenSlot = teams.some((t) => t.team_size < 2);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Assigned roster
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Participant Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Search, add, update, or remove participants strictly within your assigned teams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!hasOpenSlot}
            onClick={() => setFormModal({ mode: "create" })}
            title={
              hasOpenSlot
                ? "Add a participant to an assigned team"
                : "All assigned teams already have 2/2 participants"
            }
            className="inline-flex h-10 items-center gap-1.5 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Add Participant
          </button>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-10 items-center gap-2 rounded border border-[#161716]/15 bg-[#fefcf6] px-3.5 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <RefreshCw className="h-4 w-4 text-[#ff4500]" /> Refresh
          </button>
        </div>
      </header>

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

      <Panel
        title="Participants in Assigned Teams"
        subtitle="Filter by assigned team or search across names, USNs, and emails"
        action={`${participants.length} total`}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="text-xs text-[#817f79]">
            <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.12em]">
              Team filter:
            </span>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="h-9 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
            >
              <option value="ALL">All assigned teams ({teams.length})</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.team_size}/2)
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading participants…
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-[#ba1a1a]" />
            <p className="m-0 text-sm font-semibold text-[#161716]">{error}</p>
          </div>
        ) : (
          <ParticipantTable
            participants={participants}
            onEdit={(p) => setFormModal({ mode: "edit", participant: p })}
            onDelete={(p) => setDeleteTarget(p)}
          />
        )}
      </Panel>

      {formModal ? (
        <ParticipantFormModal
          mode={formModal.mode}
          participant={formModal.participant}
          teams={teams}
          onClose={() => setFormModal(null)}
          onSubmit={handleFormSubmit}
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
