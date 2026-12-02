import { Link, Route, Routes } from "react-router-dom";
import { Lock } from "lucide-react";
import { getAuthSession, getDashboardPathForRole } from "@/utils/auth";
import AdminPanelShell from "./AdminPanelShell";
import AdminPanelOverview from "./AdminPanelOverview";
import PaymentApprovalPage from "./PaymentApprovalPage";
import RoleManagementPage from "./RoleManagementPage";

/**
 * Admin Panel root (ADMIN only).
 *
 * Rendered for `/admin` and `/admin/*`.
 */
export default function AdminPanel() {
  const session = getAuthSession();
  const role = (session?.user?.role ?? "").toUpperCase();
  if (session?.user && role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return (
      <div className="dashboard-root flex min-h-screen items-center justify-center bg-[#fefcf6] px-5 text-[#161716]">
        <div className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-6 text-center">
          <Lock className="mx-auto h-8 w-8 text-[#ff4500]" />
          <h1 className="mt-3 mb-0 text-2xl font-bold tracking-tight text-[#161716]">
            Administrator Access Required
          </h1>
          <p className="mt-2 mb-0 text-sm text-[#817f79]">
            Accounts with role <strong>{role}</strong> cannot access admin-only pages.
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              to={getDashboardPathForRole(role)}
              className="inline-flex h-10 items-center rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
            >
              Return to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminPanelShell>
      <Routes>
        <Route index element={<AdminPanelOverview />} />
        <Route path="payments" element={<PaymentApprovalPage />} />
        <Route path="roles" element={<RoleManagementPage />} />
        <Route path="*" element={<AdminPanelOverview />} />
      </Routes>
    </AdminPanelShell>
  );
}
