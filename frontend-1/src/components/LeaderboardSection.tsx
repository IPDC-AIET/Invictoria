import "./LeaderboardSection.css";

type MedalTier = "gold" | "silver" | "bronze";

interface LeaderboardEntry {
  rank: number;
  name: string;
  team: string;
  score: string;
  tier?: MedalTier;
}

const LEADERBOARD_ENTRIES: LeaderboardEntry[] = [
  { rank: 1, name: "Aarav Sharma", team: "Team Zenith", score: "95.5", tier: "gold" },
  { rank: 2, name: "Diya Mehta", team: "Team Vanguard", score: "93.0", tier: "silver" },
  { rank: 3, name: "Rohan Gupta", team: "Team Nexus", score: "91.5", tier: "bronze" },
  { rank: 4, name: "Sneha Iyer", team: "Team Innovators", score: "89.0" },
  { rank: 5, name: "Aditya Rao", team: "Team Visionaries", score: "87.5" },
];

const TIER_PALETTE: Record<MedalTier, { light: string; mid: string; dark: string; leaf: string }> = {
  gold: {
    light: "#fae17d",
    mid: "#e5b024",
    dark: "#c2840a",
    leaf: "#dfb040",
  },
  silver: {
    light: "#e2e8f0",
    mid: "#adb7c5",
    dark: "#7c8798",
    leaf: "#a3aebc",
  },
  bronze: {
    light: "#e6a77e",
    mid: "#c97a49",
    dark: "#9d572c",
    leaf: "#c67e50",
  },
};

function TrophyIcon() {
  return (
    <svg
      aria-hidden="true"
      className="lb-trophy-icon"
      fill="none"
      viewBox="0 0 36 36"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M11 6H25V15.5C25 19.366 21.866 22.5 18 22.5C14.134 22.5 11 19.366 11 15.5V6Z"
        fill="currentColor"
      />
      <path
        d="M11 8.5H7C5.89543 8.5 5 9.39543 5 10.5V12C5 14.4853 7.01472 16.5 9.5 16.5H11"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M25 8.5H29C30.1046 8.5 31 9.39543 31 10.5V12C31 14.4853 28.9853 16.5 26.5 16.5H25"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="16.2" y="21.5" width="3.6" height="5.5" fill="currentColor" />
      <path
        d="M12.5 27H23.5C24.3284 27 25 27.6716 25 28.5V30H11V28.5C11 27.6716 11.6716 27 12.5 27Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CrownIcon({ tier, className }: { tier: MedalTier; className: string }) {
  const palette = TIER_PALETTE[tier];

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 64 46"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M9 36L5 14L20 24L32 7L44 24L59 14L55 36H9Z"
        fill={palette.mid}
        stroke={palette.dark}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M32 7L44 24L59 14L55 36H32V7Z" fill={palette.dark} fillOpacity="0.22" />
      <rect
        x="8.5"
        y="36"
        width="47"
        height="6.5"
        rx="2.5"
        fill={palette.light}
        stroke={palette.dark}
        strokeWidth="1.5"
      />
      <circle cx="5" cy="12" r="2.8" fill={palette.light} stroke={palette.dark} strokeWidth="1.2" />
      <circle cx="32" cy="5.5" r="3.4" fill={palette.light} stroke={palette.dark} strokeWidth="1.2" />
      <circle cx="59" cy="12" r="2.8" fill={palette.light} stroke={palette.dark} strokeWidth="1.2" />
    </svg>
  );
}

