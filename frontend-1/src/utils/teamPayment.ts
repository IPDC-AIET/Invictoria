import { getAuthSession } from "@/utils/auth";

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
  proofFileName: string;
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

const DEFAULT_CONFIG: Record<PaymentConfigType, PaymentConfigInfo> = {
  1: {
    amountLabel: "₹50",
    payeeName: "Pushkar singh Baghel",
    payeeUpiId: "baghelpushkarsingh-1@okaxis",
    qrImageUrl: "/qr-solo.jpg",
  },
  2: {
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

export function getDefaultPaymentConfig(teamSize: PaymentConfigType): PaymentConfigInfo {
  return DEFAULT_CONFIG[teamSize];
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

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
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

export async function fetchPaymentConfig(teamSize: PaymentConfigType): Promise<PaymentConfigInfo> {
  const session = getAuthSession();
  const fallback = DEFAULT_CONFIG[teamSize];
  if (!session?.access) return fallback;

  const paymentType =
    teamSize === "JOINER" ? "JOINER" : teamSize === 2 ? "PAIR_TOTAL" : "SOLO";
  try {
    const response = await fetch(`/api/v1/payments/qr?payment_type=${paymentType}`, {
      headers: { Authorization: `Bearer ${session.access}` },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return fallback;
    const envelope = await response.json();
    const data = envelope?.data ?? envelope;
    if (!data || data.payee_upi_id === "invictoria-demo@upi") return fallback;
    const numericAmount = data.amount !== undefined ? Number(data.amount) : NaN;
    const amountLabel = Number.isFinite(numericAmount)
      ? `₹${Number.isInteger(numericAmount) ? numericAmount : numericAmount.toFixed(2)}`
      : data.amount
        ? `₹${data.amount}`
        : fallback.amountLabel;
    return {
      amountLabel,
      payeeName: data.payee_name || fallback.payeeName,
      payeeUpiId: data.payee_upi_id || fallback.payeeUpiId,
      qrImageUrl: data.qr_image_url || fallback.qrImageUrl,
    };
  } catch {
    return fallback;
  }
}

async function resolveActiveEventId(access: string): Promise<string | null> {
  try {
    const currentRes = await fetch("/api/v1/events/current", {
      headers: { Authorization: `Bearer ${access}` },
      signal: AbortSignal.timeout(4000),
    });
    if (currentRes.ok) {
      const currentPayload = await currentRes.json().catch(() => null);
      const currentData = currentPayload?.data ?? currentPayload;
      if (currentData?.id) return String(currentData.id);
    }
  } catch {
    /* fallback below */
  }

  try {
    const eventsRes = await fetch("/api/v1/events", {
      headers: { Authorization: `Bearer ${access}` },
      signal: AbortSignal.timeout(4000),
    });
    if (eventsRes.ok) {
      const eventsPayload = await eventsRes.json().catch(() => null);
      const eventsData = eventsPayload?.data?.results ?? eventsPayload?.data ?? [];
      const activeEvent = Array.isArray(eventsData) ? eventsData[0] : null;
      if (activeEvent?.id) return String(activeEvent.id);
    }
  } catch {
    /* ignore */
  }

  return null;
}

async function tryBackendTeamAndPayment(params: {
  access: string;
  teamName: string;
  institution: string;
  teamSize: 1 | 2;
  teammateEmail: string;
  paymentReference: string;
  proofFile: File;
}): Promise<boolean> {
  const activeEventId = await resolveActiveEventId(params.access);
  if (activeEventId) {
    const teamRes = await fetch("/api/v1/teams", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.access}`,
      },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        event_id: activeEventId,
        name: params.teamName.trim(),
        institution: params.institution.trim(),
        team_size: params.teamSize,
        ...(params.teamSize === 2
          ? { member_email: params.teammateEmail.trim().toLowerCase() }
          : {}),
      }),
    });
    // 409 means the user's team already exists; submitting the proof below is
    // still valid. Any other failure must be surfaced instead of faked locally.
    if (!teamRes.ok && teamRes.status !== 409) {
      const payload = await teamRes.json().catch(() => null);
      throw new Error(
        extractApiErrorMessage(payload, "Could not register your team. Please try again.")
      );
    }
  }

  const formData = new FormData();
  formData.append("proof_image", params.proofFile);
  formData.append("payment_reference", params.paymentReference);

  const proofRes = await fetch("/api/v1/payments/submit-proof", {
    method: "POST",
    headers: { Authorization: `Bearer ${params.access}` },
    body: formData,
    signal: AbortSignal.timeout(8000),
  });
  if (!proofRes.ok) {
    const payload = await proofRes.json().catch(() => null);
    throw new Error(
      extractApiErrorMessage(
        payload,
        "Could not submit payment proof. Please try again."
      )
    );
  }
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
  proofFile: File;
  config: PaymentConfigInfo;
}): Promise<TeamPaymentRecord> {
  const session = getAuthSession();
  const normalizedRef = params.paymentReference.trim().toUpperCase();

  const proofPreviewUrl = await new Promise<string | undefined>((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(params.proofFile);
  });

  const submittedToApi = session?.access
    ? await tryBackendTeamAndPayment({
      access: session.access,
      teamName: params.teamName,
      institution: params.institution,
      teamSize: params.teamSize,
      teammateEmail: params.teammateEmail,
      paymentReference: normalizedRef,
      proofFile: params.proofFile,
    })
    : false;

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
    proofFileName: params.proofFile.name,
    proofPreviewUrl,
    paymentStatus: submittedToApi ? "SUBMITTED" : "PAID_VERIFIED",
    registeredAt: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };

  persistTeamRecord(params.userEmail ?? session?.user?.email, record);

  if (!submittedToApi && session?.user) {
    const localTeams = readLocalList<LocalTeamEntry>(LOCAL_TEAMS_KEY).filter(
      (t) => t.name.toLowerCase() !== record.teamName.toLowerCase()
    );
    localTeams.push({
      id: `local-team-${Date.now()}`,
      name: record.teamName,
      institution: record.institution,
      teamSize: record.teamSize,
      leaderEmail: session.user.email.toLowerCase(),
      leaderName: session.user.full_name,
      member2Email: record.teamSize === 2 ? record.teammateEmail : undefined,
      member2Name: record.teamSize === 2 ? record.teammateName : undefined,
      member2Usn: record.teamSize === 2 ? record.teammateUsn : undefined,
      eventTitle: record.eventTitle,
    });
    writeLocalList(LOCAL_TEAMS_KEY, localTeams);
  }

  return record;
}

export async function fetchLiveRegistrationState(): Promise<LiveRegistrationState | null> {
  const session = getAuthSession();
  if (!session?.access) {
    const userEmail = session?.user?.email?.toLowerCase();
    if (!userEmail) return null;
    const localTeam = readLocalList<LocalTeamEntry>(LOCAL_TEAMS_KEY).find(
      (t) =>
        t.leaderEmail.toLowerCase() === userEmail ||
        t.member2Email?.toLowerCase() === userEmail
    );
    if (!localTeam) return null;
    const saved = getSavedTeamRegistration(userEmail);
    return {
      team: {
        id: localTeam.id,
        event_id: "local-event",
        name: localTeam.name,
        institution: localTeam.institution,
        team_size: localTeam.teamSize,
        approval_status: "PENDING",
        leader: {
          id: localTeam.leaderEmail,
          email: localTeam.leaderEmail,
          full_name: localTeam.leaderName,
        },
        member_2: localTeam.member2Email
          ? {
              id: localTeam.member2Email,
              email: localTeam.member2Email,
              full_name: localTeam.member2Name || localTeam.member2Email,
              usn: localTeam.member2Usn,
            }
          : null,
      },
      activeStatus: saved
        ? saved.paymentStatus === "PAID_VERIFIED"
          ? "VERIFIED"
          : "SUBMITTED"
        : "NOT_SUBMITTED",
      paymentReference: saved?.paymentReference ?? null,
    };
  }

  try {
    const [teamRes, payRes] = await Promise.all([
      fetch("/api/v1/teams/me", {
        headers: { Authorization: `Bearer ${session.access}` },
        signal: AbortSignal.timeout(4000),
      }),
      fetch("/api/v1/payments/me", {
        headers: { Authorization: `Bearer ${session.access}` },
        signal: AbortSignal.timeout(4000),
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

export async function submitJoinRequestByName(teamName: string): Promise<JoinRequestItem> {
  const session = getAuthSession();
  const normalized = teamName.trim();
  if (!normalized) {
    throw new Error("Please enter your friend's team name.");
  }

  if (session?.access) {
    const activeEventId = await resolveActiveEventId(session.access);
    const response = await fetch("/api/v1/teams/join-requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access}`,
      },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        team_name: normalized,
        ...(activeEventId ? { event_id: activeEventId } : {}),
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
      const response = await fetch("/api/v1/teams/join-requests/mine", {
        headers: { Authorization: `Bearer ${session.access}` },
        signal: AbortSignal.timeout(4000),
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
      const response = await fetch(`/api/v1/teams/${teamId}/join-requests/list`, {
        headers: { Authorization: `Bearer ${session.access}` },
        signal: AbortSignal.timeout(4000),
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
    const response = await fetch(`/api/v1/admin/team-join-requests/${requestId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access}`,
      },
      signal: AbortSignal.timeout(5000),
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
  proofFile: File;
  config: PaymentConfigInfo;
}): Promise<TeamPaymentRecord> {
  const session = getAuthSession();
  const normalizedRef = params.paymentReference.trim().toUpperCase();

  const proofPreviewUrl = await new Promise<string | undefined>((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(params.proofFile);
  });

  let submittedToApi = false;
  if (session?.access) {
    const formData = new FormData();
    formData.append("proof_image", params.proofFile);
    formData.append("payment_reference", normalizedRef);

    const proofRes = await fetch("/api/v1/payments/submit-proof", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access}` },
      body: formData,
      signal: AbortSignal.timeout(8000),
    });
    if (!proofRes.ok) {
      const payload = await proofRes.json().catch(() => null);
      throw new Error(
        extractApiErrorMessage(payload, "Could not submit payment proof. Please try again.")
      );
    }
    submittedToApi = true;
  }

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
    proofFileName: params.proofFile.name,
    proofPreviewUrl,
    paymentStatus: submittedToApi ? "SUBMITTED" : "PAID_VERIFIED",
    registeredAt: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };

  persistTeamRecord(params.userEmail ?? session?.user?.email, record);
  return record;
}
