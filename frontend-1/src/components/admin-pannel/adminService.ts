import { authFetch, getAuthSession, type AuthUser } from "@/utils/auth";
import type {
  AdminTeamItem,
  AdminUserItem,
  PaginatedResponse,
  UserRole,
} from "./volunteerAdminApi";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export type { AdminTeamItem, AdminUserItem, PaginatedResponse, UserRole };

export type AdminErrorKind =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "network"
  | "http";

export class AdminServiceError extends Error {
  kind: AdminErrorKind;
  status: number | null;
  constructor(
    kind: AdminErrorKind,
    message: string,
    status: number | null = null,
  ) {
    super(message);
    this.name = "AdminServiceError";
    this.kind = kind;
    this.status = status;
  }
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

function kindForStatus(status: number): AdminErrorKind {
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
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    return `Backend API unavailable (${res.status}). Ensure the Django server is running on port 8000.`;
  }
  return fallback;
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await authFetch(`${API_BASE}${path}`, init);
  } catch {
    throw new AdminServiceError("network", "Network error while contacting the server.");
  }

  if (!res.ok) {
    const message = await extractMessage(res, `Request failed (${res.status}).`);
    throw new AdminServiceError(kindForStatus(res.status), message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const raw = await res.json();
  return unwrap<T>(raw);
}

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface AdminDashboardStats {
  total_users: number;
  active_users: number;
  total_volunteers: number;
  active_volunteers: number;
  total_teams: number;
  active_teams: number;
  teams_awaiting_approval: number;
  teams_rejected: number;
  assigned_teams: number;
  unassigned_teams: number;
  total_participants: number;
  total_events: number;
  active_events: number;
  completed_events: number;
  published_events: number;
  total_rounds: number;
  published_rounds: number;
  draft_rounds?: number;
  open_scoring_rounds: number;
  total_scores_recorded: number;
  total_topics?: number;
  published_topics?: number;
  total_matches?: number;
  total_certificates?: number;
  pending_join_requests: number;
  pending_incomplete_activities?: number;
  payments_to_review: number;
  payments_uploaded_today: number;
  payments_verified: number;
  payments_rejected: number;
  confirmed_revenue_paise: number;
  confirmed_revenue_display: string;
}

export interface AdminDashboardSummary {
  stats: AdminDashboardStats;
  recent_registrations: Array<{
    id: string;
    full_name: string;
    email: string;
    usn: string;
    department: string;
    role: UserRole;
    is_active: boolean;
    created_at: string | null;
  }>;
  team_overview: {
    assigned_teams: number;
    unassigned_teams: number;
    recent_teams: Array<{
      id: string;
      name: string;
      institution: string;
      team_size: number;
      approval_status: string;
      event_title: string | null;
      assigned_volunteer_name: string | null;
      created_at: string | null;
    }>;
  };
  volunteer_activity: Array<{
    id: string;
    identifier?: string;
    full_name: string;
    email: string;
    is_active: boolean;
    assigned_teams_count: number;
    updated_at: string | null;
  }>;
  event_progress: Array<{
    id: string;
    title: string;
    venue: string | null;
    is_completed: boolean;
    starts_at: string | null;
    ends_at: string | null;
    teams_count: number;
    approved_teams_count: number;
    participants_count: number;
    rounds_count: number;
    published_rounds_count: number;
    scores_count: number;
  }>;
  recent_scores: Array<{
    id: string;
    team_id: string;
    team_name: string;
    round_name: string;
    criterion_label: string;
    max_score: number | null;
    points: number;
    updated_by_name: string;
    updated_at: string | null;
  }>;
}

export interface AdminActivityLogItem {
  id: string;
  action: string;
  title: string;
  detail: string;
  time: string;
  created_at: string | null;
  tone: "success" | "warning" | "danger" | "info" | "neutral";
  actor: string;
  actor_role?: string;
  entity_type?: string;
  entity_id?: string;
  entity_label?: string;
  changes?: Record<string, unknown>;
}

export interface AdminActivityResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: AdminActivityLogItem[];
  available_actions?: string[];
}

export interface AdminUserExtended extends AdminUserItem {
  identifier?: string;
  team_name?: string | null;
  team_role?: "LEADER" | "MEMBER_2" | null;
}

