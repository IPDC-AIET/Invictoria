import { useCallback, useEffect, useMemo, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  UserCog,
  UserMinus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import type { IconComponent, StatusTone } from "@/components/dashboard/types";
import {
  AdminApiError,
  assignTeamVolunteer,
  bulkUpdateVolunteerTeams,
  fetchAdminTeams,
  fetchAdminUsers,
  fetchAllAdminTeams,
  fetchAllVolunteers,
  isAuthorizedAdminSession,
  updateAdminUserRole,
  type AdminTeamItem,
  type AdminUserItem,
  type PaginatedResponse,
  type UserRole,
} from "./volunteerAdminApi";

type ActiveTab = "volunteers" | "users" | "teams";

const ROLE_TONE: Record<UserRole, StatusTone> = {
  VOLUNTEER: "info",
  PARTICIPANT: "success",
  USER: "neutral",
};

const TEAM_STATUS_TONE: Record<string, StatusTone> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
};

const PAGE_SIZE = 20;

function SummaryCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: IconComponent;
}) {
  return (
    <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
          {label}
        </span>
        <Icon className="h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
      </div>
      <div className="mt-4 text-4xl font-bold tracking-tight text-[#161716]">
        {value}
      </div>
      <div className="mt-2 text-xs leading-relaxed text-[#817f79]">{hint}</div>
    </div>
  );
}

