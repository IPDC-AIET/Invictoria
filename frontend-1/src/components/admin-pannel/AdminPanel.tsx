import { Route, Routes } from "react-router-dom";
import AdminPanelShell from "./AdminPanelShell";
import AdminPanelOverview from "./AdminPanelOverview";
import PaymentApprovalPage from "./PaymentApprovalPage";

/**
 * Admin Panel root (ADMIN only).
 *
 * Stage 1: dedicated shell + empty overview placeholder. Individual
 * management pages are NOT implemented yet. No data, no fabricated content,
 * no authentication in this frontend-only phase.
 *
 * Rendered for `/admin` and `/admin/*`.
 */
export default function AdminPanel() {
  return (
    <AdminPanelShell>
      <Routes>
        <Route index element={<AdminPanelOverview />} />
        <Route path="payments" element={<PaymentApprovalPage />} />
        <Route path="*" element={<AdminPanelOverview />} />
      </Routes>
    </AdminPanelShell>
  );
}
