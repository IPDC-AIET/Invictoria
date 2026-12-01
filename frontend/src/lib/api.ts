import { clearAuthSession, getAuthSession, saveAuthSession } from "./auth";

const API_BASE =
  (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

type ApiEnvelope<T> = { success: true; data: T } | { success: false; error: { message: string; details?: unknown } };

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in payload && (payload as any).success === true) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function extractError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const record = payload as Record<string, unknown>;
  if (record.error && typeof record.error === "object") {
    const errObj = record.error as Record<string, unknown>;
    if (errObj.details && typeof errObj.details === "object") {
      for (const v of Object.values(errObj.details as Record<string, unknown>)) {
        if (typeof v === "string" && v.trim()) return v;
        if (Array.isArray(v) && typeof v[0] === "string") return v[0];
      }
    }
    if (typeof errObj.message === "string" && errObj.message.trim()) return errObj.message;
  }
  if (typeof record.detail === "string" && record.detail.trim()) return record.detail;
  return fallback;
}

async function refreshAccessToken(): Promise<string | null> {
  const session = getAuthSession();
  if (!session?.refresh) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/token/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: session.refresh }),
    });
    const payload = res.ok ? await res.json().catch(() => null) : null;
    if (!res.ok) return null;
    const data = unwrap<{ access?: string }>(payload);
    if (!data?.access) return null;
    saveAuthSession({ ...session, access: data.access, mode: "api" });
    return data.access;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const session = getAuthSession();
  const headers = new Headers(init.headers || {});
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (session?.access) headers.set("Authorization", `Bearer ${session.access}`);

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (res.status === 401 && retry && session?.refresh) {
    const nextAccess = await refreshAccessToken();
    if (nextAccess) {
      return apiFetch<T>(path, init, false);
    }
    clearAuthSession();
  }

  if (!res.ok) {
    throw new Error(extractError(payload, `Request failed (${res.status})`));
  }
  return unwrap<T>(payload);
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
};
