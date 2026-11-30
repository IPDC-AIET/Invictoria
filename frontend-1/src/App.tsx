import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation, useSearchParams } from "react-router-dom";

import Preloader from "@/components/Preloader";
import { useSiteInteractions } from "@/hooks/useSiteInteractions";
import AboutPage from "@/pages/generated/AboutPage";
import BtsPage from "@/pages/generated/BtsPage";
import HomePage from "@/pages/generated/HomePage";
import LaunchesPage from "@/pages/generated/LaunchesPage";
import LeaderboardPage from "@/pages/generated/LeaderboardPage";
import SocialContentPage from "@/pages/generated/SocialContentPage";
import TimelinePage from "@/pages/generated/TimelinePage";
import LaunchDetailPage from "@/pages/LaunchDetailPage";
import NotFoundPage from "@/pages/NotFoundPage";
import RegisterPage from "@/pages/RegisterPage";
import SignInPage from "@/pages/SignInPage";
<<<<<<< HEAD
=======
import { PageTransitionOverlay } from "@/components/PageTransitionOverlay";
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
import AdminDashboardPage from "@/pages/dashboard/AdminDashboardPage";
import DashboardIndexPage from "@/pages/dashboard/DashboardIndexPage";
import SuperAdminDashboardPage from "@/pages/dashboard/SuperAdminDashboardPage";
import UserDashboardPage from "@/pages/dashboard/UserDashboardPage";
import VolunteerDashboardPage from "@/pages/dashboard/VolunteerDashboardPage";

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
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <PageTransitionOverlay>
        <Preloader />
        <AppEffects />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/bts" element={<BtsPage />} />
          <Route path="/launches" element={<LaunchesPage />} />
          <Route path="/launches/:slug" element={<LaunchDetailPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/social-content" element={<SocialContentRoute />} />
          <Route path="/timeline" element={<TimelinePage />} />
          <Route path="/register" element={<RegisterPage />} />

<<<<<<< HEAD
        <Route path="/dashboard" element={<DashboardIndexPage />} />
        <Route path="/dashboard/user" element={<UserDashboardPage />} />
        <Route path="/dashboard/super-admin" element={<SuperAdminDashboardPage />} />
        <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
        <Route path="/dashboard/volunteer" element={<VolunteerDashboardPage />} />

        <Route path="/404" element={<NotFoundPage />} />
        <Route path="/work-with-us" element={<NotFoundPage />} />
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/login" element={<SignInPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
=======
          <Route path="/dashboard" element={<DashboardIndexPage />} />
          <Route path="/dashboard/super-admin" element={<SuperAdminDashboardPage />} />
          <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
          <Route path="/dashboard/volunteer" element={<VolunteerDashboardPage />} />

          <Route path="/404" element={<NotFoundPage />} />
          <Route path="/work-with-us" element={<NotFoundPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignInPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </PageTransitionOverlay>
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
    </BrowserRouter>
  );
}
