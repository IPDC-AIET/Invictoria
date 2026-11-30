"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_LINKS, SITE_METADATA } from "../../data/content";

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localTime, setLocalTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      setLocalTime(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Kolkata",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(new Date()),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#161716]/5 bg-[#fefcf6]/90 backdrop-blur-md transition-all">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-4 sm:h-20 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2 text-xl font-bold tracking-tight text-[#161716] transition-opacity hover:opacity-85 sm:text-2xl"
          >
            <img src="/mascot.png" alt="Invictoria mascot" className="h-9 w-auto object-contain" />
            <span>Invictoria</span>
          </Link>

          <div className="hidden items-center gap-2 border-l border-[#161716]/10 pl-3 font-mono text-xs text-[#817f79] lg:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <span>IPDC · IST {localTime || "--:--"}</span>
          </div>
        </div>

        <nav className="hidden items-center gap-1 rounded-md border border-[#161716]/5 bg-[#eae9e5]/60 p-1.5 md:flex sm:gap-2">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative flex items-center gap-1.5 rounded-[3px] px-3.5 py-1.5 text-sm font-semibold tracking-tight transition-all ${
                  isActive
                    ? "bg-[#fefcf6] font-bold text-[#161716] shadow-sm"
                    : "text-[#161716]/80 hover:text-[#ff4500]"
                }`}
              >
                {isActive && <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#ff4500]" />}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/register" className="btn-primary px-4 py-2 text-sm font-bold shadow-none">
            Register team
          </Link>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-10 w-10 flex-col items-center justify-center rounded-md bg-[#eae9e5] p-2 text-[#161716] focus:outline-none md:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            <span
              className={`h-0.5 w-5 bg-current transition-all duration-300 ${
                mobileMenuOpen ? "translate-y-1.5 rotate-45" : ""
              }`}
            />
            <span
              className={`my-1 h-0.5 w-5 bg-current transition-all duration-300 ${
                mobileMenuOpen ? "opacity-0" : ""
              }`}
            />
            <span
              className={`h-0.5 w-5 bg-current transition-all duration-300 ${
                mobileMenuOpen ? "-translate-y-1.5 -rotate-45" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="flex flex-col gap-4 border-b border-[#161716]/10 bg-[#fefcf6] px-6 py-6 md:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded px-3 py-2 text-lg font-semibold ${
                    isActive
                      ? "bg-[#eae9e5] font-bold text-[#ff4500]"
                      : "text-[#161716] hover:bg-[#eae9e5]/50"
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="rounded bg-[#ff4500] px-2 py-0.5 font-mono text-xs uppercase text-white">
                      Active
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 border-t border-[#161716]/10 pt-4">
            <div className="font-mono text-xs text-[#817f79]">
              {SITE_METADATA.location} · IST {localTime || "GMT+5:30"}
            </div>
            <div className="flex gap-4 text-sm font-semibold text-[#161716]/70">
              <a href={SITE_METADATA.socials.x} target="_blank" rel="noreferrer" className="hover:text-[#ff4500]">
                X
              </a>
              <a
                href={SITE_METADATA.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#ff4500]"
              >
                Instagram
              </a>
              <a
                href={SITE_METADATA.socials.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#ff4500]"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
