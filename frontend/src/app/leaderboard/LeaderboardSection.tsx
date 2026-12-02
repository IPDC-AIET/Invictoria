"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, RefreshCw, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import "./leaderboard.css";

type LeaderboardRow = {
  rank: number;
  team_id: string;
  team_name: string;
  status: string;
  round_id: string;
  event_id: string;
};

type PublicRound = {
  id: string;
  event_id: string;
  event_title?: string;
  name: string;
  sequence: number;
  description?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  status: string;
  is_scoring_open: boolean;
};

type RoundOption = {
  id: string;
  name: string;
  sequence: number;
  is_scoring_open: boolean;
};

const POLL_INTERVAL_MS = 5000;

const STATUS_LABELS: Record<string, string> = {
  APPROVED: "Approved",
  PENDING: "Pending",
  REJECTED: "Rejected",
};

function formatRank(rank: number): string {
  return String(rank).padStart(2, "0");
}

function formatStatus(status?: string): string {
  if (!status) return "—";
  return STATUS_LABELS[status] ?? status.replaceAll("_", " ");
}

function buildRoundOptions(
  rows: LeaderboardRow[],
  rounds: PublicRound[],
): RoundOption[] {
  const availableIds = new Set(rows.map((row) => row.round_id));
  const known = rounds
    .filter((round) => availableIds.has(round.id))
    .sort((a, b) => a.sequence - b.sequence)
    .map((round) => ({
      id: round.id,
      name: round.name,
      sequence: round.sequence,
      is_scoring_open: round.is_scoring_open,
    }));

  if (known.length > 0) return known;

  return Array.from(availableIds).map((id, index) => ({
    id,
    name: `Round ${index + 1}`,
    sequence: index + 1,
    is_scoring_open: false,
  }));
}

