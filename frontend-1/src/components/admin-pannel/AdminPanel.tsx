import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import {
  clearAuthSession,
  getAuthSession,
  getDashboardPathForRole,
  syncAuthSessionUser,
  type AuthUser,
} from "@/utils/auth";
import AdminPanelShell from "./AdminPanelShell";
import AdminPanelOverview from "./AdminPanelOverview";
import PaymentApprovalPage from "./PaymentApprovalPage";
import RoleManagementPage from "./RoleManagementPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminVolunteersPage from "./pages/AdminVolunteersPage";
import AdminTeamsPage from "./pages/AdminTeamsPage";
import AdminTeamDetailPage from "./pages/AdminTeamDetailPage";
import AdminParticipantsPage from "./pages/AdminParticipantsPage";
import AdminEventsPage from "./pages/AdminEventsPage";
import AdminScoresPage from "./pages/AdminScoresPage";
import AdminActivityPage from "./pages/AdminActivityPage";
import { AdminServiceError, fetchAdminSessionUser } from "./adminService";

/**
 * Unified Admin Management Dashboard (ADMIN and SUPER_ADMIN only).
 *
 * Verifies the live JWT session against `/api/v1/auth/me` on mount, enforces
 * role-based routing, and renders all management modules under `basePath`.
 */
export default function AdminPanel({
  basePath = "/dashboard/admin",
}: {
  basePath?: string;
}) {
  const location = useLocation();
  const session = getAuthSession();
  const [verifiedUser, setVerifiedUser] = useState<AuthUser | null>(
    session?.user ?? null,
  );
  const [checkingAuth, setCheckingAuth] = useState<boolean>(
    Boolean(session?.access),
  );
  const [authRedirect, setAuthRedirect] = useState<boolean>(!session?.access);

  useEffect(() => {
    if (!session?.access) {
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    fetchAdminSessionUser(controller.signal)
      .then((me) => {
        if (cancelled) return;
        const synced = syncAuthSessionUser(me);
        setVerifiedUser(synced ?? me);
        setAuthRedirect(false);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (err instanceof AdminServiceError && err.kind === "unauthorized") {
          clearAuthSession();
          setVerifiedUser(null);
          setAuthRedirect(true);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingAuth(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [session?.access]);

  if (authRedirect || !session?.access) {
    return (
      <Navigate
        to="/signin"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (checkingAuth) {
    return (
      <div className="dashboard-root flex min-h-screen items-center justify-center bg-[#fefcf6] text-sm text-[#817f79]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff4500]" />
        Verifying administrator session…
      </div>
    );
  }

  const role = (verifiedUser?.role ?? "").toUpperCase();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return (
      <div className="dashboard-root flex min-h-screen items-center justify-center bg-[#fefcf6] px-5 text-[#161716]">
        <div className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-6 text-center">
          <Lock className="mx-auto h-8 w-8 text-[#ff4500]" />
          <h1 className="mt-3 mb-0 text-2xl font-bold tracking-tight text-[#161716]">
            Administrator Access Required
          </h1>
          <p className="mt-2 mb-0 text-sm text-[#817f79]">
            Accounts with role <strong>{role || "USER"}</strong> cannot access admin-only pages.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              to={getDashboardPathForRole(role)}
              className="inline-flex h-10 items-center rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] no-underline transition-colors hover:bg-[#ff4500]"
            >
              Return to My Dashboard
            </Link>
            <Link
              to="/"
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] no-underline hover:bg-[#eae9e5]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cleanBase = basePath.replace(/\/$/, "");

  return (
    <AdminPanelShell basePath={cleanBase}>
      <Routes>
        <Route index element={<AdminPanelOverview basePath={cleanBase} />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route
          path="volunteers"
          element={<AdminVolunteersPage basePath={cleanBase} />}
        />
        <Route path="roles" element={<RoleManagementPage />} />
        <Route path="teams" element={<AdminTeamsPage basePath={cleanBase} />} />
        <Route
          path="teams/:teamId"
          element={<AdminTeamDetailPage basePath={cleanBase} />}
        />
        <Route
          path="participants"
          element={<AdminParticipantsPage basePath={cleanBase} />}
        />
        <Route
          path="events"
          element={<AdminEventsPage basePath={cleanBase} />}
        />
        <Route path="scores" element={<AdminScoresPage />} />
        <Route path="payments" element={<PaymentApprovalPage />} />
        <Route path="activity" element={<AdminActivityPage />} />
        <Route path="*" element={<Navigate to={cleanBase} replace />} />
      </Routes>
    </AdminPanelShell>
  );
}
