import { authFetch, getAuthSession } from "@/utils/auth";
import { timeoutSignal } from "@/utils/fetchTimeout";

export interface TeamPaymentRecord {
  eventId?: string;
  eventTitle?: string;
  registrationMode?: "create" | "join";
  teamName: string;
  institution: string;
  teamSize: 1 | 2;
  leaderName?: string;
  leaderEmail?: string;
  teammateName?: string;
  teammateEmail: string;
  teammateUsn: string;
  amountLabel: string;
  payeeName: string;
  payeeUpiId: string;
  paymentReference: string;
  proofFileName?: string;
  proofPreviewUrl?: string;
  paymentStatus: "PAID_VERIFIED" | "SUBMITTED";
  registeredAt: string;
}

export interface PaymentConfigInfo {
  amountLabel: string;
  payeeName: string;
  payeeUpiId: string;
  qrImageUrl?: string | null;
}

export interface JoinRequestMember {
  id: string;
  email: string;
  full_name: string;
  usn?: string;
  department?: string;
}

export interface JoinRequestItem {
  id: string;
  team_id: string;
  event_id?: string;
  team_name: string;
  team_institution?: string;
  leader_name?: string;
  requester: JoinRequestMember;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  rejection_reason?: string | null;
  created_at: string;
  accepted_at?: string | null;
}

export interface LiveRegistrationState {
  team: {
    id: string;
    event_id: string;
    name: string;
    institution: string;
    team_size: 1 | 2;
    approval_status?: string;
    leader?: JoinRequestMember;
    member_2?: JoinRequestMember | null;
  } | null;
  activeStatus: "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
  paymentReference?: string | null;
  paymentType?: string | null;
  amountPaise?: number | null;
}

export type PaymentConfigType = 1 | 2 | "JOINER";

const PAYMENT_AMOUNT_LABELS: Record<PaymentConfigType, string> = {
  1: "₹50",
  2: "₹100",
  JOINER: "₹50",
};

export function getPaymentAmountLabel(teamSize: PaymentConfigType): string {
  return PAYMENT_AMOUNT_LABELS[teamSize];
}

/**
 * Last-resort payee details used when the payment-config request cannot be
 * completed (expired session token, network hiccup, backend restart).
 *
 * These mirror the active `payment_config` rows and the printed QR images in
 * `public/`, so the participant can still see the correct amount/UPI and reach
 * the proof-upload step. The backend still validates the submitted proof, so
 * this never bypasses server-side verification.
 */
const PAYMENT_CONFIG_FALLBACKS: Record<"SOLO" | "PAIR_TOTAL" | "JOINER", PaymentConfigInfo> = {
  SOLO: {
    amountLabel: "₹50",
    payeeName: "Pushkar singh Baghel",
    payeeUpiId: "baghelpushkarsingh-1@okaxis",
    qrImageUrl: "/qr-solo.jpg",
  },
  PAIR_TOTAL: {
    amountLabel: "₹100",
    payeeName: "Pushkar singh Baghel",
    payeeUpiId: "baghelpushkarsingh-1@okaxis",
    qrImageUrl: "/qr-team.jpg",
  },
  JOINER: {
    amountLabel: "₹50",
    payeeName: "Pushkar singh Baghel",
    payeeUpiId: "baghelpushkarsingh-1@okaxis",
    qrImageUrl: "/qr-solo.jpg",
  },
};

export function getFallbackPaymentConfig(teamSize: PaymentConfigType): PaymentConfigInfo {
  const paymentType = teamSize === "JOINER" ? "JOINER" : teamSize === 2 ? "PAIR_TOTAL" : "SOLO";
  return PAYMENT_CONFIG_FALLBACKS[paymentType];
}

const LOCAL_TEAMS_KEY = "invictoria_local_teams";
const LOCAL_JOIN_REQUESTS_KEY = "invictoria_local_join_requests";

