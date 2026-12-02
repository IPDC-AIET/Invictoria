import { Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  ADMIN_PANEL_EYEBROW,
  ADMIN_PANEL_LABEL,
  resolveAdminSectionLabel,
} from "./adminPannel.constants";

export default function AdminPanelHeader({
  basePath = "/admin",
  mobileNavOpen = false,
  onToggleMobileNav,
}: {
  basePath?: string;
  mobileNavOpen?: boolean;
  onToggleMobileNav: () => void;
}) {
  const { pathname } = useLocation();
  const sectionLabel = resolveAdminSectionLabel(pathname);
  const cleanBase = basePath.replace(/\/$/, "");

  return (
    <header className="admin-topbar sticky top-0 z-30 border-b border-[#161716]/10 bg-[#fefcf6]/95 backdrop-blur-md">
      <div className="admin-topbar-inner">
        <div className="admin-topbar-mobile">
          <button
            type="button"
            aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileNavOpen}
            aria-controls="admin-mobile-drawer"
            onClick={onToggleMobileNav}
            className="inv-btn inv-btn--outline inv-btn--icon"
          >
            {mobileNavOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            to={cleanBase}
            aria-label="Invictoria Super Admin — Overview"
            className="flex shrink-0 items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4500]"
          >
            <img
              src="/logo.png"
              alt="Invictoria"
              width={1024}
              height={334}
              className="admin-brand-logo admin-brand-logo--header"
            />
          </Link>

          <span
            className="hidden h-6 w-px shrink-0 bg-[#161716]/10 sm:block"
            aria-hidden="true"
          />
        </div>

        <div className="admin-topbar-title-group">
          <nav aria-label="Breadcrumb" className="admin-topbar-crumb truncate">
            <span>{ADMIN_PANEL_LABEL}</span>
            <span className="px-1.5 text-[#161716]/30" aria-hidden="true">
              /
            </span>
            <span className="text-[#161716]">{sectionLabel}</span>
          </nav>
          <p className="admin-topbar-title truncate">{ADMIN_PANEL_EYEBROW}</p>
        </div>
      </div>
    </header>
  );
}
