"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { usePageTransition } from "@/components/PageTransitionOverlay";

import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { clearAuthSession, getAuthSession } from "@/utils/auth";
import { NAV_ITEMS, ROLE_META, ROLE_OPTIONS } from "./mockData";
import { DashboardSearchContext } from "./searchContext";
import type { DashboardRole } from "./types";

const ROLE_NOTIFICATIONS: Record<DashboardRole, string[]> = {
  user: [
    "Team registration & QR payment window is open.",
    "Round 1 reporting guidelines published.",
  ],
  "super-admin": [
    "42 teams are awaiting review.",
    "Revenue reached ₹2.4L this week.",
    "6 live events active across AIET.",
    "3 volunteer assignments updated.",
  ],
  admin: [
    "14 payment proofs waiting for review.",
    "9 team registrations in approval queue.",
    "2 new announcements scheduled today.",
  ],
  volunteer: [
    "8 teams assigned to your hall.",
    "5 round scores waiting to be entered.",
    "1 urgent check-in update posted.",
  ],
};

export default function DashboardShell({
  role,
  title,
  subtitle,
  hideHeroHeader = false,
  children,
}: {
  role: DashboardRole;
  title?: string;
  subtitle?: string;
  hideHeroHeader?: boolean;
  children: ReactNode;
}) {
  const { hash } = useLocation();
  const session = getAuthSession();
  const { transitionTo } = usePageTransition();
  const meta = ROLE_META[role];
  const navItems = NAV_ITEMS[role];
  const isStaffPortal = role !== "user";
  const activeHash = hash || "#overview";
  const displayInitials =
    role === "user" && session?.user?.full_name
      ? session.user.full_name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? "")
          .join("") || meta.initials
      : meta.initials;
  const displayTitle = title ?? meta.title;
  const displaySubtitle = subtitle ?? meta.subtitle;
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        roleMenuRef.current &&
        !roleMenuRef.current.contains(event.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRoleMenuOpen(false);
        setNotificationsOpen(false);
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
    <Link to="/" className="flex items-center gap-3 group">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ff4500] text-white transition-transform group-hover:scale-105">
        <ShieldCheck className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight text-[#161716]">
          Invictoria
        </span>
        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
          {isStaffPortal ? "Control room" : "Participant portal"}
        </span>
      </span>
    </Link>
  );

  const navList = (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = !item.soon && activeHash === item.href;
        const content = (
          <>
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.badge !== undefined ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ff4500] px-1.5 text-[10px] font-bold text-white">
                {item.badge}
              </span>
            ) : null}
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
          <a
            key={item.label}
            href={item.href}
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-[#ff4500]/10 font-semibold text-[#ff4500]"
                : "text-[#161716]/75 hover:bg-[#eae9e5]/70 hover:text-[#161716]"
            }`}
          >
            {content}
          </a>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = (closeMobile = false, showVersion = false) => (
    <div className="border-t border-[#161716]/10 p-4">
      {session?.user ? (
        <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-[#161716]/10 bg-[#f7f5f0] px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161716] text-[11px] font-bold text-white">
            {displayInitials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-xs font-semibold text-[#161716]">
              {session.user.full_name}
            </p>
            <p className="m-0 truncate text-[11px] text-[#817f79]">
              {session.user.email}
            </p>
          </div>
        </div>
      ) : null}
      <Link
        to="/"
        onClick={closeMobile ? () => setMobileNavOpen(false) : undefined}
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#eae9e5]"
      >
        <ChevronLeft className="h-4 w-4 text-[#817f79]" />
        <span>Back to website</span>
      </Link>
      {session?.user ? (
        <button
          type="button"
          onClick={() => {
            if (closeMobile) setMobileNavOpen(false);
            clearAuthSession();
            transitionTo("/signin");
          }}
          className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#ba1a1a]/10 hover:text-[#ba1a1a]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      ) : null}
      {showVersion && isStaffPortal ? (
        <p className="mt-3 px-3 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
          Demo workspace · v0.1
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="dashboard-root u-text-trim-off min-h-screen bg-[#f6f5f0] text-[#161716]">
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
        {renderSidebarFooter(false, true)}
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
        {renderSidebarFooter(true, false)}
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
            <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
              {isStaffPortal ? (
                <>
                  Dashboard <span className="px-1">/</span> {meta.label}
                </>
              ) : (
                <>
                  Portal <span className="px-1">/</span> Overview
                </>
              )}
            </p>
            <p className="m-0 truncate text-sm font-semibold text-[#161716]">
              {isStaffPortal ? meta.eyebrow : "IPDC 2026"}
            </p>
          </div>

          <label className="mb-0 hidden items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2 md:flex">
            <Search className="h-4 w-4 shrink-0 text-[#817f79]" />
            <input
              aria-label="Search dashboard"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isStaffPortal ? "Filter teams, users…" : "Search rounds, updates…"}
              className="w-40 bg-transparent text-sm font-normal text-[#161716] outline-none placeholder:text-[#817f79] xl:w-56"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="text-[#817f79] hover:text-[#161716]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </label>

          <div className="relative shrink-0" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => setNotificationsOpen((open) => !open)}
              aria-expanded={notificationsOpen}
              aria-label={`${ROLE_NOTIFICATIONS[role].length} unread notifications`}
              className="relative shrink-0 rounded-md border border-[#161716]/10 bg-[#fefcf6] p-2 text-[#161716] transition-colors hover:bg-[#eae9e5]"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff4500] px-1 text-[9px] font-bold text-white">
                {ROLE_NOTIFICATIONS[role].length}
              </span>
            </button>

            {notificationsOpen ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-[280px] rounded-lg border border-[#161716]/10 bg-[#fefcf6] p-3 shadow-xl">
                <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
                  Notifications
                </p>
                <ul className="m-0 space-y-2 p-0">
                  {ROLE_NOTIFICATIONS[role].map((note) => (
                    <li
                      key={note}
                      className="rounded-md bg-[#fafafa] px-2.5 py-2 text-xs text-[#161716]"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {isStaffPortal ? (
            <div className="relative shrink-0" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => setRoleMenuOpen((open) => !open)}
                aria-expanded={roleMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-2.5 py-1.5 transition-colors hover:bg-[#eae9e5]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#161716] text-[10px] font-bold text-white">
                  {displayInitials}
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
                          if (!active) transitionTo(option.href);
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
          ) : (
            <div className="flex shrink-0 items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fefcf6] py-1 pl-1.5 pr-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#161716] text-[10px] font-bold text-white">
                {displayInitials}
              </span>
              <span className="hidden max-w-[140px] truncate text-sm font-semibold text-[#161716] sm:block">
                {session?.user?.full_name ?? meta.label}
              </span>
            </div>
          )}
        </header>

        <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-8">
          {!hideHeroHeader ? (
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-[#ff4500]">
                  {meta.eyebrow}
                </p>
                <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
                  {displayTitle}
                </h1>
                <p className="mt-2 mb-0 max-w-2xl text-sm leading-relaxed text-[#817f79] sm:text-base">
                  {displaySubtitle}
                </p>
              </div>
              <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fefcf6] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Data synced just now
              </span>
            </div>
          ) : null}

          {isStaffPortal ? (
            <div className="mb-8 inline-flex items-center gap-2 rounded-md border border-[#ff4500]/20 bg-[#ff4500]/5 px-3 py-2 text-xs text-[#161716]/75">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ff4500]" />
              Demo data — API wiring is the next step. Use the role switcher to
              preview each workspace.
            </div>
          ) : null}

          <DashboardSearchContext.Provider value={searchQuery}>
            {children}
          </DashboardSearchContext.Provider>
        </main>
      </div>
    </div>
  );
}
