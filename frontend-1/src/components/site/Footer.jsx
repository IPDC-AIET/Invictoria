"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { NAV_LINKS, PLATFORM_LINKS, SITE_METADATA, TEAM_STREAMS } from "../../data/content";

export default function Footer() {
  const [localTime, setLocalTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const time = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date());
      setLocalTime(`${time} IST`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="w-full bg-[#161716] pb-12 pt-20 text-[#fefcf6] transition-colors">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
        <div className="mb-16 border-b border-[#fefcf6]/15 pb-16">
          <div className="max-w-4xl">
            <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-[#817f79]">
              // Ready for the stage
            </span>
            <h2 className="mb-8 text-4xl font-bold leading-[1.05] tracking-tight text-[#fefcf6] sm:text-6xl md:text-7xl">
              Bring your best argument. <br className="hidden sm:inline" />
              <span className="text-[#ff4500]">We&apos;ll bring the stage.</span>
            </h2>

            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded bg-[#ff4500] px-7 py-4 text-lg font-bold text-white transition-all hover:bg-white hover:text-[#161716]"
              >
                <span>Register your team</span>
                <ArrowUpRight className="h-5 w-5" />
              </Link>

              <div className="text-sm font-semibold text-[#817f79]">
                Questions first?{" "}
                <a
                  href={`mailto:${SITE_METADATA.email}`}
                  className="ml-1 font-mono text-[#fefcf6] underline hover:text-[#ff4500]"
                >
                  {SITE_METADATA.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 border-b border-[#fefcf6]/10 pb-16 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="mb-4 flex items-center gap-2 text-2xl font-bold text-white">
              <img
                src="/mascot.png"
                alt="Invictoria mascot"
                className="h-10 w-auto object-contain brightness-0 invert"
              />
              <span>Invictoria</span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-[#817f79]">
              Technical debate competition at IPDC — where backend, frontend and database teams defend
              their decisions live.
            </p>
          </div>

          <div>
            <div className="mb-4 font-mono text-xs uppercase tracking-wider text-[#817f79]">Platform</div>
            <ul className="space-y-2.5">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm font-semibold text-[#fefcf6]/80 transition-colors hover:text-[#ff4500]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-4 font-mono text-xs uppercase tracking-wider text-[#817f79]">Explore</div>
            <ul className="space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm font-semibold text-[#fefcf6]/80 transition-colors hover:text-[#ff4500]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/work-with-us" className="text-sm font-semibold text-[#ff4500] hover:underline">
                  Contact us →
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="mb-4 font-mono text-xs uppercase tracking-wider text-[#817f79]">On the floor</div>
            <div className="mb-4 flex flex-wrap gap-2">
              {TEAM_STREAMS.slice(0, 6).map((stream) => (
                <span
                  key={stream}
                  className="rounded border border-white/10 bg-[#fefcf6]/5 px-2 py-1 font-mono text-[11px] text-[#fefcf6]/70"
                >
                  {stream}
                </span>
              ))}
            </div>
            <div className="rounded border border-white/5 bg-[#fefcf6]/5 p-3 font-mono text-xs text-[#817f79]">
              <div className="mb-1 flex items-center gap-1.5 text-emerald-400">
                <span className="inline-block h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                <span>Live event time</span>
              </div>
              <div>{localTime || "IST"}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-8 font-mono text-xs text-[#817f79] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span>Invictoria · IPDC 4–5 December</span>
            <span>•</span>
            <button
              onClick={scrollToTop}
              className="flex cursor-pointer items-center gap-1 transition-colors hover:text-white"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5 text-[#ff4500]" />
            </button>
          </div>
          <div>© {new Date().getFullYear()} Invictoria. All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
}
