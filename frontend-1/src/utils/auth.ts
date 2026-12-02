/**
 * Cross-browser request timeout signal.
 *
 * `AbortSignal.timeout` is missing in some older mobile browsers and in-app
 * WebViews. Calling it directly throws a TypeError, which previously made
 * every timed request look like a network failure (for example the event
 * registration status check). Fall back to an AbortController so those clients
 * still work.
 */
export function timeoutSignal(ms: number): AbortSignal {
  if (
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout === "function"
  ) {
    return AbortSignal.timeout(ms);
  }

  const controller = new AbortController();
  window.setTimeout(() => {
    try {
      controller.abort();
    } catch {
      /* ignore */
    }
  }, ms);
  return controller.signal;
}

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  usn?: string;
  department?: string;
  contact_number?: string;
  role: string;
  team_id?: string | null;
  profile_edited?: boolean;
}

export interface UpdateProfilePayload {
  fullName: string;
  usn: string;
  department: string;
  contactNumber: string;
}

export interface AuthSession {
  mode: "api";
  user: AuthUser;
  access?: string;
  refresh?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  usn: string;
  department: string;
  contactNumber: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

const OBSOLETE_USERS_STORAGE_KEY = "invictoria_registered_users";
const SESSION_STORAGE_KEY = "invictoria_auth_session";
export const AUTH_CHANGE_EVENT = "invictoria-auth-change";
// Relative paths go through Vite's /api proxy to 127.0.0.1:8000 in dev.
export const API_BASE =
  (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL?.replace(
    /\/$/,
    ""
  ) ?? "";

/**
 * Resolves a relative `/api/...` path against `VITE_API_URL` (`API_BASE`) when
 * configured, leaving already-qualified URLs (`http://`, `https://`, etc.) untouched.
 */
export function resolveApiUrl(
  input: RequestInfo | URL,
  apiBase = API_BASE
): RequestInfo | URL {
  if (
    typeof input === "string" &&
    apiBase &&
    input.startsWith("/") &&
    !input.startsWith("//")
  ) {
    return `${apiBase}${input}`;
  }
  return input;
}

export function clearObsoleteLocalUsers(): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(OBSOLETE_USERS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted/non-browser environments.
  }
}

clearObsoleteLocalUsers();

function saveSession(session: AuthSession, _rememberMe: boolean): void {
  const serialized = JSON.stringify(session);
  // Persist across refreshes and tabs until the user explicitly signs out.
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getAuthSession(): AuthSession | null {
  clearObsoleteLocalUsers();
  try {
    const raw =
      window.localStorage.getItem(SESSION_STORAGE_KEY) ??
      window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession | { mode?: string } | null;
    if (!parsed || parsed.mode !== "api") {
      clearAuthSession();
      return null;
    }
    return parsed as AuthSession;
  } catch {
    return null;
  }
}

/**
 * `fetch` that attaches the current bearer token and retries once after
 * refreshing an expired access token.
 */
export async function authFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const session = getAuthSession();
  const withAccess = (access?: string): Headers => {
    const headers = new Headers(init.headers);
    if (access && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${access}`);
    }
    return headers;
  };

  const target = resolveApiUrl(input);
  let response = await fetch(target, {
    ...init,
    headers: withAccess(session?.access),
  });

  if (response.status === 401 && session?.refresh) {
    const access = await refreshAccessToken();
    if (access) {
      response = await fetch(target, {
        ...init,
        headers: withAccess(access),
      });
    }
  }

  return response;
}

export function clearAuthSession(): void {
  clearObsoleteLocalUsers();
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

let pendingRefresh: Promise<string | null> | null = null;

/**
 * Refreshes the JWT access token via `/api/v1/auth/token/refresh`.
 * Deduplicates concurrent callers and clears the session when the refresh
 * token is rejected/expired.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (pendingRefresh) return pendingRefresh;
  const session = getAuthSession();
  if (session?.mode !== "api" || !session.refresh) return null;

  pendingRefresh = (async () => {
    try {
      const payload = (await postAuthJson("/api/v1/auth/token/refresh", {
        refresh: session.refresh,
      })) as { access?: string };
      if (!payload?.access) return null;
      const current = getAuthSession();
      if (!current) return null;
      saveSession({ ...current, access: payload.access }, true);
      return payload.access;
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 401 || status === 403) {
        clearAuthSession();
      }
      return null;
    } finally {
      pendingRefresh = null;
    }
  })();

  return pendingRefresh;
}

/** Revokes the backend refresh token via `/api/v1/auth/logout` and clears local session state. */
export async function logoutSession(): Promise<void> {
  const session = getAuthSession();
  if (session?.mode === "api" && session.refresh) {
    try {
      await fetch(`${API_BASE}/api/v1/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session.access ? { Authorization: `Bearer ${session.access}` } : {}),
        },
        signal: timeoutSignal(4000),
        body: JSON.stringify({ refresh: session.refresh }),
      });
    } catch {
      /* still clear local session even if offline */
    }
  }
  clearAuthSession();
}

