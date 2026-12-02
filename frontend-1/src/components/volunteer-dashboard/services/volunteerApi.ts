import { getAuthSession, type AuthUser } from "@/utils/auth";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export type VolunteerApiErrorKind =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "network"
  | "http";

export class VolunteerApiError extends Error {
  kind: VolunteerApiErrorKind;
  status: number | null;
  constructor(
    kind: VolunteerApiErrorKind,
    message: string,
    status: number | null = null,
  ) {
    super(message);
    this.name = "VolunteerApiError";
    this.kind = kind;
    this.status = status;
  }
}

export interface VolunteerParticipant {
  id: string;
  team_id: string;
  team_name: string;
  team_institution: string;
  team_approval_status: string;
  event_id: string;
  event_title: string | null;
  role_in_team: "LEADER" | "MEMBER_2";
  full_name: string;
  email: string;
  usn: string;
  department: string;
  contact_number: string;
  role: string;
  payment_status: "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
  updated_at: string | null;
}

export interface VolunteerTeam {
  id: string;
  identifier: string;
  event_id: string;
  event_title: string | null;
  event_venue: string | null;
  event_starts_at: string | null;
  event_ends_at: string | null;
  event_is_completed: boolean;
  name: string;
  institution: string;
  team_size: number;
  approval_status: "PENDING" | "APPROVED" | "REJECTED";
  payment_status: "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
  total_score: number;
  scores_count: number;
  leader: VolunteerParticipant;
  member_2: VolunteerParticipant | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface VolunteerRoundCriterion {
  id: string;
  criterion_key: string;
  label: string;
  max_score: number;
  weight: number;
  sort_order: number;
}

export interface VolunteerRound {
  id: string;
  event_id: string;
  event_title: string | null;
  name: string;
  sequence: number;
  description: string | null;
  status: string;
  is_scoring_open: boolean;
  can_score_now: boolean;
  starts_at: string | null;
  ends_at: string | null;
  criteria: VolunteerRoundCriterion[];
}

export interface VolunteerScore {
  id: string;
  team_id: string;
  team_name: string | null;
  event_id: string | null;
  round_id: string;
  round_name: string | null;
  match_id: string | null;
  criterion_id: string;
  criterion_key: string | null;
  criterion_label: string | null;
  max_score: number | null;
  points: number;
  feedback: string;
  updated_by_name: string;
  updated_by_role: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface VolunteerActivity {
  id: string;
  action: string;
  title: string;
  detail: string;
  time: string;
  created_at: string | null;
  tone: "success" | "warning" | "danger" | "info" | "neutral";
  actor: string;
  team_id: string | null;
}

export interface VolunteerDashboardStats {
  total_assigned_teams: number;
  total_participants: number;
  total_events: number;
  total_scores_recorded: number;
  active_rounds_count: number;
}

export interface VolunteerDashboardData {
  stats: VolunteerDashboardStats;
  assigned_teams: VolunteerTeam[];
  recent_participants: VolunteerParticipant[];
  recent_activity: VolunteerActivity[];
  rounds: VolunteerRound[];
}

export interface VolunteerTeamDetailData {
  team: VolunteerTeam;
  participants: VolunteerParticipant[];
  rounds: VolunteerRound[];
  scores: VolunteerScore[];
  total_score: number;
  recent_activity: VolunteerActivity[];
}

export interface VolunteerScoresResponse {
  results: VolunteerScore[];
  teams: VolunteerTeam[];
  rounds: VolunteerRound[];
}

export interface ParticipantFormPayload {
  full_name: string;
  email: string;
  usn: string;
  department: string;
  contact_number: string;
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

function kindForStatus(status: number): VolunteerApiErrorKind {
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
    throw new VolunteerApiError(
      "network",
      err instanceof Error ? err.message : "Network error",
      null,
    );
  }
  if (!res.ok) {
    throw new VolunteerApiError(
      kindForStatus(res.status),
      await extractMessage(res, `Request failed (${res.status})`),
      res.status,
    );
  }
  return unwrap<T>(await res.json());
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<AuthUser> {
  return requestJson<AuthUser>("/api/v1/auth/me", { signal });
}

export async function fetchVolunteerDashboard(
  signal?: AbortSignal,
): Promise<VolunteerDashboardData> {
  return requestJson<VolunteerDashboardData>("/api/v1/volunteer/dashboard", {
    signal,
  });
}

export async function fetchVolunteerTeams(
  params: { search?: string; eventId?: string; status?: string } = {},
  signal?: AbortSignal,
): Promise<VolunteerTeam[]> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.eventId) query.set("event_id", params.eventId);
  if (params.status && params.status !== "ALL") query.set("status", params.status);
  const qs = query.toString();
  const data = await requestJson<{ results: VolunteerTeam[] }>(
    `/api/v1/volunteer/teams${qs ? `?${qs}` : ""}`,
    { signal },
  );
  return data.results;
}

export async function fetchVolunteerTeamDetail(
  teamId: string,
  signal?: AbortSignal,
): Promise<VolunteerTeamDetailData> {
  return requestJson<VolunteerTeamDetailData>(
    `/api/v1/volunteer/teams/${encodeURIComponent(teamId)}`,
    { signal },
  );
}

export async function updateVolunteerTeam(
  teamId: string,
  payload: { name?: string; institution?: string },
): Promise<VolunteerTeam> {
  return requestJson<VolunteerTeam>(
    `/api/v1/volunteer/teams/${encodeURIComponent(teamId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchVolunteerParticipants(
  params: {
    teamId?: string;
    search?: string;
    roleInTeam?: string;
    paymentStatus?: string;
  } = {},
  signal?: AbortSignal,
): Promise<VolunteerParticipant[]> {
  const query = new URLSearchParams();
  if (params.teamId && params.teamId !== "ALL") query.set("team_id", params.teamId);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.roleInTeam && params.roleInTeam !== "ALL") {
    query.set("role_in_team", params.roleInTeam);
  }
  if (params.paymentStatus && params.paymentStatus !== "ALL") {
    query.set("payment_status", params.paymentStatus);
  }
  const qs = query.toString();
  const data = await requestJson<{ results: VolunteerParticipant[] }>(
    `/api/v1/volunteer/participants${qs ? `?${qs}` : ""}`,
    { signal },
  );
  return data.results;
}

export async function createVolunteerParticipant(
  teamId: string,
  payload: ParticipantFormPayload,
): Promise<VolunteerParticipant> {
  return requestJson<VolunteerParticipant>(
    `/api/v1/volunteer/teams/${encodeURIComponent(teamId)}/participants`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function updateVolunteerParticipant(
  userId: string,
  payload: Partial<ParticipantFormPayload> & { team_id?: string },
): Promise<VolunteerParticipant> {
  return requestJson<VolunteerParticipant>(
    `/api/v1/volunteer/participants/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteVolunteerParticipant(
  teamId: string,
  userId: string,
): Promise<{ removed_participant_id: string; team_id: string; team_size: number }> {
  return requestJson(
    `/api/v1/volunteer/teams/${encodeURIComponent(teamId)}/participants/${encodeURIComponent(userId)}`,
    { method: "DELETE" },
  );
}

export async function fetchVolunteerScores(
  params: { teamId?: string; roundId?: string } = {},
  signal?: AbortSignal,
): Promise<VolunteerScoresResponse> {
  const query = new URLSearchParams();
  if (params.teamId && params.teamId !== "ALL") query.set("team_id", params.teamId);
  if (params.roundId && params.roundId !== "ALL") query.set("round_id", params.roundId);
  const qs = query.toString();
  return requestJson<VolunteerScoresResponse>(
    `/api/v1/volunteer/scores${qs ? `?${qs}` : ""}`,
    { signal },
  );
}

export async function createVolunteerScore(payload: {
  team_id: string;
  round_id: string;
  criterion_id: string;
  points: number;
  feedback?: string;
}): Promise<VolunteerScore> {
  return requestJson<VolunteerScore>("/api/v1/volunteer/scores", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateVolunteerScore(
  scoreId: string,
  payload: { points: number; feedback?: string },
): Promise<VolunteerScore> {
  return requestJson<VolunteerScore>(
    `/api/v1/volunteer/scores/${encodeURIComponent(scoreId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}
