import { useEffect, useState, type ReactNode } from "react";
import { lockDocumentScroll } from "@/utils/scroll";
import AdminPanelSidebar from "./AdminPanelSidebar";
import AdminPanelHeader from "./AdminPanelHeader";

export default function AdminPanelShell({
  basePath = "/admin",
  children,
}: {
  basePath?: string;
  children: ReactNode;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const releaseScrollLock = lockDocumentScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      releaseScrollLock();
    };
  }, [mobileNavOpen]);

  return (
    <div className="dashboard-root min-h-screen overflow-x-clip bg-[#fefcf6] text-[#161716]">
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
          className="admin-mobile-backdrop fixed inset-0 z-50 bg-[#161716]/45 backdrop-blur-[1px]"
        />
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[264px]">
        <AdminPanelHeader
          basePath={basePath}
          mobileNavOpen={mobileNavOpen}
          onToggleMobileNav={() => setMobileNavOpen((open) => !open)}
        />

        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
