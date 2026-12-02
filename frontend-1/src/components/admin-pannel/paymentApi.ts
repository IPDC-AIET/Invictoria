import { getAuthSession } from "@/utils/auth";
import {
  extractHttpErrorMessage,
  fetchWithAdminAuth,
  kindForStatus,
  unwrapEnvelope,
  type HttpErrorKind,
} from "./adminHttp";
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

const ADMIN_PAYMENTS = "/api/v1/admin/payments";

export type PaymentApiErrorKind = HttpErrorKind;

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

/** Authorized admin session check (UX only; backend `IsAdmin`/`IsSuperAdmin` is the boundary). SUPER_ADMIN is the privileged role for /admin. */
export function isAuthorizedAdmin(): boolean {
  const session = getAuthSession();
  if (!session?.access) return false;
  const role = (session.user?.role ?? "").toUpperCase();
  return role === "SUPER_ADMIN";
}

async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetchWithAdminAuth(path, { signal });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), await extractHttpErrorMessage(res, `Request failed (${res.status})`), res.status);
  }
  return unwrapEnvelope<T>(await res.json());
}

async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetchWithAdminAuth(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), await extractHttpErrorMessage(res, `Request failed (${res.status})`), res.status);
  }
  return unwrapEnvelope<T>(await res.json());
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
  const url = `${ADMIN_PAYMENTS}/${encodeURIComponent(id)}/proof`;
  let res: Response;
  try {
    res = await fetchWithAdminAuth(url);
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), `Proof unavailable (${res.status})`, res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/** Fetches the configured QR image cleanly using Bearer auth + automatic refresh. */
export async function fetchQrImageObjectUrl(configId: string): Promise<string> {
  let res: Response;
  try {
    res = await fetchWithAdminAuth(`/api/v1/payments/qr-image/${encodeURIComponent(configId)}`);
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), `QR image unavailable (${res.status})`, res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/* -------------------------------------------------------------------------- */
/* Payment Config (GET/PATCH /api/v1/admin/payment-config)                    */
/* -------------------------------------------------------------------------- */

export interface PaymentConfigItem {
  id: string;
  event_id: string;
  event_title: string;
  event_is_completed?: boolean;
  payment_type: PaymentType;
  amount: string;
  amount_paise: number;
  currency: string;
  payee_upi_id: string | null;
  payee_name: string | null;
  qr_image_path: string | null;
  qr_image_url: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

const ADMIN_PAYMENT_CONFIG = "/api/v1/admin/payment-config";

export async function fetchPaymentConfigs(
  eventId?: string,
  signal?: AbortSignal,
): Promise<PaymentConfigItem[]> {
  const qs = eventId ? `?event_id=${encodeURIComponent(eventId)}` : "";
  return apiGet<PaymentConfigItem[]>(`${ADMIN_PAYMENT_CONFIG}${qs}`, signal);
}

export async function updatePaymentConfig(
  id: string,
  payload: Partial<{
    amount_paise: number;
    qr_image_path: string | null;
    payee_upi_id: string;
    payee_name: string;
    is_active: boolean;
  }>,
): Promise<PaymentConfigItem> {
  let res: Response;
  try {
    res = await fetchWithAdminAuth(`${ADMIN_PAYMENT_CONFIG}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), await extractHttpErrorMessage(res, `Request failed (${res.status})`), res.status);
  }
  return unwrapEnvelope<PaymentConfigItem>(await res.json());
}

export async function uploadPaymentConfigQr(
  id: string,
  file: File,
): Promise<PaymentConfigItem> {
  const formData = new FormData();
  formData.append("qr_image", file);
  let res: Response;
  try {
    res = await fetchWithAdminAuth(`${ADMIN_PAYMENT_CONFIG}/${encodeURIComponent(id)}/qr-image`, {
      method: "POST",
      body: formData,
    });
  } catch (err) {
    throw new PaymentApiError("network", err instanceof Error ? err.message : "Network error", null);
  }
  if (!res.ok) {
    throw new PaymentApiError(kindForStatus(res.status), await extractHttpErrorMessage(res, `Request failed (${res.status})`), res.status);
  }
  return unwrapEnvelope<PaymentConfigItem>(await res.json());
}