interface LocalTeamEntry {
  id: string;
  name: string;
  institution: string;
  teamSize: 1 | 2;
  leaderEmail: string;
  leaderName: string;
  member2Email?: string;
  member2Name?: string;
  member2Usn?: string;
  eventTitle?: string;
}

function readLocalList<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  window.localStorage.setItem(key, JSON.stringify(items));
}

function extractApiErrorMessage(
  payload: unknown,
  fallback: string,
  status?: number
): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (record.error && typeof record.error === "object") {
      const errObj = record.error as Record<string, unknown>;
      if (errObj.details && typeof errObj.details === "object") {
        for (const value of Object.values(errObj.details as Record<string, unknown>)) {
          if (typeof value === "string" && value.trim()) return value;
          if (Array.isArray(value) && typeof value[0] === "string") return value[0];
        }
      }
      if (typeof errObj.message === "string" && errObj.message.trim()) {
        return errObj.message;
      }
    }
    if (typeof record.detail === "string" && record.detail.trim()) return record.detail;
  }
  if (status === 502 || status === 503 || status === 504) {
    return "Server is waking up or temporarily unavailable. Please wait a few seconds and try again.";
  }
  if (status === 401) {
    return "Your sign-in session expired. Please sign in again and retry.";
  }
  return fallback;
}

function unwrapEnvelopeData<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function storageKeyForUser(email?: string): string {
  return `invictoria_team_payment_${(email ?? "guest").trim().toLowerCase()}`;
}

function persistTeamRecord(email: string | undefined, record: TeamPaymentRecord): void {
  const key = storageKeyForUser(email);
  try {
    window.localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Retry without the embedded data URL if localStorage quota is exceeded.
    const { proofPreviewUrl: _, ...compact } = record;
    window.localStorage.setItem(key, JSON.stringify(compact));
  }
}

export function getSavedTeamRegistration(email?: string): TeamPaymentRecord | null {
  try {
    const raw = window.localStorage.getItem(storageKeyForUser(email));
    return raw ? (JSON.parse(raw) as TeamPaymentRecord) : null;
  } catch {
    return null;
  }
}

