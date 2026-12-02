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
import VolunteerShell from "@/components/volunteer-dashboard/VolunteerShell";
import VolunteerOverviewView from "@/components/volunteer-dashboard/pages/VolunteerOverviewView";
import VolunteerParticipantsView from "@/components/volunteer-dashboard/pages/VolunteerParticipantsView";
import VolunteerScoresView from "@/components/volunteer-dashboard/pages/VolunteerScoresView";
import VolunteerTeamDetailView from "@/components/volunteer-dashboard/pages/VolunteerTeamDetailView";
import VolunteerTeamsListView from "@/components/volunteer-dashboard/pages/VolunteerTeamsListView";
import {
  fetchCurrentUser,
  VolunteerApiError,
} from "@/components/volunteer-dashboard/services/volunteerApi";

export default function VolunteerDashboardPage() {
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

    fetchCurrentUser(controller.signal)
      .then((me) => {
        if (cancelled) return;
        const synced = syncAuthSessionUser(me);
        setVerifiedUser(synced ?? me);
        setAuthRedirect(false);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (err instanceof VolunteerApiError && err.kind === "unauthorized") {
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
        Verifying volunteer session…
      </div>
    );
  }

  const currentRole = (verifiedUser?.role ?? "").toUpperCase();
  if (currentRole !== "VOLUNTEER") {
    return (
      <div className="dashboard-root flex min-h-screen items-center justify-center bg-[#fefcf6] px-5 text-[#161716]">
        <div className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-6 text-center">
          <Lock className="mx-auto h-8 w-8 text-[#ff4500]" />
          <h1 className="mt-3 mb-0 text-2xl font-bold tracking-tight text-[#161716]">
            Volunteer Access Required
          </h1>
          <p className="mt-2 mb-0 text-sm text-[#817f79]">
            Your account currently has role <strong>{currentRole || "UNKNOWN"}</strong>. Only accounts with the{" "}
            <strong>VOLUNTEER</strong> role can access this dashboard.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              to={getDashboardPathForRole(currentRole)}
              className="inline-flex h-10 items-center rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
            >
              Go to My Dashboard
            </Link>
            <Link
              to="/"
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <VolunteerShell>
      <Routes>
        <Route index element={<VolunteerOverviewView />} />
        <Route path="teams" element={<VolunteerTeamsListView />} />
        <Route path="teams/:teamId" element={<VolunteerTeamDetailView />} />
        <Route path="participants" element={<VolunteerParticipantsView />} />
        <Route path="scores" element={<VolunteerScoresView />} />
        <Route path="*" element={<Navigate to="/dashboard/volunteer" replace />} />
      </Routes>
    </VolunteerShell>
  );
}
