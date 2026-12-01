import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { NAV_LINKS, SITE_METADATA } from "@/data/content";
import { scrollToTop as smoothScrollToTop } from "@/utils/scroll";

type FooterColumnProps = {
  title: string;
  children: React.ReactNode;
  className?: string;
};

function FooterColumn({ title, children, className = "" }: FooterColumnProps) {
  return (
    <div className={`flex min-w-0 flex-col items-start gap-4 ${className}`}>
      <span className="rounded-full border border-[#161716] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]">
        {title}
      </span>
      {children}
    </div>
  );
}

function FooterLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  const content = (
    <span className="group inline-flex items-center gap-1 text-lg font-semibold tracking-[-0.02em] transition-colors hover:text-[#ff4500]">
      {children}
      <ArrowUpRight className="h-3.5 w-3.5 text-[#817f79] transition-colors group-hover:text-[#ff4500]" />
    </span>
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {content}
      </a>
    );
  }

  return <Link to={href}>{content}</Link>;
}

export default function Footer() {
  const [localTime, setLocalTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const time = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(now);
      const date = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        weekday: "long",
        month: "short",
        day: "numeric",
      }).format(now);
      setLocalTime(`${time} ${date} (GMT+05:30)`);
    };

    updateTime();
    const interval = window.setInterval(updateTime, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const scrollToTop = () => {
    smoothScrollToTop("smooth");
  };

  return (
    <footer className="w-full bg-[#fefcf6] px-4 pb-4 pt-12 text-[#161716] sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-[1600px]">
        {/* Shortscut-style split: big CTA left, link columns right. */}
        <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
          <div className="min-w-0 lg:w-1/2">
            <h2 className="max-w-[11ch] text-[clamp(3.25rem,6vw,5.65rem)] font-bold leading-[0.95] tracking-[-0.04em]">
              Create content people want to&nbsp;
              <span className="inline-flex flex-wrap items-center gap-3 align-middle">
                <span>watch</span>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded bg-[#eae9e5] px-4 py-2 text-[clamp(1rem,1.6vw,1.5rem)] font-semibold tracking-[-0.02em] transition-colors hover:bg-[#ff4500] hover:text-white"
                >
                  Register NOW
                  <ArrowUpRight className="h-5 w-5" />
                </Link>
              </span>
            </h2>

            <div className="mt-12 flex flex-col items-start gap-2">
              <span className="text-sm font-semibold text-[#817f79]">Prefer email instead?</span>
              <a
                href={`mailto:${SITE_METADATA.email}?subject=Invictus%20Inquiry`}
                className="text-lg font-semibold tracking-[-0.02em] underline decoration-[#ff4500] underline-offset-4 hover:text-[#ff4500]"
              >
                {SITE_METADATA.email}
              </a>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap gap-10 lg:w-1/2 lg:flex-nowrap lg:justify-between lg:gap-6">
            <FooterColumn title="Navigation" className="flex-1">
              {[...NAV_LINKS, { label: "Work with us", href: "/signup" }].map((link) => (
                <FooterLink key={link.href} href={link.href}>
                  {link.label}
                </FooterLink>
              ))}
            </FooterColumn>

            <FooterColumn title="Socials" className="flex-1">
              <FooterLink external href="https://chat.whatsapp.com/DWEYSzeokZKJo38NPuIcCx?s=cl&p=a&iam=2">
                WhatsApp
              </FooterLink>
              <FooterLink external href={SITE_METADATA.socials.instagram}>
                Instagram
              </FooterLink>
              <FooterLink external href={SITE_METADATA.socials.linkedin}>
                Linkedin
              </FooterLink>
            </FooterColumn>

            <FooterColumn title="Venue" className="flex-[1.35]">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eae9e5] font-mono text-xs font-bold text-[#ff4500]">
                  IST
                </span>
                <div className="flex flex-col">
                  <span className="text-lg font-semibold leading-tight tracking-[-0.02em]">{SITE_METADATA.location}</span>
                  <span className="font-mono text-xs text-[#817f79]">{localTime}</span>
                </div>
              </div>
            </FooterColumn>
          </div>
        </div>

        {/* Shortscut-style footer brand banner + bottom bar. */}
        <div className="mt-12 flex flex-col gap-3">
          <div className="g_footer_logo">
            <img src="/logo.png" alt="IPDC Logo" className="g_footer_logo_img" />
            <span className="g_footer_wordmark" aria-label="Invictoria">
              invictoria
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded bg-[#eae9e5] px-6 py-4 text-xs font-semibold">

          <div className="flex items-center gap-2 text-[#817f79]">
            <span>Website version 3.0&nbsp;&nbsp;/</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 transition-colors hover:text-[#ff4500]"
            >
              Back to top ↑
              <ArrowUp className="h-3.5 w-3.5 text-[#ff4500]" />
            </button>
          </div>

          <span>© {new Date().getFullYear()} All rights reserved, Invictoria Debate Championship.</span>

          <Link to="/about" className="underline decoration-[#817f79] underline-offset-2 hover:text-[#ff4500]">
            Site Credits
          </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
