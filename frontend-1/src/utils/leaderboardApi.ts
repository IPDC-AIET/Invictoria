import { getAuthSession } from "@/utils/auth";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export interface LeaderboardRow {
  rank: number;
  team_id: string;
  team_name: string;
  status: string;
  round_id: string;
  event_id: string;
}

export interface PublicRound {
  id: string;
  event_id: string;
  event_title?: string;
  name: string;
  sequence: number;
  description?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  status: string;
  is_scoring_open: boolean;
}

export class LeaderboardApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "LeaderboardApiError";
    this.status = status;
  }
}

function authHeaders(): Record<string, string> {
  const session = getAuthSession();
  return session?.mode === "api" && session.access
    ? { Authorization: `Bearer ${session.access}` }
    : {};
}

function unwrap<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function messageFromPayload(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const record = payload as Record<string, unknown>;

  const error = record.error;
  if (error && typeof error === "object") {
    const errObj = error as Record<string, unknown>;
    if (typeof errObj.message === "string" && errObj.message.trim()) {
      return errObj.message;
    }
  }
  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail;
  }
  return fallback;
}

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: authHeaders(),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new LeaderboardApiError(
      "Unable to reach the leaderboard service. Please try again.",
    );
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new LeaderboardApiError(
      messageFromPayload(payload, `Request failed (${res.status})`),
      res.status,
    );
  }
  return unwrap<T>(payload);
}

/** Public rank-only standings; contains no exact scores. */
export async function fetchPublicLeaderboard(
  signal?: AbortSignal,
): Promise<LeaderboardRow[]> {
  const data = await requestJson<LeaderboardRow[]>(
    "/api/v1/leaderboard",
    signal,
  );
  return Array.isArray(data) ? data : [];
}

/** Published rounds are public; drafts remain admin-only. */
export async function fetchPublicRounds(
  signal?: AbortSignal,
): Promise<PublicRound[]> {
  const data = await requestJson<PublicRound[]>(
    "/api/v1/events/rounds",
    signal,
  );
  return Array.isArray(data) ? data : [];
}