export default function RoleManagementPage() {
  const authorized = isAuthorizedAdminSession();
  const [activeTab, setActiveTab] = useState<ActiveTab>("volunteers");
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  // Shared global lists for summary & volunteer assignment modals
  const [volunteers, setVolunteers] = useState<AdminUserItem[]>([]);
  const [allTeams, setAllTeams] = useState<AdminTeamItem[]>([]);
  const [metaLoading, setMetaLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Users tab state
  const [usersPageData, setUsersPageData] = useState<PaginatedResponse<AdminUserItem> | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | "ALL">("ALL");
  const [userPage, setUserPage] = useState(1);

  // Teams tab state
  const [teamsPageData, setTeamsPageData] = useState<PaginatedResponse<AdminTeamItem> | null>(null);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [teamSearch, setTeamSearch] = useState("");
  const [teamAssignmentFilter, setTeamAssignmentFilter] = useState<string>("ALL");
  const [teamPage, setTeamPage] = useState(1);

  // Action feedback
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Role confirmation dialog
  const [roleDialog, setRoleDialog] = useState<{
    user: AdminUserItem;
    nextRole: UserRole;
  } | null>(null);

  // Multi-team assignment modal
  const [assignModalVolunteer, setAssignModalVolunteer] = useState<AdminUserItem | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<Set<string>>(new Set());
  const [modalSearch, setModalSearch] = useState("");
  const [savingModal, setSavingModal] = useState(false);

  // Reassignment confirmation when selecting a team already assigned to someone else
  const [reassignConfirm, setReassignConfirm] = useState<{
    team: AdminTeamItem;
    nextVolunteerId: string | null;
    nextVolunteerName: string;
  } | null>(null);

  const refreshAll = useCallback(() => {
    setMetaLoading(true);
    setLoadError(null);
    setUsersLoading(true);
    setTeamsLoading(true);
    setRefreshKey((k) => k + 1);
  }, [setRefreshKey]);

  // Load volunteers + all teams for overview & assignment controls
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAllVolunteers(controller.signal),
      fetchAllAdminTeams(controller.signal),
    ])
      .then(([vols, teams]) => {
        if (cancelled) return;
        setVolunteers(vols);
        setAllTeams(teams);
        setUnauthorized(false);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (
          err instanceof AdminApiError &&
          (err.kind === "unauthorized" || err.kind === "forbidden")
        ) {
          setUnauthorized(true);
        } else {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load volunteer management data.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey]);

  // Load paginated users list
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminUsers(
      { role: userRoleFilter, search: userSearch, page: userPage },
      controller.signal,
    )
      .then((res) => {
        if (!cancelled) {
          setUsersPageData(res);
          setUnauthorized(false);
        }
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (
          err instanceof AdminApiError &&
          (err.kind === "unauthorized" || err.kind === "forbidden")
        ) {
          setUnauthorized(true);
        }
      })
      .finally(() => {
        if (!cancelled) setUsersLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [userRoleFilter, userSearch, userPage, refreshKey]);

  // Load paginated teams list
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminTeams(
      {
        search: teamSearch,
        assignedVolunteerId: teamAssignmentFilter,
        page: teamPage,
      },
      controller.signal,
    )
      .then((res) => {
        if (!cancelled) {
          setTeamsPageData(res);
          setUnauthorized(false);
        }
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (
          err instanceof AdminApiError &&
          (err.kind === "unauthorized" || err.kind === "forbidden")
        ) {
          setUnauthorized(true);
        }
      })
      .finally(() => {
        if (!cancelled) setTeamsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [teamSearch, teamAssignmentFilter, teamPage, refreshKey]);

  const teamsAssignedCount = useMemo(
    () => allTeams.filter((t) => Boolean(t.assigned_volunteer)).length,
    [allTeams],
  );
  const teamsUnassignedCount = useMemo(
    () => allTeams.filter((t) => !t.assigned_volunteer).length,
    [allTeams],
  );

  const openAssignModal = (volunteer: AdminUserItem) => {
    const initial = new Set(
      allTeams
        .filter((t) => t.assigned_volunteer?.id === volunteer.id)
        .map((t) => t.id),
    );
    setSelectedTeamIds(initial);
    setModalSearch("");
    setActionError(null);
    setAssignModalVolunteer(volunteer);
  };

  const handleConfirmRoleChange = async () => {
    if (!roleDialog) return;
    const { user, nextRole } = roleDialog;
    setBusyId(user.id);
    setActionError(null);
    setNotice(null);
    try {
      await updateAdminUserRole(user.id, nextRole);
      setNotice(
        nextRole === "VOLUNTEER"
          ? `${user.full_name} is now a Volunteer and can be assigned teams.`
          : `Revoked Volunteer role for ${user.full_name}. All assigned teams have been cleared.`,
      );
      setRoleDialog(null);
      refreshAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update user role.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveVolunteerTeams = async () => {
    if (!assignModalVolunteer) return;
    setSavingModal(true);
    setActionError(null);
    setNotice(null);

    const currentlyAssigned = new Set(
      allTeams
        .filter((t) => t.assigned_volunteer?.id === assignModalVolunteer.id)
        .map((t) => t.id),
    );
    const assignTeamIds = Array.from(selectedTeamIds).filter(
      (id) => !currentlyAssigned.has(id),
    );
    const unassignTeamIds = Array.from(currentlyAssigned).filter(
      (id) => !selectedTeamIds.has(id),
    );

    try {
      await bulkUpdateVolunteerTeams(assignModalVolunteer.id, {
        assignTeamIds,
        unassignTeamIds,
      });
      setNotice(
        `Updated team assignments for ${assignModalVolunteer.full_name} (${selectedTeamIds.size} assigned).`,
      );
      setAssignModalVolunteer(null);
      refreshAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update team assignments.",
      );
    } finally {
      setSavingModal(false);
    }
  };

  const handleDirectTeamAssignment = async (
    team: AdminTeamItem,
    nextVolunteerId: string | null,
  ) => {
    if ((team.assigned_volunteer?.id ?? null) === nextVolunteerId) return;

    // Confirm before reassigning or removing an existing volunteer assignment
    if (team.assigned_volunteer) {
      const targetVol = volunteers.find((v) => v.id === nextVolunteerId);
      setReassignConfirm({
        team,
        nextVolunteerId,
        nextVolunteerName: targetVol ? targetVol.full_name : "Unassigned",
      });
      return;
    }

    await executeTeamAssignment(team, nextVolunteerId);
  };

  const executeTeamAssignment = async (
    team: AdminTeamItem,
    nextVolunteerId: string | null,
  ) => {
    setBusyId(team.id);
    setActionError(null);
    setNotice(null);
    try {
      await assignTeamVolunteer(team.id, nextVolunteerId);
      const volName = volunteers.find((v) => v.id === nextVolunteerId)?.full_name;
      setNotice(
        nextVolunteerId
          ? `Assigned ${team.name} to ${volName ?? "volunteer"}.`
          : `Removed volunteer assignment from ${team.name}.`,
      );
      setReassignConfirm(null);
      refreshAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update team assignment.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const modalFilteredTeams = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return allTeams;
    return allTeams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.event_title ?? "").toLowerCase().includes(q) ||
        t.institution.toLowerCase().includes(q),
    );
  }, [allTeams, modalSearch]);

  const userTotalPages = usersPageData
    ? Math.max(1, Math.ceil(usersPageData.count / PAGE_SIZE))
    : 1;
  const teamTotalPages = teamsPageData
    ? Math.max(1, Math.ceil(teamsPageData.count / PAGE_SIZE))
    : 1;

  return (
    <section id="role-management" className="scroll-mt-28">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Admin panel
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Volunteer &amp; Role Management
          </h1>
          <p className="mt-3 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Promote eligible users to Volunteer, assign multiple teams per volunteer, and revoke volunteer access cleanly.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshAll}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] transition-colors hover:bg-[#eae9e5]"
        >
          <RefreshCw className="h-4 w-4 text-[#ff4500]" aria-hidden="true" />
          Refresh
        </button>
      </header>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Registered Users"
          value={usersPageData ? usersPageData.count : "—"}
          hint="All non-admin accounts"
          icon={Users}
        />
        <SummaryCard
          label="Active Volunteers"
          value={metaLoading ? "—" : volunteers.length}
          hint="Authorized field operators"
          icon={UserCog}
        />
        <SummaryCard
          label="Assigned Teams"
          value={metaLoading ? "—" : teamsAssignedCount}
          hint="Teams linked to a volunteer"
          icon={UserCheck}
        />
        <SummaryCard
          label="Unassigned Teams"
          value={metaLoading ? "—" : teamsUnassignedCount}
          hint="Awaiting volunteer coverage"
          icon={UsersRound}
        />
      </div>

      {/* Auth Warning */}
      {unauthorized || !authorized ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
        >
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="m-0 text-sm font-semibold tracking-tight text-[#161716]">
              Authenticated ADMIN session required
            </p>
            <p className="mt-1 mb-0 text-xs leading-relaxed text-[#817f79]">
              Managing user roles and volunteer team assignments requires an active Administrator JWT session.
            </p>
            <Link
              to="/signin"
              className="mt-3 inline-flex h-9 items-center rounded-md bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
            >
              Sign in as Admin
            </Link>
          </div>
        </div>
      ) : null}

      {/* Feedback banners */}
      {notice ? (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-[#161716]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ff4500]" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="rounded p-1 text-[#817f79] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {actionError || loadError ? (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#410002]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            <span>{actionError ?? loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setLoadError(null);
            }}
            aria-label="Dismiss error"
            className="rounded p-1 text-[#410002] hover:bg-[#ba1a1a]/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Section Switcher */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#161716]/10 pb-3">
        {(
          [
            { id: "volunteers", label: `Volunteers & Teams (${volunteers.length})` },
            { id: "users", label: "Users & Role Control" },
            { id: "teams", label: `Team Assignment Matrix (${allTeams.length})` },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex h-10 items-center rounded-md px-4 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#161716] text-[#fefcf6]"
                  : "border border-[#161716]/10 bg-[#fefcf6] text-[#161716] hover:bg-[#eae9e5]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Volunteers & Assigned Teams */}
      {activeTab === "volunteers" ? (
        <div className="mt-6">
          <Panel
            title="Registered Volunteers"
            subtitle="View each volunteer's assigned teams, assign multiple teams, or remove assignments"
            action={`${volunteers.length} volunteers`}
          >
            {metaLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading volunteers…
              </div>
            ) : volunteers.length === 0 ? (
              <div className="py-10 text-center">
                <UserCog className="mx-auto h-7 w-7 text-[#ff4500]" />
                <p className="mt-2 mb-0 text-sm font-semibold text-[#161716]">
                  No volunteers registered yet
                </p>
                <p className="mt-1 mb-0 text-xs text-[#817f79]">
                  Switch to Users &amp; Role Control to promote an eligible User account to Volunteer.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("users")}
                  className="mt-4 inline-flex h-9 items-center rounded-md bg-[#eae9e5] px-4 text-xs font-semibold text-[#161716] transition-colors hover:bg-[#ff4500] hover:text-white"
                >
                  Browse Users
                </button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {volunteers.map((vol) => {
                  const assigned = allTeams.filter(
                    (t) => t.assigned_volunteer?.id === vol.id,
                  );
                  return (
                    <div
                      key={vol.id}
                      className="flex flex-col justify-between rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="m-0 truncate text-base font-bold tracking-tight text-[#161716]">
                              {vol.full_name}
                            </h3>
                            <p className="mt-0.5 mb-0 truncate font-mono text-[11px] text-[#817f79]">
                              {vol.usn} · {vol.department} · {vol.email}
                            </p>
                          </div>
                          <StatusPill label={`${assigned.length} teams`} tone="info" />
                        </div>

                        <div className="mt-4 border-t border-[#161716]/10 pt-3">
                          <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                            Assigned Teams
                          </p>
                          {assigned.length === 0 ? (
                            <p className="m-0 text-xs text-[#817f79]">
                              No teams assigned yet.
                            </p>
                          ) : (
                            <ul className="m-0 space-y-2 p-0">
                              {assigned.map((team) => (
                                <li
                                  key={team.id}
                                  className="flex items-center justify-between gap-2 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 py-2"
                                >
                                  <div className="min-w-0">
                                    <p className="m-0 truncate text-xs font-semibold text-[#161716]">
                                      {team.name}
                                    </p>
                                    <p className="m-0 truncate text-[11px] text-[#817f79]">
                                      {team.event_title ?? "Event"} · {team.team_size} member
                                      {team.team_size === 1 ? "" : "s"} · {team.approval_status}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={busyId === team.id}
                                    onClick={() => handleDirectTeamAssignment(team, null)}
                                    title="Remove team assignment"
                                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#161716]/10 bg-[#fefcf6] px-2 text-[11px] font-semibold text-[#161716] transition-colors hover:border-[#ba1a1a]/30 hover:bg-[#ffdad6]/50 hover:text-[#ba1a1a] disabled:opacity-40"
                                  >
                                    <X className="h-3 w-3" />
                                    Remove
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#161716]/10 pt-3">
                        <button
                          type="button"
                          onClick={() => openAssignModal(vol)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
                        >
                          <UsersRound className="h-3.5 w-3.5" />
                          Assign / Manage Teams
                        </button>
                        <button
                          type="button"
                          disabled={busyId === vol.id}
                          onClick={() => setRoleDialog({ user: vol, nextRole: "USER" })}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#ba1a1a] transition-colors hover:bg-[#ffdad6]/40 disabled:opacity-40"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Revoke Role
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {/* Tab 2: Users & Role Control */}
      {activeTab === "users" ? (
        <div className="mt-6">
          <Panel
            title="All Registered Users"
            subtitle="Change eligible USER accounts to VOLUNTEER, or revoke VOLUNTEER permissions back to USER"
            action={`${usersPageData?.count ?? 0} total`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-[#817f79]" />
                <input
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Search by name, email, USN or department"
                  className="w-full bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79]"
                />
              </label>
              <select
                aria-label="Filter by role"
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value as UserRole | "ALL");
                  setUserPage(1);
                }}
                className="h-10 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
              >
                <option value="ALL">All roles</option>
                <option value="USER">USER (Eligible)</option>
                <option value="VOLUNTEER">VOLUNTEER</option>
                <option value="PARTICIPANT">PARTICIPANT</option>
              </select>
            </div>

            {usersLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading users…
              </div>
            ) : !usersPageData || usersPageData.results.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#817f79]">
                No users match your current filter.
              </div>
            ) : (
              <>
                <div className="mt-4 -mx-2 overflow-x-auto px-2">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#161716]/10">
                        {["User", "USN & Dept", "Role", "Assignments", "Actions"].map((h) => (
                          <th
                            key={h}
                            className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {usersPageData.results.map((u) => (
                        <tr
                          key={u.id}
                          className="border-b border-[#161716]/5 transition-colors last:border-0 hover:bg-[#fafafa]"
                        >
                          <td className="px-3 py-3.5 first:pl-0">
                            <span className="block text-sm font-semibold text-[#161716]">
                              {u.full_name}
                            </span>
                            <span className="block text-xs text-[#817f79]">{u.email}</span>
                          </td>
                          <td className="px-3 py-3.5 text-xs text-[#817f79]">
                            <span className="font-mono text-[#161716]">{u.usn}</span> ·{" "}
                            {u.department}
                          </td>
                          <td className="px-3 py-3.5">
                            <StatusPill label={u.role} tone={ROLE_TONE[u.role]} />
                          </td>
                          <td className="px-3 py-3.5 text-xs text-[#817f79]">
                            {u.role === "VOLUNTEER"
                              ? `${u.assigned_teams_count} assigned team${u.assigned_teams_count === 1 ? "" : "s"}`
                              : u.team_id
                                ? "Competing in team"
                                : "—"}
                          </td>
                          <td className="px-3 py-3.5 pr-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {u.role === "USER" ? (
                                <button
                                  type="button"
                                  disabled={busyId === u.id}
                                  onClick={() =>
                                    setRoleDialog({ user: u, nextRole: "VOLUNTEER" })
                                  }
                                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#eae9e5] px-3 text-xs font-semibold text-[#161716] transition-colors hover:bg-[#ff4500] hover:text-white disabled:opacity-40"
                                >
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Make Volunteer
                                </button>
                              ) : u.role === "VOLUNTEER" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openAssignModal(u)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"
                                  >
                                    Manage Teams
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === u.id}
                                    onClick={() =>
                                      setRoleDialog({ user: u, nextRole: "USER" })
                                    }
                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/40 disabled:opacity-40"
                                  >
                                    Revoke Volunteer
                                  </button>
                                </>
                              ) : (
                                <span className="font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
                                  Team member (locked)
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
                  <span className="font-mono text-[11px] text-[#817f79]">
                    {usersPageData.count} total · page {userPage} of {userTotalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      disabled={userPage <= 1}
                      className="inline-flex h-9 items-center gap-1 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserPage((p) => Math.min(userTotalPages, p + 1))}
                      disabled={userPage >= userTotalPages}
                      className="inline-flex h-9 items-center gap-1 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </Panel>
        </div>
      ) : null}

      {/* Tab 3: Team Assignment Matrix */}
      {activeTab === "teams" ? (
        <div className="mt-6">
          <Panel
            title="Team Assignment Matrix"
            subtitle="Assign, reassign, or unassign volunteers for every registered team"
            action={`${teamsPageData?.count ?? 0} teams`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-[#817f79]" />
                <input
                  value={teamSearch}
                  onChange={(e) => {
                    setTeamSearch(e.target.value);
                    setTeamPage(1);
                  }}
                  placeholder="Search team name, event, institution or participant"
                  className="w-full bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79]"
                />
              </label>
              <select
                aria-label="Filter by assigned volunteer"
                value={teamAssignmentFilter}
                onChange={(e) => {
                  setTeamAssignmentFilter(e.target.value);
                  setTeamPage(1);
                }}
                className="h-10 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
              >
                <option value="ALL">All teams</option>
                <option value="unassigned">Unassigned only</option>
                {volunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    Assigned to {v.full_name}
                  </option>
                ))}
              </select>
            </div>

            {teamsLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading teams…
              </div>
            ) : !teamsPageData || teamsPageData.results.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#817f79]">
                No teams match your current filter.
              </div>
            ) : (
              <>
                <div className="mt-4 -mx-2 overflow-x-auto px-2">
                  <table className="w-full min-w-[800px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#161716]/10">
                        {["Team", "Event", "Members", "Status", "Assigned Volunteer"].map((h) => (
                          <th
                            key={h}
                            className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {teamsPageData.results.map((t) => (
                        <tr
                          key={t.id}
                          className="border-b border-[#161716]/5 transition-colors last:border-0 hover:bg-[#fafafa]"
                        >
                          <td className="px-3 py-3.5 first:pl-0">
                            <span className="block text-sm font-semibold text-[#161716]">
                              {t.name}
                            </span>
                            <span className="block text-xs text-[#817f79]">
                              {t.institution} · #{t.id.slice(0, 8).toUpperCase()}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-xs text-[#161716]">
                            {t.event_title ?? "—"}
                          </td>
                          <td className="px-3 py-3.5 text-xs text-[#817f79]">
                            <span className="font-semibold text-[#161716]">
                              {t.team_size} / 2
                            </span>{" "}
                            · {t.leader.full_name}
                            {t.member_2 ? `, ${t.member_2.full_name}` : ""}
                          </td>
                          <td className="px-3 py-3.5">
                            <StatusPill
                              label={t.approval_status}
                              tone={TEAM_STATUS_TONE[t.approval_status] ?? "neutral"}
                            />
                          </td>
                          <td className="px-3 py-3.5 pr-0">
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Assign volunteer for ${t.name}`}
                                disabled={busyId === t.id}
                                value={t.assigned_volunteer?.id ?? ""}
                                onChange={(e) =>
                                  handleDirectTeamAssignment(
                                    t,
                                    e.target.value ? e.target.value : null,
                                  )
                                }
                                className="h-9 min-w-[200px] rounded-md border border-[#161716]/10 bg-[#fafafa] px-2.5 text-xs font-medium text-[#161716] outline-none focus:border-[#ff4500]"
                              >
                                <option value="">Unassigned</option>
                                {volunteers.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.full_name} ({v.usn})
                                  </option>
                                ))}
                              </select>
                              {busyId === t.id ? (
                                <Loader2 className="h-4 w-4 animate-spin text-[#ff4500]" />
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
                  <span className="font-mono text-[11px] text-[#817f79]">
                    {teamsPageData.count} total · page {teamPage} of {teamTotalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTeamPage((p) => Math.max(1, p - 1))}
                      disabled={teamPage <= 1}
                      className="inline-flex h-9 items-center gap-1 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeamPage((p) => Math.min(teamTotalPages, p + 1))}
                      disabled={teamPage >= teamTotalPages}
                      className="inline-flex h-9 items-center gap-1 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5] disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </Panel>
        </div>
      ) : null}

      {/* Role Change Confirmation Dialog */}
      {roleDialog ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => busyId === null && setRoleDialog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4500]" />
              <div>
                <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
                  {roleDialog.nextRole === "VOLUNTEER"
                    ? "Promote user to Volunteer?"
                    : "Revoke Volunteer role?"}
                </h3>
                <p className="mt-2 mb-0 text-sm text-[#817f79]">
                  {roleDialog.nextRole === "VOLUNTEER"
                    ? `${roleDialog.user.full_name} (${roleDialog.user.usn}) will gain access to the Volunteer Dashboard for teams assigned by admins.`
                    : `Changing ${roleDialog.user.full_name} back to USER will immediately revoke all Volunteer permissions and unassign all their teams.`}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => setRoleDialog(null)}
                className="inline-flex h-10 items-center rounded-md border border-[#161716]/10 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={handleConfirmRoleChange}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:opacity-40"
              >
                {busyId === roleDialog.user.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {roleDialog.nextRole === "VOLUNTEER"
                  ? "Confirm Promotion"
                  : "Revoke Volunteer"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Reassign / Remove Confirmation Dialog */}
      {reassignConfirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => busyId === null && setReassignConfirm(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
              {reassignConfirm.nextVolunteerId
                ? "Reassign team volunteer?"
                : "Remove volunteer assignment?"}
            </h3>
            <p className="mt-2 mb-0 text-sm text-[#817f79]">
              {reassignConfirm.nextVolunteerId
                ? `Team "${reassignConfirm.team.name}" is currently assigned to ${reassignConfirm.team.assigned_volunteer?.full_name}. Reassign it to ${reassignConfirm.nextVolunteerName}?`
                : `Remove ${reassignConfirm.team.assigned_volunteer?.full_name} from team "${reassignConfirm.team.name}"? They will immediately lose access to manage this team.`}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => setReassignConfirm(null)}
                className="inline-flex h-10 items-center rounded-md border border-[#161716]/10 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() =>
                  executeTeamAssignment(
                    reassignConfirm.team,
                    reassignConfirm.nextVolunteerId,
                  )
                }
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:opacity-40"
              >
                {busyId === reassignConfirm.team.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Confirm
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Multi-team Assignment Modal */}
      {assignModalVolunteer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => !savingModal && setAssignModalVolunteer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Assign teams to volunteer"
            className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl border border-[#161716]/10 bg-[#fefcf6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 px-5 py-4">
              <div>
                <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ff4500]">
                  Multi-team assignment
                </p>
                <h3 className="mt-1 mb-0 text-lg font-bold tracking-tight text-[#161716]">
                  {assignModalVolunteer.full_name}
                </h3>
                <p className="mt-0.5 mb-0 text-xs text-[#817f79]">
                  Select one or more teams for this volunteer to manage.
                </p>
              </div>
              <button
                type="button"
                disabled={savingModal}
                onClick={() => setAssignModalVolunteer(null)}
                aria-label="Close"
                className="rounded-md p-2 text-[#161716] hover:bg-[#eae9e5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-[#161716]/10 px-5 py-3">
              <label className="flex items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-[#817f79]" />
                <input
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Filter teams by name, event or institution…"
                  className="w-full bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79]"
                />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3">
              {modalFilteredTeams.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#817f79]">
                  No teams found.
                </p>
              ) : (
                <ul className="m-0 space-y-2 p-0">
                  {modalFilteredTeams.map((team) => {
                    const checked = selectedTeamIds.has(team.id);
                    const otherVolunteer =
                      team.assigned_volunteer &&
                      team.assigned_volunteer.id !== assignModalVolunteer.id
                        ? team.assigned_volunteer
                        : null;
                    return (
                      <li key={team.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeamIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(team.id)) next.delete(team.id);
                              else next.add(team.id);
                              return next;
                            });
                          }}
                          className={`flex w-full items-start justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors ${
                            checked
                              ? "border-[#ff4500]/50 bg-[#ff4500]/5"
                              : "border-[#161716]/10 bg-[#fafafa] hover:bg-[#eae9e5]/60"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-[#161716]">
                                {team.name}
                              </span>
                              <span className="rounded bg-[#eae9e5] px-1.5 py-0.5 font-mono text-[10px] text-[#817f79]">
                                {team.team_size}/2
                              </span>
                            </div>
                            <p className="mt-0.5 mb-0 truncate text-xs text-[#817f79]">
                              {team.event_title ?? "Event"} · {team.institution} ·{" "}
                              {team.approval_status}
                            </p>
                            {otherVolunteer ? (
                              <p className="mt-1 mb-0 text-[11px] font-medium text-amber-700">
                                Currently assigned to {otherVolunteer.full_name} (selecting will reassign)
                              </p>
                            ) : null}
                          </div>
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? "border-[#ff4500] bg-[#ff4500] text-white"
                                : "border-[#161716]/25 bg-[#fefcf6]"
                            }`}
                          >
                            {checked ? <Check className="h-3.5 w-3.5" /> : null}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 px-5 py-4">
              <span className="font-mono text-xs text-[#817f79]">
                {selectedTeamIds.size} team{selectedTeamIds.size === 1 ? "" : "s"} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingModal}
                  onClick={() => setAssignModalVolunteer(null)}
                  className="inline-flex h-10 items-center rounded-md border border-[#161716]/10 bg-[#fefcf6] px-4 text-sm font-semibold text-[#161716] hover:bg-[#eae9e5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingModal}
                  onClick={handleSaveVolunteerTeams}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#161716] px-4 text-sm font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500] disabled:opacity-40"
                >
                  {savingModal ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save Assignments
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
