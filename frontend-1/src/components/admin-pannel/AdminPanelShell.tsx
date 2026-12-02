import { useEffect, useState, type ReactNode } from "react";
import AdminPanelSidebar from "./AdminPanelSidebar";
import AdminPanelHeader from "./AdminPanelHeader";

const PUBLIC_FONT_STACK =
  '"Gt Standard", "Inter Tight", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export default function AdminPanelShell({
  basePath = "/dashboard/admin",
  children,
}: {
  basePath?: string;
  children: ReactNode;
}) {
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
        basePath={basePath}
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
