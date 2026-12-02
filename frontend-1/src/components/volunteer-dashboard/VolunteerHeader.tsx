import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";

export default function VolunteerHeader({
  onOpenMobileNav,
}: {
  onOpenMobileNav: () => void;
}) {
  const { pathname } = useLocation();
  const sectionLabel = pathname.startsWith("/dashboard/volunteer/teams/")
    ? "Team Management"
    : pathname.startsWith("/dashboard/volunteer/teams")
      ? "Assigned Teams"
      : pathname.startsWith("/dashboard/volunteer/participants")
        ? "Participants"
        : pathname.startsWith("/dashboard/volunteer/scores")
          ? "Score Management"
          : "Overview";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-[#161716]/10 bg-[#fefcf6]/95 px-5 backdrop-blur-md sm:gap-4 sm:px-8">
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
          Volunteer <span className="px-1">/</span> {sectionLabel}
        </p>
        <p className="m-0 truncate text-sm font-semibold tracking-tight text-[#161716]">
          Assigned Team Operations · Invictoria
        </p>
      </div>

      <span className="hidden items-center gap-2 rounded-full border border-[#161716]/10 bg-[#fafafa] px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#817f79] sm:inline-flex">
        <span className="h-1.5 w-1.5 rounded-full bg-[#ff4500]" />
        Scoped access
      </span>
    </header>
  );
}
