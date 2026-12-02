"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowUp } from "lucide-react";
import { SITE_METADATA, NAV_LINKS } from "@/data/content";

export default function Footer() {
  const [localTime, setLocalTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      };
      const timeStr = new Intl.DateTimeFormat("en-US", options).format(now);
      const dateStr = now.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
      setLocalTime(`${timeStr} ${dateStr} (UTC+05:30)`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="w-full bg-[#161716] text-[#fefcf6] pt-20 pb-12 transition-colors">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
        {/* Big CTA Section in Footer */}
        <div className="border-b border-[#fefcf6]/15 pb-16 mb-16">
          <div className="max-w-4xl">
            <span className="text-xs font-mono uppercase tracking-widest text-[#817f79] mb-4 block">
              {"// Ready to build"}
            </span>
            <h2 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#fefcf6] leading-[1.05] mb-8">
              Create content people <br className="hidden sm:inline" />
              <span className="text-[#ff4500]">want to watch</span>
            </h2>

            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-[#ff4500] text-white px-7 py-4 rounded font-bold text-lg hover:bg-white hover:text-[#161716] transition-all"
              >
                <span>Register NOW</span>
                <ArrowUpRight className="w-5 h-5" />
              </Link>

              <div className="text-sm font-semibold text-[#817f79]">
                Prefer email instead?{" "}
                <a
                  href={`mailto:${SITE_METADATA.email}?subject=Shortscut%20Project%20Inquiry`}
                  className="text-[#fefcf6] underline hover:text-[#ff4500] transition-colors ml-1 font-mono"
                >
                  {SITE_METADATA.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Footer Columns */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 pb-16 border-b border-[#fefcf6]/10">
          {/* Col 1: Brand Info */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 text-2xl font-bold text-white mb-4">
              <img src="/logo.png" alt="Logo" className="h-10 w-auto object-contain brightness-0 invert" />
            </div>
            <p className="text-sm text-[#817f79] leading-relaxed max-w-xs">
              Launch videos and social content for fast-growing tech startups and established brands.
            </p>
          </div>

          {/* Col 2: Navigation */}
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#817f79] mb-4">
              Navigation
            </div>
            <ul className="space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm font-semibold text-[#fefcf6]/80 hover:text-[#ff4500] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/work-with-us"
                  className="text-sm font-semibold text-[#ff4500] hover:underline"
                >
                  Work with us →
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Socials */}
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#817f79] mb-4">
              Socials
            </div>
            <ul className="space-y-2.5">
              <li>
                <a
                  href={SITE_METADATA.socials.x}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-[#fefcf6]/80 hover:text-[#ff4500] transition-colors inline-flex items-center gap-1"
                >
                  <span>X (Twitter)</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#817f79]" />
                </a>
              </li>
              <li>
                <a
                  href={SITE_METADATA.socials.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-[#fefcf6]/80 hover:text-[#ff4500] transition-colors inline-flex items-center gap-1"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#817f79]" />
                </a>
              </li>
              <li>
                <a
                  href={SITE_METADATA.socials.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-[#fefcf6]/80 hover:text-[#ff4500] transition-colors inline-flex items-center gap-1"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#817f79]" />
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Headquarters */}
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#817f79] mb-4">
              Headquarters
            </div>
            <div className="text-sm font-semibold text-white mb-2">
              {SITE_METADATA.location}
            </div>
            <div className="text-xs font-mono text-[#817f79] bg-[#fefcf6]/5 p-3 rounded border border-white/5">
              <div className="flex items-center gap-1.5 text-emerald-400 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                <span>Live Studio Time</span>
              </div>
              <div>{localTime || "IST Local Time"}</div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#817f79]">
          <div className="flex items-center gap-4">
            <span>Website version 3.0</span>
            <span>•</span>
            <button
              onClick={scrollToTop}
              className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5 text-[#ff4500]" />
            </button>
          </div>

          <div>
            © {new Date().getFullYear()} All rights reserved, Shortscut Inc.
          </div>
        </div>
      </div>
    </footer>
  );
}
