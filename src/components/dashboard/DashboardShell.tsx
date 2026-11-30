"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { NAV_ITEMS, ROLE_META, ROLE_OPTIONS } from "./mockData";
import type { DashboardRole } from "./types";

export default function DashboardShell({
  role,
  children,
}: {
  role: DashboardRole;
  children: ReactNode;
}) {
  const router = useRouter();
  const meta = ROLE_META[role];
  const navItems = NAV_ITEMS[role];
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        roleMenuRef.current &&
        !roleMenuRef.current.contains(event.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRoleMenuOpen(false);
        setMobileNavOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const brand = (
    <Link href="/" className="flex items-center gap-3 group">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ff4500] text-white transition-transform group-hover:scale-105">
        <ShieldCheck className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight text-[#161716]">
          Invictoria
        </span>
        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
          Control room
        </span>
      </span>
    </Link>
  );

  const navList = (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const content = (
          <>
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.soon ? (
              <span className="rounded bg-[#eae9e5] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#817f79]">
                Soon
              </span>
            ) : null}
          </>
        );

        if (item.soon) {
          return (
            <span
              key={item.label}
              className="flex w-full cursor-not-allowed items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#817f79]/70"
            >
              {content}
            </span>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#eae9e5] hover:text-[#161716]"
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#161716]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] lg:flex">
        <div className="flex h-20 items-center border-b border-[#161716]/10 px-6">
          {brand}
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
            Workspace
          </p>
          {navList}
        </div>
        <div className="border-t border-[#161716]/10 p-4">
          <Link
            href="/"
            className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold text-[#161716]/75 transition-colors hover:bg-[#eae9e5]"
          >
            Back to website
            <ChevronRight className="h-4 w-4" />
          </Link>
          <p className="mt-3 px-3 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
            Demo workspace · v0.1
          </p>
        </div>
      </aside>

      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-[#161716]/40 lg:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] transition-transform duration-200 lg:hidden ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-[#161716]/10 px-5">
          {brand}
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
            Workspace
          </p>
          {navList}
        </div>
        <div className="border-t border-[#161716]/10 p-4">
          <Link
            href="/"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold text-[#161716]/75 transition-colors hover:bg-[#eae9e5]"
          >
            Back to website
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-[#161716]/10 bg-[#fefcf6]/95 px-5 backdrop-blur-md sm:gap-4 sm:px-8">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
            className="rounded-md border border-[#161716]/10 p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
              Dashboard <span className="px-1">/</span> {meta.label}
            </p>
            <p className="truncate text-sm font-semibold text-[#161716]">
              {meta.eyebrow}
            </p>
          </div>

          <label className="hidden items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2 md:flex">
            <Search className="h-4 w-4 text-[#817f79]" />
            <input
              aria-label="Search dashboard"
              placeholder="Search teams, users…"
              className="w-40 bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79] xl:w-56"
            />
          </label>

          <button
            type="button"
            aria-label={`${meta.notifications} unread notifications`}
            className="relative rounded-md border border-[#161716]/10 p-2 text-[#161716] transition-colors hover:bg-[#eae9e5]"
          >
            <Bell className="h-4 w-4" />
            {meta.notifications > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff4500] px-1 text-[9px] font-bold text-white">
                {meta.notifications}
              </span>
            ) : null}
          </button>

          <div className="relative" ref={roleMenuRef}>
            <button
              type="button"
              onClick={() => setRoleMenuOpen((open) => !open)}
              aria-expanded={roleMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-2 py-1.5 transition-colors hover:bg-[#eae9e5] sm:px-2.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#161716] text-[10px] font-bold text-white">
                {meta.initials}
              </span>
              <span className="hidden text-sm font-semibold sm:block">
                {meta.label}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#817f79] transition-transform ${
                  roleMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {roleMenuOpen ? (
              <div
                role="menu"
                aria-label="Switch workspace"
                className="absolute right-0 top-full z-50 mt-2 w-[280px] rounded-lg border border-[#161716]/10 bg-[#fefcf6] p-2 shadow-xl"
              >
                <p className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
                  Switch workspace
                </p>
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = option.id === role;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRoleMenuOpen(false);
                        if (!active) router.push(option.href);
                      }}
                      className={`flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left transition-colors ${
                        active ? "bg-[#eae9e5]" : "hover:bg-[#fafafa]"
                      }`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#161716]/10 bg-[#fefcf6] text-[#ff4500]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#161716]">
                          {option.label}
                        </span>
                        <span className="block text-xs text-[#817f79]">
                          {option.description}
                        </span>
                      </span>
                      {active ? (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#ff4500]">
                          Current
                        </span>
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#817f79]" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#ff4500]">
                {meta.eyebrow}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
                {meta.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#817f79] sm:text-base">
                {meta.subtitle}
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fefcf6] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Data synced just now
            </span>
          </div>

          <div className="mb-8 inline-flex items-center gap-2 rounded-md border border-[#ff4500]/20 bg-[#ff4500]/5 px-3 py-2 text-xs text-[#161716]/75">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ff4500]" />
            Demo data — API wiring is the next step. Use the role switcher to
            preview each workspace.
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
