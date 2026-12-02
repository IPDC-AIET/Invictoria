import { useCallback, useEffect, useMemo, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Trophy,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import { AdminButton } from "../components/AdminButton";
import {
  createAdminScore,
  fetchAdminLeaderboard,
  fetchAdminScores,
  fetchAllAdminParticipants,
  updateAdminScore,
  type AdminLeaderboardRow,
  type AdminParticipantItem,
  type AdminRoundCriterion,
  type AdminScoreItem,
  type AdminScoresResponse,
} from "../adminService";

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminScoresPage() {
  const [data, setData] = useState<AdminScoresResponse | null>(null);
  const [participants, setParticipants] = useState<AdminParticipantItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<AdminLeaderboardRow[]>([]);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  // Filters
  const [eventFilter, setEventFilter] = useState("");
  const [roundFilter, setRoundFilter] = useState("");
  const [teamFilter, setTeamFilter] = useState("");
  const [participantFilter, setParticipantFilter] = useState("");
  const [search, setSearch] = useState("");

  // Interactive entry state
  const [entryTeamId, setEntryTeamId] = useState("");
  const [entryRoundId, setEntryRoundId] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { points: string; feedback: string }>
  >({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setLeaderboardError(null);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAdminScores(
        {
          eventId: eventFilter || undefined,
          roundId: roundFilter || undefined,
          teamId: teamFilter || undefined,
          participantId: participantFilter || undefined,
          search,
        },
        controller.signal,
      ),
      fetchAllAdminParticipants(controller.signal),
      fetchAdminLeaderboard(
        {
          eventId: eventFilter || undefined,
          roundId: roundFilter || undefined,
        },
        controller.signal,
      ).catch((err) => {
        if (!controller.signal.aborted) {
          setLeaderboardError(
            err instanceof Error ? err.message : "Failed to load leaderboard.",
          );
        }
        return [] as AdminLeaderboardRow[];
      }),
    ])
      .then(([scoresRes, allParts, lbRows]) => {
        if (cancelled) return;
        setData(scoresRes);
        setParticipants(allParts);
        setLeaderboard(lbRows);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load scores.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [eventFilter, roundFilter, teamFilter, participantFilter, search, refreshKey]);

  const teams = useMemo(() => data?.teams ?? [], [data]);
  const rounds = useMemo(() => data?.rounds ?? [], [data]);
  const scores = useMemo(() => data?.results ?? [], [data]);

  const activeTeam = useMemo(
    () => teams.find((t) => t.id === entryTeamId) ?? teams[0] ?? null,
    [teams, entryTeamId],
  );

  const teamRounds = useMemo(
    () =>
      activeTeam
        ? rounds.filter((r) => r.event_id === activeTeam.event_id)
        : rounds,
    [rounds, activeTeam],
  );

  const activeRound = useMemo(
    () =>
      teamRounds.find((r) => r.id === entryRoundId) ?? teamRounds[0] ?? null,
    [teamRounds, entryRoundId],
  );

  const scoreLookup = useMemo(() => {
    const map = new Map<string, AdminScoreItem>();
    for (const s of scores) {
      map.set(`${s.team_id}:${s.round_id}:${s.criterion_id}`, s);
    }
    return map;
  }, [scores]);

  const handleSaveCriterion = async (
    criterion: AdminRoundCriterion,
    existing?: AdminScoreItem,
  ) => {
    if (!activeTeam || !activeRound) return;
    const key = `${activeTeam.id}:${activeRound.id}:${criterion.id}`;
    const draft = drafts[key] ?? {
      points: existing ? String(existing.points) : "",
      feedback: existing ? existing.feedback : "",
    };
    const pts = Number(draft.points);

    if (draft.points.trim() === "" || Number.isNaN(pts)) {
      setRowError((p) => ({ ...p, [key]: "Enter a valid numeric score." }));
      return;
    }
    if (pts < 0) {
      setRowError((p) => ({ ...p, [key]: "Score cannot be negative." }));
      return;
    }
    if (pts > criterion.max_score) {
      setRowError((p) => ({
        ...p,
        [key]: `Cannot exceed maximum (${criterion.max_score}).`,
      }));
      return;
    }

    setSavingKey(key);
    setNotice(null);
    setRowError((p) => {
      const next = { ...p };
      delete next[key];
      return next;
    });

    try {
      if (existing) {
        await updateAdminScore(existing.id, {
          points: pts,
          feedback: draft.feedback,
        });
      } else {
        await createAdminScore({
          team_id: activeTeam.id,
          round_id: activeRound.id,
          criterion_id: criterion.id,
          points: pts,
          feedback: draft.feedback,
        });
      }
      setNotice(
        `Saved ${criterion.label} (${pts}/${criterion.max_score}) for ${activeTeam.name}.`,
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      refresh();
    } catch (err) {
      setRowError((p) => ({
        ...p,
        [key]: err instanceof Error ? err.message : "Failed to save score.",
      }));
    } finally {
      setSavingKey(null);
    }
  };

  const teamEligible =
    activeTeam?.approval_status === "APPROVED" &&
    activeTeam?.payment_status === "VERIFIED";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Global live scoring
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Score Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Enter and edit scores across all teams using existing round criteria, eligibility rules, and audit tracking.
          </p>
        </div>
        <AdminButton variant="secondary" size="lg" onClick={refresh}>
          <RefreshCw className="h-4 w-4 text-[#ff4500]" />
          Refresh
        </AdminButton>
      </header>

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

      {/* Score Entry & Editing Panel */}
      <Panel
        title="Enter or Update Team Scores"
        subtitle="Select any team and round to record criterion points within active scoring windows"
      >
        {!activeTeam ? (
          <div className="py-8 text-center">
            <Trophy className="mx-auto h-6 w-6 text-[#ff4500]" />
            <p className="mt-2 mb-0 text-sm font-semibold text-[#161716]">
              No teams available
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Team
                </span>
                <select
                  value={activeTeam.id}
                  onChange={(e) => setEntryTeamId(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.approval_status} / {t.payment_status ?? "—"})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Round
                </span>
                <select
                  value={activeRound?.id ?? ""}
                  onChange={(e) => setEntryRoundId(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium"
                >
                  {teamRounds.map((r) => (
                    <option key={r.id} value={r.id}>
                      Round {r.sequence}: {r.name} (
                      {r.can_score_now ? "Scoring Open" : "Locked/Closed"})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                label={`Team: ${activeTeam.approval_status}`}
                tone={
                  activeTeam.approval_status === "APPROVED"
                    ? "success"
                    : "warning"
                }
              />
              <StatusPill
                label={`Payment: ${activeTeam.payment_status ?? "NOT_SUBMITTED"}`}
                tone={
                  activeTeam.payment_status === "VERIFIED"
                    ? "success"
                    : "warning"
                }
              />
              {activeRound ? (
                <StatusPill
                  label={
                    activeRound.can_score_now
                      ? "Round Scoring Open"
                      : "Round Scoring Closed"
                  }
                  tone={activeRound.can_score_now ? "info" : "neutral"}
                />
              ) : null}
            </div>

            {!teamEligible ? (
              <p className="m-0 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Only teams with <strong>APPROVED</strong> status and{" "}
                <strong>VERIFIED</strong> payment can receive scores.
              </p>
            ) : null}

            {!activeRound || activeRound.criteria.length === 0 ? (
              <p className="py-4 text-xs text-[#817f79]">
                No criteria configured for the selected round.
              </p>
            ) : (
              <div className="space-y-3">
                {activeRound.criteria.map((criterion) => {
                  const key = `${activeTeam.id}:${activeRound.id}:${criterion.id}`;
                  const existing = scoreLookup.get(key);
                  const draft = drafts[key] ?? {
                    points: existing ? String(existing.points) : "",
                    feedback: existing ? existing.feedback : "",
                  };
                  const disabled =
                    savingKey === key ||
                    !teamEligible ||
                    !activeRound.can_score_now;

                  return (
                    <div
                      key={criterion.id}
                      className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="m-0 text-sm font-bold text-[#161716]">
                            {criterion.label}
                          </p>
                          <p className="m-0 font-mono text-[11px] text-[#817f79]">
                            Max {criterion.max_score} · Weight{" "}
                            {criterion.weight}
                            {existing
                              ? ` · Last updated by ${existing.updated_by_name} (${existing.updated_by_role}) at ${formatTimestamp(existing.updated_at)}`
                              : " · Not scored yet"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={criterion.max_score}
                            value={draft.points}
                            disabled={disabled}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [key]: { ...draft, points: e.target.value },
                              }))
                            }
                            placeholder={`0 - ${criterion.max_score}`}
                            aria-label={`${criterion.label} points`}
                            className="h-9 w-24 rounded border border-[#161716]/15 bg-[#fefcf6] px-2.5 font-mono text-xs disabled:opacity-50"
                          />
                          <input
                            type="text"
                            value={draft.feedback}
                            disabled={disabled}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [key]: { ...draft, feedback: e.target.value },
                              }))
                            }
                            placeholder="Feedback (optional)"
                            aria-label={`${criterion.label} feedback`}
                            className="h-9 min-w-[180px] rounded border border-[#161716]/15 bg-[#fefcf6] px-2.5 text-xs disabled:opacity-50"
                          />
                          <AdminButton
                            variant="primary"
                            size="md"
                            disabled={disabled}
                            loading={savingKey === key}
                            onClick={() =>
                              handleSaveCriterion(criterion, existing)
                            }
                          >
                            {savingKey !== key ? (
                              <Save className="h-3.5 w-3.5" />
                            ) : null}
                            {existing ? "Update" : "Record"}
                          </AdminButton>
                        </div>
                      </div>
                      {rowError[key] ? (
                        <p className="m-0 mt-2 text-xs font-semibold text-[#ba1a1a]">
                          {rowError[key]}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Panel>

      {/* Filterable All Recorded Scores Table */}
      <Panel
        title="Recorded Scores Across Teams"
        subtitle="Filter by event, round, team, or participant"
        action={`${scores.length} scores`}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team, criterion…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-xs"
            />
          </div>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter scores by event"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs font-medium"
          >
            <option value="">All Events</option>
            {data?.events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={roundFilter}
            onChange={(e) => setRoundFilter(e.target.value)}
            aria-label="Filter scores by round"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs font-medium"
          >
            <option value="">All Rounds</option>
            {rounds.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter scores by team"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs font-medium"
          >
            <option value="">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            aria-label="Filter scores by participant"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs font-medium"
          >
            <option value="">All Participants</option>
            {participants.map((p) => (
              <option key={`${p.team_id}:${p.id}`} value={p.id}>
                {p.full_name} ({p.usn})
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading scores…
          </div>
        ) : scores.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#817f79]">
            No scores recorded matching your filters.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Team
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Round &amp; Criterion
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Points
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Feedback
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Updated By
                  </th>
                  <th className="px-3 py-2 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Last Updated
                  </th>
                </tr>
              </thead>
              <tbody>
                {scores.map((s) => {
                  const teamObj = teams.find((t) => t.id === s.team_id);
                  const memberLine = teamObj
                    ? [teamObj.leader.full_name, teamObj.member_2?.full_name]
                        .filter(Boolean)
                        .join(" · ")
                    : null;
                  return (
                  <tr
                    key={s.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3 first:pl-0">
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        {s.team_name}
                      </p>
                      <p className="m-0 text-xs text-[#817f79]">
                        {s.event_title ?? "—"}
                        {memberLine ? ` · ${memberLine}` : ""}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <p className="m-0 font-semibold text-[#161716]">
                        {s.criterion_label}
                      </p>
                      <p className="m-0 text-[#817f79]">{s.round_name}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs font-bold text-[#161716]">
                      {s.points}
                      {s.max_score != null ? ` / ${s.max_score}` : ""}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#817f79]">
                      {s.feedback || "—"}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#161716]">
                      {s.updated_by_name}{" "}
                      <span className="font-mono text-[10px] text-[#817f79]">
                        ({s.updated_by_role})
                      </span>
                    </td>
                    <td className="px-3 py-3 pr-0 text-right text-xs text-[#817f79]">
                      {formatTimestamp(s.updated_at)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Live Public Leaderboard Feed */}
      <Panel
        title="Competition Leaderboard"
        subtitle="Rank-only standings from /api/v1/leaderboard matching active event & round filters"
        action={`${leaderboard.length} ranked`}
      >
        {leaderboardError ? (
          <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
            {leaderboardError}
          </p>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading leaderboard…
          </div>
        ) : leaderboard.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#817f79]">
            No published round rankings available for the selected filters yet.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Rank
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Team
                  </th>
                  <th className="px-3 py-2 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row) => (
                  <tr
                    key={`${row.round_id}:${row.team_id}`}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-2.5 font-mono text-xs font-bold text-[#161716] first:pl-0">
                      <span className="inline-flex items-center gap-1.5">
                        {row.rank === 1 ? (
                          <span className="h-2 w-2 rounded-full bg-[#ff4500]" />
                        ) : null}
                        #{row.rank}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-sm font-semibold text-[#161716]">
                      {row.team_name}
                    </td>
                    <td className="px-3 py-2.5 pr-0 text-right">
                      <StatusPill label={row.status} tone="info" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Score Change History */}
      <Panel
        title="Score Audit History"
        subtitle="Chronological log of score entries and modifications"
        action={`${data?.history.length ?? 0} recent`}
      >
        {!data || data.history.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#817f79]">
            No score audit history yet.
          </p>
        ) : (
          <div className="space-y-2">
            {data.history.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="m-0 font-semibold text-[#161716]">
                    {h.title} · {h.detail}
                  </p>
                  <p className="m-0 text-[#817f79]">
                    Actor: {h.actor}
                    {h.changes?.previous_points !== undefined
                      ? ` · ${String(h.changes.previous_points)} → ${String(h.changes.points ?? "")}`
                      : ""}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#817f79]">
                  {formatTimestamp(h.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
