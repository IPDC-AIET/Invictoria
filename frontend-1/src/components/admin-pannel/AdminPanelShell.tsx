import { useEffect, useState, type ReactNode } from "react";
import AdminPanelSidebar from "./AdminPanelSidebar";
import AdminPanelHeader from "./AdminPanelHeader";

/**
 * Dedicated responsive Admin Panel shell.
 *
 * Visual language matches the public Invictoria website / existing dashboard:
 * warm ivory `#fefcf6`, charcoal `#161716`, `#ff4500` accent, Gt Standard
 * (existing font loaded by the site; system fallbacks), restrained hairline
 * `#161716/10` borders, tone-shifted `#fafafa`/`#eae9e5` surfaces, tight
 * tracking, 4px controls / 16px cards, `#eae9e5` insets.
 *
 * `dashboard-root` reuses existing global isolation that strips inherited
 * website trim/decoration and resets spacing; font-family is set to the
 * existing public stack. Deliberately NOT reusing `DashboardShell`, which
 * injects fabricated demo notifications/data. Admin-only; no auth handling.
 */
const PUBLIC_FONT_STACK =
  '"Gt Standard", "Inter Tight", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export default function AdminPanelShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      className="dashboard-root min-h-screen bg-[#fefcf6] text-[#161716]"
      style={{ fontFamily: PUBLIC_FONT_STACK }}
    >
      <AdminPanelSidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-[#161716]/40 lg:hidden"
        />
      ) : null}

      <div className="lg:pl-[264px]">
        <AdminPanelHeader onOpenMobileNav={() => setMobileNavOpen(true)} />

        <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
