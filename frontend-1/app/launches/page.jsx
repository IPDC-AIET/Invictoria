import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";
import ProjectCard from "../../src/components/site/ProjectCard";
import { ALL_ROUNDS, EVENT_STATS } from "../../src/data/content";

export const metadata = {
  title: "Invictoria | Rounds & Results",
  description: "Every round of the Invictoria technical debate competition at IPDC, 4–5 December.",
};

export default function RoundsPage() {
  return (
    <>
      <section className="border-b border-[#161716]/10">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
          <span className="mb-6 block font-mono text-xs uppercase tracking-widest text-[#817f79]">
            // Rounds & results
          </span>
          <h1 className="u-text-display max-w-5xl text-[#161716]">
            Every round. <span className="text-[#ff4500]">Every argument.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-[#817f79] sm:text-xl">
            Openings, technical pitches, interface defending, rebuttals and the grand final — the full run of
            show, one card at a time.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#161716]/5 bg-[#eae9e5]/60 p-6 sm:grid-cols-4 sm:gap-6 sm:p-8">
          {EVENT_STATS.map((stat) => (
            <div key={stat.label}>
              <div className="font-mono text-xs uppercase text-[#817f79]">{stat.label}</div>
              <div className="mt-1 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">{stat.value}</div>
              <div className="mt-0.5 text-xs text-[#817f79]">{stat.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ALL_ROUNDS.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#161716] p-8 text-[#fefcf6] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#817f79]">
              <Trophy className="h-4 w-4 text-[#ff4500]" />
              <span>Scores are live</span>
            </div>
            <h2 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">Who won each round?</h2>
            <p className="max-w-lg text-base text-[#817f79]">
              The standings update after every decision. See where your team lands.
            </p>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex shrink-0 items-center gap-2 rounded bg-[#ff4500] px-8 py-4 text-lg font-bold text-white transition-all hover:bg-white hover:text-[#161716]"
          >
            Leaderboard <ArrowUpRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
