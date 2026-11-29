import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { EVENT_STATS, TIMELINE } from "../../src/data/content";

export const metadata = {
  title: "About Invictoria | IPDC Technical Debate Competition",
  description:
    "Invictoria is built by 15 contributors across backend, frontend and database teams for IPDC, 4–5 December.",
};

const TEAMS = [
  {
    id: "backend",
    label: "// Team 01",
    name: "Backend",
    size: "07",
    summary: "APIs, auth, payments, competition logic, scores and deployment.",
    members: [
      "D1 · Lead, setup & auth",
      "D2 · Teams & approval",
      "D3 · Payment proof",
      "D4 · Competition & rounds",
      "D5 · Scores & leaderboard",
      "D6 · Announcements & common APIs",
      "D7 · QA, integration & deployment",
    ],
  },
  {
    id: "frontend",
    label: "// Team 02",
    name: "Frontend",
    size: "04",
    summary: "App shell, team and payment screens, competition views and shared styles.",
    members: [
      "F1 · Lead, shell & API client",
      "F2 · Teams & payments screens",
      "F3 · Competition, scores & announcements",
      "F4 · QA, styles & deployment",
    ],
  },
  {
    id: "database",
    label: "// Team 03",
    name: "Database",
    size: "04",
    summary: "Topics, teams, rounds, scores and the canonical platform schema.",
    members: ["DB1 · akash · Topics & admin", "DB2 · avin · Teams", "DB3 · soham · Rounds & matches", "DB4 · manju · Scores & leaderboard"],
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-[#161716]/10">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
          <span className="mb-6 block font-mono text-xs uppercase tracking-widest text-[#817f79]">
            // About Invictoria
          </span>
          <h1 className="u-text-display max-w-5xl text-[#161716]">
            Built by 15 people. <span className="text-[#ff4500]">Defended by every team.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-[#817f79] sm:text-xl">
            Invictoria started with a simple idea: a technical competition should reward the decisions behind
            the code, not just the code itself. At IPDC on 4–5 December, three teams put their work on the
            record and answer for it in public.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
          {EVENT_STATS.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-6 sm:p-8">
              <div className="text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">{stat.value}</div>
              <div className="mt-1 font-mono text-xs uppercase text-[#817f79]">{stat.label}</div>
              <div className="mt-2 text-xs text-[#817f79]">{stat.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-[#161716]/10 bg-[#fafafa] py-16 sm:py-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
          <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-3xl">
              <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
                // The people
              </span>
              <h2 className="u-text-headline text-[#161716]">Three teams, one competition.</h2>
              <p className="mt-6 text-lg leading-relaxed text-[#817f79]">
                Every path in the repository has an owner. Every owner has a seat on the floor.
              </p>
            </div>
            <Link href="/competition" className="btn-secondary shrink-0 text-sm font-bold">
              See competition <ArrowUpRight className="ml-2 h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {TEAMS.map((team) => (
              <div key={team.id} className="rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-6 sm:p-8">
                <div className="mb-6 flex items-start justify-between">
                  <div>
                    <div className="font-mono text-xs uppercase tracking-widest text-[#817f79]">{team.label}</div>
                    <h3 className="mt-2 text-3xl font-bold tracking-tight text-[#161716]">{team.name}</h3>
                  </div>
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#ff4500] text-lg font-bold text-white">
                    {team.size}
                  </span>
                </div>
                <p className="mb-6 text-sm font-medium leading-relaxed text-[#817f79]">{team.summary}</p>
                <ul className="space-y-2 border-t border-[#161716]/10 pt-5">
                  {team.members.map((member) => (
                    <li key={member} className="flex items-center gap-2 text-sm font-semibold text-[#161716]">
                      <Users className="h-3.5 w-3.5 shrink-0 text-[#ff4500]" />
                      {member}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
              // The schedule
            </span>
            <h2 className="u-text-headline text-[#161716]">Two days on the floor.</h2>
          </div>
          <div className="space-y-4 lg:col-span-7">
            {TIMELINE.map((item) => (
              <div key={item.day} className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-6 sm:p-8">
                <div className="font-mono text-xs uppercase text-[#817f79]">
                  {item.day} · {item.date}
                </div>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#161716]">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#817f79]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#161716] p-8 text-[#fefcf6] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <h3 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">Want to be part of it?</h3>
            <p className="max-w-lg text-base text-[#817f79]">
              Register a team, follow the rounds, or just come for the grand final.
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
