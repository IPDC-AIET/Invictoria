import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { getAuthSession } from "@/utils/auth";
import {
  ADMIN_PANEL_EYEBROW,
  ADMIN_PANEL_LABEL,
  resolveAdminSectionLabel,
} from "./adminPannel.constants";

export default function AdminPanelHeader({
  onOpenMobileNav,
}: {
  onOpenMobileNav: () => void;
}) {
  const { pathname } = useLocation();
  const session = getAuthSession();
  const sectionLabel = resolveAdminSectionLabel(pathname);
  const roleLabel =
    (session?.user?.role ?? "").toUpperCase() === "SUPER_ADMIN"
      ? "SUPER ADMIN"
      : ADMIN_PANEL_LABEL;

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-[#161716]/5 bg-[#fefcf6]/90 px-5 backdrop-blur-md sm:gap-4 sm:px-8">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onOpenMobileNav}
        className="rounded-md border border-[#161716]/10 p-2 text-[#161716] transition-colors hover:bg-[#eae9e5] lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
          {roleLabel}
          <span className="px-1">/</span>
          {sectionLabel}
        </p>
        <p className="m-0 truncate text-sm font-semibold tracking-tight text-[#161716]">
          {ADMIN_PANEL_EYEBROW}
        </p>
      </div>
    </header>
  );
}
