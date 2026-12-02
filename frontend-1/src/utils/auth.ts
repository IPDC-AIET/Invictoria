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
  mode: "api" | "local";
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

type StoredLocalUser = AuthUser & { password: string };

const USERS_STORAGE_KEY = "invictoria_registered_users";
const SESSION_STORAGE_KEY = "invictoria_auth_session";
export const AUTH_CHANGE_EVENT = "invictoria-auth-change";
// Relative paths go through Vite's /api proxy to 127.0.0.1:8000 in dev.
const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

function readLocalUsers(): StoredLocalUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredLocalUser[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: StoredLocalUser[]): void {
  window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function saveSession(session: AuthSession, _rememberMe: boolean): void {
  const serialized = JSON.stringify(session);
  // Persist across refreshes and tabs until the user explicitly signs out.
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getAuthSession(): AuthSession | null {
  try {
    const raw =
      window.localStorage.getItem(SESSION_STORAGE_KEY) ??
      window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

let refreshPromise: Promise<string | null> | null = null;

/**
 * Exchanges the stored refresh token for a fresh access token.
 *
 * Access tokens are short-lived (30 minutes). Without this, an admin who keeps
 * a dashboard open starts receiving 401 "token not valid" errors even though
 * the session is still valid. Concurrent callers share one refresh request.
 */
export async function refreshAccessToken(): Promise<string | null> {
  const session = getAuthSession();
  if (!session?.refresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE}/api/v1/auth/token/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({ refresh: session.refresh }),
        });
        if (!response.ok) return null;

        const payload = await response.json().catch(() => null);
        const refreshed = unwrapEnvelope<{ access?: string }>(payload);
        if (!refreshed?.access) return null;

        const current = getAuthSession();
        // A logout or account switch happened while the request was in flight.
        if (!current?.refresh || current.refresh !== session.refresh) return null;

        saveSession({ ...current, access: refreshed.access }, true);
        return refreshed.access;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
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

  let response = await fetch(input, {
    ...init,
    headers: withAccess(session?.access),
  });

  if (response.status === 401 && session?.refresh) {
    const access = await refreshAccessToken();
    if (access) {
      response = await fetch(input, {
        ...init,
        headers: withAccess(access),
      });
    }
  }

  return response;
}

export function clearAuthSession(): void {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getDashboardPathForRole(role?: string): string {
  switch ((role ?? "").toUpperCase()) {
    case "SUPER_ADMIN":
      return "/dashboard/super-admin";
    case "ADMIN":
      return "/dashboard/admin";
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
    signal: AbortSignal.timeout(8000),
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

/** Registers a user in the backend database, falling back to localStorage only if offline. */
export async function registerAccount(payload: RegisterPayload): Promise<AuthUser> {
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
      err.name !== "TypeError" &&
      err.name !== "TimeoutError" &&
      err.name !== "AbortError"
    ) {
      throw err;
    }
  }

  const users = readLocalUsers();
  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error("An account with this email already exists. Please sign in.");
  }
  if (users.some((u) => (u.usn ?? "").toUpperCase() === normalizedUsn)) {
    throw new Error("An account with this USN already exists.");
  }

  const newUser: StoredLocalUser = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    email: normalizedEmail,
    full_name: payload.fullName.trim(),
    usn: normalizedUsn,
    department: payload.department.trim(),
    contact_number: payload.contactNumber.trim(),
    password: payload.password,
    role: "USER",
  };

  writeLocalUsers([...users, newUser]);

  const { password: _, ...publicUser } = newUser;
  return publicUser;
}

/** Authenticates a user via the backend database, falling back to localStorage only if offline. */
export async function loginAccount(
  payload: LoginPayload
): Promise<AuthSession & { redirectTo: string }> {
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
        } catch {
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
      err.name !== "TypeError" &&
      err.name !== "TimeoutError" &&
      err.name !== "AbortError"
    ) {
      throw err;
    }
  }

  const users = readLocalUsers();
  const matched = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!matched) {
    throw new Error("No registered account found for this email. Please register first.");
  }
  if (matched.password !== payload.password) {
    throw new Error("Incorrect email or password.");
  }

  const { password: _, ...publicUser } = matched;
  const session: AuthSession = {
    mode: "local",
    user: publicUser,
  };

  saveSession(session, payload.rememberMe);
  return { ...session, redirectTo: getDashboardPathForRole(publicUser.role) };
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

  if (session.mode === "api" && session.access) {
    const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access}`,
      },
      signal: AbortSignal.timeout(8000),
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

  const users = readLocalUsers();
  const normalizedEmail = session.user.email.toLowerCase();
  if (
    users.some(
      (u) =>
        u.email.toLowerCase() !== normalizedEmail &&
        (u.usn ?? "").toUpperCase() === usn
    )
  ) {
    throw new Error("An account with this USN already exists.");
  }

  const nextUsers = users.map((u) =>
    u.email.toLowerCase() === normalizedEmail
      ? {
          ...u,
          full_name: fullName,
          usn,
          department,
          contact_number: contactNumber,
          profile_edited: true,
        }
      : u
  );
  writeLocalUsers(nextUsers);

  const updatedLocalUser: AuthUser = {
    ...session.user,
    full_name: fullName,
    usn,
    department,
    contact_number: contactNumber,
    profile_edited: true,
  };
  saveSession({ ...session, user: updatedLocalUser }, true);
  return updatedLocalUser;
}
