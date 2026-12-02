import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import { getAuthSession } from "@/utils/auth";
import { isValidEmail, isValidPhone, sanitizePhoneInput } from "@/utils/validation";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import {
  createAdminAccount,
  createAdminUser,
  deleteAdminUser,
  fetchAdminAccounts,
  fetchAdminUserDetail,
  fetchAdminUsersList,
  updateAdminAccount,
  updateAdminUser,
  type AdminAccountItem,
  type AdminUserDetail,
  type AdminUserExtended,
  type PaginatedResponse,
  type UserRole,
} from "../adminService";
import { updateAdminUserRole } from "../volunteerAdminApi";

const PAGE_SIZE = 20;

const ROLE_TONE: Record<UserRole, StatusTone> = {
  VOLUNTEER: "info",
  PARTICIPANT: "success",
  USER: "neutral",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminUsersPage() {
  const session = getAuthSession();
  const isSuperAdmin = (session?.user?.role ?? "").toUpperCase() === "SUPER_ADMIN";

  const [usersData, setUsersData] = useState<PaginatedResponse<AdminUserExtended> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "true" | "false">("ALL");
  const [groupByRole, setGroupByRole] = useState(false);
  const [page, setPage] = useState(1);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  // Modals & Drawers
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<AdminUserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [userFormModal, setUserFormModal] = useState<{
    mode: "create" | "edit";
    user?: AdminUserExtended;
  } | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "danger" | "primary";
    run: () => Promise<void>;
  } | null>(null);

  // Super Admin accounts panel
  const [admins, setAdmins] = useState<AdminAccountItem[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(isSuperAdmin);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const openUserDetail = useCallback((userId: string) => {
    setSelectedUserId(userId);
    setUserDetail(null);
    setDetailLoading(true);
  }, []);

  const closeUserDetail = useCallback(() => {
    setSelectedUserId(null);
    setUserDetail(null);
    setDetailLoading(false);
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    if (isSuperAdmin) setAdminsLoading(true);
    if (selectedUserId) setDetailLoading(true);
    setRefreshKey((k) => k + 1);
  }, [isSuperAdmin, selectedUserId, setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminUsersList(
      { role: roleFilter, isActive: statusFilter, search, page },
      controller.signal,
    )
      .then((res) => {
        if (!cancelled) setUsersData(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load users.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [roleFilter, statusFilter, search, page, refreshKey]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    const controller = new AbortController();
    let cancelled = false;
    fetchAdminAccounts(controller.signal)
      .then((res) => {
        if (!cancelled) setAdmins(res.results);
      })
      .catch(() => {
        /* ignore */
      })
      .finally(() => {
        if (!cancelled) setAdminsLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isSuperAdmin, refreshKey]);

  useEffect(() => {
    if (!selectedUserId) return;
    const controller = new AbortController();
    let cancelled = false;
    fetchAdminUserDetail(selectedUserId, controller.signal)
      .then((res) => {
        if (!cancelled) setUserDetail(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load user details.");
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedUserId, refreshKey]);

  const users = useMemo(() => usersData?.results ?? [], [usersData]);

  const groupedUsers = useMemo(() => {
    const groups: Record<UserRole, AdminUserExtended[]> = {
      VOLUNTEER: [],
      PARTICIPANT: [],
      USER: [],
    };
    for (const u of users) {
      groups[u.role]?.push(u);
    }
    return groups;
  }, [users]);

  const totalPages = usersData
    ? Math.max(1, Math.ceil(usersData.count / PAGE_SIZE))
    : 1;

  const openRoleChangeConfirm = (user: AdminUserExtended, nextRole: UserRole) => {
    setConfirmState({
      title:
        nextRole === "VOLUNTEER"
          ? `Promote ${user.full_name} to Volunteer?`
          : `Revoke Volunteer role for ${user.full_name}?`,
      description:
        nextRole === "VOLUNTEER"
          ? "The user will gain Volunteer dashboard access and can be assigned teams."
          : "Changing this volunteer back to USER immediately removes all assigned teams and volunteer permissions.",
      confirmLabel: nextRole === "VOLUNTEER" ? "Promote to Volunteer" : "Set as User",
      tone: nextRole === "VOLUNTEER" ? "primary" : "danger",
      run: async () => {
        await updateAdminUserRole(user.id, nextRole);
        setConfirmState(null);
        setNotice(`Updated ${user.full_name}'s role to ${nextRole}.`);
        refresh();
      },
    });
  };

  const openToggleActiveConfirm = (user: AdminUserExtended) => {
    const nextActive = !user.is_active;
    setConfirmState({
      title: nextActive
        ? `Activate ${user.full_name}?`
        : `Deactivate ${user.full_name}?`,
      description: nextActive
        ? "This user will be allowed to sign in again."
        : user.role === "VOLUNTEER"
          ? "Deactivating this volunteer will immediately block login and clear their team assignments."
          : "Deactivating this user will immediately prevent them from signing in.",
      confirmLabel: nextActive ? "Activate Account" : "Deactivate Account",
      tone: nextActive ? "primary" : "danger",
      run: async () => {
        await updateAdminUser(user.id, { is_active: nextActive });
        setConfirmState(null);
        setNotice(
          `${user.full_name} has been ${nextActive ? "activated" : "deactivated"}.`,
        );
        refresh();
      },
    });
  };

  const openDeleteUserConfirm = (user: AdminUserExtended) => {
    setConfirmState({
      title: `Delete ${user.full_name}?`,
      description: `Permanently delete ${user.email} (${user.usn})? Accounts with led teams, team memberships, payment records, or certificates cannot be deleted and must be deactivated instead.`,
      confirmLabel: "Delete User",
      tone: "danger",
      run: async () => {
        await deleteAdminUser(user.id);
        setConfirmState(null);
        if (selectedUserId === user.id) closeUserDetail();
        setNotice(`Deleted user ${user.full_name}.`);
        refresh();
      },
    });
  };

  const renderUserRow = (user: AdminUserExtended) => (
    <tr
      key={user.id}
      className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
    >
      <td className="px-3 py-3.5 align-top first:pl-0">
        <p className="m-0 text-sm font-semibold text-[#161716]">
          {user.full_name}
        </p>
        <p className="m-0 font-mono text-[11px] text-[#817f79]">
          {user.usn} · {user.identifier ?? user.id.slice(0, 8).toUpperCase()}
        </p>
      </td>
      <td className="px-3 py-3.5 align-top">
        <p className="m-0 text-xs text-[#161716]">{user.email}</p>
        <p className="m-0 text-xs text-[#817f79]">
          {user.department} · {user.contact_number}
        </p>
      </td>
      <td className="px-3 py-3.5 align-top">
        <StatusPill label={user.role} tone={ROLE_TONE[user.role] ?? "neutral"} />
      </td>
      <td className="px-3 py-3.5 align-top text-xs text-[#817f79]">
        {user.role === "VOLUNTEER" ? (
          <span>{user.assigned_teams_count} assigned team(s)</span>
        ) : user.team_name ? (
          <span className="font-medium text-[#161716]">
            {user.team_name} ({user.team_role})
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="px-3 py-3.5 align-top text-xs text-[#817f79]">
        {formatDate(user.created_at)}
      </td>
      <td className="px-3 py-3.5 align-top">
        <StatusPill
          label={user.is_active ? "Active" : "Inactive"}
          tone={user.is_active ? "success" : "danger"}
        />
      </td>
      <td className="px-3 py-3.5 pr-0 align-top text-right">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openUserDetail(user.id)}
            title="View details"
            className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          <button
            type="button"
            onClick={() => setUserFormModal({ mode: "edit", user })}
            title="Edit user"
            className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          {user.role === "USER" ? (
            <button
              type="button"
              disabled={!user.is_active}
              onClick={() => openRoleChangeConfirm(user, "VOLUNTEER")}
              className="inline-flex h-8 items-center gap-1 rounded bg-[#161716] px-2.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:opacity-40"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Make Volunteer
            </button>
          ) : null}
          {user.role === "VOLUNTEER" ? (
            <button
              type="button"
              onClick={() => openRoleChangeConfirm(user, "USER")}
              className="inline-flex h-8 items-center gap-1 rounded border border-[#ba1a1a]/30 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50"
            >
              <UserMinus className="h-3.5 w-3.5" />
              Revoke
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => openToggleActiveConfirm(user)}
            className="inline-flex h-8 items-center rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            {user.is_active ? "Deactivate" : "Activate"}
          </button>
          <button
            type="button"
            onClick={() => openDeleteUserConfirm(user)}
            aria-label={`Delete ${user.full_name}`}
            className="inline-flex h-8 items-center rounded border border-[#ba1a1a]/25 bg-[#fefcf6] px-2 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );

  const tableHeader = (
    <thead>
      <tr className="border-b border-[#161716]/10">
        <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
          User &amp; ID
        </th>
        <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          Contact
        </th>
        <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          Role
        </th>
        <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          Team / Scope
        </th>
        <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          Registered
        </th>
        <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          Status
        </th>
        <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          Actions
        </th>
      </tr>
    </thead>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Directory &amp; access control
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            User &amp; Role Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Create accounts, inspect user relationships, transition eligible users to Volunteer, and activate or safely remove accounts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-10 items-center gap-2 rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
          >
            <RefreshCw className="h-4 w-4 text-[#ff4500]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setUserFormModal({ mode: "create" })}
            className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
          >
            <Plus className="h-4 w-4" />
            Create User
          </button>
        </div>
      </header>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 hover:bg-emerald-100"
            aria-label="Dismiss notice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3 text-sm font-medium text-[#410002]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-1 hover:bg-white/40"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <Panel
        title="Registered Users"
        subtitle="Filter by role, account status, or search by name, email, USN, or department"
        action={usersData ? `${usersData.count} total` : undefined}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, USN, department…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as UserRole | "ALL");
              setPage(1);
            }}
            aria-label="Filter by role"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Roles</option>
            <option value="USER">USER</option>
            <option value="PARTICIPANT">PARTICIPANT</option>
            <option value="VOLUNTEER">VOLUNTEER</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | "true" | "false");
              setPage(1);
            }}
            aria-label="Filter by account status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
          <button
            type="button"
            onClick={() => setGroupByRole((v) => !v)}
            className={`inline-flex h-10 items-center gap-1.5 rounded border px-3 text-xs font-semibold transition-colors ${
              groupByRole
                ? "border-[#ff4500] bg-[#ff4500]/10 text-[#ff4500]"
                : "border-[#161716]/15 bg-[#fefcf6] text-[#161716] hover:bg-[#eae9e5]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Group by Role
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading users…
          </div>
        ) : users.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#817f79]">
            No registered users match your current filters.
          </p>
        ) : groupByRole ? (
          <div className="space-y-6">
            {(["VOLUNTEER", "PARTICIPANT", "USER"] as UserRole[]).map((roleKey) => {
              const items = groupedUsers[roleKey];
              if (items.length === 0) return null;
              return (
                <div key={roleKey}>
                  <div className="mb-2 flex items-center gap-2">
                    <StatusPill label={roleKey} tone={ROLE_TONE[roleKey]} />
                    <span className="font-mono text-xs text-[#817f79]">
                      {items.length} user{items.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="-mx-2 overflow-x-auto px-2">
                    <table className="w-full min-w-[920px] border-collapse text-left">
                      {tableHeader}
                      <tbody>{items.map(renderUserRow)}</tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[920px] border-collapse text-left">
              {tableHeader}
              <tbody>{users.map(renderUserRow)}</tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
          <span className="font-mono text-[11px] text-[#817f79]">
            {usersData?.count ?? 0} total · page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex h-9 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex h-9 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Panel>

      {/* Super-Admin only section for managing Admin / Super Admin accounts */}
      {isSuperAdmin ? (
        <Panel
          title="Administrator Accounts (Super Admin Only)"
          subtitle="Manage canonical admin & super-admin accounts. Self-modification is blocked by the backend."
          action={`${admins.length} admins`}
        >
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
            >
              <Shield className="h-3.5 w-3.5" />
              Create Admin Account
            </button>
          </div>

          {adminsLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#817f79]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading admins…
            </div>
          ) : (
            <div className="-mx-2 overflow-x-auto px-2">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#161716]/10">
                    <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                      Administrator
                    </th>
                    <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                      Role
                    </th>
                    <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                      Status
                    </th>
                    <th className="px-3 py-2 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((adm) => {
                    const isSelf = adm.id === session?.user?.id;
                    return (
                      <tr
                        key={adm.id}
                        className="border-b border-[#161716]/5 last:border-0"
                      >
                        <td className="px-3 py-3 first:pl-0">
                          <p className="m-0 text-sm font-semibold text-[#161716]">
                            {adm.full_name || adm.email}{" "}
                            {isSelf ? (
                              <span className="font-mono text-[10px] uppercase text-[#ff4500]">
                                (You)
                              </span>
                            ) : null}
                          </p>
                          <p className="m-0 text-xs text-[#817f79]">
                            {adm.email}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <StatusPill
                            label={adm.role}
                            tone={adm.role === "SUPER_ADMIN" ? "info" : "neutral"}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <StatusPill
                            label={adm.is_active ? "Active" : "Inactive"}
                            tone={adm.is_active ? "success" : "danger"}
                          />
                        </td>
                        <td className="px-3 py-3 pr-0 text-right">
                          {isSelf ? (
                            <span className="font-mono text-[11px] text-[#817f79]">
                              Protected
                            </span>
                          ) : (
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    title: `Change ${adm.email} role?`,
                                    description: `Switch role to ${adm.role === "SUPER_ADMIN" ? "ADMIN" : "SUPER_ADMIN"}?`,
                                    confirmLabel: "Update Role",
                                    tone: "primary",
                                    run: async () => {
                                      await updateAdminAccount(adm.id, {
                                        role:
                                          adm.role === "SUPER_ADMIN"
                                            ? "ADMIN"
                                            : "SUPER_ADMIN",
                                      });
                                      setConfirmState(null);
                                      setNotice("Administrator role updated.");
                                      refresh();
                                    },
                                  })
                                }
                                className="inline-flex h-8 items-center rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                              >
                                {adm.role === "SUPER_ADMIN"
                                  ? "Set ADMIN"
                                  : "Set SUPER_ADMIN"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    title: `${adm.is_active ? "Deactivate" : "Activate"} ${adm.email}?`,
                                    description: adm.is_active
                                      ? "This administrator will immediately lose login access."
                                      : "Restore login access for this administrator.",
                                    confirmLabel: adm.is_active
                                      ? "Deactivate"
                                      : "Activate",
                                    tone: adm.is_active ? "danger" : "primary",
                                    run: async () => {
                                      await updateAdminAccount(adm.id, {
                                        is_active: !adm.is_active,
                                      });
                                      setConfirmState(null);
                                      setNotice("Administrator status updated.");
                                      refresh();
                                    },
                                  })
                                }
                                className="inline-flex h-8 items-center rounded border border-[#161716]/10 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                              >
                                {adm.is_active ? "Deactivate" : "Activate"}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      {/* User Detail Side Drawer */}
      {selectedUserId ? (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#161716]/40"
          onClick={closeUserDetail}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="User detail"
            className="h-full w-full max-w-md overflow-y-auto border-l border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#161716]/10 pb-4">
              <h2 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
                User Details
              </h2>
              <button
                type="button"
                onClick={closeUserDetail}
                aria-label="Close"
                className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailLoading || !userDetail ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading details…
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                <dl className="grid grid-cols-1 gap-2.5">
                  <DetailItem label="Full Name" value={userDetail.full_name} />
                  <DetailItem label="Identifier" value={`${userDetail.usn} · ${userDetail.id}`} mono />
                  <DetailItem label="Email" value={userDetail.email} />
                  <DetailItem label="Department & Contact" value={`${userDetail.department} · ${userDetail.contact_number}`} />
                  <DetailItem label="Role & Status" value={`${userDetail.role} · ${userDetail.is_active ? "Active" : "Inactive"}`} />
                  <DetailItem label="Registered" value={formatDate(userDetail.created_at)} />
                </dl>

                {userDetail.teams.length > 0 ? (
                  <div>
                    <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                      Team Membership
                    </p>
                    <div className="space-y-2">
                      {userDetail.teams.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3"
                        >
                          <p className="m-0 text-sm font-semibold text-[#161716]">
                            {t.name} ({t.role_in_team})
                          </p>
                          <p className="m-0 text-xs text-[#817f79]">
                            {t.event_title ?? "Event"} · {t.approval_status}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {userDetail.assigned_teams.length > 0 ? (
                  <div>
                    <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                      Assigned Volunteer Teams ({userDetail.assigned_teams.length})
                    </p>
                    <div className="space-y-2">
                      {userDetail.assigned_teams.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3"
                        >
                          <p className="m-0 text-sm font-semibold text-[#161716]">
                            {t.name}
                          </p>
                          <p className="m-0 text-xs text-[#817f79]">
                            {t.event_title ?? "Event"} · {t.approval_status}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div>
                  <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                    Recent Account Activity
                  </p>
                  {userDetail.recent_activity.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No activity recorded for this account.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {userDetail.recent_activity.map((act) => (
                        <li
                          key={act.id}
                          className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-2.5 text-xs"
                        >
                          <p className="m-0 font-semibold text-[#161716]">
                            {act.title}{" "}
                            <span className="font-mono text-[10px] font-normal text-[#817f79]">
                              · {act.time}
                            </span>
                          </p>
                          <p className="m-0 mt-0.5 text-[#817f79]">
                            {act.detail} (by {act.actor})
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      ) : null}

      {/* Create / Edit User Modal */}
      {userFormModal ? (
        <UserFormModal
          mode={userFormModal.mode}
          user={userFormModal.user}
          onClose={() => setUserFormModal(null)}
          onSaved={(msg) => {
            setUserFormModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {/* Create Admin Account Modal (SUPER_ADMIN) */}
      {adminModalOpen ? (
        <AdminAccountFormModal
          onClose={() => setAdminModalOpen(false)}
          onSaved={(msg) => {
            setAdminModalOpen(false);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {confirmState ? (
        <AdminConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          tone={confirmState.tone}
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.run}
        />
      ) : null}
    </div>
  );
}

function DetailItem({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
        {label}
      </dt>
      <dd
        className={`m-0 mt-1 text-[#161716] ${
          mono ? "break-all font-mono text-xs" : "text-sm font-semibold"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function UserFormModal({
  mode,
  user,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  user?: AdminUserExtended;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [usn, setUsn] = useState(user?.usn ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [contactNumber, setContactNumber] = useState(user?.contact_number ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"USER" | "VOLUNTEER">(
    user?.role === "VOLUNTEER" ? "VOLUNTEER" : "USER",
  );
  const [isActive, setIsActive] = useState(user?.is_active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !usn.trim() || !department.trim()) {
      setError("All required fields must be filled.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!isValidPhone(contactNumber)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (mode === "create" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "create") {
        await createAdminUser({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          usn: usn.trim().toUpperCase(),
          department: department.trim(),
          contact_number: contactNumber.trim(),
          password,
          role,
          is_active: isActive,
        });
        onSaved(`Created ${role} account for ${fullName.trim()}.`);
      } else if (user) {
        await updateAdminUser(user.id, {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          usn: usn.trim().toUpperCase(),
          department: department.trim(),
          contact_number: contactNumber.trim(),
          is_active: isActive,
        });
        onSaved(`Updated user details for ${fullName.trim()}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save user.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Create User" : "Edit User"}
        className="w-full max-w-lg rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <div>
            <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ff4500]">
              {mode === "create" ? "New account" : "Edit account"}
            </p>
            <h3 className="m-0 mt-1 text-lg font-bold tracking-tight text-[#161716]">
              {mode === "create" ? "Create User Account" : `Edit ${user?.full_name}`}
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Full Name *
              </span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                USN / Identifier *
              </span>
              <input
                required
                maxLength={20}
                value={usn}
                onChange={(e) => setUsn(e.target.value.toUpperCase())}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Email Address *
            </span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Department *
              </span>
              <input
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                10-digit Contact *
              </span>
              <input
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(sanitizePhoneInput(e.target.value))}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>

          {mode === "create" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Password *
                </span>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Initial Role
                </span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "USER" | "VOLUNTEER")}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
                >
                  <option value="USER">USER</option>
                  <option value="VOLUNTEER">VOLUNTEER</option>
                </select>
              </label>
            </div>
          ) : null}

          <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#161716]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#ff4500]"
            />
            Account is active
          </label>

          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create User" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminAccountFormModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "SUPER_ADMIN">("ADMIN");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !isValidEmail(email) || password.length < 8) {
      setError("Provide name, valid email, and an 8+ character password.");
      return;
    }
    setBusy(true);
    try {
      await createAdminAccount({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      onSaved(`Created ${role} account for ${email.trim().toLowerCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create admin.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create Administrator Account"
        className="w-full max-w-md rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
            Create Administrator
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Full Name *
            </span>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Email *
            </span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Password *
            </span>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Role
            </span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "ADMIN" | "SUPER_ADMIN")}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </label>

          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex h-10 items-center rounded border border-[#161716]/15 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] hover:bg-[#ff4500] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
