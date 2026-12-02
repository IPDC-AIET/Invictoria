import { getAuthSession, refreshAccessToken } from "@/utils/auth";

export const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export type HttpErrorKind =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "network"
  | "http";

export function authHeaders(accessOverride?: string | null): Record<string, string> {
  const token = accessOverride ?? getAuthSession()?.access;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function unwrapEnvelope<T>(payload: unknown): T {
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

export function kindForStatus(status: number): HttpErrorKind {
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

export async function extractHttpErrorMessage(
  res: Response,
  fallback: string,
): Promise<string> {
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
    if (typeof payload.reason === "string" && payload.reason.trim()) {
      return payload.reason;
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

/**
 * Performs an authenticated fetch against the backend API and automatically
 * refreshes an expired access token once on `401` before failing.
 */
export async function fetchWithAdminAuth(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const exec = (tokenOverride?: string | null) =>
    fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        ...authHeaders(tokenOverride),
        ...(init.headers ?? {}),
      },
    });

  const res = await exec();
  if (res.status === 401 && getAuthSession()?.refresh && !init.signal?.aborted) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return exec(refreshed);
    }
  }
  return res;
}
