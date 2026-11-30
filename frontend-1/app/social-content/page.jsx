import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import ProjectCard from "../../src/components/site/ProjectCard";
import { ALL_HIGHLIGHTS, TEAM_STREAMS } from "../../src/data/content";

export const metadata = {
  title: "Invictoria | Highlights",
  description: "Short-form highlights and stage clips from the Invictoria technical debate competition.",
};

export default function HighlightsPage() {
  return (
    <>
      <section className="border-b border-[#161716]/10">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
          <span className="mb-6 block font-mono text-xs uppercase tracking-widest text-[#817f79]">
            // Highlights
          </span>
          <h1 className="u-text-display max-w-5xl text-[#161716]">
            Moments worth <span className="text-[#ff4500]">replaying.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-[#817f79] sm:text-xl">
            The hooks, the comebacks and the room reactions. Short cuts from the competition floor that kept
            the argument going long after the round ended.
          </p>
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
        <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
              // From the feed
            </span>
            <h2 className="u-text-headline text-[#161716]">Stage clips & short cuts.</h2>
            <p className="mt-6 text-lg leading-relaxed text-[#817f79]">
              Hover a card to preview a round, or open it for the full clip.
            </p>
          </div>
          <Link href="/launches" className="btn-secondary shrink-0 text-sm font-bold">
            All rounds <ArrowUpRight className="ml-2 h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ALL_HIGHLIGHTS.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#161716] p-8 text-[#fefcf6] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 font-mono text-xs uppercase tracking-widest text-[#817f79]">// More behind the curtain</div>
            <h2 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">Go behind the scenes.</h2>
            <p className="max-w-lg text-base text-[#817f79]">
              Prep, panel notes and the decisions that shaped each round.
            </p>
          </div>
          <Link
            href="/bts"
            className="inline-flex shrink-0 items-center gap-2 rounded bg-[#ff4500] px-8 py-4 text-lg font-bold text-white transition-all hover:bg-white hover:text-[#161716]"
          >
            Watch BTS <Play className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