export function getDashboardPathForRole(role?: string): string {
  switch ((role ?? "").toUpperCase()) {
    case "ADMIN":
    case "SUPER_ADMIN":
      // Both administrator roles use the canonical Admin Panel at /admin.
      return "/admin";
    case "VOLUNTEER":
      return "/dashboard/volunteer";
    default:
      return "/dashboard/user";
  }
}

function unwrapEnvelope<T>(payload: unknown): T {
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

function extractFirstError(record: Record<string, unknown>): string | null {
  for (const value of Object.values(record)) {
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  }
  return null;
}

function extractApiError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const record = payload as Record<string, unknown>;

  if (record.error && typeof record.error === "object") {
    const errObj = record.error as Record<string, unknown>;
    if (errObj.details && typeof errObj.details === "object") {
      const detailMsg = extractFirstError(errObj.details as Record<string, unknown>);
      if (detailMsg) return detailMsg;
    }
    if (typeof errObj.message === "string" && errObj.message.trim()) {
      return errObj.message;
    }
  }

  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail;
  }

  return extractFirstError(record) ?? fallback;
}

async function postAuthJson(path: string, body: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: timeoutSignal(20000),
    body: JSON.stringify(body),
  });

  const isJson = response.headers.get("content-type")?.includes("application/json") ?? false;
  if (response.status >= 500 && !isJson) {
    throw new TypeError("Backend proxy unreachable.");
  }

  const payload = isJson ? await response.json().catch(() => null) : null;
  if (!response.ok) {
    const err = new Error(extractApiError(payload, `Request failed (${response.status}).`)) as Error & {
      status?: number;
    };
    err.status = response.status;
    throw err;
  }

  return unwrapEnvelope(payload);
}

/** Registers a user in the backend database. */
export async function registerAccount(payload: RegisterPayload): Promise<AuthUser> {
  clearObsoleteLocalUsers();
  const normalizedEmail = payload.email.trim().toLowerCase();
  const normalizedUsn = payload.usn.trim().toUpperCase();

  try {
    const user = await postAuthJson("/api/v1/auth/register", {
      email: normalizedEmail,
      password: payload.password,
      full_name: payload.fullName.trim(),
      usn: normalizedUsn,
      department: payload.department.trim(),
      contact_number: payload.contactNumber.trim(),
    });
    return user as AuthUser;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === "TypeError" ||
        err.name === "TimeoutError" ||
        err.name === "AbortError")
    ) {
      throw new Error(
        "Unable to reach the authentication server. Please check your connection and try again.",
        { cause: err }
      );
    }
    throw err;
  }
}

