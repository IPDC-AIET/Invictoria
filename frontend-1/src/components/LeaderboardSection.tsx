import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Trophy } from "lucide-react";
import "./LeaderboardSection.css";

interface LeaderboardEntry {
  rank: number;
  name: string;
  team: string;
  score: string;
}

const LEADERBOARD_ENTRIES: LeaderboardEntry[] = [
  { rank: 1, name: "Aarav Sharma", team: "Team Zenith", score: "95.5" },
  { rank: 2, name: "Diya Mehta", team: "Team Vanguard", score: "93.0" },
  { rank: 3, name: "Rohan Gupta", team: "Team Nexus", score: "91.5" },
  { rank: 4, name: "Sneha Iyer", team: "Team Innovators", score: "89.0" },
  { rank: 5, name: "Aditya Rao", team: "Team Visionaries", score: "87.5" },
];

function formatRank(rank: number): string {
  return String(rank).padStart(2, "0");
}

export function LeaderboardSection() {
  const [hoveredRank, setHoveredRank] = useState<number | null>(null);
  const [first, second, third] = LEADERBOARD_ENTRIES;
  const podiumOrder = [second, first, third].filter(Boolean) as LeaderboardEntry[];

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
              Ranked by cumulative round scores. Updated live across all active debate arenas.
            </p>
          </div>
        </header>

        {/* 3-Column Stepped Editorial Podium (2 - 1 - 3) */}
        <section aria-label="Top three performers podium" className="lb-podium-grid">
          {podiumOrder.map((entry) => {
            const tierClass =
              entry.rank === 1
                ? "lb-podium-card--first"
                : entry.rank === 2
                  ? "lb-podium-card--second"
                  : "lb-podium-card--third";

            return (
              <article key={entry.rank} className={`lb-podium-card ${tierClass}`}>
                <div className="lb-podium-top">
                  <div className="lb-podium-rank-group">
                    <span className="lb-podium-num">{formatRank(entry.rank)}</span>
                    <span className="lb-trophy-badge" aria-hidden="true">
                      <Trophy size={entry.rank === 1 ? 20 : 16} strokeWidth={2.2} />
                    </span>
                  </div>
                  {entry.rank === 1 ? (
                    <span className="lb-leader-tag">LEADING</span>
                  ) : (
                    <span className="lb-rank-pill">RANK {formatRank(entry.rank)}</span>
                  )}
                </div>

                <div className="lb-podium-info">
                  <h2 className="lb-podium-name">{entry.name}</h2>
                  <p className="lb-podium-team">{entry.team}</p>
                </div>

                <div className="lb-podium-footer">
                  <span className="lb-score-label">
                    {entry.rank === 1 ? "TOTAL SCORE" : "PTS"}
                  </span>
                  <span className="lb-podium-score">{entry.score}</span>
                </div>
              </article>
            );
          })}
        </section>

        {/* Full Standings Table with Layered Hover Animation */}
        <section aria-label="Full standings table" className="lb-standings">
          <div className="lb-standings-head">
            <span className="lb-standings-label">FULL STANDINGS</span>
            <span className="lb-standings-count">
              {LEADERBOARD_ENTRIES.length} ENTRIES <ArrowUpRight size={14} />
            </span>
          </div>

          <div className="lb-table-scroll">
            <div className="lb-grid-table" role="table" aria-label="Leaderboard standings">
              <div className="lb-grid-thead" role="rowgroup">
                <div className="lb-grid-tr lb-grid-tr--head" role="row">
                  <div className="lb-grid-th" role="columnheader">Rank</div>
                  <div className="lb-grid-th" role="columnheader">Participant</div>
                  <div className="lb-grid-th" role="columnheader">Team</div>
                  <div className="lb-grid-th lb-col-right" role="columnheader">Score</div>
                </div>
              </div>

              <div
                className="lb-grid-tbody"
                role="rowgroup"
                onMouseLeave={() => setHoveredRank(null)}
              >
                {LEADERBOARD_ENTRIES.map((entry, index) => {
                  const isFirst = entry.rank === 1;
                  const isHovered = hoveredRank === entry.rank;

                  return (
                    <motion.div
                      key={entry.rank}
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

                      <div className="lb-grid-td lb-cell-rank" role="cell">
                        <span className="lb-rank-num">
                          {isFirst ? (
                            <span aria-hidden="true" className="lb-rank-accent" />
                          ) : null}
                          {formatRank(entry.rank)}
                        </span>
                      </div>
                      <div className="lb-grid-td lb-cell-participant" role="cell">
                        {entry.name}
                      </div>
                      <div className="lb-grid-td lb-cell-team" role="cell">
                        {entry.team}
                      </div>
                      <div className="lb-grid-td lb-cell-score" role="cell">
                        {entry.score}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
