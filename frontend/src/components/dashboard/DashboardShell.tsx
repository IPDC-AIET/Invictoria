"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  UserCog,
  Users,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { clearAuthSession, getAuthSession } from "@/lib/auth";
import { DashboardSearchContext } from "./searchContext";
import type { DashboardRole, NavItem } from "./types";

const ROLE_META: Record<
  DashboardRole,
  { label: string; eyebrow: string; title: string; subtitle: string; initials: string }
> = {
  user: {
    label: "Participant",
    eyebrow: "Participant portal · IPDC 2026",
    title: "Welcome back",
    subtitle: "Review your registration profile, check team status, and follow upcoming rounds.",
    initials: "US",
  },
  "super-admin": {
    label: "Super Admin",
    eyebrow: "Platform control · All events",
    title: "Super Admin Dashboard",
    subtitle: "A complete view of users, teams, revenue and platform activity across Invictoria.",
    initials: "SA",
  },
  admin: {
    label: "Admin",
    eyebrow: "Operations · Review queue",
    title: "Admin Dashboard",
    subtitle: "Clear the review queue, verify teams and keep announcements on schedule.",
    initials: "AD",
  },
  volunteer: {
    label: "Volunteer",
    eyebrow: "Field operations · Assigned teams",
    title: "Volunteer Dashboard",
    subtitle: "Check in your assigned teams, enter round scores and share event updates.",
    initials: "VO",
  },
};

const NAV_ITEMS: Record<DashboardRole, NavItem[]> = {
  user: [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "My profile", href: "#profile", icon: User },
    { label: "Team & payment", href: "#team", icon: UsersRound },
    { label: "Schedule", href: "#schedule", icon: CalendarDays },
    { label: "Announcements", href: "#announcements", icon: Megaphone },
  ],
  "super-admin": [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Users", href: "#users", icon: Users },
    { label: "Teams", href: "#teams", icon: UsersRound },
    { label: "Revenue", href: "#revenue", icon: Wallet },
    { label: "Activity", href: "#activity", icon: Activity },
    { label: "Settings", href: "#", icon: Settings, soon: true },
  ],
  admin: [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Payment reviews", href: "#payments", icon: ReceiptText },
    { label: "Team approvals", href: "#teams", icon: ClipboardCheck },
    { label: "Announcements", href: "#announcements", icon: Megaphone },
    { label: "Activity", href: "#activity", icon: Activity },
  ],
  volunteer: [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Assigned teams", href: "#teams", icon: UsersRound },
    { label: "Score entry", href: "#scores", icon: ClipboardList },
    { label: "Schedule", href: "#schedule", icon: CalendarDays },
    { label: "Announcements", href: "#announcements", icon: Megaphone },
  ],
};

const ROLE_OPTIONS = [
  { id: "super-admin" as const, label: "Super Admin", description: "Full platform control", href: "/dashboard/super-admin", icon: ShieldCheck },
  { id: "admin" as const, label: "Admin", description: "Reviews and approvals", href: "/dashboard/admin", icon: UserCog },
  { id: "volunteer" as const, label: "Volunteer", description: "Teams and scoring", href: "/dashboard/volunteer", icon: UsersRound },
];