export default function LeaderboardSection() {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [rounds, setRounds] = useState<PublicRound[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState("");
  const [hoveredRank, setHoveredRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async (silent = false) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    if (!silent) setLoading(true);

    try {
      const [nextRows, nextRounds] = await Promise.all([
        api.get<LeaderboardRow[]>("/api/v1/leaderboard", {
          signal: controller.signal,
        }),
        api
          .get<PublicRound[]>("/api/v1/events/rounds", {
            signal: controller.signal,
          })
          .catch(() => [] as PublicRound[]),
      ]);
      if (controller.signal.aborted) return;

      setRows(Array.isArray(nextRows) ? nextRows : []);
      setRounds(Array.isArray(nextRounds) ? nextRounds : []);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the leaderboard right now.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialId = window.setTimeout(() => {
      void load();
    }, 0);

    const onFocus = () => void load(true);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void load(true);
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(initialId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      controllerRef.current?.abort();
    };
  }, [load]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [load]);

  const roundOptions = useMemo(
    () => buildRoundOptions(rows, rounds),
    [rows, rounds],
  );

  const activeRoundId = useMemo(() => {
    if (
      selectedRoundId &&
      roundOptions.some((round) => round.id === selectedRoundId)
    ) {
      return selectedRoundId;
    }
    const open = roundOptions.find((round) => round.is_scoring_open);
    if (open) return open.id;
    return roundOptions[roundOptions.length - 1]?.id ?? "";
  }, [selectedRoundId, roundOptions]);

  const activeRound = roundOptions.find((round) => round.id === activeRoundId);

  const activeRows = useMemo(
    () =>
      rows
        .filter((row) => row.round_id === activeRoundId)
        .sort(
          (a, b) =>
            a.rank - b.rank || a.team_name.localeCompare(b.team_name),
        ),
    [rows, activeRoundId],
  );

  const podiumOrder = [activeRows[1], activeRows[0], activeRows[2]].filter(
    Boolean,
  ) as LeaderboardRow[];

  return (
    <main className="page_main lb-section" aria-labelledby="leaderboard-heading">
      <div className="lb-container">
        <header className="lb-header">
          <div className="lb-eyebrow">
            <span aria-hidden="true" className="lb-live-dot" />
            <span>LIVE STANDINGS // TECH DEBATE</span>
          </div>
          <div className="lb-header-row">
            <h1 id="leaderboard-heading" className="lb-title">
              Leaderboard
            </h1>
            <p className="lb-subtitle">
              Live ranking for each published round. Standings update
              automatically as volunteers submit scores.
            </p>
          </div>
        </header>

        {roundOptions.length > 0 ? (
          <div className="lb-round-bar">
            <div
              className="lb-round-tabs"
              role="tablist"
              aria-label="Published rounds"
            >
              {roundOptions.map((round) => {
                const isActive = round.id === activeRoundId;
                return (
                  <button
                    key={round.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedRoundId(round.id)}
                    className={`lb-round-tab ${isActive ? "is-active" : ""}`}
                  >
                    <span>{round.name}</span>
                    {round.is_scoring_open ? (
                      <span className="lb-round-live">
                        <span aria-hidden="true" className="lb-live-dot" />
                        Live
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <span className="lb-updated">
              {lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString("en-IN", {
                    hour12: false,
                  })}`
                : "Connecting…"}
            </span>
          </div>
        ) : null}

        {error ? (
          <p className="lb-inline-error" role="alert">
            Could not refresh standings: {error}{" "}
            <button
              type="button"
              onClick={() => void load()}
              className="lb-retry-link"
            >
              <RefreshCw size={12} /> Retry
            </button>
          </p>
        ) : null}

        {loading && activeRows.length === 0 ? (
          <div className="lb-empty">Loading live standings…</div>
        ) : activeRows.length === 0 ? (
          <div className="lb-empty">
            No scores have been published yet. Standings will appear here
            automatically once a volunteer submits scores.
          </div>
        ) : (
          <>
            {/* 3-column stepped editorial podium (2 - 1 - 3) */}
            <section
              aria-label="Top three performers podium"
              className="lb-podium-grid"
            >
              {podiumOrder.map((entry) => {
                const tierClass =
                  entry.rank === 1
                    ? "lb-podium-card--first"
                    : entry.rank === 2
                      ? "lb-podium-card--second"
                      : "lb-podium-card--third";

                return (
                  <article
                    key={entry.team_id}
                    className={`lb-podium-card ${tierClass}`}
                  >
                    <div className="lb-podium-top">
                      <div className="lb-podium-rank-group">
                        <span className="lb-podium-num">
                          {formatRank(entry.rank)}
                        </span>
                        <span
                          className="lb-trophy-badge"
                          aria-hidden="true"
                        >
                          <Trophy
                            size={entry.rank === 1 ? 20 : 16}
                            strokeWidth={2.2}
                          />
                        </span>
                      </div>
                      {entry.rank === 1 ? (
                        <span className="lb-leader-tag">LEADING</span>
                      ) : (
                        <span className="lb-rank-pill">
                          RANK {formatRank(entry.rank)}
                        </span>
                      )}
                    </div>

                    <div className="lb-podium-info">
                      <h2 className="lb-podium-name">{entry.team_name}</h2>
                      <p className="lb-podium-team">
                        {activeRound?.name ?? "Published round"}
                      </p>
                    </div>

                    <div className="lb-podium-footer">
                      <span className="lb-score-label">STATUS</span>
                      <span
                        className={`lb-podium-status ${
                          entry.rank === 1 ? "is-first" : ""
                        }`}
                      >
                        {formatStatus(entry.status)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </section>

            <section aria-label="Full standings table" className="lb-standings">
              <div className="lb-standings-head">
                <span className="lb-standings-label">
                  {activeRound?.name ?? "FULL STANDINGS"}
                </span>
                <span className="lb-standings-count">
                  {activeRows.length} ENTRIES <ArrowUpRight size={14} />
                </span>
              </div>

              <div className="lb-table-scroll">
                <div
                  className="lb-grid-table"
                  role="table"
                  aria-label="Leaderboard standings"
                >
                  <div className="lb-grid-thead" role="rowgroup">
                    <div
                      className="lb-grid-tr lb-grid-tr--head"
                      role="row"
                    >
                      <div className="lb-grid-th" role="columnheader">
                        Rank
                      </div>
                      <div className="lb-grid-th" role="columnheader">
                        Team
                      </div>
                      <div
                        className="lb-grid-th lb-col-right"
                        role="columnheader"
                      >
                        Status
                      </div>
                    </div>
                  </div>

                  <div
                    className="lb-grid-tbody"
                    role="rowgroup"
                    onMouseLeave={() => setHoveredRank(null)}
                  >
                    {activeRows.map((entry, index) => {
                      const isFirst = entry.rank === 1;
                      const isHovered = hoveredRank === entry.rank;

                      return (
                        <motion.div
                          key={`${entry.round_id}-${entry.team_id}`}
                          role="row"
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.45,
                            delay: index * 0.06,
                            ease: [0.625, 0.05, 0, 1],
                          }}
                          onMouseEnter={() => setHoveredRank(entry.rank)}
                          className={
                            isFirst
                              ? "lb-grid-tr lb-row is-first"
                              : "lb-grid-tr lb-row"
                          }
                        >
                          {isHovered ? (
                            <motion.div
                              layoutId="lb-row-hover-layer"
                              aria-hidden="true"
                              className="lb-row-hover-layer"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 36,
                              }}
                            />
                          ) : null}

                          <div
                            className="lb-grid-td lb-cell-rank"
                            role="cell"
                          >
                            <span className="lb-rank-num">
                              {isFirst ? (
                                <span
                                  aria-hidden="true"
                                  className="lb-rank-accent"
                                />
                              ) : null}
                              {formatRank(entry.rank)}
                            </span>
                          </div>
                          <div
                            className="lb-grid-td lb-cell-participant"
                            role="cell"
                          >
                            {entry.team_name}
                          </div>
                          <div
                            className="lb-grid-td lb-cell-team lb-col-right"
                            role="cell"
                          >
                            {formatStatus(entry.status)}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
