import { getAuthSession } from "@/utils/auth";
import type { PaymentStatus, PaymentSubmission, PaymentType } from "./PaymentApprovalPage";

/**
 * Real API client for Payment Approval (Phase 2 wiring).
 *
 * Uses ONLY the verified canonical endpoints + `frontend-1` session auth
 * (`getAuthSession`, `Authorization: Bearer <access>`, `VITE_API_URL` /
 * `/api` proxy → Django `/api/v1`, `InvictoriaJWTAuthentication`,
 * `actor_type="admin"`, `IsAdmin`). NOTHING is invented; no credentials
 * created; permissions never bypassed; no public exposure.
 *
 * Verified response envelope: `SuccessEnvelopeRenderer` →
 * `{ success: true, data, message }`; errors are NOT enveloped
 * (`api_exception_handler`). Paginated list `data`:
 * `{ count, next, previous, results }`, `page` query, `page_size` 20,
 * `?status=`, `?event_id=`, `?payment_type=`, `?search=`. NOTE:
 * `?page_size=` is NOT supported by `AdminPaymentListView`.
 */

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

const ADMIN_PAYMENTS = "/api/v1/admin/payments";

export type PaymentApiErrorKind =
  | "unauthorized" // 401
  | "forbidden" // 403
  | "not_found" // 404
  | "conflict" // 409
  | "validation" // 400/422
  | "network" // fetch failed / timeout
  | "http"; // other

export class PaymentApiError extends Error {
  kind: PaymentApiErrorKind;
  status: number | null;
  constructor(kind: PaymentApiErrorKind, message: string, status: number | null = null) {
    super(message);
    this.name = "PaymentApiError";
    this.kind = kind;
    this.status = status;
  }
}

/** Authorized ADMIN session check (UX only; backend `IsAdmin` is the boundary). */
export function isAuthorizedAdmin(): boolean {
  const session = getAuthSession();
  if (!session?.access) return false;
  const role = (session.user?.role ?? "").toUpperCase();
  return role === "ADMIN" || role === "SUPER_ADMIN";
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

function kindForStatus(status: number): PaymentApiErrorKind {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  return "http";
}

async function extractMessage(res: Response, fallback: string): Promise<string> {
  try {
    const payload = await res.clone().json();
    const err = (payload as { error?: { message?: string; details?: unknown } }).error;
    if (err?.message) return err.message;
    if (typeof (payload as { detail?: string }).detail === "string") return (payload as { detail: string }).detail;
    if (typeof (payload as { reason?: string }).reason === "string") return (payload as { reason: string }).reason;
  } catch {
    /* ignore */
  }
  return fallback;
}

async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { ...authHeaders() },
      signal,
    });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), await extractMessage(res, `Request failed (${res.status})`), res.status);
  }
  return unwrap<T>(await res.json());
}

async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), await extractMessage(res, `Request failed (${res.status})`), res.status);
  }
  return unwrap<T>(await res.json());
}

/** Canonical payment list response (`PageNumberPagination` inside `data`). */
export interface PaymentPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: PaymentSubmission[];
}

export interface PaymentListParams {
  status?: PaymentStatus | null;
  paymentType?: PaymentType | null;
  search?: string;
  page?: number;
  eventId?: string;
}

export async function fetchPaymentSubmissions(
  params: PaymentListParams = {},
  signal?: AbortSignal,
): Promise<PaymentPage> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.paymentType) query.set("payment_type", params.paymentType);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.eventId) query.set("event_id", params.eventId);
  query.set("page", String(params.page ?? 1));
  const qs = query.toString();
  return apiGet<PaymentPage>(`${ADMIN_PAYMENTS}${qs ? `?${qs}` : ""}`, signal);
}

export async function fetchPaymentSubmission(id: string, signal?: AbortSignal): Promise<PaymentSubmission> {
  return apiGet<PaymentSubmission>(`${ADMIN_PAYMENTS}/${encodeURIComponent(id)}`, signal);
}

/** Counts for summary cards — `data.count` per status. No fabricated numbers. */
export interface PaymentCounts {
  total: number;
  pending: number;
  verified: number;
  rejected: number;
}

export async function fetchPaymentCounts(signal?: AbortSignal): Promise<PaymentCounts> {
  const [total, pending, verified, rejected] = await Promise.all([
    fetchPaymentSubmissions({ page: 1 }, signal),
    fetchPaymentSubmissions({ page: 1, status: "SUBMITTED" }, signal),
    fetchPaymentSubmissions({ page: 1, status: "VERIFIED" }, signal),
    fetchPaymentSubmissions({ page: 1, status: "REJECTED" }, signal),
  ]);
  return {
    total: total.count,
    pending: pending.count,
    verified: verified.count,
    rejected: rejected.count,
  };
}

export interface PaymentDecision {
  status: PaymentStatus;
  payment_id: string;
  already_verified?: boolean;
}

/** POST /api/v1/admin/payments/{id}/approve. Backend-confirmed; no local mutation. */
export async function approvePayment(id: string): Promise<PaymentDecision> {
  return apiPost<PaymentDecision>(`${ADMIN_PAYMENTS}/${encodeURIComponent(id)}/approve`, {});
}

/** POST /api/v1/admin/payments/{id}/reject { reason }. `reason` required non-blank ≤500. */
export async function rejectPayment(id: string, reason: string): Promise<PaymentDecision> {
  return apiPost<PaymentDecision>(`${ADMIN_PAYMENTS}/${encodeURIComponent(id)}/reject`, { reason });
}

/**
 * Authenticated proof retrieval. `GET .../proof` requires `IsAdmin` + Bearer;
 * it returns a private file (`application/octet-stream`, `nosniff`). We fetch
 * it with the Authorization header and convert to a local object URL for
 * `<img>`; proof is NEVER exposed publicly. Caller must revoke the object URL.
 */
export async function fetchProofObjectUrl(id: string): Promise<string> {
  const url = `${API_BASE}${ADMIN_PAYMENTS}/${encodeURIComponent(id)}/proof`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { ...authHeaders() } });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), `Proof unavailable (${res.status})`, res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
