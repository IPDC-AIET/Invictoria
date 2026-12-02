import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { clearAuthSession, getAuthSession } from "@/utils/auth";

const VOLUNTEER_NAV_ITEMS = [
  { label: "Overview", href: "/dashboard/volunteer", icon: LayoutDashboard },
  { label: "Assigned Teams", href: "/dashboard/volunteer/teams", icon: UsersRound },
  { label: "Participants", href: "/dashboard/volunteer/participants", icon: Users },
  { label: "Score Management", href: "/dashboard/volunteer/scores", icon: ClipboardList },
];

export default function VolunteerSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const session = getAuthSession();
  const user = session?.user;

  const initials = user?.full_name
    ? user.full_name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("") || "VO"
    : "VO";

  const brand = (
    <Link
      to="/dashboard/volunteer"
      className="flex items-center gap-2.5 group"
      aria-label="Invictoria Volunteer Console"
    >
      <img
        src="/logo.png"
        alt="Invictoria"
        className="h-9 w-auto shrink-0 object-contain"
      />
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
        VOLUNTEER
      </span>
    </Link>
  );

  const navList = (
    <nav className="space-y-1" aria-label="Volunteer navigation">
      {VOLUNTEER_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/dashboard/volunteer"
            ? pathname === "/dashboard/volunteer" || pathname === "/dashboard/volunteer/"
            : pathname === item.href || pathname.startsWith(item.href + "/");

        return (
          <Link
            key={item.href}
            to={item.href}
            onClick={onCloseMobile}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-[#ff4500]/10 font-semibold text-[#ff4500]"
                : "font-medium text-[#161716]/75 hover:bg-[#eae9e5]/70 hover:text-[#161716]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-[#161716]/10 p-4">
      {user ? (
        <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-[#161716]/10 bg-[#fafafa] px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161716] text-[11px] font-bold text-[#fefcf6]">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-xs font-semibold text-[#161716]">
              {user.full_name}
            </p>
            <p className="m-0 truncate font-mono text-[10px] text-[#817f79]">
              {user.email}
            </p>
          </div>
        </div>
      ) : null}
      <Link
        to="/"
        onClick={onCloseMobile}
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#eae9e5]"
      >
        <ChevronLeft className="h-4 w-4 text-[#817f79]" />
        <span>Back to website</span>
      </Link>
      {user ? (
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            clearAuthSession();
            navigate("/signin");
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
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] lg:flex">
        <div className="flex h-20 items-center border-b border-[#161716]/10 px-6">
          {brand}
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
            Field Console
          </p>
          {navList}
        </div>
        {footer}
      </aside>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] transition-transform duration-200 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-[#161716]/10 px-5">
          {brand}
          <button
            type="button"
            aria-label="Close navigation"
            onClick={onCloseMobile}
            className="rounded-md p-2 text-[#161716] transition-colors hover:bg-[#eae9e5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
            Field Console
          </p>
          {navList}
        </div>
        {footer}
      </aside>
    </>
  );
}