/** Authenticates a user via the backend database. */
export async function loginAccount(
  payload: LoginPayload
): Promise<AuthSession & { redirectTo: string }> {
  clearObsoleteLocalUsers();
  const normalizedEmail = payload.email.trim().toLowerCase();

  try {
    let tokenData: {
      access?: string;
      refresh?: string;
      user?: AuthUser;
    };
    try {
      tokenData = (await postAuthJson("/api/v1/auth/login", {
        email: normalizedEmail,
        password: payload.password,
      })) as typeof tokenData;
    } catch (userLoginErr) {
      const status = (userLoginErr as { status?: number })?.status;
      if (status === 401) {
        try {
          tokenData = (await postAuthJson("/api/v1/admin/auth/login", {
            email: normalizedEmail,
            password: payload.password,
          })) as typeof tokenData;
        } catch (adminLoginErr) {
          // Surface the admin attempt's failure instead of the participant-login
          // error, which otherwise reads "No active account found..." even when
          // the email belongs to an administrator.
          const adminStatus = (adminLoginErr as { status?: number })?.status;
          if (adminStatus === 401) {
            throw new Error("Invalid email or password.", {
              cause: adminLoginErr,
            });
          }
          throw userLoginErr;
        }
      } else {
        throw userLoginErr;
      }
    }

    const user: AuthUser = tokenData.user ?? {
      id: normalizedEmail,
      email: normalizedEmail,
      full_name: normalizedEmail.split("@")[0],
      role: "USER",
    };

    const session: AuthSession = {
      mode: "api",
      user,
      access: tokenData.access,
      refresh: tokenData.refresh,
    };

    saveSession(session, payload.rememberMe);
    return { ...session, redirectTo: getDashboardPathForRole(user.role) };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === "TypeError" ||
        err.name === "TimeoutError" ||
        err.name === "AbortError")
    ) {
      throw new Error(
        "Unable to reach the authentication server. Please check your connection and try again.",
        { cause: err }
      );
    }
    throw err;
  }
}

/** Keeps the cached AuthSession user fields in sync after server/profile reads. */
export function syncAuthSessionUser(nextUser: Partial<AuthUser>): AuthUser | null {
  const session = getAuthSession();
  if (!session) return null;
  const merged: AuthUser = { ...session.user, ...nextUser };
  saveSession({ ...session, user: merged }, true);
  return merged;
}

/** Updates a participant's details once (locked after first successful save). */
export async function updateAccountProfile(
  payload: UpdateProfilePayload
): Promise<AuthUser> {
  const session = getAuthSession();
  if (!session) {
    throw new Error("Please sign in again before updating your details.");
  }
  if (session.user.profile_edited) {
    throw new Error("Profile details can only be edited once.");
  }

  const fullName = payload.fullName.trim();
  const usn = payload.usn.trim().toUpperCase();
  const department = payload.department.trim();
  const contactNumber = payload.contactNumber.trim();

  if (!fullName || !usn || !department || !contactNumber) {
    throw new Error("All profile fields are required.");
  }

  const unchanged =
    fullName === session.user.full_name &&
    usn === (session.user.usn ?? "").toUpperCase() &&
    department === (session.user.department ?? "") &&
    contactNumber === (session.user.contact_number ?? "");

  if (unchanged) {
    throw new Error("Update at least one detail before saving.");
  }

  if (session.mode !== "api" || !session.access) {
    throw new Error("Please sign in again before updating your details.");
  }

  const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access}`,
    },
    signal: timeoutSignal(8000),
    body: JSON.stringify({
      full_name: fullName,
      usn,
      department,
      contact_number: contactNumber,
    }),
  });

  const isJson =
    response.headers.get("content-type")?.includes("application/json") ?? false;
  const body = isJson ? await response.json().catch(() => null) : null;
  if (!response.ok) {
    throw new Error(
      extractApiError(body, `Could not update profile (${response.status}).`)
    );
  }

  const updatedUser = unwrapEnvelope<AuthUser>(body);
  const merged: AuthUser = {
    ...session.user,
    ...updatedUser,
    profile_edited: updatedUser.profile_edited ?? true,
  };
  saveSession({ ...session, user: merged }, true);
  return merged;
}
