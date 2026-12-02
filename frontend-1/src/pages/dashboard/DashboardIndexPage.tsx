import { Navigate, useLocation } from "react-router-dom";
import { getAuthSession, getDashboardPathForRole } from "@/utils/auth";

export default function DashboardIndexPage() {
  const { search } = useLocation();
  const session = getAuthSession();
  const target = getDashboardPathForRole(session?.user?.role);
  return <Navigate to={`${target}${search}`} replace />;
}
