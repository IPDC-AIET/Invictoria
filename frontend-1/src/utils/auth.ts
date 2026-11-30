export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  usn?: string;
  department?: string;
  contact_number?: string;
  role: string;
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
    throw new Error(extractApiError(payload, `Request failed (${response.status}).`));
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
    const tokenData = (await postAuthJson("/api/v1/auth/login", {
      email: normalizedEmail,
      password: payload.password,
    })) as {
      access?: string;
      refresh?: string;
      user?: AuthUser;
    };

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
