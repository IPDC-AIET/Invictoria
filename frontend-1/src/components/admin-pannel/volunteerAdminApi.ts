import { getAuthSession } from "@/utils/auth";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export type AdminApiErrorKind =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "network"
  | "http";

export class AdminApiError extends Error {
  kind: AdminApiErrorKind;
  status: number | null;
  constructor(
    kind: AdminApiErrorKind,
    message: string,
    status: number | null = null,
  ) {
    super(message);
    this.name = "AdminApiError";
    this.kind = kind;
    this.status = status;
  }
}

export type UserRole = "USER" | "PARTICIPANT" | "VOLUNTEER";

export interface AdminAssignedTeamSummary {
  id: string;
  name: string;
  institution: string;
  team_size: number;
  approval_status: string;
  event_id: string;
  event_title: string | null;
  assigned_at?: string | null;
}

export interface AdminUserItem {
  id: string;
  identifier?: string;
  email: string;
  full_name: string;
  usn: string;
  department: string;
  contact_number: string;
  role: UserRole;
  is_active: boolean;
  team_id: string | null;
  assigned_teams_count: number;
  assigned_teams: AdminAssignedTeamSummary[];
  created_at: string;
  updated_at: string;
}

export interface AdminMemberSummary {
  id: string;
  email: string;
  full_name: string;
  usn: string;
  department: string;
}

export interface AdminTeamItem {
  id: string;
  event_id: string;
  event_title?: string | null;
  name: string;
  institution: string;
  team_size: number;
  leader: AdminMemberSummary;
  member_2: AdminMemberSummary | null;
  assigned_volunteer: AdminMemberSummary | null;
  approval_status: "PENDING" | "APPROVED" | "REJECTED";
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function isAuthorizedAdminSession(): boolean {
  const session = getAuthSession();
  if (!session?.access) return false;
  const role = (session.user?.role ?? "").toUpperCase();
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

function authHeaders(): Record<string, string> {
  const session = getAuthSession();
  return session?.access ? { Authorization: `Bearer ${session.access}` } : {};
}

function unwrap<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { success?: unknown }).success === true
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function kindForStatus(status: number): AdminApiErrorKind {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  return "http";
}

function extractFirstDetail(details: Record<string, unknown>): string | null {
  for (const val of Object.values(details)) {
    if (typeof val === "string" && val.trim()) return val;
    if (Array.isArray(val) && typeof val[0] === "string") return val[0];
  }
  return null;
}

async function extractMessage(res: Response, fallback: string): Promise<string> {
  try {
    const payload = (await res.clone().json()) as Record<string, unknown>;
    if (payload.error && typeof payload.error === "object") {
      const errObj = payload.error as Record<string, unknown>;
      if (errObj.details && typeof errObj.details === "object") {
        const first = extractFirstDetail(errObj.details as Record<string, unknown>);
        if (first) return first;
      }
      if (typeof errObj.message === "string" && errObj.message.trim()) {
        return errObj.message;
      }
    }
    if (typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail;
    }
    const direct = extractFirstDetail(payload);
    if (direct) return direct;
  } catch {
    /* ignore */
  }
  return fallback;
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...authHeaders(),
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch (err) {
    throw new AdminApiError(
      "network",
      err instanceof Error ? err.message : "Network error",
      null,
    );
  }
  if (!res.ok) {
    throw new AdminApiError(
      kindForStatus(res.status),
      await extractMessage(res, `Request failed (${res.status})`),
      res.status,
    );
  }
  return unwrap<T>(await res.json());
}

export async function fetchAdminUsers(
  params: { role?: UserRole | "ALL"; search?: string; page?: number } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminUserItem>> {
  const query = new URLSearchParams();
  if (params.role && params.role !== "ALL") query.set("role", params.role);
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page ?? 1));
  return requestJson<PaginatedResponse<AdminUserItem>>(
    `/api/v1/admin/users?${query.toString()}`,
    { signal },
  );
}

export async function fetchAllVolunteers(
  signal?: AbortSignal,
): Promise<AdminUserItem[]> {
  const all: AdminUserItem[] = [];
  let page = 1;
  while (true) {
    const res = await fetchAdminUsers({ role: "VOLUNTEER", page }, signal);
    all.push(...res.results);
    if (!res.next || res.results.length === 0) break;
    page += 1;
  }
  return all;
}

export async function fetchAllEligibleRegularUsers(
  signal?: AbortSignal,
): Promise<AdminUserItem[]> {
  const all: AdminUserItem[] = [];
  let page = 1;
  while (true) {
    const res = await fetchAdminUsers({ role: "USER", page }, signal);
    all.push(...res.results.filter((u) => u.is_active));
    if (!res.next || res.results.length === 0) break;
    page += 1;
  }
  return all;
}

export async function updateAdminUserRole(
  userId: string,
  role: UserRole,
): Promise<AdminUserItem> {
  return requestJson<AdminUserItem>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/role`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    },
  );
}

export async function fetchAdminTeams(
  params: {
    search?: string;
    status?: string;
    assignedVolunteerId?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminTeamItem>> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status && params.status !== "ALL") query.set("status", params.status);
  if (params.assignedVolunteerId && params.assignedVolunteerId !== "ALL") {
    query.set("assigned_volunteer_id", params.assignedVolunteerId);
  }
  query.set("page", String(params.page ?? 1));
  return requestJson<PaginatedResponse<AdminTeamItem>>(
    `/api/v1/admin/teams?${query.toString()}`,
    { signal },
  );
}

export async function fetchAllAdminTeams(
  signal?: AbortSignal,
): Promise<AdminTeamItem[]> {
  const all: AdminTeamItem[] = [];
  let page = 1;
  while (true) {
    const res = await fetchAdminTeams({ page }, signal);
    all.push(...res.results);
    if (!res.next || res.results.length === 0) break;
    page += 1;
  }
  return all;
}

export async function assignTeamVolunteer(
  teamId: string,
  volunteerId: string | null,
): Promise<AdminTeamItem> {
  return requestJson<AdminTeamItem>(
    `/api/v1/admin/teams/${encodeURIComponent(teamId)}/assign-volunteer`,
    {
      method: "PATCH",
      body: JSON.stringify({ volunteer_id: volunteerId }),
    },
  );
}

export async function bulkUpdateVolunteerTeams(
  volunteerId: string,
  payload: { assignTeamIds: string[]; unassignTeamIds: string[] },
): Promise<AdminTeamItem[]> {
  return requestJson<AdminTeamItem[]>(
    `/api/v1/admin/volunteers/${encodeURIComponent(volunteerId)}/teams`,
    {
      method: "POST",
      body: JSON.stringify({
        assign_team_ids: payload.assignTeamIds,
        unassign_team_ids: payload.unassignTeamIds,
      }),
    },
  );
}