export async function fetchPaymentConfig(
  teamSize: PaymentConfigType
): Promise<PaymentConfigInfo | null> {
  const paymentType = teamSize === "JOINER" ? "JOINER" : teamSize === 2 ? "PAIR_TOTAL" : "SOLO";
  const fallback = PAYMENT_CONFIG_FALLBACKS[paymentType];

  const session = getAuthSession();
  // A local-mode login (or an expired/deleted token) has no access token. The
  // fallback payee still lets the page render the correct QR + amount instead
  // of blocking the user with "payment details are not configured".
  if (!session?.access) return fallback;

  try {
    const response = await authFetch(`/api/v1/payments/qr?payment_type=${paymentType}`, {
      signal: timeoutSignal(8000),
    });
    if (!response.ok) return fallback;

    const payload = await response.json().catch(() => null);
    const data = unwrapEnvelopeData<Record<string, unknown> | null>(payload);
    if (!data) return fallback;

    const upiId = typeof data.payee_upi_id === "string" ? data.payee_upi_id.trim() : "";
    // Never turn a placeholder/demo config into a payable QR. The admin panel
    // must set a real UPI before participants can submit payment proof.
    if (!upiId || upiId.toLowerCase() === "invictoria-demo@upi") return fallback;

    const amountPaise = Number(data.amount_paise);
    const amount = Number(data.amount);
    const amountLabel =
      Number.isFinite(amountPaise) && amountPaise > 0
        ? `₹${Number.isInteger(amountPaise / 100) ? amountPaise / 100 : (amountPaise / 100).toFixed(2)}`
        : Number.isFinite(amount) && amount > 0
          ? `₹${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
          : "";
    if (!amountLabel) return fallback;

    const payeeName = typeof data.payee_name === "string" ? data.payee_name.trim() : "";
    const qrImageUrl =
      typeof data.qr_image_url === "string" ? data.qr_image_url.trim() : "";

    return {
      amountLabel,
      payeeName: payeeName || fallback.payeeName,
      payeeUpiId: upiId,
      qrImageUrl: qrImageUrl || fallback.qrImageUrl,
    };
  } catch {
    return fallback;
  }
}

async function readOptionalProofPreview(
  proofFile?: File | null
): Promise<string | undefined> {
  if (!proofFile) return undefined;
  return new Promise<string | undefined>((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(proofFile);
  });
}

async function submitPaymentProofForm(
  paymentReference: string,
  proofFile?: File | null
): Promise<void> {
  const formData = new FormData();
  if (proofFile) {
    formData.append("proof_image", proofFile);
  }
  formData.append("payment_reference", paymentReference);

  const proofRes = await authFetch("/api/v1/payments/submit-proof", {
    method: "POST",
    body: formData,
    signal: timeoutSignal(75000),
  });
  if (!proofRes.ok) {
    const payload = await proofRes.json().catch(() => null);
    throw new Error(
      extractApiErrorMessage(
        payload,
        "Could not submit payment proof. Please try again.",
        proofRes.status
      )
    );
  }
}

async function tryBackendTeamAndPayment(params: {
  access: string;
  eventId?: string;
  teamName: string;
  institution: string;
  teamSize: 1 | 2;
  teammateName?: string;
  teammateEmail: string;
  teammateUsn: string;
  paymentReference: string;
  proofFile?: File | null;
}): Promise<boolean> {
  // Send the event id when page bootstrap managed to fetch it. Otherwise omit
  // it entirely: the backend resolves the active event itself, so a cold-start
  // failure during page load cannot block an otherwise complete registration.
  const trimmedTeammateName = params.teammateName?.trim();
  const normalizedTeammateUsn = params.teammateUsn.trim().toUpperCase();
  const teamRes = await authFetch("/api/v1/teams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // The free-tier backend can take ~60s to wake up. Registration is a
    // deliberate user action with a visible spinner, so wait longer than the
    // old 8s that used to fail while Gunicorn was still starting.
    signal: timeoutSignal(75000),
    body: JSON.stringify({
      ...(params.eventId ? { event_id: params.eventId } : {}),
      name: params.teamName.trim(),
      institution: params.institution.trim(),
      team_size: params.teamSize,
      ...(params.teamSize === 2
        ? {
            member_email: params.teammateEmail.trim().toLowerCase(),
            ...(normalizedTeammateUsn
              ? { member_usn: normalizedTeammateUsn }
              : {}),
            ...(trimmedTeammateName
              ? { member_name: trimmedTeammateName }
              : {}),
          }
        : {}),
    }),
  });
  // A 409 with "You already belong to a team" means the caller's team already
  // exists on the server and submitting proof below is valid. Other 409s
  // (duplicate team name, teammate already in a team, closed registration)
  // must be surfaced immediately.
  if (!teamRes.ok) {
    const payload = await teamRes.json().catch(() => null);
    if (teamRes.status === 409) {
      const conflictMsg = extractApiErrorMessage(payload, "");
      if (!conflictMsg.toLowerCase().includes("you already belong to a team")) {
        throw new Error(
          conflictMsg || "Could not register your team. Please try again."
        );
      }
    } else {
      throw new Error(
        extractApiErrorMessage(
          payload,
          "Could not register your team. Please try again.",
          teamRes.status
        )
      );
    }
  }

  await submitPaymentProofForm(params.paymentReference, params.proofFile);
  return true;
}

export async function submitPaymentAndRegisterTeam(params: {
  userEmail?: string;
  eventId?: string;
  eventTitle?: string;
  teamName: string;
  institution: string;
  teamSize: 1 | 2;
  teammateName?: string;
  teammateEmail: string;
  teammateUsn: string;
  paymentReference: string;
  proofFile?: File | null;
  config: PaymentConfigInfo;
}): Promise<TeamPaymentRecord> {
  const session = getAuthSession();
  const normalizedRef = params.paymentReference.trim().toUpperCase();

  if (!session?.access) {
    throw new Error(
      "Your session is not connected to the server. Sign in again before submitting payment proof so the admin panel receives it."
    );
  }

  const proofPreviewUrl = await readOptionalProofPreview(params.proofFile);

  await tryBackendTeamAndPayment({
    access: session.access,
    eventId: params.eventId,
    teamName: params.teamName,
    institution: params.institution,
    teamSize: params.teamSize,
    teammateName: params.teammateName,
    teammateEmail: params.teammateEmail,
    teammateUsn: params.teammateUsn,
    paymentReference: normalizedRef,
    proofFile: params.proofFile,
  });

  const record: TeamPaymentRecord = {
    eventId: params.eventId,
    eventTitle: params.eventTitle,
    teamName: params.teamName.trim(),
    institution: params.institution.trim(),
    teamSize: params.teamSize,
    teammateName: params.teammateName?.trim() || undefined,
    teammateEmail: params.teammateEmail.trim().toLowerCase(),
    teammateUsn: params.teammateUsn.trim().toUpperCase(),
    amountLabel: params.config.amountLabel,
    payeeName: params.config.payeeName,
    payeeUpiId: params.config.payeeUpiId,
    paymentReference: normalizedRef,
    proofFileName: params.proofFile?.name,
    proofPreviewUrl,
    paymentStatus: "SUBMITTED",
    registeredAt: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };

  persistTeamRecord(params.userEmail ?? session?.user?.email, record);

  return record;
}

export async function fetchLiveRegistrationState(): Promise<LiveRegistrationState | null> {
  const session = getAuthSession();
  if (!session?.access) {
    // Payments are server-authoritative. Never surface a browser-only
    // registration/payment as if an admin could see it.
    return null;
  }

  try {
    const [teamRes, payRes] = await Promise.all([
      authFetch("/api/v1/teams/me", {
        signal: timeoutSignal(8000),
      }),
      authFetch("/api/v1/payments/me", {
        signal: timeoutSignal(8000),
      }),
    ]);

    if (!teamRes.ok) return null;
    const team = unwrapEnvelopeData<LiveRegistrationState["team"]>(
      await teamRes.json().catch(() => null)
    );
    if (!team?.id) return null;

    let activeStatus: LiveRegistrationState["activeStatus"] = "NOT_SUBMITTED";
    let paymentReference: string | null = null;
    let paymentType: string | null = null;
    let amountPaise: number | null = null;

    if (payRes.ok) {
      const payData = unwrapEnvelopeData<{
        active_status?: LiveRegistrationState["activeStatus"];
        payments?: Array<{
          status?: string;
          payment_reference?: string | null;
          payment_type?: string | null;
          amount_paise?: number | null;
        }>;
      }>(await payRes.json().catch(() => null));
      if (payData?.active_status) {
        activeStatus = payData.active_status;
      }
      const firstPay = Array.isArray(payData?.payments) ? payData.payments[0] : null;
      if (firstPay) {
        paymentReference = firstPay.payment_reference ?? null;
        paymentType = firstPay.payment_type ?? null;
        amountPaise = firstPay.amount_paise ?? null;
      }
    }

    return {
      team,
      activeStatus,
      paymentReference,
      paymentType,
      amountPaise,
    };
  } catch {
    return null;
  }
}

export async function submitJoinRequestByName(
  teamName: string,
  eventId?: string
): Promise<JoinRequestItem> {
  const session = getAuthSession();
  const normalized = teamName.trim();
  if (!normalized) {
    throw new Error("Please enter your friend's team name.");
  }

  if (session?.access) {
    // The backend resolves the active event when event_id is absent.
    const response = await authFetch("/api/v1/teams/join-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: timeoutSignal(30000),
      body: JSON.stringify({
        team_name: normalized,
        ...(eventId ? { event_id: eventId } : {}),
      }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "Could not send join request. Please check the team name.")
      );
    }
    return unwrapEnvelopeData<JoinRequestItem>(payload);
  }

  const user = session?.user;
  if (!user) {
    throw new Error("Please sign in to send a join request.");
  }

  const teams = readLocalList<LocalTeamEntry>(LOCAL_TEAMS_KEY);
  const target = teams.find(
    (t) => t.name.trim().toLowerCase() === normalized.toLowerCase()
  );
  if (!target) {
    throw new Error("No team found with that name for this event.");
  }
  if (target.leaderEmail.toLowerCase() === user.email.toLowerCase()) {
    throw new Error("You are already the leader of this team.");
  }
  if (target.teamSize >= 2 || target.member2Email) {
    throw new Error("This team is already full.");
  }

  const existing = readLocalList<JoinRequestItem>(LOCAL_JOIN_REQUESTS_KEY);
  if (
    existing.some(
      (r) =>
        r.team_id === target.id &&
        r.requester.email.toLowerCase() === user.email.toLowerCase() &&
        r.status === "PENDING"
    )
  ) {
    throw new Error("A join request is already pending for this team.");
  }

  const created: JoinRequestItem = {
    id: `local-req-${Date.now()}`,
    team_id: target.id,
    team_name: target.name,
    team_institution: target.institution,
    leader_name: target.leaderName,
    requester: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      usn: user.usn,
      department: user.department,
    },
    status: "PENDING",
    created_at: new Date().toISOString(),
  };
  writeLocalList(LOCAL_JOIN_REQUESTS_KEY, [created, ...existing]);
  return created;
}

export async function fetchMyJoinRequests(): Promise<JoinRequestItem[]> {
  const session = getAuthSession();
  if (!session?.user) return [];

  if (session.access) {
    try {
      const response = await authFetch("/api/v1/teams/join-requests/mine", {
        signal: timeoutSignal(8000),
      });
      if (!response.ok) return [];
      const payload = unwrapEnvelopeData<JoinRequestItem[] | { results?: JoinRequestItem[] }>(
        await response.json().catch(() => null)
      );
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.results)) return payload.results;
      return [];
    } catch {
      return [];
    }
  }

  return readLocalList<JoinRequestItem>(LOCAL_JOIN_REQUESTS_KEY).filter(
    (r) => r.requester.email.toLowerCase() === session.user.email.toLowerCase()
  );
}

export async function fetchTeamJoinRequests(
  teamId?: string,
  teamName?: string
): Promise<JoinRequestItem[]> {
  const session = getAuthSession();
  if (!session?.user) return [];

  if (session.access && teamId) {
    try {
      const response = await authFetch(`/api/v1/teams/${teamId}/join-requests/list`, {
        signal: timeoutSignal(8000),
      });
      if (!response.ok) return [];
      const payload = unwrapEnvelopeData<JoinRequestItem[] | { results?: JoinRequestItem[] }>(
        await response.json().catch(() => null)
      );
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.results)) return payload.results;
      return [];
    } catch {
      return [];
    }
  }

  return readLocalList<JoinRequestItem>(LOCAL_JOIN_REQUESTS_KEY).filter(
    (r) =>
      (teamId && r.team_id === teamId) ||
      (teamName && r.team_name.toLowerCase() === teamName.toLowerCase())
  );
}

export async function reviewTeamJoinRequest(
  requestId: string,
  status: "ACCEPTED" | "REJECTED",
  rejectionReason = "Declined by team leader"
): Promise<JoinRequestItem> {
  const session = getAuthSession();
  if (session?.access) {
    const response = await authFetch(`/api/v1/teams/join-requests/${requestId}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      signal: timeoutSignal(8000),
      body: JSON.stringify(
        status === "REJECTED"
          ? { status, rejection_reason: rejectionReason }
          : { status }
      ),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(extractApiErrorMessage(payload, "Could not update join request."));
    }
    return unwrapEnvelopeData<JoinRequestItem>(payload);
  }

  const all = readLocalList<JoinRequestItem>(LOCAL_JOIN_REQUESTS_KEY);
  const target = all.find((r) => r.id === requestId);
  if (!target) {
    throw new Error("Join request not found.");
  }

  const now = new Date().toISOString();
  const updatedList = all.map((r) => {
    if (r.id === requestId) {
      return {
        ...r,
        status,
        rejection_reason: status === "REJECTED" ? rejectionReason : null,
        accepted_at: status === "ACCEPTED" ? now : null,
      };
    }
    if (status === "ACCEPTED" && r.team_id === target.team_id && r.status === "PENDING") {
      return {
        ...r,
        status: "REJECTED" as const,
        rejection_reason: "Another request was accepted",
      };
    }
    return r;
  });
  writeLocalList(LOCAL_JOIN_REQUESTS_KEY, updatedList);

  if (status === "ACCEPTED") {
    const teams = readLocalList<LocalTeamEntry>(LOCAL_TEAMS_KEY).map((t) =>
      t.id === target.team_id || t.name.toLowerCase() === target.team_name.toLowerCase()
        ? {
            ...t,
            teamSize: 2 as const,
            member2Email: target.requester.email.toLowerCase(),
            member2Name: target.requester.full_name,
            member2Usn: target.requester.usn ?? "",
          }
        : t
    );
    writeLocalList(LOCAL_TEAMS_KEY, teams);

    const leaderSaved = getSavedTeamRegistration(session?.user?.email);
    if (leaderSaved) {
      persistTeamRecord(session?.user?.email, {
        ...leaderSaved,
        teamSize: 2,
        teammateName: target.requester.full_name,
        teammateEmail: target.requester.email,
        teammateUsn: target.requester.usn ?? "",
      });
    }
  }

  return updatedList.find((r) => r.id === requestId) ?? target;
}

