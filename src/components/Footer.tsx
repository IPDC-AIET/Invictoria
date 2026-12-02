"use client";

import Link from "next/link";
import { ArrowUp, Mail, MapPin } from "lucide-react";
import { NAV_LINKS } from "@/data/content";

const CONTACT_EMAIL = "invictusgrig@aiet.org.in";

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="w-full bg-[#161716] text-[#fefcf6]">
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="Invictoria"
                className="shrink-0 object-contain brightness-0 invert"
                style={{ height: 32, width: "auto", maxWidth: 120, objectFit: "contain" }}
              />
              <span className="text-lg font-bold tracking-tight">Invictoria</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#fefcf6]/60">
              The Invictoria technical debate at IPDC. Public team rankings,
              refreshed live throughout the event.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#fefcf6]/50">
              Navigation
            </h2>
            <ul className="mt-4 space-y-2.5">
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
            </ul>
          </nav>

          <div>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#fefcf6]/50">
              Event
            </h2>
            <ul className="mt-4 space-y-3 text-sm font-semibold text-[#fefcf6]/80">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4500]" aria-hidden="true" />
                <span>
                  Alva&apos;s Institute of Engineering and Technology, Mijar
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4500]" aria-hidden="true" />
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="break-all underline-offset-2 hover:text-[#ff4500] hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#fefcf6]/10 pt-8 text-xs font-mono text-[#fefcf6]/50 sm:flex-row">
          <span>&copy; {new Date().getFullYear()} Invictoria &middot; IPDC. All rights reserved.</span>
          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-1 transition-colors hover:text-[#fefcf6]"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5 text-[#ff4500]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}