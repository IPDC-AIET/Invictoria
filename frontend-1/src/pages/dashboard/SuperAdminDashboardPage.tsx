import { Navigate, useLocation } from "react-router-dom";
import { resolveSuperAdminRedirectTarget } from "@/utils/adminRoute";

export default function SuperAdminDashboardPage() {
  const { pathname, search } = useLocation();
  return (
    <Navigate
      to={resolveSuperAdminRedirectTarget(pathname, search)}
      replace
    />
  );
}
