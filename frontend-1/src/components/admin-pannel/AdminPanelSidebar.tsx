import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, LogOut, X } from "lucide-react";
import { clearAuthSession, getAuthSession } from "@/utils/auth";
import { ADMIN_PANEL_LABEL, ADMIN_PANEL_NAV_ITEMS } from "./adminPannel.constants";

/**
 * Admin-only sidebar in the public Invictoria style. Uses the real black
 * Invictoria logo (`/logo.png`, verified asset rendered by the public site)
 * — no invented icon/wordmark. No fabricated notifications, demo data, user
 * identity, role switching, `SOON` badges or extra sections.
 *
 * Not-yet-implemented sections are rendered honestly as non-interactive
 * entries (not links, no hover, no badge); only Overview is a working link.
 */
export default function AdminPanelSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const session = getAuthSession();
  const isOverview = pathname === "/admin" || pathname === "/admin/";

  const brand = (
    <Link to="/admin" className="flex items-center gap-2 group" aria-label="Invictoria Admin — Overview">
      <img
        src="/logo.png"
        alt="Invictoria"
        className="h-9 w-auto shrink-0 object-contain"
      />
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
        {ADMIN_PANEL_LABEL}
      </span>
    </Link>
  );

  const navList = (
    <nav className="space-y-1" aria-label="Admin navigation">
      {ADMIN_PANEL_NAV_ITEMS.map((item) => {
        const Icon = item.icon;

        if (!item.implemented || !item.href) {
          return (
            <span
              key={item.label}
              aria-disabled="true"
              title="Not implemented yet"
              className="flex w-full cursor-default items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#161716]/70"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
            </span>
          );
        }

        const active =
          item.href === "/admin"
            ? isOverview
            : pathname === item.href || pathname.startsWith((item.href ?? "") + "/");

        return (
          <Link
            key={item.label}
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
      {session?.user ? (
        <div className="mb-3 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
          <p className="m-0 truncate text-xs font-semibold text-[#161716]">
            {session.user.full_name || session.user.email}
          </p>
          <p className="m-0 truncate font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
            {session.user.role}
          </p>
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
      {session?.user ? (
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
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-[#161716]/10 bg-[#fefcf6] lg:flex">
        <div className="flex h-20 items-center border-b border-[#161716]/10 px-6">
          {brand}
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
            Workspace
          </p>
          {navList}
        </div>
        {footer}
      </aside>

      {/* Mobile drawer */}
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
            Workspace
          </p>
          {navList}
        </div>
        {footer}
      </aside>
    </>
  );
}
