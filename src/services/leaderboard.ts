import type {
  LeaderboardEntry,
  LeaderboardErrorKind,
  LeaderboardPayload,
} from "@/types/leaderboard";

export class LeaderboardError extends Error {
  readonly kind: LeaderboardErrorKind;

  constructor(kind: LeaderboardErrorKind, message: string) {
    super(message);
    this.name = "LeaderboardError";
    this.kind = kind;
  }
}

const LEADERBOARD_PATH = "/api/v1/leaderboard";

function resolveBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (typeof raw !== "string" || raw.trim() === "") {
    return "";
  }
  return raw.trim().replace(/\/+$/, "");
}

function buildEndpoint(): string {
  const base = resolveBaseUrl();
  return `${base}${LEADERBOARD_PATH}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function parseEntry(value: unknown, index: number): LeaderboardEntry {
  if (!isRecord(value)) {
    throw new LeaderboardError("shape", `Entry at index ${index} is not an object.`);
  }

  const { rank, team_id, team_name, status, round_id, event_id } = value;

  if (!isInteger(rank)) {
    throw new LeaderboardError("shape", `Entry at index ${index} has an invalid rank.`);
  }
  if (!isNonEmptyString(team_id)) {
    throw new LeaderboardError("shape", `Entry at index ${index} has an invalid team_id.`);
  }
  if (!isNonEmptyString(team_name)) {
    throw new LeaderboardError("shape", `Entry at index ${index} has an invalid team_name.`);
  }
  if (!isNonEmptyString(status)) {
    throw new LeaderboardError("shape", `Entry at index ${index} has an invalid status.`);
  }
  if (!isNonEmptyString(round_id)) {
    throw new LeaderboardError("shape", `Entry at index ${index} has an invalid round_id.`);
  }
  if (!isNonEmptyString(event_id)) {
    throw new LeaderboardError("shape", `Entry at index ${index} has an invalid event_id.`);
  }

  return {
    rank,
    team_id,
    team_name,
    status,
    round_id,
    event_id,
  };
}

function parsePayload(payload: unknown): LeaderboardEntry[] {
  if (!isRecord(payload)) {
    throw new LeaderboardError("shape", "Response body is not an object.");
  }

  if (payload.success !== true) {
    const message =
      typeof payload.message === "string" && payload.message.trim() !== ""
        ? payload.message
        : "Leaderboard request was not successful.";
    throw new LeaderboardError("shape", message);
  }

  const { data } = payload;

  if (!Array.isArray(data)) {
    throw new LeaderboardError("shape", "Response data is not an array.");
  }

  return data.map((entry, index) => parseEntry(entry, index));
}

export async function fetchLeaderboard(signal?: AbortSignal): Promise<LeaderboardEntry[]> {
  const endpoint = buildEndpoint();

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new LeaderboardError("network", "Unable to reach the leaderboard service.");
  }

  if (!response.ok) {
    throw new LeaderboardError(
      "http",
      `Leaderboard service responded with status ${response.status}.`,
    );
  }

  let payload: unknown;
  try {
    payload = (await response.json()) as LeaderboardPayload;
  } catch {
    throw new LeaderboardError("shape", "Leaderboard response was not valid JSON.");
  }

  return parsePayload(payload);
}