function LaurelWreath({ tier, rank }: { tier: MedalTier; rank: number }) {
  const color = TIER_PALETTE[tier].leaf;

  return (
    <div className="lb-wreath-wrap">
      <svg
        aria-hidden="true"
        className="lb-wreath-svg"
        fill="none"
        viewBox="0 0 110 80"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Left branch */}
        <path
          d="M42 66C24 60 15 44 19 24C21 16 25 10 31 6"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="26" cy="12" rx="4.5" ry="7.8" transform="rotate(-24 26 12)" fill={color} />
        <ellipse cx="19" cy="21" rx="4.5" ry="7.8" transform="rotate(-46 19 21)" fill={color} />
        <ellipse cx="16" cy="32" rx="4.5" ry="7.8" transform="rotate(-68 16 32)" fill={color} />
        <ellipse cx="17" cy="43" rx="4.5" ry="7.8" transform="rotate(-92 17 43)" fill={color} />
        <ellipse cx="22" cy="53" rx="4.5" ry="7.8" transform="rotate(-116 22 53)" fill={color} />
        <ellipse cx="32" cy="61" rx="4.4" ry="7.4" transform="rotate(-138 32 61)" fill={color} />

        <ellipse cx="31" cy="21" rx="3.8" ry="6.5" transform="rotate(14 31 21)" fill={color} />
        <ellipse cx="26" cy="31" rx="3.8" ry="6.5" transform="rotate(-6 26 31)" fill={color} />
        <ellipse cx="26" cy="42" rx="3.8" ry="6.5" transform="rotate(-26 26 42)" fill={color} />
        <ellipse cx="30" cy="52" rx="3.8" ry="6.5" transform="rotate(-48 30 52)" fill={color} />

        {/* Right branch */}
        <path
          d="M68 66C86 60 95 44 91 24C89 16 85 10 79 6"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="84" cy="12" rx="4.5" ry="7.8" transform="rotate(24 84 12)" fill={color} />
        <ellipse cx="91" cy="21" rx="4.5" ry="7.8" transform="rotate(46 91 21)" fill={color} />
        <ellipse cx="94" cy="32" rx="4.5" ry="7.8" transform="rotate(68 94 32)" fill={color} />
        <ellipse cx="93" cy="43" rx="4.5" ry="7.8" transform="rotate(92 93 43)" fill={color} />
        <ellipse cx="88" cy="53" rx="4.5" ry="7.8" transform="rotate(116 88 53)" fill={color} />
        <ellipse cx="78" cy="61" rx="4.4" ry="7.4" transform="rotate(138 78 61)" fill={color} />

        <ellipse cx="79" cy="21" rx="3.8" ry="6.5" transform="rotate(-14 79 21)" fill={color} />
        <ellipse cx="84" cy="31" rx="3.8" ry="6.5" transform="rotate(6 84 31)" fill={color} />
        <ellipse cx="84" cy="42" rx="3.8" ry="6.5" transform="rotate(26 84 42)" fill={color} />
        <ellipse cx="80" cy="52" rx="3.8" ry="6.5" transform="rotate(48 80 52)" fill={color} />
      </svg>
      <span className={`lb-wreath-rank lb-wreath-rank--${tier}`}>{rank}</span>
    </div>
  );
}

const SLOT_MODIFIERS: Record<number, string> = {
  1: "lb-podium-slot--first",
  2: "lb-podium-slot--second",
  3: "lb-podium-slot--third",
};

export function LeaderboardSection() {
  const podiumEntries = LEADERBOARD_ENTRIES.slice(0, 3);

  return (
    <main className="page_main lb-section" aria-labelledby="leaderboard-heading">
      <div aria-hidden="true" className="lb-deco lb-deco--left" />
      <div aria-hidden="true" className="lb-deco lb-deco--right" />

      <div className="lb-container">
        <header className="lb-header">
          <div className="lb-trophy-divider">
            <span className="lb-divider-line" />
            <TrophyIcon />
            <span className="lb-divider-line lb-divider-line--right" />
          </div>
          <h1 id="leaderboard-heading" className="lb-title">
            Leaderboard
          </h1>
          <p className="lb-subtitle">Top Performers of the Tech Debate</p>
        </header>

        <section aria-label="Top three performers podium" className="lb-podium">
          {podiumEntries.map((entry) => {
            const tier = entry.tier ?? "gold";
            const slotClass = SLOT_MODIFIERS[entry.rank] ?? "";

            return (
              <article key={entry.rank} className={`lb-podium-slot ${slotClass}`}>
                <div className="lb-podium-card-wrap">
                  <CrownIcon tier={tier} className="lb-card-crown" />
                  <div className="lb-podium-card">
                    <LaurelWreath tier={tier} rank={entry.rank} />
                    <h2 className="lb-participant-name">{entry.name}</h2>
                    <p className="lb-team-name">{entry.team}</p>
                    <div className="lb-score-pill" aria-label={`Score ${entry.score}`}>
                      {entry.score}
                    </div>
                  </div>
                  <div aria-hidden="true" className="lb-pedestal" />
                </div>
              </article>
            );
          })}
        </section>

        <section aria-label="Full standings table" className="lb-table-card">
          <div className="lb-table-scroll">
            <table className="lb-table">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Participant</th>
                  <th scope="col">Team</th>
                  <th scope="col">Score</th>
                </tr>
              </thead>
              <tbody>
                {LEADERBOARD_ENTRIES.map((entry) => (
                  <tr key={entry.rank}>
                    <td>
                      <span className="lb-rank-cell">
                        {entry.tier ? (
                          <CrownIcon tier={entry.tier} className="lb-rank-crown" />
                        ) : (
                          <span aria-hidden="true" className="lb-rank-spacer" />
                        )}
                        <span>{entry.rank}</span>
                      </span>
                    </td>
                    <td className="lb-participant-cell">{entry.name}</td>
                    <td className="lb-team-cell">{entry.team}</td>
                    <td className="lb-score-cell">{entry.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
