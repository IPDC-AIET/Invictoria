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

const SESSION_STORAGE_KEY = "invictoria_auth_session";
export const AUTH_CHANGE_EVENT = "invictoria-auth-change";

export function getAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(SESSION_STORAGE_KEY) ??
      window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  const serialized = JSON.stringify(session);
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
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
