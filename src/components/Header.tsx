"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS, SITE_METADATA } from "@/data/content";

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localTime, setLocalTime] = useState("");

  // Update Local Time display matching live reference
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      };
      const timeStr = new Intl.DateTimeFormat("en-US", options).format(now);
      setLocalTime(timeStr);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#fefcf6]/90 backdrop-blur-md border-b border-[#161716]/5 transition-all">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        {/* Left: Logo */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 group font-bold tracking-tight text-xl sm:text-2xl text-[#161716] hover:opacity-85 transition-opacity"
          >
            <img
              src="/logo.png"
              alt="Invictoria"
              className="w-auto object-contain"
              style={{ height: 36, width: "auto", maxWidth: 120, objectFit: "contain" }}
            />
            <span className="hidden sm:inline">Invictoria</span>
          </Link>

          {/* Live time indicator */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-mono text-[#817f79] pl-3 border-l border-[#161716]/10">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Mijar {localTime || "IST"}</span>
          </div>
        </div>

        {/* Center: Desktop Navigation Links */}
        <nav className="hidden! md:flex! items-center gap-1 sm:gap-2 bg-[#eae9e5]/60 p-1.5 rounded-md border border-[#161716]/5">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3.5 py-1.5 text-sm font-semibold tracking-tight transition-all rounded-[3px] flex items-center gap-1.5 ${
                  isActive
                    ? "bg-[#fefcf6] text-[#161716] shadow-sm font-bold"
                    : "text-[#161716]/80 hover:text-[#ff4500]"
                }`}
              >
                {isActive && (
                  <span className="w-1.5 h-1.5 bg-[#ff4500] rounded-full inline-block" />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: CTA & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <Link
            href="/work-with-us"
            className="btn-primary text-sm font-bold px-4 py-2 h-10 shadow-none hover:bg-[#ff4500] hover:text-white"
          >
            Register NOW
          </Link>

          {/* Mobile hamburger button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex flex-col justify-center items-center w-10 h-10 rounded-md bg-[#eae9e5] text-[#161716] p-2 focus:outline-none"
            aria-label="Toggle menu"
          >
            <span
              className={`h-0.5 w-5 bg-current transition-all duration-300 ${
                mobileMenuOpen ? "rotate-45 translate-y-1.5" : ""
              }`}
            />
            <span
              className={`h-0.5 w-5 bg-current my-1 transition-all duration-300 ${
                mobileMenuOpen ? "opacity-0" : ""
              }`}
            />
            <span
              className={`h-0.5 w-5 bg-current transition-all duration-300 ${
                mobileMenuOpen ? "-rotate-45 -translate-y-1.5" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#fefcf6] border-b border-[#161716]/10 px-6 py-6 flex flex-col gap-4 animate-in slide-in-from-top-2 duration-200">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`text-lg font-semibold py-2 px-3 rounded flex items-center justify-between ${
                    isActive
                      ? "bg-[#eae9e5] text-[#ff4500] font-bold"
                      : "text-[#161716] hover:bg-[#eae9e5]/50"
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && <span className="text-xs font-mono uppercase bg-[#ff4500] text-white px-2 py-0.5 rounded">Active</span>}
                </Link>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#161716]/10 flex flex-col gap-3">
            <div className="text-xs font-mono text-[#817f79]">
              Alva&apos;s (AIET), Mijar, Moodbidri ({localTime || "GMT+5:30"})
            </div>
            <div className="flex gap-4 text-sm font-semibold text-[#161716]/70">
              <a href={SITE_METADATA.socials.x} target="_blank" rel="noreferrer" className="hover:text-[#ff4500]">X</a>
              <a href={SITE_METADATA.socials.instagram} target="_blank" rel="noreferrer" className="hover:text-[#ff4500]">Instagram</a>
              <a href={SITE_METADATA.socials.linkedin} target="_blank" rel="noreferrer" className="hover:text-[#ff4500]">LinkedIn</a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