export async function submitJoinerPaymentProof(params: {
  userEmail?: string;
  eventId?: string;
  eventTitle?: string;
  teamName: string;
  institution: string;
  leaderName?: string;
  leaderEmail?: string;
  teammateName?: string;
  teammateEmail: string;
  teammateUsn: string;
  paymentReference: string;
  proofFile?: File | null;
  config: PaymentConfigInfo;
}): Promise<TeamPaymentRecord> {
  const session = getAuthSession();
  const normalizedRef = params.paymentReference.trim().toUpperCase();

  if (!session?.access) {
    throw new Error(
      "Your session is not connected to the server. Sign in again before submitting payment proof so the admin panel receives it."
    );
  }

  const proofPreviewUrl = await readOptionalProofPreview(params.proofFile);
  await submitPaymentProofForm(normalizedRef, params.proofFile);

  const record: TeamPaymentRecord = {
    eventId: params.eventId,
    eventTitle: params.eventTitle,
    registrationMode: "join",
    teamName: params.teamName.trim(),
    institution: params.institution.trim(),
    teamSize: 2,
    leaderName: params.leaderName,
    leaderEmail: params.leaderEmail,
    teammateName: params.teammateName,
    teammateEmail: params.teammateEmail.trim().toLowerCase(),
    teammateUsn: params.teammateUsn.trim().toUpperCase(),
    amountLabel: params.config.amountLabel,
    payeeName: params.config.payeeName,
    payeeUpiId: params.config.payeeUpiId,
    paymentReference: normalizedRef,
    proofFileName: params.proofFile?.name,
    proofPreviewUrl,
    paymentStatus: "SUBMITTED",
    registeredAt: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };

  persistTeamRecord(params.userEmail ?? session?.user?.email, record);
  return record;
}
