import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, LogOut, X } from "lucide-react";
import { clearAuthSession, getAuthSession } from "@/utils/auth";
import {
  ADMIN_NAV_DEFINITIONS,
  ADMIN_PANEL_LABEL,
  buildAdminHref,
} from "./adminPannel.constants";

export default function AdminPanelSidebar({
  basePath = "/admin",
  mobileOpen,
  onCloseMobile,
}: {
  basePath?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const session = getAuthSession();
  const cleanBase = basePath.replace(/\/$/, "");
  const isOverview = pathname === cleanBase || pathname === `${cleanBase}/`;

  const renderBrand = (variant: "sidebar" | "drawer") => (
    <Link
      to={cleanBase}
      onClick={variant === "drawer" ? onCloseMobile : undefined}
      className="admin-brand-link"
      aria-label="Invictoria Super Admin — Overview"
    >
      <img
        src="/logo.png"
        alt="Invictoria"
        width={1024}
        height={334}
        className={`admin-brand-logo ${
          variant === "drawer"
            ? "admin-brand-logo--drawer"
            : "admin-brand-logo--sidebar"
        }`}
      />
      <span className="admin-brand-role">
        <span className="admin-brand-dot" aria-hidden="true" />
        <span>{ADMIN_PANEL_LABEL}</span>
      </span>
    </Link>
  );

  const navList = (
    <nav className="space-y-1" aria-label="Admin navigation">
      {ADMIN_NAV_DEFINITIONS.map((item) => {
        const Icon = item.icon;
        const href = buildAdminHref(cleanBase, item.segment);
        const active =
          item.segment === ""
            ? isOverview
            : pathname === href ||
              pathname.startsWith(href + "/") ||
              (item.segment === "volunteers" && pathname.includes("/roles"));

        return (
          <Link
            key={item.segment || "overview"}
            to={href}
            onClick={onCloseMobile}
            aria-current={active ? "page" : undefined}
            className={`admin-nav-link ${
              active
                ? "bg-[#ff4500]/10 font-semibold text-[#ff4500]"
                : "font-medium text-[#161716]/75 hover:bg-[#eae9e5]/75 hover:text-[#161716]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {active ? (
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff4500]"
                aria-hidden="true"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-[#161716]/10 px-3 py-4">
      {session?.user ? (
        <div className="mx-1 mb-3 rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2.5">
          <p className="m-0 truncate text-xs font-semibold text-[#161716]">
            {session.user.full_name || session.user.email}
          </p>
          <p className="m-0 mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
            {session.user.role}
          </p>
        </div>
      ) : null}
      <Link
        to="/"
        onClick={onCloseMobile}
        className="admin-nav-link font-medium text-[#161716]/75 hover:bg-[#eae9e5] hover:text-[#161716]"
      >
        <ChevronLeft className="h-4 w-4 shrink-0 text-[#817f79]" aria-hidden="true" />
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
          className="admin-nav-link mt-1 w-full text-left font-medium text-[#161716]/75 hover:bg-[#ba1a1a]/10 hover:text-[#ba1a1a]"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Admin sidebar navigation"
        className="admin-sidebar-desktop fixed inset-y-0 left-0 z-40 w-[264px] flex-col border-r border-[#161716]/10 bg-[#fefcf6]"
      >
        <div className="flex h-20 shrink-0 items-center border-b border-[#161716]/10 px-6">
          {renderBrand("sidebar")}
        </div>
        <div
          data-lenis-prevent=""
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-6"
        >
          <p className="m-0 mb-3 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
            Workspace
          </p>
          {navList}
        </div>
        {footer}
      </aside>

      <aside
        id="admin-mobile-drawer"
        aria-label="Mobile admin navigation"
        aria-hidden={!mobileOpen}
        className={`admin-sidebar-drawer fixed inset-y-0 left-0 z-[60] w-[280px] max-w-[85vw] flex-col border-r border-[#161716]/10 bg-[#fefcf6] shadow-xl ${
          mobileOpen
            ? "pointer-events-auto visible translate-x-0"
            : "is-closed pointer-events-none invisible -translate-x-full"
        }`}
      >
        <div className="flex h-20 shrink-0 items-center justify-between gap-3 border-b border-[#161716]/10 px-5">
          {renderBrand("drawer")}
          <button
            type="button"
            aria-label="Close navigation"
            onClick={onCloseMobile}
            className="inv-btn inv-btn--ghost inv-btn--icon"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div
          data-lenis-prevent=""
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-6"
        >
          <p className="m-0 mb-3 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
            Workspace
          </p>
          {navList}
        </div>
        {footer}
      </aside>
    </>
  );
}
