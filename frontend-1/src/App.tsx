import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from "react-router-dom";

import Preloader from "@/components/Preloader";
import { OrcaCursor } from "@/components/OrcaCursor";
import { useSiteInteractions } from "@/hooks/useSiteInteractions";
import { SmoothScrollProvider } from "@/smoothScroll";
import { scrollToTop } from "@/utils/scroll";
import AboutPage from "@/pages/generated/AboutPage";
import BtsPage from "@/pages/generated/BtsPage";
import HomePage from "@/pages/generated/HomePage";
import LeaderboardPage from "@/pages/generated/LeaderboardPage";
import NotFoundPage from "@/pages/generated/NotFoundPage";
import SocialContentPage from "@/pages/generated/SocialContentPage";
import TimelinePage from "@/pages/generated/TimelinePage";
import EventRegisterPage from "@/pages/EventRegisterPage";
import AuthSwitch from "@/components/ui/auth-switch";
import { PageTransitionOverlay } from "@/components/PageTransitionOverlay";
import DashboardIndexPage from "@/pages/dashboard/DashboardIndexPage";
import SuperAdminDashboardPage from "@/pages/dashboard/SuperAdminDashboardPage";
import UserDashboard from "@/pages/dashboard/user/UserDashboard";
import VolunteerDashboardPage from "@/pages/dashboard/VolunteerDashboardPage";
import AdminPanel from "@/components/admin-pannel/AdminPanel";

const BLOCKED_PROJECT_IDS = new Set(["replit"]);

function SocialContentRoute() {
  const [searchParams] = useSearchParams();
  const project = searchParams.get("project");

  if (project && BLOCKED_PROJECT_IDS.has(project.toLowerCase())) {
    return <NotFoundPage />;
  }

  return <SocialContentPage />;
}

function AppEffects() {
  const { pathname } = useLocation();
  useSiteInteractions();

  useEffect(() => {
    scrollToTop();
  }, [pathname]);

  useEffect(() => {
    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.load('400 16px "Digital Dismay"').catch(() => undefined);
    }
  }, []);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <SmoothScrollProvider>
        <PageTransitionOverlay>
        <Preloader />
        <OrcaCursor />
        <AppEffects />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/bts" element={<BtsPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/social-content" element={<SocialContentRoute />} />
          <Route path="/timeline" element={<TimelinePage />} />
          <Route path="/event-register" element={<EventRegisterPage />} />
          <Route path="/register" element={<Navigate to="/signup" replace />} />

            {/* Admin Management Dashboard routes (backend + JWT role verified) */}
            <Route path="/admin/*" element={<AdminPanel basePath="/admin" />} />

            <Route path="/dashboard" element={<DashboardIndexPage />} />
            <Route path="/dashboard/user" element={<UserDashboard />} />
            <Route path="/dashboard/super-admin/*" element={<SuperAdminDashboardPage />} />
            <Route path="/dashboard/volunteer/*" element={<VolunteerDashboardPage />} />

            <Route path="/404" element={<NotFoundPage />} />
            <Route path="/work-with-us" element={<NotFoundPage />} />
            <Route path="/signin" element={<AuthSwitch initialMode="signin" />} />
            <Route path="/login" element={<AuthSwitch initialMode="signin" />} />
            <Route path="/signup" element={<AuthSwitch initialMode="signup" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </PageTransitionOverlay>
      </SmoothScrollProvider>
    </BrowserRouter>
  );
}