export default function DashboardShell({
  role,
  title,
  subtitle,
  children,
}: {
  role: DashboardRole;
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const session = getAuthSession();
  const meta = ROLE_META[role];
  const navItems = NAV_ITEMS[role];
  const isStaffPortal = role !== "user";
  const [hash, setHash] = useState("#overview");
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const roleMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash || "#overview");
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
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

  const displayInitials = useMemo(() => {
    if (role === "user" && session?.user?.full_name) {
      return (
        session.user.full_name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? "")
          .join("") || meta.initials
      );
    }
    return meta.initials;
  }, [meta.initials, role, session?.user?.full_name]);

  const displayTitle = title ?? meta.title;
  const displaySubtitle = subtitle ?? meta.subtitle;

  const brand = (
    <Link href="/" className="flex items-center gap-3 group">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ff4500] text-white transition-transform group-hover:scale-105">
        <ShieldCheck className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight text-[#161716]">Invictoria</span>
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
        const isActive = !item.soon && hash === item.href;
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

  const renderSidebarFooter = (closeMobile = false) => (
    <div className="border-t border-[#161716]/10 p-4">
      {session?.user ? (
        <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-[#161716]/10 bg-[#f7f5f0] px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161716] text-[11px] font-bold text-white">
            {displayInitials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-xs font-semibold text-[#161716]">{session.user.full_name}</p>
            <p className="m-0 truncate text-[11px] text-[#817f79]">{session.user.email}</p>
          </div>
        </div>
      ) : null}
      <Link
        href="/"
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
            router.push("/signin");
          }}
          className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#ba1a1a]/10 hover:text-[#ba1a1a]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="dashboard-root min-h-screen bg-[#f6f5f0] text-[#161716]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] lg:flex">
        <div className="flex h-20 items-center border-b border-[#161716]/10 px-6">{brand}</div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">Workspace</p>
          {navList}
        </div>
        {renderSidebarFooter(false)}
      </aside>

      {mobileNavOpen ? (
        <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-40 bg-[#161716]/40 lg:hidden" />
      ) : null}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] transition-transform duration-200 lg:hidden ${mobileNavOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center justify-between border-b border-[#161716]/10 px-5">
          {brand}
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">Workspace</p>
          {navList}
        </div>
        {renderSidebarFooter(true)}
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-[#161716]/10 bg-[#fefcf6]/95 px-5 backdrop-blur-md sm:gap-4 sm:px-8">
          <button type="button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)} className="rounded-md border border-[#161716]/10 p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] lg:hidden">
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">
              {isStaffPortal ? <>Dashboard <span className="px-1">/</span> {meta.label}</> : <>Portal <span className="px-1">/</span> Overview</>}
            </p>
            <p className="m-0 truncate text-sm font-semibold text-[#161716]">{isStaffPortal ? meta.eyebrow : "IPDC 2026"}</p>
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
              <button type="button" aria-label="Clear search" onClick={() => setSearchQuery("")} className="text-[#817f79] hover:text-[#161716]">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </label>

          <div className="relative shrink-0 rounded-md border border-[#161716]/10 bg-[#fefcf6] p-2 text-[#161716]">
            <Bell className="h-4 w-4" />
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
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#161716] text-[10px] font-bold text-white">{displayInitials}</span>
                <span className="hidden text-sm font-semibold sm:block">{meta.label}</span>
                <ChevronDown className={`h-4 w-4 text-[#817f79] transition-transform ${roleMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {roleMenuOpen ? (
                <div role="menu" aria-label="Switch workspace" className="absolute right-0 top-full z-50 mt-2 w-[280px] rounded-lg border border-[#161716]/10 bg-[#fefcf6] p-2 shadow-xl">
                  <p className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#817f79]">Switch workspace</p>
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
                        className={`flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left transition-colors ${active ? "bg-[#eae9e5]" : "hover:bg-[#fafafa]"}`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#161716]/10 bg-[#fefcf6] text-[#ff4500]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-[#161716]">{option.label}</span>
                          <span className="block text-xs text-[#817f79]">{option.description}</span>
                        </span>
                        {active ? <span className="font-mono text-[10px] uppercase tracking-wider text-[#ff4500]">Current</span> : <ChevronRight className="h-4 w-4 shrink-0 text-[#817f79]" />}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fefcf6] py-1 pl-1.5 pr-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#161716] text-[10px] font-bold text-white">{displayInitials}</span>
              <span className="hidden max-w-[140px] truncate text-sm font-semibold text-[#161716] sm:block">{session?.user?.full_name ?? meta.label}</span>
            </div>
          )}
        </header>

        <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-[#ff4500]">{meta.eyebrow}</p>
              <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">{displayTitle}</h1>
              <p className="mt-2 mb-0 max-w-2xl text-sm leading-relaxed text-[#817f79] sm:text-base">{displaySubtitle}</p>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fefcf6] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live data
            </span>
          </div>

          <DashboardSearchContext.Provider value={searchQuery}>{children}</DashboardSearchContext.Provider>
        </main>
      </div>
    </div>
  );
}
