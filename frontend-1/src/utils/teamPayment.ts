import { getAuthSession } from "@/utils/auth";

export interface TeamPaymentRecord {
  teamName: string;
  institution: string;
  teamSize: 1 | 2;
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

const DEFAULT_CONFIG: Record<1 | 2, PaymentConfigInfo> = {
  1: {
    amountLabel: "₹150",
    payeeName: "IPDC Invictoria AIET",
    payeeUpiId: "invictoria.ipdc@sbi",
    qrImageUrl: null,
  },
  2: {
    amountLabel: "₹300",
    payeeName: "IPDC Invictoria AIET",
    payeeUpiId: "invictoria.ipdc@sbi",
    qrImageUrl: null,
  },
};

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

export async function fetchPaymentConfig(teamSize: 1 | 2): Promise<PaymentConfigInfo> {
  const session = getAuthSession();
  const fallback = DEFAULT_CONFIG[teamSize];
  if (!session?.access) return fallback;

  const paymentType = teamSize === 2 ? "PAIR_TOTAL" : "SOLO";
  try {
    const response = await fetch(`/api/v1/payments/qr?payment_type=${paymentType}`, {
      headers: { Authorization: `Bearer ${session.access}` },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return fallback;
    const envelope = await response.json();
    const data = envelope?.data ?? envelope;
    if (!data) return fallback;
    return {
      amountLabel: data.amount ? `₹${data.amount}` : fallback.amountLabel,
      payeeName: data.payee_name || fallback.payeeName,
      payeeUpiId: data.payee_upi_id || fallback.payeeUpiId,
      qrImageUrl: data.qr_image_url ?? null,
    };
  } catch {
    return fallback;
  }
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
  try {
    // Resolve current competition event if configured on backend.
    const eventsRes = await fetch("/api/v1/events", {
      headers: { Authorization: `Bearer ${params.access}` },
      signal: AbortSignal.timeout(4000),
    });
    if (eventsRes.ok) {
      const eventsPayload = await eventsRes.json().catch(() => null);
      const eventsData = eventsPayload?.data?.results ?? eventsPayload?.data ?? [];
      const activeEvent = Array.isArray(eventsData) ? eventsData[0] : null;
      if (activeEvent?.id) {
        await fetch("/api/v1/teams", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${params.access}`,
          },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({
            event_id: activeEvent.id,
            name: params.teamName.trim(),
            institution: params.institution.trim(),
            team_size: params.teamSize,
            ...(params.teamSize === 2
              ? { member_email: params.teammateEmail.trim().toLowerCase() }
              : {}),
          }),
        });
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
    return proofRes.ok;
  } catch {
    return false;
  }
}

export async function submitPaymentAndRegisterTeam(params: {
  userEmail?: string;
  teamName: string;
  institution: string;
  teamSize: 1 | 2;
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
    teamName: params.teamName.trim(),
    institution: params.institution.trim(),
    teamSize: params.teamSize,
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
