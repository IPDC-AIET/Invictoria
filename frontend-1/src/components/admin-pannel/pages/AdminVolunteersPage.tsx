import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  UsersRound,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import { isValidEmail, isValidPhone, sanitizePhoneInput } from "@/utils/validation";
import { buildAdminHref } from "../adminPannel.constants";
import { AdminButton } from "../components/AdminButton";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import { useDocumentScrollLock } from "../components/useDocumentScrollLock";
import {
  createAdminUser,
  fetchAdminUserDetail,
  fetchAllAdminTeamsExtended,
  updateAdminUser,
  type AdminTeamExtended,
  type AdminUserDetail,
  type AdminUserExtended,
} from "../adminService";
import {
  assignTeamVolunteer,
  bulkUpdateVolunteerTeams,
  fetchAllEligibleRegularUsers,
  fetchAllVolunteers,
  updateAdminUserRole,
} from "../volunteerAdminApi";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminVolunteersPage({
  basePath = "/admin",
}: {
  basePath?: string;
}) {
  const [volunteers, setVolunteers] = useState<AdminUserExtended[]>([]);
  const [eligibleUsers, setEligibleUsers] = useState<AdminUserExtended[]>([]);
  const [allTeams, setAllTeams] = useState<AdminTeamExtended[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshKey, setRefreshKey } = useAutoRefreshKey();

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [teamFilter, setTeamFilter] = useState<string>("ALL");

  // Multi-team assignment modal
  const [assignVolunteer, setAssignVolunteer] = useState<AdminUserExtended | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<Set<string>>(new Set());
  const [modalSearch, setModalSearch] = useState("");
  const [savingModal, setSavingModal] = useState(false);

  // Volunteer detail drawer
  const [detailVolunteerId, setDetailVolunteerId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<AdminUserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  useDocumentScrollLock(Boolean(detailVolunteerId || assignVolunteer));

  // Add Volunteer modal
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Promote eligible user selector
  const [promoteUserId, setPromoteUserId] = useState("");

  // Confirmation dialog
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "danger" | "primary";
    run: () => Promise<void>;
  } | null>(null);

  const openVolunteerDetail = useCallback((volunteerId: string) => {
    setDetailVolunteerId(volunteerId);
    setDetailData(null);
    setDetailError(null);
    setDetailLoading(true);
  }, []);

  const closeVolunteerDetail = useCallback(() => {
    setDetailVolunteerId(null);
    setDetailData(null);
    setDetailError(null);
    setDetailLoading(false);
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    if (detailVolunteerId) setDetailLoading(true);
    setRefreshKey((k) => k + 1);
  }, [detailVolunteerId, setRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAllVolunteers(controller.signal),
      fetchAllAdminTeamsExtended(controller.signal),
      fetchAllEligibleRegularUsers(controller.signal),
    ])
      .then(([vols, teams, regularUsers]) => {
        if (cancelled) return;
        setVolunteers(vols);
        setAllTeams(teams);
        setEligibleUsers(regularUsers);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load volunteer data.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!detailVolunteerId) return;
    const controller = new AbortController();
    let cancelled = false;
    fetchAdminUserDetail(detailVolunteerId, controller.signal)
      .then((res) => {
        if (!cancelled) setDetailData(res);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setDetailError(
            err instanceof Error
              ? err.message
              : "Failed to load volunteer details.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [detailVolunteerId, refreshKey]);

  const filteredVolunteers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return volunteers.filter((v) => {
      if (statusFilter === "ACTIVE" && !v.is_active) return false;
      if (statusFilter === "INACTIVE" && v.is_active) return false;
      if (teamFilter !== "ALL") {
        if (teamFilter === "UNASSIGNED" && v.assigned_teams_count > 0) return false;
        if (
          teamFilter !== "UNASSIGNED" &&
          !v.assigned_teams.some((t) => t.id === teamFilter)
        ) {
          return false;
        }
      }
      if (q) {
        const hay = `${v.full_name} ${v.email} ${v.usn} ${v.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [volunteers, search, statusFilter, teamFilter]);

  const modalFilteredTeams = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return allTeams;
    return allTeams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.institution.toLowerCase().includes(q) ||
        (t.event_title ?? "").toLowerCase().includes(q),
    );
  }, [allTeams, modalSearch]);

  const openAssignModal = (vol: AdminUserExtended) => {
    setSelectedTeamIds(
      new Set(
        allTeams
          .filter((t) => t.assigned_volunteer?.id === vol.id)
          .map((t) => t.id),
      ),
    );
    setModalSearch("");
    setAssignVolunteer(vol);
  };

  const handleSaveBulkAssignments = async () => {
    if (!assignVolunteer) return;
    setSavingModal(true);
    setError(null);
    const current = new Set(
      allTeams
        .filter((t) => t.assigned_volunteer?.id === assignVolunteer.id)
        .map((t) => t.id),
    );
    const assignTeamIds = Array.from(selectedTeamIds).filter(
      (id) => !current.has(id),
    );
    const unassignTeamIds = Array.from(current).filter(
      (id) => !selectedTeamIds.has(id),
    );

    try {
      await bulkUpdateVolunteerTeams(assignVolunteer.id, {
        assignTeamIds,
        unassignTeamIds,
      });
      setNotice(
        `Saved team assignments for ${assignVolunteer.full_name} (${selectedTeamIds.size} assigned).`,
      );
      setAssignVolunteer(null);
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save assignments.",
      );
    } finally {
      setSavingModal(false);
    }
  };

  const handlePromoteSelectedUser = async () => {
    const user = eligibleUsers.find((u) => u.id === promoteUserId);
    if (!user) return;
    setConfirmState({
      title: `Promote ${user.full_name} to Volunteer?`,
      description: `${user.email} (${user.usn}) will become a Volunteer and can immediately be assigned teams.`,
      confirmLabel: "Promote to Volunteer",
      tone: "primary",
      run: async () => {
        await updateAdminUserRole(user.id, "VOLUNTEER");
        setConfirmState(null);
        setPromoteUserId("");
        setNotice(`${user.full_name} is now a Volunteer.`);
        refresh();
      },
    });
  };

  const handleTeamReassignSelect = (
    team: AdminTeamExtended,
    nextVolunteerId: string | null,
  ) => {
    if ((team.assigned_volunteer?.id ?? null) === nextVolunteerId) return;
    const nextVol = volunteers.find((v) => v.id === nextVolunteerId);

    const run = async () => {
      await assignTeamVolunteer(team.id, nextVolunteerId);
      setConfirmState(null);
      setNotice(
        nextVolunteerId
          ? `Assigned ${team.name} to ${nextVol?.full_name ?? "volunteer"}.`
          : `Removed volunteer assignment from ${team.name}.`,
      );
      refresh();
    };

    if (team.assigned_volunteer) {
      setConfirmState({
        title: nextVolunteerId
          ? `Reassign ${team.name}?`
          : `Unassign ${team.name}?`,
        description: nextVolunteerId
          ? `${team.name} is currently assigned to ${team.assigned_volunteer.full_name}. Reassigning will immediately move management access to ${nextVol?.full_name ?? "the selected volunteer"}.`
          : `Removing ${team.assigned_volunteer.full_name} from ${team.name} immediately revokes their volunteer access to this team.`,
        confirmLabel: nextVolunteerId ? "Reassign Team" : "Remove Assignment",
        tone: nextVolunteerId ? "primary" : "danger",
        run,
      });
    } else {
      run().catch((err) => {
        setError(err instanceof Error ? err.message : "Assignment failed.");
      });
    }
  };

  const assignedCount = allTeams.filter((t) => Boolean(t.assigned_volunteer)).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Field operations
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Volunteer &amp; Team Assignments
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Manage volunteers, assign one or multiple teams, reassign coverage, and revoke volunteer access with immediate effect.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminButton variant="secondary" size="lg" onClick={refresh}>
            <RefreshCw className="h-4 w-4 text-[#ff4500]" />
            Refresh
          </AdminButton>
          <AdminButton
            variant="primary"
            size="lg"
            accentDot
            onClick={() => setAddModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Volunteer
          </AdminButton>
        </div>
      </header>

      {/* Quick summary strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5">
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
            Volunteers
          </p>
          <p className="m-0 mt-3 text-3xl font-bold text-[#161716]">
            {loading ? "—" : volunteers.length}
          </p>
          <p className="m-0 mt-1 text-xs text-[#817f79]">
            {volunteers.filter((v) => v.is_active).length} active accounts
          </p>
        </div>
        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5">
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
            Assigned Teams
          </p>
          <p className="m-0 mt-3 text-3xl font-bold text-[#161716]">
            {loading ? "—" : assignedCount}
          </p>
          <p className="m-0 mt-1 text-xs text-[#817f79]">
            Covered by an active volunteer
          </p>
        </div>
        <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5">
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
            Unassigned Teams
          </p>
          <p className="m-0 mt-3 text-3xl font-bold text-[#161716]">
            {loading ? "—" : allTeams.length - assignedCount}
          </p>
          <p className="m-0 mt-1 text-xs text-[#817f79]">
            Awaiting volunteer assignment
          </p>
        </div>
      </div>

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
            aria-label="Dismiss notice"
            className="rounded p-1 hover:bg-emerald-100"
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
            aria-label="Dismiss error"
            className="rounded p-1 hover:bg-white/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Quick Promote Bar */}
      <Panel
        title="Promote User to Volunteer"
        subtitle="Select an active regular USER account (not belonging to any team) to grant Volunteer permissions"
      >
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={promoteUserId}
            onChange={(e) => setPromoteUserId(e.target.value)}
            aria-label="Select eligible user to promote"
            className="h-10 min-w-[260px] flex-1 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="">Select an active USER account…</option>
            {eligibleUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name} ({u.usn}) · {u.email}
              </option>
            ))}
          </select>
          <AdminButton
            variant="primary"
            size="lg"
            accentDot
            disabled={!promoteUserId}
            onClick={handlePromoteSelectedUser}
          >
            <UserCheck className="h-4 w-4" />
            Promote to Volunteer
          </AdminButton>
        </div>
      </Panel>

      {/* Volunteer List */}
      <Panel
        title="Volunteer Directory"
        subtitle="View assigned teams, search by name or email, and manage volunteer access"
        action={`${filteredVolunteers.length} shown`}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search volunteer name, email, or USN…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </div>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter by assigned team"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Team Assignments</option>
            <option value="UNASSIGNED">No Teams Assigned</option>
            {allTeams.map((t) => (
              <option key={t.id} value={t.id}>
                Assigned: {t.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")
            }
            aria-label="Filter by volunteer status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading volunteers…
          </div>
        ) : filteredVolunteers.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#817f79]">
            No volunteers match your filters.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Volunteer &amp; ID
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Assigned Teams
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Status
                  </th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Updated
                  </th>
                  <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredVolunteers.map((vol) => (
                  <tr
                    key={vol.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3.5 align-top first:pl-0">
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        {vol.full_name}
                      </p>
                      <p className="m-0 text-xs text-[#817f79]">{vol.email}</p>
                      <p className="m-0 font-mono text-[11px] text-[#817f79]">
                        {vol.usn} · {vol.id.slice(0, 8).toUpperCase()}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#eae9e5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#161716]">
                          {vol.assigned_teams_count}
                        </span>
                        {vol.assigned_teams.length === 0 ? (
                          <span className="text-xs text-[#817f79]">
                            None assigned
                          </span>
                        ) : (
                          vol.assigned_teams.map((t) => (
                            <Link
                              key={t.id}
                              to={buildAdminHref(basePath, `teams/${t.id}`)}
                              className="rounded border border-[#161716]/10 bg-[#fafafa] px-2 py-0.5 text-xs font-medium text-[#161716] no-underline hover:border-[#ff4500] hover:text-[#ff4500]"
                            >
                              {t.name}
                            </Link>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <StatusPill
                        label={vol.is_active ? "Active" : "Inactive"}
                        tone={vol.is_active ? "success" : "danger"}
                      />
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs text-[#817f79]">
                      {formatDate(vol.updated_at)}
                    </td>
                    <td className="px-3 py-3.5 pr-0 align-top text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <AdminButton
                          variant="primary"
                          size="sm"
                          onClick={() => openAssignModal(vol)}
                          disabled={!vol.is_active}
                        >
                          <UsersRound className="h-3.5 w-3.5" />
                          Assign Teams
                        </AdminButton>
                        <AdminButton
                          variant="outline"
                          size="sm"
                          onClick={() => openVolunteerDetail(vol.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </AdminButton>
                        <AdminButton
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setConfirmState({
                              title: vol.is_active
                                ? `Deactivate volunteer ${vol.full_name}?`
                                : `Activate volunteer ${vol.full_name}?`,
                              description: vol.is_active
                                ? "Deactivating clears all team assignments and blocks access."
                                : "Restores volunteer login access.",
                              confirmLabel: vol.is_active
                                ? "Deactivate"
                                : "Activate",
                              tone: vol.is_active ? "danger" : "primary",
                              run: async () => {
                                await updateAdminUser(vol.id, {
                                  is_active: !vol.is_active,
                                });
                                setConfirmState(null);
                                setNotice(
                                  `Volunteer ${vol.full_name} ${vol.is_active ? "deactivated" : "activated"}.`,
                                );
                                refresh();
                              },
                            })
                          }
                        >
                          {vol.is_active ? "Deactivate" : "Activate"}
                        </AdminButton>
                        <AdminButton
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setConfirmState({
                              title: `Revoke Volunteer role for ${vol.full_name}?`,
                              description:
                                "This demotes the volunteer back to USER and removes all assigned teams immediately.",
                              confirmLabel: "Revoke Volunteer",
                              tone: "danger",
                              run: async () => {
                                await updateAdminUserRole(vol.id, "USER");
                                setConfirmState(null);
                                setNotice(
                                  `Revoked Volunteer role for ${vol.full_name}.`,
                                );
                                refresh();
                              },
                            })
                          }
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Revoke
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Team-by-Team Direct Assignment Matrix */}
      <Panel
        title="Team Assignment Matrix"
        subtitle="Assign, reassign, or unassign the responsible volunteer for any team"
        action={`${allTeams.length} teams`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading teams…
          </div>
        ) : allTeams.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#817f79]">
            No teams registered yet.
          </p>
        ) : (
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#161716]/10">
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">
                    Team
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Event
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Current Volunteer
                  </th>
                  <th className="px-3 py-2 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Reassign
                  </th>
                </tr>
              </thead>
              <tbody>
                {allTeams.map((team) => (
                  <tr
                    key={team.id}
                    className="border-b border-[#161716]/5 last:border-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-3 py-3 first:pl-0">
                      <Link
                        to={buildAdminHref(basePath, `teams/${team.id}`)}
                        className="text-sm font-semibold text-[#161716] no-underline hover:text-[#ff4500]"
                      >
                        {team.name}
                      </Link>
                      <p className="m-0 text-xs text-[#817f79]">
                        {team.institution} · {team.team_size}/2 members
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#817f79]">
                      {team.event_title ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#161716]">
                      {team.assigned_volunteer ? (
                        team.assigned_volunteer.full_name
                      ) : (
                        <span className="text-[#817f79]">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3 py-3 pr-0 text-right">
                      <select
                        value={team.assigned_volunteer?.id ?? ""}
                        onChange={(e) =>
                          handleTeamReassignSelect(
                            team,
                            e.target.value ? e.target.value : null,
                          )
                        }
                        aria-label={`Assign volunteer for ${team.name}`}
                        className="h-9 rounded border border-[#161716]/15 bg-[#fafafa] px-2.5 text-xs font-medium text-[#161716] outline-none focus:border-[#ff4500]"
                      >
                        <option value="">Unassigned</option>
                        {volunteers
                          .filter((v) => v.is_active)
                          .map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.full_name} ({v.assigned_teams_count})
                            </option>
                          ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Multi-Team Assignment Modal */}
      {assignVolunteer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => !savingModal && setAssignVolunteer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Assign teams to ${assignVolunteer.full_name}`}
            className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
              <div>
                <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ff4500]">
                  Multi-team assignment
                </p>
                <h3 className="m-0 mt-1 text-lg font-bold text-[#161716]">
                  Assign Teams to {assignVolunteer.full_name}
                </h3>
                <p className="m-0 mt-1 text-xs text-[#817f79]">
                  Selecting a team currently held by another volunteer will reassign it.
                </p>
              </div>
              <button
                type="button"
                disabled={savingModal}
                onClick={() => setAssignVolunteer(null)}
                aria-label="Close"
                className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative my-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
              <input
                type="search"
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Filter teams by name, event, or institution…"
                className="h-9 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-xs text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </div>

            <div
              data-lenis-prevent=""
              className="flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1"
            >
              {modalFilteredTeams.map((team) => {
                const checked = selectedTeamIds.has(team.id);
                const otherVolunteer =
                  team.assigned_volunteer &&
                  team.assigned_volunteer.id !== assignVolunteer.id
                    ? team.assigned_volunteer
                    : null;

                return (
                  <label
                    key={team.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                      checked
                        ? "border-[#ff4500]/50 bg-[#ff4500]/5"
                        : "border-[#161716]/10 bg-[#fafafa] hover:bg-[#eae9e5]/50"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-[#ff4500] bg-[#ff4500] text-white"
                            : "border-[#161716]/25 bg-white"
                        }`}
                      >
                        {checked ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() => {
                          setSelectedTeamIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(team.id)) next.delete(team.id);
                            else next.add(team.id);
                            return next;
                          });
                        }}
                      />
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-semibold text-[#161716]">
                          {team.name}
                        </p>
                        <p className="m-0 truncate text-xs text-[#817f79]">
                          {team.event_title ?? "Event"} · {team.institution}
                          {otherVolunteer
                            ? ` · Currently: ${otherVolunteer.full_name}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <StatusPill label={team.approval_status} tone="neutral" />
                  </label>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#161716]/10 pt-4">
              <span className="font-mono text-xs text-[#817f79]">
                {selectedTeamIds.size} selected
              </span>
              <div className="flex gap-2">
                <AdminButton
                  variant="outline"
                  size="lg"
                  disabled={savingModal}
                  onClick={() => setAssignVolunteer(null)}
                >
                  Cancel
                </AdminButton>
                <AdminButton
                  variant="primary"
                  size="lg"
                  accentDot
                  loading={savingModal}
                  onClick={handleSaveBulkAssignments}
                >
                  Save Assignments
                </AdminButton>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Volunteer Detail Drawer */}
      {detailVolunteerId ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#161716]/40"
          onClick={closeVolunteerDetail}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Volunteer details"
            data-lenis-prevent=""
            className="h-full w-full max-w-md overflow-y-auto overscroll-contain border-l border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#161716]/10 pb-4">
              <h2 className="m-0 text-lg font-bold text-[#161716]">
                Volunteer Details
              </h2>
              <button
                type="button"
                onClick={closeVolunteerDetail}
                aria-label="Close"
                className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {detailLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </div>
            ) : detailError || !detailData ? (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3 text-sm font-medium text-[#410002]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
                <span>{detailError ?? "Volunteer details unavailable."}</span>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3">
                  <p className="m-0 text-sm font-bold text-[#161716]">
                    {detailData.full_name}
                  </p>
                  <p className="m-0 text-xs text-[#817f79]">
                    {detailData.email} · {detailData.usn}
                  </p>
                  <p className="m-0 mt-1 text-xs text-[#817f79]">
                    {detailData.department} · {detailData.contact_number}
                  </p>
                </div>

                <div>
                  <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                    Assigned Teams ({detailData.assigned_teams.length})
                  </p>
                  {detailData.assigned_teams.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No teams assigned.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {detailData.assigned_teams.map((t) => (
                        <Link
                          key={t.id}
                          to={buildAdminHref(basePath, `teams/${t.id}`)}
                          onClick={closeVolunteerDetail}
                          className="block rounded-lg border border-[#161716]/10 bg-[#fafafa] p-3 no-underline hover:border-[#ff4500]"
                        >
                          <p className="m-0 text-sm font-semibold text-[#161716]">
                            {t.name}
                          </p>
                          <p className="m-0 text-xs text-[#817f79]">
                            {t.event_title ?? "Event"} · {t.institution} ·{" "}
                            {t.approval_status}
                          </p>
                          {t.assigned_at ? (
                            <p className="m-0 mt-1 font-mono text-[10px] text-[#817f79]">
                              Assigned: {formatDate(t.assigned_at)}
                            </p>
                          ) : null}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="m-0 mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                    Recent Activity
                  </p>
                  {detailData.recent_activity.length === 0 ? (
                    <p className="m-0 text-xs text-[#817f79]">
                      No activity recorded yet.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {detailData.recent_activity.map((act) => (
                        <li
                          key={act.id}
                          className="rounded-lg border border-[#161716]/10 bg-[#fafafa] p-2.5 text-xs"
                        >
                          <p className="m-0 font-semibold text-[#161716]">
                            {act.title} ·{" "}
                            <span className="font-mono text-[10px] font-normal text-[#817f79]">
                              {act.time}
                            </span>
                          </p>
                          <p className="m-0 mt-0.5 text-[#817f79]">
                            {act.detail}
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

      {addModalOpen ? (
        <AddVolunteerModal
          onClose={() => setAddModalOpen(false)}
          onCreated={(msg) => {
            setAddModalOpen(false);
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

function AddVolunteerModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (msg: string) => void;
}) {
  useDocumentScrollLock(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [usn, setUsn] = useState("");
  const [department, setDepartment] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError("Full name is required.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!usn.trim()) {
      setError("USN / ID is required.");
      return;
    }
    if (!department.trim()) {
      setError("Department is required.");
      return;
    }
    if (!isValidPhone(contactNumber)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      await createAdminUser({
        email: email.trim().toLowerCase(),
        password,
        full_name: fullName.trim(),
        usn: usn.trim().toUpperCase(),
        department: department.trim(),
        contact_number: contactNumber.trim(),
        role: "VOLUNTEER",
        is_active: true,
      });
      onCreated(`Created volunteer account ${fullName.trim()}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create volunteer.",
      );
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
        aria-label="Add Volunteer"
        data-lenis-prevent=""
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#161716]/10 pb-3">
          <h2 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
            Add Volunteer
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="inv-btn inv-btn--ghost inv-btn--icon"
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
                USN / ID *
              </span>
              <input
                required
                value={usn}
                onChange={(e) => setUsn(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm uppercase text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>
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
                10-digit Mobile *
              </span>
              <input
                required
                value={contactNumber}
                onChange={(e) =>
                  setContactNumber(sanitizePhoneInput(e.target.value))
                }
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Initial Password *
            </span>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>

          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <AdminButton variant="outline" size="lg" disabled={busy} onClick={onClose}>
              Cancel
            </AdminButton>
            <AdminButton type="submit" variant="primary" size="lg" accentDot loading={busy}>
              Add Volunteer
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  );
}