export interface AdminUserDetail extends AdminUserExtended {
  teams: Array<{
    id: string;
    name: string;
    institution: string;
    event_id: string;
    event_title: string | null;
    approval_status: string;
    role_in_team: "LEADER" | "MEMBER_2";
  }>;
  recent_activity: AdminActivityLogItem[];
}

export interface AdminTeamExtended extends AdminTeamItem {
  identifier?: string;
  event_is_completed?: boolean;
  payment_status?: "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
  total_score?: number;
  scores_count?: number;
  reviewed_at?: string | null;
}

export interface AdminParticipantItem {
  id: string;
  identifier: string;
  team_id: string;
  team_identifier: string;
  team_name: string;
  team_institution: string;
  team_approval_status: "PENDING" | "APPROVED" | "REJECTED";
  event_id: string;
  event_title: string | null;
  event_is_completed: boolean;
  role_in_team: "LEADER" | "MEMBER_2";
  full_name: string;
  email: string;
  usn: string;
  department: string;
  contact_number: string;
  role: string;
  is_active: boolean;
  payment_status: "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
  team_score: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminRoundCriterion {
  id: string;
  round_id?: string;
  criterion_key: string;
  label: string;
  max_score: number;
  weight: number;
  sort_order: number;
  is_active?: boolean;
}

export interface AdminRoundItem {
  id: string;
  event_id: string;
  event_title?: string | null;
  name: string;
  sequence: number;
  description: string | null;
  topic_id?: string | null;
  topic_title?: string | null;
  starts_at: string | null;
  ends_at: string | null;
  status: "DRAFT" | "PUBLISHED";
  published_at?: string | null;
  is_scoring_open: boolean;
  can_score_now?: boolean;
  criteria: AdminRoundCriterion[];
}

export interface AdminEventItem {
  id: string;
  identifier: string;
  title: string;
  description: string | null;
  venue: string | null;
  starts_at: string | null;
  ends_at: string | null;
  registration_closes_at: string | null;
  registration_is_open: boolean;
  is_completed: boolean;
  currency: string;
  teams_count: number;
  approved_teams_count: number;
  pending_teams_count: number;
  participants_count: number;
  rounds_count: number;
  published_rounds_count: number;
  open_scoring_rounds_count: number;
  scores_count: number;
  rounds: AdminRoundItem[];
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminEventDetail extends AdminEventItem {
  teams: AdminTeamExtended[];
  scores: AdminScoreItem[];
  recent_activity: AdminActivityLogItem[];
}

export interface AdminScoreItem {
  id: string;
  team_id: string;
  team_name: string | null;
  event_id: string | null;
  event_title?: string | null;
  round_id: string;
  round_name: string | null;
  round_sequence?: number | null;
  match_id: string | null;
  criterion_id: string;
  criterion_key: string | null;
  criterion_label: string | null;
  max_score: number | null;
  weight?: number;
  points: number;
  feedback: string;
  updated_by_name: string;
  updated_by_role: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminTeamDetailData {
  team: AdminTeamExtended;
  participants: AdminParticipantItem[];
  join_requests: Array<{
    id: string;
    requester_id: string;
    requester_name: string;
    requester_email: string;
    requester_usn: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED";
    created_at: string | null;
  }>;
  rounds: AdminRoundItem[];
  scores: AdminScoreItem[];
  total_score: number;
  recent_activity: AdminActivityLogItem[];
}

export interface AdminScoresResponse {
  results: AdminScoreItem[];
  teams: AdminTeamExtended[];
  events: Array<{ id: string; title: string; is_completed: boolean }>;
  rounds: AdminRoundItem[];
  matches?: Array<{
    id: string;
    round_id: string;
    team_a_id: string | null;
    team_a_name: string | null;
    team_b_id: string | null;
    team_b_name: string | null;
    status: MatchStatus;
    scheduled_at: string | null;
  }>;
  history: Array<
    AdminActivityLogItem & {
      team_id?: string | null;
      changes?: Record<string, unknown>;
    }
  >;
}

export interface AdminTopicItem {
  id: string;
  event_id: string | null;
  event_title: string | null;
  title: string;
  description: string | null;
  status: "DRAFT" | "PUBLISHED";
  created_by_id: string | null;
  created_by_name: string | null;
  published_at: string | null;
  rounds_count: number;
  created_at: string;
  updated_at: string;
}

export type MatchStatus = "SCHEDULED" | "LIVE" | "COMPLETED" | "CANCELLED";

export interface MatchTeamSummary {
  id: string;
  name: string;
  institution: string;
  approval_status: string;
}

export interface AdminMatchItem {
  id: string;
  round_id: string;
  round_name: string;
  round_sequence: number;
  event_id: string;
  event_title: string;
  team_a: MatchTeamSummary | null;
  team_b: MatchTeamSummary | null;
  winner_team: MatchTeamSummary | null;
  scheduled_at: string | null;
  status: MatchStatus;
  scores_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminJoinRequestItem {
  id: string;
  team_id: string;
  event_id: string;
  event_title: string | null;
  team_name: string;
  team_institution: string;
  team_size: number;
  team_approval_status: "PENDING" | "APPROVED" | "REJECTED";
  leader_name: string;
  leader_email: string;
  requester: {
    id: string;
    email: string;
    full_name: string;
    usn: string;
    department: string;
  };
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  accepted_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at?: string;
}

export interface AdminCertificateItem {
  id: string;
  verification_code: string;
  achievement_label: string;
  issued_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  user: {
    id: string;
    full_name: string;
    email: string;
    usn: string;
    department: string;
  } | null;
  team: {
    id: string;
    name: string;
    institution: string;
    approval_status: string;
  } | null;
  event: {
    id: string;
    title: string;
    is_completed: boolean;
  } | null;
}

export interface CertificateVerificationResult {
  valid: boolean;
  verification_code: string;
  achievement_label?: string;
  issued_at?: string | null;
  holder_name?: string | null;
  holder_usn?: string | null;
  team_name?: string | null;
  institution?: string | null;
  event_id?: string;
  event_title?: string | null;
}

export interface AdminNotificationItem {
  id: string;
  user_id: string | null;
  event_id: string | null;
  event_title: string | null;
  type: string;
  title: string;
  body: string;
  related_id: string | null;
  is_read: boolean;
  created_at: string | null;
  updated_at: string | null;
  recipient?: {
    id: string;
    full_name: string;
    email: string;
    usn: string;
    role: string;
  } | null;
}

/* -------------------------------------------------------------------------- */
/* Auth & Dashboard                                                           */
/* -------------------------------------------------------------------------- */

export async function fetchAdminSessionUser(
  signal?: AbortSignal,
): Promise<AuthUser> {
  return requestJson<AuthUser>("/api/v1/auth/me", { signal });
}

export async function fetchAdminDashboardSummary(
  signal?: AbortSignal,
): Promise<AdminDashboardSummary> {
  return requestJson<AdminDashboardSummary>("/api/v1/admin/dashboard/summary", {
    signal,
  });
}

export async function fetchAdminActivityLogs(
  params: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
    actor?: string;
    search?: string;
  } = {},
  signal?: AbortSignal,
): Promise<AdminActivityResponse> {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.action) qs.set("action", params.action);
  if (params.entityType) qs.set("entity_type", params.entityType);
  if (params.actor?.trim()) qs.set("actor", params.actor.trim());
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<AdminActivityResponse>(
    `/api/v1/admin/dashboard/activity${suffix}`,
    { signal },
  );
}

/* -------------------------------------------------------------------------- */
/* Users & Admin Accounts                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchAdminUsersList(
  params: {
    role?: UserRole | "ALL";
    isActive?: "ALL" | "true" | "false";
    search?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminUserExtended>> {
  const qs = new URLSearchParams();
  if (params.role && params.role !== "ALL") qs.set("role", params.role);
  if (params.isActive && params.isActive !== "ALL") {
    qs.set("is_active", params.isActive);
  }
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminUserExtended>>(
    `/api/v1/admin/users${suffix}`,
    { signal },
  );
}

export async function createAdminUser(payload: {
  email: string;
  password: string;
  full_name: string;
  usn: string;
  department: string;
  contact_number: string;
  role: "USER" | "VOLUNTEER";
  is_active?: boolean;
}): Promise<AdminUserExtended> {
  return requestJson<AdminUserExtended>("/api/v1/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminUserDetail(
  userId: string,
  signal?: AbortSignal,
): Promise<AdminUserDetail> {
  return requestJson<AdminUserDetail>(`/api/v1/admin/users/${userId}`, { signal });
}

export async function updateAdminUser(
  userId: string,
  payload: Partial<{
    email: string;
    full_name: string;
    usn: string;
    department: string;
    contact_number: string;
    is_active: boolean;
  }>,
): Promise<AdminUserExtended> {
  return requestJson<AdminUserExtended>(`/api/v1/admin/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

function isSuperAdminSession(): boolean {
  return (getAuthSession()?.user?.role ?? "").toUpperCase() === "SUPER_ADMIN";
}

export async function deleteAdminUser(userId: string): Promise<void> {
  const suffix = isSuperAdminSession() ? "?force=true" : "";
  return requestJson<void>(`/api/v1/admin/users/${userId}${suffix}`, {
    method: "DELETE",
  });
}

/* -------------------------------------------------------------------------- */
/* Teams & Join Requests                                                      */
/* -------------------------------------------------------------------------- */

export async function fetchAdminTeamsList(
  params: {
    status?: string;
    eventId?: string;
    assignedVolunteerId?: string;
    search?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminTeamExtended>> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== "ALL") qs.set("status", params.status);
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.assignedVolunteerId && params.assignedVolunteerId !== "ALL") {
    qs.set("assigned_volunteer_id", params.assignedVolunteerId);
  }
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminTeamExtended>>(
    `/api/v1/admin/teams${suffix}`,
    { signal },
  );
}

export async function fetchAllAdminTeamsExtended(
  signal?: AbortSignal,
): Promise<AdminTeamExtended[]> {
  const all: AdminTeamExtended[] = [];
  let page = 1;
  while (true) {
    const res = await fetchAdminTeamsList({ page }, signal);
    all.push(...res.results);
    if (!res.next || res.results.length === 0) break;
    page += 1;
  }
  return all;
}

export async function createAdminTeam(payload: {
  event_id: string;
  name: string;
  institution: string;
  leader_id?: string;
  leader_email?: string;
  member_2_id?: string;
  member_email?: string;
  assigned_volunteer_id?: string | null;
  approval_status?: "PENDING" | "APPROVED" | "REJECTED";
}): Promise<AdminTeamExtended> {
  return requestJson<AdminTeamExtended>("/api/v1/admin/teams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminTeamDetail(
  teamId: string,
  signal?: AbortSignal,
): Promise<AdminTeamDetailData> {
  return requestJson<AdminTeamDetailData>(`/api/v1/admin/teams/${teamId}`, {
    signal,
  });
}

export async function updateAdminTeam(
  teamId: string,
  payload: Partial<{
    name: string;
    institution: string;
    approval_status: "PENDING" | "APPROVED" | "REJECTED";
    assigned_volunteer_id: string | null;
  }>,
): Promise<AdminTeamExtended> {
  return requestJson<AdminTeamExtended>(`/api/v1/admin/teams/${teamId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminTeam(teamId: string): Promise<void> {
  const suffix = isSuperAdminSession() ? "?force=true" : "";
  return requestJson<void>(`/api/v1/admin/teams/${teamId}${suffix}`, {
    method: "DELETE",
  });
}

export async function fetchAdminJoinRequests(
  params: {
    status?: "ALL" | "PENDING" | "ACCEPTED" | "REJECTED";
    eventId?: string;
    teamId?: string;
    search?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminJoinRequestItem>> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== "ALL") qs.set("status", params.status);
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.teamId) qs.set("team_id", params.teamId);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminJoinRequestItem>>(
    `/api/v1/admin/team-join-requests${suffix}`,
    { signal },
  );
}

export async function reviewTeamJoinRequest(
  requestId: string,
  payload: { status: "ACCEPTED" | "REJECTED"; rejection_reason?: string },
): Promise<unknown> {
  return requestJson(`/api/v1/admin/team-join-requests/${requestId}/review`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/* -------------------------------------------------------------------------- */
/* Participants                                                               */
/* -------------------------------------------------------------------------- */

export async function fetchAdminParticipants(
  params: {
    search?: string;
    teamId?: string;
    eventId?: string;
    approvalStatus?: string;
    paymentStatus?: string;
    roleInTeam?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminParticipantItem>> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.teamId) qs.set("team_id", params.teamId);
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.approvalStatus && params.approvalStatus !== "ALL") {
    qs.set("approval_status", params.approvalStatus);
  }
  if (params.paymentStatus && params.paymentStatus !== "ALL") {
    qs.set("payment_status", params.paymentStatus);
  }
  if (params.roleInTeam && params.roleInTeam !== "ALL") {
    qs.set("role_in_team", params.roleInTeam);
  }
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminParticipantItem>>(
    `/api/v1/admin/participants${suffix}`,
    { signal },
  );
}

export async function fetchAllAdminParticipants(
  signal?: AbortSignal,
): Promise<AdminParticipantItem[]> {
  const all: AdminParticipantItem[] = [];
  let page = 1;
  while (true) {
    const res = await fetchAdminParticipants({ page }, signal);
    all.push(...res.results);
    if (!res.next || res.results.length === 0) break;
    page += 1;
  }
  return all;
}

export async function addAdminParticipant(payload: {
  team_id: string;
  user_id?: string;
  full_name?: string;
  email?: string;
  usn?: string;
  department?: string;
  contact_number?: string;
}): Promise<AdminParticipantItem> {
  return requestJson<AdminParticipantItem>("/api/v1/admin/participants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminParticipant(
  userId: string,
  payload: Partial<{
    team_id: string;
    move_to_team_id: string | null;
    full_name: string;
    email: string;
    usn: string;
    department: string;
    contact_number: string;
  }>,
): Promise<AdminParticipantItem> {
  return requestJson<AdminParticipantItem>(
    `/api/v1/admin/participants/${userId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

export async function removeAdminParticipant(
  teamId: string,
  userId: string,
): Promise<void> {
  return requestJson<void>(
    `/api/v1/admin/teams/${teamId}/participants/${userId}`,
    { method: "DELETE" },
  );
}

/* -------------------------------------------------------------------------- */
/* Events, Rounds & Criteria                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchAdminEvents(
  params: { status?: "all" | "active" | "completed"; search?: string } = {},
  signal?: AbortSignal,
): Promise<{ results: AdminEventItem[] }> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<{ results: AdminEventItem[] }>(
    `/api/v1/admin/events${suffix}`,
    { signal },
  );
}

export async function fetchAdminEventDetail(
  eventId: string,
  signal?: AbortSignal,
): Promise<AdminEventDetail> {
  return requestJson<AdminEventDetail>(`/api/v1/admin/events/${eventId}`, {
    signal,
  });
}

export async function createAdminEvent(payload: {
  title: string;
  description?: string;
  venue?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  registration_closes_at?: string | null;
  is_completed?: boolean;
  currency?: string;
}): Promise<AdminEventItem> {
  return requestJson<AdminEventItem>("/api/v1/admin/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminEvent(
  eventId: string,
  payload: Partial<{
    title: string;
    description: string;
    venue: string;
    starts_at: string | null;
    ends_at: string | null;
    registration_closes_at: string | null;
    is_completed: boolean;
    currency: string;
  }>,
): Promise<AdminEventItem> {
  return requestJson<AdminEventItem>(`/api/v1/admin/events/${eventId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function createAdminRound(payload: {
  event_id: string;
  topic_id?: string | null;
  name: string;
  sequence: number;
  description?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  status?: "DRAFT" | "PUBLISHED";
  is_scoring_open?: boolean;
}): Promise<AdminRoundItem> {
  return requestJson<AdminRoundItem>("/api/v1/admin/rounds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminRound(
  roundId: string,
  payload: Partial<{
    topic_id: string | null;
    name: string;
    sequence: number;
    description: string;
    starts_at: string | null;
    ends_at: string | null;
    status: "DRAFT" | "PUBLISHED";
    is_scoring_open: boolean;
  }>,
): Promise<AdminRoundItem> {
  return requestJson<AdminRoundItem>(`/api/v1/admin/rounds/${roundId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminEvent(eventId: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/events/${eventId}`, {
    method: "DELETE",
  });
}

export async function deleteAdminRound(roundId: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/rounds/${roundId}`, {
    method: "DELETE",
  });
}

export async function deleteRoundCriterion(criterionId: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/criteria/${criterionId}`, {
    method: "DELETE",
  });
}

/* -------------------------------------------------------------------------- */
/* Topics                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchAdminTopics(
  params: { eventId?: string; status?: "ALL" | "DRAFT" | "PUBLISHED"; search?: string } = {},
  signal?: AbortSignal,
): Promise<{ results: AdminTopicItem[] }> {
  const qs = new URLSearchParams();
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.status && params.status !== "ALL") qs.set("status", params.status);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<{ results: AdminTopicItem[] }>(
    `/api/v1/admin/topics${suffix}`,
    { signal },
  );
}

export async function createAdminTopic(payload: {
  event_id?: string | null;
  title: string;
  description?: string;
  status?: "DRAFT" | "PUBLISHED";
}): Promise<AdminTopicItem> {
  return requestJson<AdminTopicItem>("/api/v1/admin/topics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminTopic(
  topicId: string,
  payload: Partial<{
    event_id: string | null;
    title: string;
    description: string;
    status: "DRAFT" | "PUBLISHED";
  }>,
): Promise<AdminTopicItem> {
  return requestJson<AdminTopicItem>(`/api/v1/admin/topics/${topicId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminTopic(topicId: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/topics/${topicId}`, {
    method: "DELETE",
  });
}

/* -------------------------------------------------------------------------- */
/* Matches                                                                    */
/* -------------------------------------------------------------------------- */

export async function fetchAdminMatches(
  params: {
    eventId?: string;
    roundId?: string;
    status?: "ALL" | MatchStatus;
    search?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminMatchItem>> {
  const qs = new URLSearchParams();
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.roundId) qs.set("round_id", params.roundId);
  if (params.status && params.status !== "ALL") qs.set("status", params.status);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminMatchItem>>(
    `/api/v1/admin/matches${suffix}`,
    { signal },
  );
}

export async function createAdminMatch(payload: {
  round_id: string;
  team_a_id?: string | null;
  team_b_id?: string | null;
  scheduled_at?: string | null;
  status?: MatchStatus;
  winner_team_id?: string | null;
}): Promise<AdminMatchItem> {
  return requestJson<AdminMatchItem>("/api/v1/admin/matches", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminMatch(
  matchId: string,
  payload: Partial<{
    round_id: string;
    team_a_id: string | null;
    team_b_id: string | null;
    scheduled_at: string | null;
    status: MatchStatus;
    winner_team_id: string | null;
  }>,
): Promise<AdminMatchItem> {
  return requestJson<AdminMatchItem>(`/api/v1/admin/matches/${matchId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminMatch(matchId: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/matches/${matchId}`, {
    method: "DELETE",
  });
}

export async function createRoundCriterion(
  roundId: string,
  payload: {
    criterion_key: string;
    label: string;
    max_score: number;
    weight?: number;
    sort_order?: number;
    is_active?: boolean;
  },
): Promise<AdminRoundCriterion> {
  return requestJson<AdminRoundCriterion>(
    `/api/v1/admin/rounds/${roundId}/criteria`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

export async function updateRoundCriterion(
  criterionId: string,
  payload: Partial<{
    criterion_key: string;
    label: string;
    max_score: number;
    weight: number;
    sort_order: number;
    is_active: boolean;
  }>,
): Promise<AdminRoundCriterion> {
  return requestJson<AdminRoundCriterion>(`/api/v1/admin/criteria/${criterionId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/* -------------------------------------------------------------------------- */
/* Scores                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchAdminScores(
  params: {
    eventId?: string;
    roundId?: string;
    teamId?: string;
    participantId?: string;
    search?: string;
  } = {},
  signal?: AbortSignal,
): Promise<AdminScoresResponse> {
  const qs = new URLSearchParams();
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.roundId) qs.set("round_id", params.roundId);
  if (params.teamId) qs.set("team_id", params.teamId);
  if (params.participantId) qs.set("participant_id", params.participantId);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<AdminScoresResponse>(`/api/v1/admin/scores${suffix}`, {
    signal,
  });
}

export async function createAdminScore(payload: {
  team_id: string;
  round_id: string;
  criterion_id: string;
  match_id?: string | null;
  points: number;
  feedback?: string;
}): Promise<AdminScoreItem> {
  return requestJson<AdminScoreItem>("/api/v1/admin/scores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminScore(
  scoreId: string,
  payload: { points?: number; feedback?: string; match_id?: string | null },
): Promise<AdminScoreItem> {
  return requestJson<AdminScoreItem>(`/api/v1/admin/scores/${scoreId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminScore(scoreId: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/scores/${scoreId}`, {
    method: "DELETE",
  });
}

/* -------------------------------------------------------------------------- */
/* Leaderboard                                                                */
/* -------------------------------------------------------------------------- */

export interface AdminLeaderboardRow {
  rank: number;
  team_id: string;
  team_name: string;
  status: string;
  round_id: string;
  event_id: string;
}

export async function fetchAdminLeaderboard(
  params: { eventId?: string; roundId?: string } = {},
  signal?: AbortSignal,
): Promise<AdminLeaderboardRow[]> {
  const qs = new URLSearchParams();
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.roundId) qs.set("round_id", params.roundId);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<AdminLeaderboardRow[]>(`/api/v1/leaderboard${suffix}`, {
    signal,
  });
}

/* -------------------------------------------------------------------------- */
/* Announcements                                                              */
/* -------------------------------------------------------------------------- */

export type AnnouncementStatus = "DRAFT" | "PUBLISHED";
export type AnnouncementAudience = "ALL" | "EVENT";

export interface AdminAnnouncementItem {
  id: string;
  title: string;
  body: string;
  status: AnnouncementStatus;
  published_at: string | null;
  event_id: string | null;
  audience: AnnouncementAudience;
  author_user: string | null;
  author_admin: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminAnnouncementListParams {
  page?: number;
  status?: string;
  audience?: string;
  search?: string;
}

export async function fetchAdminAnnouncements(
  params: number | AdminAnnouncementListParams = 1,
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminAnnouncementItem>> {
  const normalized: AdminAnnouncementListParams =
    typeof params === "number" ? { page: params } : params;
  const qs = new URLSearchParams();
  if (normalized.status && normalized.status !== "ALL") {
    qs.set("status", normalized.status);
  }
  if (normalized.audience && normalized.audience !== "ANY") {
    qs.set("audience", normalized.audience);
  }
  if (normalized.search?.trim()) {
    qs.set("search", normalized.search.trim());
  }
  if (normalized.page && normalized.page > 1) {
    qs.set("page", String(normalized.page));
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminAnnouncementItem>>(
    `/api/v1/admin/announcements${suffix}`,
    { signal },
  );
}

export async function createAdminAnnouncement(payload: {
  title: string;
  body: string;
  status?: AnnouncementStatus;
  audience?: AnnouncementAudience;
  event_id?: string | null;
}): Promise<AdminAnnouncementItem> {
  return requestJson<AdminAnnouncementItem>("/api/v1/admin/announcements", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateAdminAnnouncement(
  id: string,
  payload: Partial<{
    title: string;
    body: string;
    status: AnnouncementStatus;
    audience: AnnouncementAudience;
    event_id: string | null;
  }>,
): Promise<AdminAnnouncementItem> {
  return requestJson<AdminAnnouncementItem>(`/api/v1/admin/announcements/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminAnnouncement(id: string): Promise<void> {
  return requestJson<void>(`/api/v1/admin/announcements/${id}`, {
    method: "DELETE",
  });
}

/* -------------------------------------------------------------------------- */
/* Certificates & Notifications                                               */
/* -------------------------------------------------------------------------- */

export async function fetchAdminCertificates(
  params: { eventId?: string; teamId?: string; search?: string; page?: number } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminCertificateItem>> {
  const qs = new URLSearchParams();
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.teamId) qs.set("team_id", params.teamId);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminCertificateItem>>(
    `/api/v1/admin/certificates${suffix}`,
    { signal },
  );
}

export async function issueAdminCertificates(payload: {
  event_id?: string;
  team_id?: string;
}): Promise<{ issued_count: number; certificates: AdminCertificateItem[] }> {
  return requestJson<{ issued_count: number; certificates: AdminCertificateItem[] }>(
    "/api/v1/admin/certificates/issue",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

export async function verifyAdminCertificate(
  code: string,
  signal?: AbortSignal,
): Promise<CertificateVerificationResult> {
  return requestJson<CertificateVerificationResult>(
    `/api/v1/admin/certificates/verify?code=${encodeURIComponent(code.trim())}`,
    { signal },
  );
}

export async function fetchAdminNotifications(
  params: {
    type?: string;
    isRead?: "ALL" | "true" | "false";
    eventId?: string;
    search?: string;
    page?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<AdminNotificationItem>> {
  const qs = new URLSearchParams();
  if (params.type && params.type !== "ALL") qs.set("type", params.type);
  if (params.isRead && params.isRead !== "ALL") qs.set("is_read", params.isRead);
  if (params.eventId) qs.set("event_id", params.eventId);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return requestJson<PaginatedResponse<AdminNotificationItem>>(
    `/api/v1/admin/notifications${suffix}`,
    { signal },
  );
}
