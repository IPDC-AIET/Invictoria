import { Navigate } from "react-router-dom";
import { getAuthSession, getDashboardPathForRole } from "@/utils/auth";

export default function DashboardIndexPage() {
  const session = getAuthSession();
  const target = getDashboardPathForRole(session?.user?.role);
  return <Navigate to={target} replace />;
}
