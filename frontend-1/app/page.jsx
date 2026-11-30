import Link from "next/link";
import { ArrowUpRight, CalendarDays, Play, Trophy } from "lucide-react";
import ServicesAccordion from "../src/components/site/ServicesAccordion";
import ProjectCard from "../src/components/site/ProjectCard";
import TestimonialsCarousel from "../src/components/site/TestimonialsCarousel";
import {
  EVENT_STATS,
  FEATURED_ROUNDS,
  SERVICES,
  SITE_METADATA,
  TEAM_STREAMS,
  TIMELINE,
} from "../src/data/content";

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-[#161716]/10">
        <div className="mx-auto grid max-w-[1380px] gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <span className="mb-6 block font-mono text-xs uppercase tracking-widest text-[#817f79]">
              // {SITE_METADATA.location}
            </span>
            <h1 className="u-text-display max-w-4xl text-[#161716]">
              Technical debate, <span className="text-[#ff4500]">worth watching.</span>
            </h1>
            <p className="mt-8 max-w-2xl text-lg font-medium leading-relaxed text-[#817f79] sm:text-xl">
              {SITE_METADATA.subheadline} Fifteen contributors across three tracks put their architecture,
              interfaces and data models on the line — live.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link href="/register" className="btn-primary text-base font-bold">
                Register your team
                <ArrowUpRight className="ml-2 h-4 w-4" />
              </Link>
              <Link href="/leaderboard" className="btn-secondary text-base font-bold">
                See the leaderboard
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-10 gap-y-4 border-t border-[#161716]/10 pt-6">
              {EVENT_STATS.slice(0, 3).map((stat) => (
                <div key={stat.label}>
                  <div className="text-3xl font-extrabold tracking-tight text-[#161716]">{stat.value}</div>
                  <div className="font-mono text-xs uppercase text-[#817f79]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#161716]/10 bg-[#eae9e5]">
              <img src="/mascot.png" alt="Invictoria mascot" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161716]/75 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between text-white">
                <div>
                  <div className="font-mono text-xs uppercase tracking-widest text-white/70">Main stage</div>
                  <div className="text-2xl font-bold tracking-tight">One room. Every track.</div>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ff4500]">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden border-b border-[#161716]/10 py-5">
        <div className="animate-marquee">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {TEAM_STREAMS.map((stream) => (
                <span
                  key={`${copy}-${stream}`}
                  className="whitespace-nowrap px-8 font-mono text-xs font-semibold uppercase tracking-widest text-[#161716]/70"
                >
                  {stream} <span className="ml-8 text-[#ff4500]">✳</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
          {EVENT_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#161716]/5 bg-[#eae9e5]/60 p-6 sm:p-8"
            >
              <div className="text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">{stat.value}</div>
              <div className="mt-1 font-mono text-xs uppercase tracking-wider text-[#817f79]">{stat.label}</div>
              <div className="mt-2 text-xs text-[#817f79]">{stat.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="mb-12 max-w-3xl">
          <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
            // The three tracks
          </span>
          <h2 className="u-text-headline text-[#161716]">
            Every layer of the platform, <span className="text-[#ff4500]">on the record.</span>
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-[#817f79]">
            Backend, frontend and database teams don&apos;t just ship — they defend what they shipped.
          </p>
        </div>
        <ServicesAccordion services={SERVICES} />
      </section>

      <section id="rounds" className="border-y border-[#161716]/10 bg-[#fafafa] py-16 sm:py-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
          <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-3xl">
              <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
                // Rounds
              </span>
              <h2 className="u-text-headline text-[#161716]">Featured rounds</h2>
              <p className="mt-6 text-lg leading-relaxed text-[#817f79]">
                The views are nice. What matters is who held their argument together when the panel pushed back.
              </p>
            </div>
            <Link href="/launches" className="btn-secondary shrink-0 text-sm font-bold">
              All rounds <ArrowUpRight className="ml-2 h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURED_ROUNDS.slice(0, 6).map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
              // Two days
            </span>
            <h2 className="u-text-headline text-[#161716]">The run of show.</h2>
            <p className="mt-6 text-lg leading-relaxed text-[#817f79]">
              Registration to grand final — here&apos;s how Invictoria unfolds across 4–5 December.
            </p>
            <Link href="/work-with-us" className="mt-8 inline-flex items-center gap-1.5 text-sm font-bold hover:text-[#ff4500]">
              Plan your visit <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {TIMELINE.map((item) => (
              <div
                key={item.day}
                className="flex flex-col gap-4 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
              >
                <div className="flex items-center gap-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#ff4500] text-white">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-mono text-xs uppercase text-[#817f79]">
                      {item.day} · {item.date}
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-[#161716] sm:text-2xl">{item.title}</h3>
                  </div>
                </div>
                <p className="max-w-md text-sm leading-relaxed text-[#817f79]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[#161716]/10 bg-[#fafafa] py-16 sm:py-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
          <div className="mb-12 max-w-3xl">
            <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
              // From the room
            </span>
            <h2 className="u-text-headline text-[#161716]">What people said after.</h2>
          </div>
          <TestimonialsCarousel />
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#161716] p-8 text-[#fefcf6] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#817f79]">
              <Trophy className="h-4 w-4 text-[#ff4500]" />
              <span>Leaderboard is live</span>
            </div>
            <h3 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">
              See who&apos;s leading the room.
            </h3>
            <p className="max-w-lg text-base text-[#817f79]">
              Scores update as rounds close. Follow the standings across backend, frontend and database tracks.
            </p>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex shrink-0 items-center gap-2 rounded bg-[#ff4500] px-8 py-4 text-lg font-bold text-white transition-all hover:bg-white hover:text-[#161716]"
          >
            Open leaderboard <ArrowUpRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
