export interface LeaderboardEntry {
  rank: number;
  team_id: string;
  team_name: string;
  status: string;
  round_id: string;
  event_id: string;
}

export interface LeaderboardSuccessResponse {
  success: true;
  data: LeaderboardEntry[];
  message: string;
}

export interface LeaderboardFailureResponse {
  success: false;
  data?: unknown;
  message?: string;
}

export type LeaderboardPayload =
  | LeaderboardSuccessResponse
  | LeaderboardFailureResponse;

export type LeaderboardErrorKind = "network" | "http" | "shape";

export type LeaderboardPhase =
  | "initial-loading"
  | "live"
  | "refreshing"
  | "empty"
  | "error";