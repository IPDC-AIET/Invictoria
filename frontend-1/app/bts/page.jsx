import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { BTS_VIDEOS } from "../../src/data/content";

export const metadata = {
  title: "Invictoria | Behind the Scenes",
  description: "How the Invictoria competition floor came together, from schema prep to grand final.",
};

export default function BtsPage() {
  return (
    <>
      <section className="border-b border-[#161716]/10">
        <div className="mx-auto grid max-w-[1380px] gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <span className="mb-6 block font-mono text-xs uppercase tracking-widest text-[#817f79]">
              // Behind the scenes
            </span>
            <h1 className="u-text-display text-[#161716]">BTS<span className="text-[#ff4500]">.</span></h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-[#817f79] sm:text-xl">
              How fifteen contributors got an entire competition ready for the stage — the schema arguments,
              the interface prep, and the rebuttals nobody saw coming.
            </p>
            <div className="mt-8 font-mono text-xs uppercase tracking-wider text-[#817f79]">
              IPDC · 4–5 December · © 2026
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#161716]/10 bg-[#161716]">
              <Image
                src="https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1200&q=80"
                alt="Invictoria stage preparation"
                fill
                className="object-cover opacity-80"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ff4500] text-white">
                  <Play className="ml-1 h-6 w-6 fill-current" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mb-12 max-w-3xl">
          <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#ff4500]">
            // From the feed
          </span>
          <h2 className="u-text-headline text-[#161716]">How it came together.</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {BTS_VIDEOS.map((video) => (
            <a
              key={video.id}
              href={video.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="group overflow-hidden rounded-2xl border border-[#161716]/10 bg-[#fafafa] transition-all hover:border-[#161716]/30 hover:shadow-lg"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-[#161716]">
                <Image
                  src={video.thumbnail}
                  alt={video.title}
                  fill
                  className="object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <span className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#161716] transition-colors group-hover:bg-[#ff4500] group-hover:text-white">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
              </div>
              <div className="p-5">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase text-[#817f79]">
                  <span>{video.views}</span>
                  <span>{video.duration}</span>
                </div>
                <h3 className="text-lg font-bold leading-snug tracking-tight text-[#161716] group-hover:text-[#ff4500]">
                  {video.title}
                </h3>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#161716] p-8 text-[#fefcf6] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <h2 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">See the results on stage.</h2>
            <p className="max-w-lg text-base text-[#817f79]">The prep is over — here&apos;s what the judges decided.</p>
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
