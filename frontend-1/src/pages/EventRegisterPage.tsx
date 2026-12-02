import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserPlus,
} from "lucide-react";
import { HomeFooter } from "@/components/HomeFooter";
import { HomeNavbar } from "@/components/HomeNavbar";
import { usePageTransition } from "@/components/PageTransitionOverlay";
import {
  authFetch,
  getAuthSession,
  getDashboardPathForRole,
} from "@/utils/auth";
import {
  fetchLiveRegistrationState,
  fetchMyJoinRequests,
  fetchPaymentConfig,
  getFallbackPaymentConfig,
  getPaymentAmountLabel,
  submitJoinerPaymentProof,
  submitJoinRequestByName,
  submitPaymentAndRegisterTeam,
  type JoinRequestItem,
  type LiveRegistrationState,
  type PaymentConfigInfo,
  type TeamPaymentRecord,
} from "@/utils/teamPayment";
import { timeoutSignal } from "@/utils/fetchTimeout";
import { isValidEmail } from "@/utils/validation";
import "./EventRegisterPage.css";

interface EventOption {
  id: string;
  tag: string;
  title: string;
  schedule: string;
  venue: string;
  structure: string;
}

const EVENT_OPTIONS: EventOption[] = [
  {
    id: "ndc-2026",
    tag: "Flagship · Open",
    title: "Invictoria Debate Championship",
    schedule: "Dec 4–5, 2026 · 09:00 AM IST",
    venue: "AIET Main Auditorium, Mijar",
    structure: "4 Competitive Rounds · 3 Stages",
  },
];

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
// Render's free tier can take up to a minute to wake from sleep. Keep
// retrying for longer than one request timeout so a cold start does not leave
// the page stuck on "status unavailable".
const STATUS_CHECK_REQUEST_TIMEOUT_MS = 20000;
const STATUS_CHECK_TOTAL_BUDGET_MS = 90000;
const STATUS_CHECK_RETRY_DELAY_MS = 3000;

