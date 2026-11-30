import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Trophy, TrendingUp, Users } from "lucide-react";
import { LEADERBOARD_DATA } from "../../src/data/content";

export const metadata = {
  title: "Leaderboard | Invictoria",
  description: "Live team standings for the Invictoria technical debate competition at IPDC.",
};

export default function LeaderboardPage() {
  return (
    <>
      <section className="border-b border-[#161716]/10">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-6 inline-flex items-center gap-2 rounded bg-[#eae9e5] px-3 py-1 font-mono text-xs uppercase tracking-wider text-[#161716]">
            <Trophy className="h-3.5 w-3.5 text-[#ff4500]" />
            <span>Team standings · IPDC</span>
          </div>

          <h1 className="u-text-display max-w-5xl text-[#161716]">
            Competition <span className="text-[#ff4500]">leaderboard.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-[#817f79] sm:text-xl">
            The demos are nice. What matters is who held the argument together under pressure. Here&apos;s how
            every team stands after the rounds.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#161716]/5 bg-[#eae9e5]/60 p-6 sm:grid-cols-4 sm:gap-6 sm:p-8">
          <div>
            <div className="mb-1 flex items-center gap-1.5 font-mono text-xs uppercase text-[#817f79]">
              <Trophy className="h-3.5 w-3.5 text-[#ff4500]" /> Top score
            </div>
            <div className="text-3xl font-bold tracking-tight text-[#ff4500] sm:text-4xl">94.5</div>
            <div className="mt-0.5 text-xs text-[#817f79]">Team Vector</div>
          </div>
          <div>
            <div className="mb-1 flex items-center gap-1.5 font-mono text-xs uppercase text-[#817f79]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#ff4500]" /> Rounds closed
            </div>
            <div className="text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">05</div>
            <div className="mt-0.5 text-xs text-[#817f79]">Across three tracks</div>
          </div>
          <div>
            <div className="mb-1 flex items-center gap-1.5 font-mono text-xs uppercase text-[#817f79]">
              <Users className="h-3.5 w-3.5 text-[#ff4500]" /> Teams ranked
            </div>
            <div className="text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">06</div>
            <div className="mt-0.5 text-xs text-[#817f79]">Backend, frontend & database</div>
          </div>
          <div>
            <div className="mb-1 flex items-center gap-1.5 font-mono text-xs uppercase text-[#817f79]">
              <TrendingUp className="h-3.5 w-3.5 text-[#ff4500]" /> Avg. score
            </div>
            <div className="text-3xl font-bold tracking-tight text-[#ff4500] sm:text-4xl">86.9</div>
            <div className="mt-0.5 text-xs text-[#817f79]">Across all rounds</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="space-y-4">
          {LEADERBOARD_DATA.map((entry) => (
            <div
              key={entry.client}
              className="group flex flex-col justify-between gap-6 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-6 transition-all duration-200 hover:border-[#161716]/30 hover:bg-[#eae9e5]/80 sm:p-8 md:flex-row md:items-center"
            >
              <div className="flex items-start gap-5 sm:items-center sm:gap-6">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-xl font-bold sm:text-2xl ${
                    entry.rank === 1
                      ? "bg-[#ff4500] text-white"
                      : entry.rank === 2
                        ? "bg-[#161716] text-white"
                        : entry.rank === 3
                          ? "bg-[#817f79] text-white"
                          : "bg-[#eae9e5] text-[#161716]"
                  }`}
                >
                  #{entry.rank}
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-bold text-[#161716] transition-colors group-hover:text-[#ff4500] sm:text-3xl">
                      {entry.client}
                    </h2>
                    <span className="rounded bg-[#eae9e5] px-2 py-0.5 font-mono text-xs text-[#817f79]">
                      {entry.category}
                    </span>
                    <span className="rounded bg-[#ff4500]/10 px-2 py-0.5 font-mono text-xs font-semibold text-[#ff4500]">
                      {entry.badge}
                    </span>
                  </div>
                  <p className="max-w-xl text-sm leading-relaxed text-[#817f79]">{entry.highlight}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-6 border-t border-[#161716]/10 pt-4 sm:gap-10 md:border-t-0 md:pt-0">
                <div>
                  <div className="font-mono text-xs uppercase text-[#817f79]">Score</div>
                  <div className="text-2xl font-bold text-[#ff4500] sm:text-3xl">{entry.score}</div>
                </div>
                <div>
                  <div className="font-mono text-xs uppercase text-[#817f79]">Wins</div>
                  <div className="text-2xl font-bold text-[#161716] sm:text-3xl">{entry.wins}</div>
                </div>
                <div className="hidden sm:block">
                  <div className="font-mono text-xs uppercase text-[#817f79]">Impact</div>
                  <div className="text-sm font-semibold text-[#161716]">{entry.impact}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#161716] p-8 text-[#fefcf6] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <h2 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">Want your team up here?</h2>
            <p className="max-w-lg text-base text-[#817f79]">
              Registration is open for IPDC, 4–5 December. Bring an argument worth defending.
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex shrink-0 items-center gap-2 rounded bg-[#ff4500] px-8 py-4 text-lg font-bold text-white transition-all hover:bg-white hover:text-[#161716]"
          >
            Register team <ArrowUpRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