export default function EventRegisterPage() {
  const { transitionTo } = usePageTransition();
  const session = getAuthSession();
  const user = session?.user;

  const [selectedEventId, setSelectedEventId] = useState<string>(EVENT_OPTIONS[0].id);
  const [liveEventId, setLiveEventId] = useState<string | null>(null);
  const [liveEventTitle, setLiveEventTitle] = useState<string | null>(null);
  // Registration and payment state is server-authoritative. A stale browser
  // record must never make a team/payment look confirmed after a reload.
  const [registeredTeam, setRegisteredTeam] = useState<TeamPaymentRecord | null>(null);

  const [registrationMode, setRegistrationMode] = useState<"create" | "join">("create");
  const [step, setStep] = useState<1 | 2>(1);
  const [teamSize, setTeamSize] = useState<1 | 2>(2);
  const [teamName, setTeamName] = useState("");
  const [institution, setInstitution] = useState(
    "Alva's Institute of Engineering & Technology"
  );
  const [teammateName, setTeammateName] = useState("");
  const [teammateEmail, setTeammateEmail] = useState("");
  const [teammateUsn, setTeammateUsn] = useState("");

  const [joinTeamName, setJoinTeamName] = useState("");
  const [myJoinRequest, setMyJoinRequest] = useState<JoinRequestItem | null>(null);
  const [acceptedTeamToPay, setAcceptedTeamToPay] = useState<
    LiveRegistrationState["team"] | null
  >(null);
  const [isSendingRequest, setIsSendingRequest] = useState(false);
  const [isRefreshingJoinState, setIsRefreshingJoinState] = useState(false);

  const [paymentReference, setPaymentReference] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigInfo | null>(() =>
    getFallbackPaymentConfig(teamSize)
  );
  const [joinerPaymentConfig, setJoinerPaymentConfig] =
    useState<PaymentConfigInfo | null>(() => getFallbackPaymentConfig("JOINER"));
  const [registrationOpen, setRegistrationOpen] = useState<boolean | null>(null);
  const [isCheckingRegistration, setIsCheckingRegistration] = useState(true);
  const [statusCheckNonce, setStatusCheckNonce] = useState(0);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [failedQrUrl, setFailedQrUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchPaymentConfig(teamSize).then((cfg) => {
      if (active) setPaymentConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, [teamSize]);

  useEffect(() => {
    let active = true;
    fetchPaymentConfig("JOINER").then((cfg) => {
      if (active) setJoinerPaymentConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  const syncLiveJoinAndTeamState = useCallback(async () => {
    if (!user?.email) return;
    const [liveState, requests] = await Promise.all([
      fetchLiveRegistrationState(),
      fetchMyJoinRequests(),
    ]);

    const latestRequest = requests[0] ?? null;
    setMyJoinRequest(latestRequest);

    if (liveState?.team) {
      const team = liveState.team;
      const isJoiner =
        team.member_2?.email?.toLowerCase() === user.email.toLowerCase();

      if (
        liveState.activeStatus === "SUBMITTED" ||
        liveState.activeStatus === "VERIFIED"
      ) {
        setAcceptedTeamToPay(null);
        setRegisteredTeam((prev) => {
          if (prev) return prev;
          return {
            eventTitle: liveEventTitle ?? EVENT_OPTIONS[0].title,
            registrationMode: isJoiner ? "join" : "create",
            teamName: team.name,
            institution: team.institution,
            teamSize: team.team_size,
            leaderName: team.leader?.full_name,
            leaderEmail: team.leader?.email,
            teammateName: team.member_2?.full_name,
            teammateEmail: team.member_2?.email ?? "",
            teammateUsn: team.member_2?.usn ?? "",
            amountLabel: liveState.amountPaise
              ? `₹${Math.round(liveState.amountPaise / 100)}`
              : getPaymentAmountLabel(isJoiner ? "JOINER" : teamSize),
            payeeName: isJoiner
              ? joinerPaymentConfig?.payeeName ?? ""
              : paymentConfig?.payeeName ?? "",
            payeeUpiId: isJoiner
              ? joinerPaymentConfig?.payeeUpiId ?? ""
              : paymentConfig?.payeeUpiId ?? "",
            paymentReference: liveState.paymentReference ?? "SUBMITTED",
            proofFileName: "Submitted on server",
            paymentStatus:
              liveState.activeStatus === "VERIFIED"
                ? "PAID_VERIFIED"
                : "SUBMITTED",
            registeredAt: new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
          };
        });
        return;
      }

      // Leader accepted the join request and the joiner still needs to pay.
      setAcceptedTeamToPay(team);
      setRegistrationMode("join");
      setStep(2);
      return;
    }

    setAcceptedTeamToPay(null);
    if (latestRequest && latestRequest.status === "PENDING") {
      setRegistrationMode("join");
    }
  }, [
    joinerPaymentConfig?.payeeName,
    joinerPaymentConfig?.payeeUpiId,
    liveEventTitle,
    paymentConfig?.payeeName,
    paymentConfig?.payeeUpiId,
    teamSize,
    user?.email,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void syncLiveJoinAndTeamState();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [syncLiveJoinAndTeamState]);

  useEffect(() => {
    if (
      registrationMode !== "join" ||
      myJoinRequest?.status !== "PENDING" ||
      acceptedTeamToPay ||
      registeredTeam
    ) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      void syncLiveJoinAndTeamState();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [
    acceptedTeamToPay,
    myJoinRequest?.status,
    registeredTeam,
    registrationMode,
    syncLiveJoinAndTeamState,
  ]);

  useEffect(() => {
    let active = true;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    // Use the authenticated event catalog here. `/events/current` is gated to
    // users who already belong to an approved, payment-verified team, so it
    // returns 403 for anyone still registering and would leave the
    // "registration open" state unknown.
    //
    // authFetch refreshes an expired access token and retries once. We also
    // retry the request itself: a free-tier backend can cold-start in longer
    // than the previous 8s timeout, which used to strand the page on
    // "status could not be confirmed" until the participant reloaded.
    const fetchEvents = async (): Promise<unknown> => {
      const deadline = Date.now() + STATUS_CHECK_TOTAL_BUDGET_MS;
      while (active && Date.now() < deadline) {
        try {
          const res = await authFetch("/api/v1/events", {
            signal: timeoutSignal(STATUS_CHECK_REQUEST_TIMEOUT_MS),
            cache: "no-store",
          });
          if (res.status === 401) {
            // authFetch already tried to refresh once. If the session is still
            // present, the refresh failed for a transient reason (for example
            // the backend was cold-starting), so keep retrying instead of
            // falsely telling the participant their session expired. A
            // genuinely rejected refresh token clears the session above.
            if (getAuthSession()) {
              throw new Error("Transient authentication failure; retrying.");
            }
            if (active) setSessionExpired(true);
            return null;
          }
          if (!res.ok) {
            throw new Error(`Event status request failed (${res.status}).`);
          }
          if (active) setSessionExpired(false);
          return await res.json().catch(() => null);
        } catch {
          if (!active) return null;
          const remaining = deadline - Date.now();
          if (remaining <= STATUS_CHECK_RETRY_DELAY_MS) return null;
          await sleep(Math.min(STATUS_CHECK_RETRY_DELAY_MS, remaining));
        }
      }
      return null;
    };

    void (async () => {
      const payload = await fetchEvents();
      if (!active) return;

      if (!payload) {
        setRegistrationOpen(null);
        setIsCheckingRegistration(false);
        return;
      }

      const data = (payload as { data?: unknown } | null)?.data ?? payload;
      const results = (data as { results?: unknown } | null)?.results;
      const events: Array<Record<string, unknown>> = Array.isArray(results)
        ? (results as Array<Record<string, unknown>>)
        : Array.isArray(data)
          ? (data as Array<Record<string, unknown>>)
          : [];
      const event =
        events.find((item) => item?.is_completed !== true) ?? events[0];
      if (!event) {
        setRegistrationOpen(null);
        setIsCheckingRegistration(false);
        return;
      }

      // Remember the server event id so submission can reuse it instead of
      // resolving the active event again (a second cold-start lookup used to
      // fail after the participant had already filled in the form).
      if (typeof event.id === "string" && event.id.trim()) {
        setLiveEventId(event.id.trim());
      }
      const title =
        typeof event.title === "string"
          ? event.title
          : typeof event.name === "string"
            ? event.name
            : "";
      if (title.trim()) setLiveEventTitle(title.trim());
      if (typeof event.registration_is_open === "boolean") {
        setRegistrationOpen(
          event.registration_is_open && event.is_completed !== true
        );
      } else {
        setRegistrationOpen(null);
      }
      setIsCheckingRegistration(false);
    })();

    return () => {
      active = false;
    };
  }, [session?.access, statusCheckNonce]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!user) {
    return (
      <Navigate
        to="/signin"
        state={{ from: "/event-register" }}
        replace
      />
    );
  }

  const selectedEvent =
    EVENT_OPTIONS.find((item) => item.id === selectedEventId) ?? EVENT_OPTIONS[0];
  const resolvedEventTitle =
    selectedEvent.id === EVENT_OPTIONS[0].id && liveEventTitle
      ? liveEventTitle
      : selectedEvent.title;
  const dashboardPath = getDashboardPathForRole(user.role);

  const activePaymentConfig =
    registrationMode === "join" || acceptedTeamToPay
      ? joinerPaymentConfig
      : paymentConfig;
  const activeAmountLabel =
    activePaymentConfig?.amountLabel ??
    getPaymentAmountLabel(
      registrationMode === "join" || acceptedTeamToPay ? "JOINER" : teamSize
    );
  // Payee QR images shipped with the app: ₹50 solo/joiner and ₹100 duo.
  // They mirror the server payee (Pushkar singh Baghel · …@okaxis). The
  // server-provided QR stays as a fallback if a local file cannot be loaded.
  const isSoloPayment =
    registrationMode === "join" || acceptedTeamToPay !== null || teamSize === 1;
  const localQrImage = isSoloPayment ? "/qr-solo.jpg" : "/qr-team.jpg";
  const qrImageSrc =
    [localQrImage, activePaymentConfig?.qrImageUrl ?? null]
      .filter((src): src is string => Boolean(src))
      .find((src) => src !== failedQrUrl) ?? null;
  // `null` means the status check could not be completed. Treat that as
  // "unknown", not "closed": the participant can keep filling the form and the
  // backend still enforces the registration window on submit. Only a definite
  // closed/expired result blocks the UI.
  const registrationBlockedMessage = sessionExpired
    ? "Your sign-in session has expired. Sign in again, then return to this page to continue registration."
    : registrationOpen === false
      ? "Registration is currently closed for this event. Payments cannot be submitted until an admin reopens registration."
      : "";
  const paymentConfigBlockedMessage = activePaymentConfig
    ? ""
    : "Official UPI payment details are not configured on the server. Ask an admin to set the active payment configuration before paying.";

  const handleCopyUpi = async () => {
    if (!activePaymentConfig?.payeeUpiId) {
      setFormError(paymentConfigBlockedMessage);
      return;
    }
    try {
      await navigator.clipboard.writeText(activePaymentConfig.payeeUpiId);
      setCopiedUpi(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleJoinRequestSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sessionExpired || registrationOpen === false) {
      setFormError(registrationBlockedMessage);
      return;
    }
    const cleaned = joinTeamName.trim();
    if (!cleaned) {
      setFormError("Please enter your friend's team name.");
      return;
    }

    setIsSendingRequest(true);
    setFormError("");
    try {
      const created = await submitJoinRequestByName(
        cleaned,
        liveEventId ?? undefined
      );
      setMyJoinRequest(created);
      setJoinTeamName("");
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not send join request. Please check the team name."
      );
    } finally {
      setIsSendingRequest(false);
    }
  };

  const handleRefreshJoinStatus = async () => {
    setIsRefreshingJoinState(true);
    setFormError("");
    try {
      await syncLiveJoinAndTeamState();
    } finally {
      setIsRefreshingJoinState(false);
    }
  };

  const handleRetryRegistrationStatus = () => {
    setSessionExpired(false);
    setRegistrationOpen(null);
    setIsCheckingRegistration(true);
    setStatusCheckNonce((nonce) => nonce + 1);
  };

  const handleProofChange = (file: File | null) => {
    setFormError("");
    if (!file) {
      setProofFile(null);
      setProofPreview(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setFormError("Please upload a valid image file (PNG, JPG, WEBP).");
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setFormError("Screenshot size must be under 5 MB.");
      return;
    }
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setProofPreview(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const handleStepOneSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sessionExpired || registrationOpen === false) {
      setFormError(registrationBlockedMessage);
      return;
    }
    if (!teamName.trim()) {
      setFormError("Please enter a team name.");
      return;
    }
    if (!institution.trim()) {
      setFormError("Please enter your institution name.");
      return;
    }
    if (teamSize === 2) {
      if (!isValidEmail(teammateEmail)) {
        setFormError("Please enter a valid teammate email (e.g. partner@gmail.com).");
        return;
      }
      if (teammateEmail.trim().toLowerCase() === user.email.toLowerCase()) {
        setFormError("Teammate email must be different from your leader email.");
        return;
      }
      if (!teammateUsn.trim()) {
        setFormError("Please enter your teammate's USN.");
        return;
      }
    }

    setFormError("");
    setStep(2);
  };

  const handleFinalSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedRef = paymentReference.trim();
    if (cleanedRef.length < 6 || !/^[A-Za-z0-9-]+$/.test(cleanedRef)) {
      setFormError(
        "Enter a valid UPI / transaction reference (at least 6 letters or digits)."
      );
      return;
    }
    if (!proofFile) {
      setFormError("Please upload your payment proof screenshot to register.");
      return;
    }
    if (sessionExpired || registrationOpen === false) {
      setFormError(registrationBlockedMessage);
      return;
    }
    if (!activePaymentConfig) {
      setFormError(paymentConfigBlockedMessage);
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      if (acceptedTeamToPay) {
        const saved = await submitJoinerPaymentProof({
          userEmail: user.email,
          eventId: liveEventId ?? undefined,
          eventTitle: resolvedEventTitle,
          teamName: acceptedTeamToPay.name,
          institution: acceptedTeamToPay.institution,
          leaderName: acceptedTeamToPay.leader?.full_name,
          leaderEmail: acceptedTeamToPay.leader?.email,
          teammateName: user.full_name,
          teammateEmail: user.email,
          teammateUsn: user.usn ?? "",
          paymentReference: cleanedRef,
          proofFile,
          config: activePaymentConfig,
        });
        setAcceptedTeamToPay(null);
        setRegisteredTeam(saved);
      } else {
        const saved = await submitPaymentAndRegisterTeam({
          userEmail: user.email,
          eventId: liveEventId ?? undefined,
          eventTitle: resolvedEventTitle,
          teamName,
          institution,
          teamSize,
          teammateName,
          teammateEmail,
          teammateUsn,
          paymentReference: cleanedRef,
          proofFile,
          config: activePaymentConfig,
        });
        setRegisteredTeam(saved);
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Team registration failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="static-page-root">
      <div className="er-page page_wrap" data-barba="container" data-barba-namespace="event-register">
        <HomeNavbar />

        {/* Main Content */}
        <main className="er-main">
        {/* Editorial Hero */}
        <section className="er-hero">
          <span className="er-eyebrow-pill">
            <span className="er-dot" aria-hidden="true" />
            Event &amp; Team Registration · Dec 4–5, 2026
          </span>

          <h1 className="er-headline">
            Register your team<span className="er-headline__accent">.</span>
          </h1>

          <p className="er-lead">
            Lock your squad slot for Invictoria.{" "}
            <span className="er-lead__muted">
              Select your competition track, enter your 1–2 member roster, scan the
              official UPI QR, and upload payment proof for admin verification.
            </span>
          </p>
        </section>

        {/* Event Selector */}
        {!registeredTeam ? (
          <section aria-label="Select competition event">
            <div className="er-section-label">
              <span className="er-mono-label">01 · Select Competition Event</span>
              <span className="er-mono-label">1–2 Members Per Team</span>
            </div>

            <div className="er-events-grid">
              {EVENT_OPTIONS.map((ev) => {
                const isSelected = ev.id === selectedEvent.id;
                const displayTitle =
                  ev.id === EVENT_OPTIONS[0].id && liveEventTitle
                    ? liveEventTitle
                    : ev.title;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEventId(ev.id)}
                    aria-pressed={isSelected}
                    className={`er-event-tile ${isSelected ? "is-selected" : ""}`}
                  >
                    <div className="er-event-tile__top">
                      <span
                        className={`er-tag-pill ${
                          isSelected ? "er-tag-pill--live" : ""
                        }`}
                      >
                        {ev.tag}
                      </span>
                      {isSelected ? (
                        <span className="er-tag-pill er-tag-pill--dark">
                          Selected
                        </span>
                      ) : null}
                    </div>

                    <h2 className="er-event-tile__title">{displayTitle}</h2>

                    <p className="er-event-tile__meta">
                      {ev.schedule}
                      <br />
                      {ev.venue} · {ev.structure}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Two-Column Registration Workspace */}
        <section className="er-workspace">
          {/* Left Column: Form or Confirmed Ticket */}
          <div className="er-card">
            {registeredTeam ? (
              <div>
                <div className="er-card__header">
                  <div>
                    <span className="er-mono-label" style={{ color: "#ff4500" }}>
                      Registration Recorded · {registeredTeam.paymentStatus}
                    </span>
                    <h2 className="er-card__title">
                      Team Confirmed: {registeredTeam.teamName}
                    </h2>
                  </div>
                  <span className="er-tag-pill er-tag-pill--live">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Registered
                  </span>
                </div>

                <dl className="er-summary-list">
                  <div className="er-summary-row">
                    <dt>Event</dt>
                    <dd>{registeredTeam.eventTitle ?? resolvedEventTitle}</dd>
                  </div>
                  <div className="er-summary-row">
                    <dt>Team Format</dt>
                    <dd>
                      {registeredTeam.teamSize === 2
                        ? "2-Member Duo"
                        : "1-Member Solo"}
                    </dd>
                  </div>
                  <div className="er-summary-row">
                    <dt>Team Leader</dt>
                    <dd>
                      {registeredTeam.leaderName
                        ? `${registeredTeam.leaderName}${
                            registeredTeam.leaderEmail
                              ? ` (${registeredTeam.leaderEmail})`
                              : ""
                          }`
                        : `${user.full_name} (${user.email})`}
                    </dd>
                  </div>
                  {registeredTeam.teamSize === 2 ? (
                    <div className="er-summary-row">
                      <dt>Teammate</dt>
                      <dd>
                        {registeredTeam.teammateName
                          ? `${registeredTeam.teammateName} · `
                          : ""}
                        {registeredTeam.teammateEmail}
                        {registeredTeam.teammateUsn
                          ? ` (${registeredTeam.teammateUsn})`
                          : ""}
                      </dd>
                    </div>
                  ) : null}
                  <div className="er-summary-row">
                    <dt>Institution</dt>
                    <dd>{registeredTeam.institution}</dd>
                  </div>
                  <div className="er-summary-row">
                    <dt>Payment Ref</dt>
                    <dd>
                      {registeredTeam.amountLabel} · {registeredTeam.paymentReference}
                    </dd>
                  </div>
                </dl>

                {registeredTeam.proofPreviewUrl ? (
                  <div
                    className="er-card er-card--low"
                    style={{ marginTop: 16, padding: 14 }}
                  >
                    <span className="er-mono-label">
                      Uploaded Proof · {registeredTeam.proofFileName}
                    </span>
                    <img
                      src={registeredTeam.proofPreviewUrl}
                      alt="Submitted payment proof"
                      style={{
                        marginTop: 10,
                        maxHeight: 220,
                        width: "100%",
                        objectFit: "contain",
                        borderRadius: 4,
                        backgroundColor: "#fefcf6",
                        border: "1px solid #cccccc",
                      }}
                    />
                  </div>
                ) : null}

                <div
                  style={{
                    marginTop: 20,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => transitionTo(dashboardPath)}
                    className="er-btn-primary"
                  >
                    <span>Open Participant Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link to="/timeline" className="er-btn-secondary">
                    View Round Schedule
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div className="er-card__header">
                  <div>
                    <span className="er-mono-label">
                      02 · Squad &amp; Payment Submission
                    </span>
                    <h2 className="er-card__title">{resolvedEventTitle}</h2>
                  </div>
                  <span className="er-tag-pill er-tag-pill--dark">
                    Fee: {activeAmountLabel}
                  </span>
                </div>

                {registrationBlockedMessage ? (
                  <p role="alert" className="er-error">
                    {registrationBlockedMessage}
                  </p>
                ) : registrationOpen === null ? (
                  <div
                    role="status"
                    className="er-card er-card--low"
                    style={{
                      marginBottom: 16,
                      padding: 14,
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                    }}
                  >
                    <AlertCircle className="h-5 w-5 shrink-0 text-[#8a5a00]" />
                    <div>
                      <span
                        className="er-mono-label"
                        style={{ color: "#8a5a00" }}
                      >
                        {isCheckingRegistration
                          ? "Checking registration status"
                          : "Status check unavailable"}
                      </span>
                      <p style={{ margin: "6px 0 0", fontSize: 14 }}>
                        {isCheckingRegistration
                          ? "Waking the server and confirming that registration is open. This can take up to a minute on the free tier — you can keep filling the form while we check."
                          : "We could not confirm the registration window with the server. You can keep filling the form — the server verifies your slot when you submit."}
                      </p>
                      {!isCheckingRegistration ? (
                        <button
                          type="button"
                          onClick={handleRetryRegistrationStatus}
                          className="er-btn-secondary"
                          style={{ marginTop: 10 }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Retry status check</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {/* Registration Mode Selector: Create New Team vs Join Friend's Team */}
                {!acceptedTeamToPay && step === 1 ? (
                  <div className="er-field" style={{ marginBottom: 18 }}>
                    <span className="er-label">Registration Option</span>
                    <div className="er-format-grid">
                      <button
                        type="button"
                        onClick={() => {
                          setRegistrationMode("create");
                          setFormError("");
                        }}
                        className={`er-format-btn ${
                          registrationMode === "create" ? "is-active" : ""
                        }`}
                      >
                        <span className="er-format-btn__title">
                          Create New Team
                        </span>
                        <span className="er-format-btn__fee">
                          Start a solo or duo squad
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRegistrationMode("join");
                          setFormError("");
                        }}
                        className={`er-format-btn ${
                          registrationMode === "join" ? "is-active" : ""
                        }`}
                      >
                        <span className="er-format-btn__title">
                          Join Friend&apos;s Team
                        </span>
                        <span className="er-format-btn__fee">
                          Send request by team name · {getPaymentAmountLabel("JOINER")}
                        </span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Step Gate Indicator */}
                <div className="er-steps" aria-label="Registration steps">
                  <span
                    className={`er-step-pill ${
                      acceptedTeamToPay || (registrationMode === "create" && step === 2)
                        ? "is-done"
                        : "is-active"
                    }`}
                  >
                    {acceptedTeamToPay || (registrationMode === "create" && step === 2) ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : null}
                    <span>
                      {registrationMode === "join"
                        ? "1. Join Request & Approval"
                        : "1. Team Details"}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#817f79]" />
                  <span
                    className={`er-step-pill ${
                      acceptedTeamToPay || (registrationMode === "create" && step === 2)
                        ? "is-accent"
                        : ""
                    }`}
                  >
                    {!(acceptedTeamToPay || (registrationMode === "create" && step === 2)) ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : null}
                    <span>2. QR Payment &amp; Proof</span>
                  </span>
                </div>

                {/* Signed-in Participant Identity */}
                <div className="er-leader-box">
                  <div>
                    <div className="er-mono-label">
                      {registrationMode === "join"
                        ? "Joining As (Signed In)"
                        : "Team Leader (Signed In)"}
                    </div>
                    <div className="er-leader-box__name">{user.full_name}</div>
                  </div>
                  <div className="er-leader-box__meta">
                    {user.email}
                    {user.usn ? ` · ${user.usn}` : ""}
                  </div>
                </div>

                {registrationMode === "join" && !acceptedTeamToPay ? (
                  <div className="er-form">
                    {myJoinRequest && myJoinRequest.status === "PENDING" ? (
                      <div
                        className="er-card er-card--low"
                        style={{ padding: 18 }}
                      >
                        <div className="er-card__header" style={{ marginBottom: 12 }}>
                          <div>
                            <span
                              className="er-mono-label"
                              style={{ color: "#ff4500" }}
                            >
                              Request Pending · Waiting for Leader
                            </span>
                            <h3
                              className="er-card__title"
                              style={{ fontSize: 20, marginTop: 4 }}
                            >
                              {myJoinRequest.team_name}
                            </h3>
                          </div>
                          <span className="er-tag-pill er-tag-pill--live">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Pending Approval</span>
                          </span>
                        </div>

                        <p
                          style={{
                            margin: "0 0 14px",
                            fontSize: 14.5,
                            fontWeight: 500,
                            lineHeight: "20px",
                            color: "#161716",
                          }}
                        >
                          Your request to join{" "}
                          <strong>{myJoinRequest.team_name}</strong>
                          {myJoinRequest.leader_name
                            ? ` (led by ${myJoinRequest.leader_name})`
                            : ""}{" "}
                          has been sent. Ask your friend to open their{" "}
                          <strong>Dashboard → My Team &amp; Pass</strong> and
                          accept your request. Once accepted, you can pay{" "}
                          <strong>{getPaymentAmountLabel("JOINER")}</strong> right
                          here to complete your registration.
                        </p>

                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <button
                            type="button"
                            onClick={handleRefreshJoinStatus}
                            disabled={isRefreshingJoinState}
                            className="er-btn-primary"
                          >
                            <RefreshCw
                              className={`h-4 w-4 ${
                                isRefreshingJoinState ? "animate-spin" : ""
                              }`}
                            />
                            <span>
                              {isRefreshingJoinState
                                ? "Checking Approval..."
                                : "Check Approval Status"}
                            </span>
                          </button>
                          <span className="er-mono-label">
                            Auto-checks every 8s
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        {myJoinRequest && myJoinRequest.status === "REJECTED" ? (
                          <div
                            role="alert"
                            className="er-error"
                            style={{ marginBottom: 4 }}
                          >
                            Your request to join{" "}
                            <strong>{myJoinRequest.team_name}</strong> was
                            declined
                            {myJoinRequest.rejection_reason
                              ? `: ${myJoinRequest.rejection_reason}`
                              : "."}{" "}
                            You can send a request to another team below.
                          </div>
                        ) : null}

                        <form onSubmit={handleJoinRequestSubmit} className="er-form">
                          <div className="er-field">
                            <label htmlFor="er-join-team-name" className="er-label">
                              Friend&apos;s Team Name
                            </label>
                            <input
                              id="er-join-team-name"
                              type="text"
                              required
                              maxLength={150}
                              placeholder="Enter exact team name (e.g. Logic Warriors)"
                              value={joinTeamName}
                              onChange={(e) => {
                                setJoinTeamName(e.target.value);
                                setFormError("");
                              }}
                              className="er-input"
                            />
                          </div>

                          {formError ? (
                            <p role="alert" className="er-error">
                              {formError}
                            </p>
                          ) : null}

                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              gap: 12,
                              paddingTop: 4,
                            }}
                          >
                            <button
                              type="submit"
                              disabled={
                                isSendingRequest ||
                                sessionExpired ||
                                registrationOpen === false
                              }
                              className="er-btn-primary"
                            >
                              <UserPlus className="h-4 w-4" />
                              <span>
                                {isSendingRequest
                                  ? "Sending Request..."
                                  : "Send Join Request"}
                              </span>
                            </button>
                            <span className="er-mono-label">
                              Pay {getPaymentAmountLabel("JOINER")} after friend accepts
                            </span>
                          </div>
                        </form>
                      </>
                    )}
                  </div>
                ) : registrationMode === "create" && step === 1 && !acceptedTeamToPay ? (
                  <form onSubmit={handleStepOneSubmit} className="er-form">
                    <div className="er-field">
                      <span className="er-label">Team Format</span>
                      <div className="er-format-grid">
                        <button
                          type="button"
                          onClick={() => {
                            setTeamSize(2);
                            setPaymentConfig(getFallbackPaymentConfig(2));
                            setFormError("");
                          }}
                          className={`er-format-btn ${
                            teamSize === 2 ? "is-active" : ""
                          }`}
                        >
                          <span className="er-format-btn__title">
                            2 Members (Duo)
                          </span>
                          <span className="er-format-btn__fee">
                            Entry Fee · ₹100
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTeamSize(1);
                            setPaymentConfig(getFallbackPaymentConfig(1));
                            setFormError("");
                          }}
                          className={`er-format-btn ${
                            teamSize === 1 ? "is-active" : ""
                          }`}
                        >
                          <span className="er-format-btn__title">
                            1 Member (Solo)
                          </span>
                          <span className="er-format-btn__fee">
                            Entry Fee · ₹50
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="er-row-2">
                      <div className="er-field">
                        <label htmlFor="er-team-name" className="er-label">
                          Team Name
                        </label>
                        <input
                          id="er-team-name"
                          type="text"
                          required
                          maxLength={150}
                          placeholder="e.g. Logic Warriors"
                          value={teamName}
                          onChange={(e) => {
                            setTeamName(e.target.value);
                            setFormError("");
                          }}
                          className="er-input"
                        />
                      </div>

                      <div className="er-field">
                        <label htmlFor="er-institution" className="er-label">
                          Institution / College
                        </label>
                        <input
                          id="er-institution"
                          type="text"
                          required
                          maxLength={200}
                          placeholder="Your College Name"
                          value={institution}
                          onChange={(e) => {
                            setInstitution(e.target.value);
                            setFormError("");
                          }}
                          className="er-input"
                        />
                      </div>
                    </div>

                    {teamSize === 2 ? (
                      <>
                        <div className="er-field">
                          <label htmlFor="er-teammate-name" className="er-label">
                            Teammate Full Name (Optional)
                          </label>
                          <input
                            id="er-teammate-name"
                            type="text"
                            placeholder="Partner full name"
                            value={teammateName}
                            onChange={(e) => {
                              setTeammateName(e.target.value);
                              setFormError("");
                            }}
                            className="er-input"
                          />
                        </div>

                        <div className="er-row-2">
                          <div className="er-field">
                            <label
                              htmlFor="er-teammate-email"
                              className="er-label"
                            >
                              Teammate Registered Email
                            </label>
                            <input
                              id="er-teammate-email"
                              type="email"
                              required
                              placeholder="partner@gmail.com"
                              value={teammateEmail}
                              onChange={(e) => {
                                setTeammateEmail(e.target.value);
                                setFormError("");
                              }}
                              className="er-input"
                            />
                          </div>

                          <div className="er-field">
                            <label htmlFor="er-teammate-usn" className="er-label">
                              Teammate USN
                            </label>
                            <input
                              id="er-teammate-usn"
                              type="text"
                              required
                              placeholder="4AL25CS131"
                              value={teammateUsn}
                              onChange={(e) => {
                                setTeammateUsn(e.target.value.toUpperCase());
                                setFormError("");
                              }}
                              className="er-input"
                            />
                          </div>
                        </div>
                      </>
                    ) : null}

                    {formError ? (
                      <p role="alert" className="er-error">
                        {formError}
                      </p>
                    ) : null}

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 12,
                        paddingTop: 4,
                      }}
                    >
                      <button
                        type="submit"
                        disabled={sessionExpired || registrationOpen === false}
                        className="er-btn-primary"
                      >
                        <span>
                          Continue to Payment ({getPaymentAmountLabel(teamSize)})
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <span className="er-mono-label">
                        Slot locks after proof upload
                      </span>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleFinalSubmit} className="er-payment-grid">
                    {registrationBlockedMessage || paymentConfigBlockedMessage ? (
                      <div
                        role="alert"
                        className="er-card er-card--low"
                        style={{
                          gridColumn: "1 / -1",
                          padding: 14,
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 10,
                        }}
                      >
                        <AlertCircle className="h-5 w-5 shrink-0 text-[#ba1a1a]" />
                        <div>
                          <span className="er-mono-label" style={{ color: "#ba1a1a" }}>
                            Payment unavailable
                          </span>
                          {registrationBlockedMessage ? (
                            <p style={{ margin: "6px 0 0", fontSize: 14 }}>
                              {registrationBlockedMessage}
                            </p>
                          ) : null}
                          {paymentConfigBlockedMessage ? (
                            <p style={{ margin: "6px 0 0", fontSize: 14 }}>
                              {paymentConfigBlockedMessage}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {acceptedTeamToPay ? (
                      <div
                        className="er-card er-card--low"
                        style={{
                          gridColumn: "1 / -1",
                          padding: 14,
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <div>
                          <span
                            className="er-mono-label"
                            style={{ color: "#ff4500" }}
                          >
                            Join Request Accepted · Final Step
                          </span>
                          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>
                            {acceptedTeamToPay.name}
                            {acceptedTeamToPay.leader?.full_name
                              ? ` · Leader: ${acceptedTeamToPay.leader.full_name}`
                              : ""}
                          </div>
                        </div>
                        <span className="er-tag-pill er-tag-pill--live">
                          Pay {activeAmountLabel} to confirm
                        </span>
                      </div>
                    ) : null}

                    {/* Left: Official UPI QR Card */}
                    <div className="er-qr-box">
                      <span className="er-tag-pill er-tag-pill--live">
                        Scan &amp; Pay {activeAmountLabel}
                      </span>

                      <div className="er-qr-frame">
                        {qrImageSrc ? (
                          <img
                            src={qrImageSrc}
                            alt={`UPI payment QR for ${activeAmountLabel}`}
                            className="h-full w-full object-contain"
                            onError={() => setFailedQrUrl(qrImageSrc)}
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-[#161716]">
                            <QrCode className="h-28 w-28 stroke-[1.5]" />
                            <span className="er-mono-label">
                              {activePaymentConfig
                                ? `UPI · ${activeAmountLabel}`
                                : "Payment details unavailable"}
                            </span>
                          </div>
                        )}
                      </div>

                      <div style={{ fontSize: 14, fontWeight: 600 }}>
                        {activePaymentConfig?.payeeName ?? "Payee not configured"}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <span className="er-mono-label" style={{ color: "#161716" }}>
                          {activePaymentConfig?.payeeUpiId ?? "—"}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          disabled={!activePaymentConfig?.payeeUpiId}
                          className="er-btn-secondary"
                          style={{ height: 28, padding: "0 10px", fontSize: 12 }}
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Right: UTR Reference + Screenshot Upload */}
                    <div className="er-form">
                      <div className="er-field">
                        <label htmlFor="er-utr-ref" className="er-label">
                          UPI / Transaction Reference (UTR)
                        </label>
                        <input
                          id="er-utr-ref"
                          type="text"
                          required
                          placeholder="e.g. 432198765432"
                          value={paymentReference}
                          onChange={(e) => {
                            setPaymentReference(e.target.value.toUpperCase());
                            setFormError("");
                          }}
                          className="er-input"
                        />
                      </div>

                      <div className="er-field">
                        <span className="er-label">Payment Proof Screenshot</span>
                        <label className="er-upload-zone">
                          <span className="flex items-center gap-2 truncate text-sm font-semibold">
                            <Upload className="h-4 w-4 shrink-0 text-[#ff4500]" />
                            <span className="truncate">
                              {proofFile
                                ? proofFile.name
                                : "Upload PNG, JPG or WEBP (max 5 MB)"}
                            </span>
                          </span>
                          <span className="er-tag-pill">Browse</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleProofChange(e.target.files?.[0] ?? null)
                            }
                            className="hidden"
                          />
                        </label>

                        {proofPreview ? (
                          <img
                            src={proofPreview}
                            alt="Selected payment proof preview"
                            style={{
                              marginTop: 8,
                              maxHeight: 150,
                              width: "100%",
                              objectFit: "contain",
                              borderRadius: 4,
                              backgroundColor: "#fefcf6",
                              border: "1px solid #cccccc",
                            }}
                          />
                        ) : null}
                      </div>

                      {formError ? (
                        <p role="alert" className="er-error">
                          {formError}
                        </p>
                      ) : null}

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 10,
                          paddingTop: 4,
                        }}
                      >
                        {!acceptedTeamToPay ? (
                          <button
                            type="button"
                            onClick={() => {
                              setStep(1);
                              setFormError("");
                            }}
                            className="er-btn-secondary"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            <span>Edit Team</span>
                          </button>
                        ) : null}

                        <button
                          type="submit"
                          disabled={
                            isSubmitting ||
                            sessionExpired ||
                            registrationOpen === false ||
                            !activePaymentConfig
                          }
                          className="er-btn-primary"
                        >
                          <span>
                            {isSubmitting
                              ? "Submitting Registration..."
                              : "Complete Team Registration"}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Right Rail: Live Team Dossier & Rules */}
          <aside className="er-card er-card--low">
            <div className="er-card__header">
              <div>
                <span className="er-mono-label">Live Team Brief</span>
                <h2 className="er-card__title">Registration Summary</h2>
              </div>
              <ShieldCheck className="h-5 w-5 text-[#ff4500]" />
            </div>

            <dl className="er-summary-list">
              <div className="er-summary-row">
                <dt>Event</dt>
                <dd>{registeredTeam?.eventTitle ?? resolvedEventTitle}</dd>
              </div>
              <div className="er-summary-row">
                <dt>Team</dt>
                <dd>
                  {registeredTeam?.teamName ||
                    acceptedTeamToPay?.name ||
                    (registrationMode === "join"
                      ? myJoinRequest?.team_name || joinTeamName.trim()
                      : teamName.trim()) ||
                    "Untitled Squad"}
                </dd>
              </div>
              <div className="er-summary-row">
                <dt>Format</dt>
                <dd>
                  {registeredTeam
                    ? registeredTeam.teamSize === 2
                      ? "2 Members (Duo)"
                      : "1 Member (Solo)"
                    : registrationMode === "join" || acceptedTeamToPay
                      ? "2 Members (Join Team)"
                      : teamSize === 2
                        ? "2 Members (Duo)"
                        : "1 Member (Solo)"}
                </dd>
              </div>
              <div className="er-summary-row">
                <dt>Leader</dt>
                <dd>
                  {registeredTeam?.leaderName ??
                    acceptedTeamToPay?.leader?.full_name ??
                    (registrationMode === "join"
                      ? myJoinRequest?.leader_name || "Team Leader"
                      : user.full_name)}
                </dd>
              </div>
              {registeredTeam?.teamSize === 2 ||
              registrationMode === "join" ||
              acceptedTeamToPay ||
              teamSize === 2 ? (
                <div className="er-summary-row">
                  <dt>Partner</dt>
                  <dd>
                    {registeredTeam?.teammateUsn ||
                      registeredTeam?.teammateName ||
                      (registrationMode === "join" || acceptedTeamToPay
                        ? user.full_name
                        : teammateUsn.trim() ||
                          teammateEmail.trim() ||
                          "Pending details")}
                  </dd>
                </div>
              ) : null}
              <div className="er-summary-row">
                <dt>Entry Fee</dt>
                <dd style={{ color: "#ff4500" }}>
                  {registeredTeam?.amountLabel ?? activeAmountLabel}
                </dd>
              </div>
            </dl>

            <ul className="er-rules-list">
              <li>
                <span className="er-dot" style={{ marginTop: 6 }} />
                <span>
                  Teams are strictly 1–2 members and event-scoped with unique team
                  names.
                </span>
              </li>
              <li>
                <span className="er-dot" style={{ marginTop: 6 }} />
                <span>
                  Static UPI QR only — upload your payment screenshot for admin
                  verification.
                </span>
              </li>
              <li>
                <span className="er-dot" style={{ marginTop: 6 }} />
                <span>
                  Confirmed entry tickets &amp; participation certificates appear in
                  your dashboard after approval.
                </span>
              </li>
            </ul>
          </aside>
        </section>
      </main>
      <HomeFooter />
      </div>
    </div>
  );
}
