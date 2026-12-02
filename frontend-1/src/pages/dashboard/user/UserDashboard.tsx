import { type FormEvent, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  LogOut,
  Megaphone,
  Pencil,
  ShieldCheck,
  Ticket,
  Trophy,
  User as UserIcon,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import EventSchedulePanel from "@/components/EventSchedulePanel";
import { HomeFooter } from "@/components/HomeFooter";
import { HomeNavbar } from "@/components/HomeNavbar";
import { usePageTransition } from "@/components/PageTransitionOverlay";
import {
  clearAuthSession,
  getAuthSession,
  syncAuthSessionUser,
  updateAccountProfile,
  type AuthUser,
} from "@/utils/auth";
import {
  fetchTeamJoinRequests,
  getSavedTeamRegistration,
  reviewTeamJoinRequest,
  type JoinRequestItem,
  type TeamPaymentRecord,
} from "@/utils/teamPayment";
import "./UserDashboard.css";

type DashboardTab = "overview" | "team" | "rounds" | "profile";
type RoundFilter = "all" | "upcoming" | "registered";

interface RoundItem {
  id: string;
  sequence: number;
  title: string;
  date: string;
  time: string;
  venue: string;
  status: string;
  description: string;
  image: string;
}

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
}

interface LiveTeamData {
  id?: string;
  name: string;
  institution: string;
  team_size: 1 | 2;
  approval_status?: string;
  leader?: { full_name?: string; email?: string; usn?: string };
  member_2?: { full_name?: string; email?: string; usn?: string } | null;
}

interface LivePaymentRow {
  id?: string;
  payment_type?: string;
  amount_paise?: number;
  proof_amount_paise?: number | null;
  status?: string;
  payment_reference?: string;
}

interface LivePaymentData {
  status?: string;
  active_status?: string;
  payment_reference?: string;
  amount?: string | number;
  payments?: LivePaymentRow[];
}

interface LiveTicketData {
  ticket_id?: string;
  status?: string;
  event?: string;
  team?: string;
  issued_at?: string;
}

interface OwnScoreItem {
  id: string;
  round_name?: string;
  criterion?: string;
  marks?: number;
}

const DEFAULT_ROUNDS: RoundItem[] = [
  {
    id: "round-1",
    sequence: 1,
    title: "Round 1 · Qualifier Motions",
    date: "Dec 04, 2026",
    time: "09:30 AM IST",
    venue: "AIET Main Auditorium, Mijar",
    status: "Scheduled",
    description:
      "Opening parliamentary technical debate motions across all registered 1–2 member teams.",
    image: "/orca-leap.jpg",
  },
  {
    id: "round-2",
    sequence: 2,
    title: "Round 2 · Technical Rebuttals",
    date: "Dec 04, 2026",
    time: "02:00 PM IST",
    venue: "Seminar Hall B, Block 2",
    status: "Scheduled",
    description:
      "Head-to-head systems, AI ethics, and software architecture cross-examination rounds.",
    image: "/orca-spyhop.webp",
  },
  {
    id: "round-3",
    sequence: 3,
    title: "Round 3 · Semi-Finals",
    date: "Dec 05, 2026",
    time: "10:00 AM IST",
    venue: "Innovation Center, AIET",
    status: "Upcoming",
    description:
      "Top advancing squads compete in structured timed rebuttals judged by panel faculty.",
    image: "/leaping-killer-whale-orca-orcinus-generative-ai_21085-26221.avif",
  },
  {
    id: "round-4",
    sequence: 4,
    title: "Round 4 · Grand Finale",
    date: "Dec 05, 2026",
    time: "03:00 PM IST",
    venue: "AIET Main Auditorium, Mijar",
    status: "Championship",
    description:
      "Finalist championship debate with live scoring, verdict synthesis, and award ceremony.",
    image: "/orca-leap.jpg",
  },
];

async function fetchApiJson<T>(url: string, access: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${access}` },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const payload = await res.json().catch(() => null);
    return (payload?.data ?? payload) as T;
  } catch {
    return null;
  }
}

function getFirstName(fullName?: string): string {
  if (!fullName) return "Participant";
  return fullName.trim().split(/\s+/)[0] || "Participant";
}

export default function UserDashboard() {
  const { transitionTo } = usePageTransition();
  const session = getAuthSession();
  const [userState, setUserState] = useState<AuthUser | undefined>(() => session?.user);
  const user = userState ?? session?.user;

  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [roundFilter, setRoundFilter] = useState<RoundFilter>("all");
  const [selectedRound, setSelectedRound] = useState<RoundItem | null>(null);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState(() => user?.full_name ?? "");
  const [editUsn, setEditUsn] = useState(() => user?.usn ?? "");
  const [editDepartment, setEditDepartment] = useState(() => user?.department ?? "");
  const [editContactNumber, setEditContactNumber] = useState(
    () => user?.contact_number ?? ""
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [localTeam, setLocalTeam] = useState<TeamPaymentRecord | null>(() =>
    user ? getSavedTeamRegistration(user.email) : null
  );
  const [liveTeam, setLiveTeam] = useState<LiveTeamData | null>(null);
  const [livePayment, setLivePayment] = useState<LivePaymentData | null>(null);
  const [liveTicket, setLiveTicket] = useState<LiveTicketData | null>(null);
  const [joinRequests, setJoinRequests] = useState<JoinRequestItem[]>([]);
  const [reviewingRequestId, setReviewingRequestId] = useState<string | null>(null);
  const [joinRequestFeedback, setJoinRequestFeedback] = useState<string | null>(null);
  const [joinRequestError, setJoinRequestError] = useState<string | null>(null);
  const [rounds, setRounds] = useState<RoundItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [ownScores, setOwnScores] = useState<OwnScoreItem[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  useAutoRefresh(() => setRefreshTick((tick) => tick + 1));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedRound(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const access = session?.access;
    let active = true;

    if (!access) {
      if (localTeam?.teamName) {
        fetchTeamJoinRequests(undefined, localTeam.teamName).then((reqs) => {
          if (active) setJoinRequests(reqs);
        });
      }
      return () => {
        active = false;
      };
    }

    Promise.all([
      fetchApiJson<AuthUser>("/api/v1/auth/me", access),
      fetchApiJson<LiveTeamData>("/api/v1/teams/me", access),
      fetchApiJson<LivePaymentData>("/api/v1/payments/me", access),
      fetchApiJson<LiveTicketData>("/api/v1/payments/me/ticket", access),
      fetchApiJson<{ rounds?: Array<Record<string, unknown>> }>(
        "/api/v1/events/current",
        access
      ),
      fetchApiJson<Array<Record<string, unknown>> | { results?: Array<Record<string, unknown>> }>(
        "/api/v1/announcements",
        access
      ),
      fetchApiJson<Array<Record<string, unknown>>>("/api/v1/scores/own", access),
    ]).then(([meRes, teamRes, payRes, ticketRes, eventRes, annRes, scoresRes]) => {
      if (!active) return;

      if (meRes?.email) {
        const synced = syncAuthSessionUser(meRes);
        if (synced) setUserState(synced);
      }

      if (teamRes?.name) {
        setLiveTeam(teamRes);
        const isLeader =
          !teamRes.leader?.email ||
          teamRes.leader.email.toLowerCase() === (user?.email ?? "").toLowerCase();
        if (isLeader) {
          fetchTeamJoinRequests(teamRes.id, teamRes.name).then((reqs) => {
            if (active) setJoinRequests(reqs);
          });
        }
      }
      if (payRes) setLivePayment(payRes);
      if (ticketRes?.ticket_id) setLiveTicket(ticketRes);

      if (Array.isArray(eventRes?.rounds)) {
        setRounds(
          eventRes.rounds.map((r, idx) => ({
            id: String(r.id ?? `round-${idx + 1}`),
            sequence: Number(r.sequence ?? idx + 1),
            title: String(r.name ?? `Round ${idx + 1}`),
            date: r.starts_at
              ? new Date(String(r.starts_at)).toLocaleDateString("en-US", {
                  month: "short",
                  day: "2-digit",
                  year: "numeric",
                })
              : "Dec 4–5, 2026",
            time: r.starts_at
              ? new Date(String(r.starts_at)).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "TBA",
            venue: "AIET Main Campus, Mijar",
            status: String(r.status ?? "PUBLISHED"),
            description: "Official published Invictoria competition round.",
            image: DEFAULT_ROUNDS[idx % DEFAULT_ROUNDS.length].image,
          }))
        );
      }

      if (annRes !== null && annRes !== undefined) {
        const rawAnns = Array.isArray(annRes)
          ? annRes
          : Array.isArray(annRes?.results)
            ? annRes.results
            : [];
        setAnnouncements(
          rawAnns.slice(0, 5).map((item, idx) => ({
            id: String(item.id ?? `ann-${idx}`),
            title: String(item.title ?? "Platform Update"),
            body: String(item.body ?? item.message ?? item.content ?? ""),
            timestamp: item.created_at
              ? new Date(String(item.created_at)).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })
              : "Live",
          }))
        );
      }

      if (Array.isArray(scoresRes)) {
        setOwnScores(
          scoresRes.map((s, idx) => ({
            id: String(s.id ?? `score-${idx}`),
            round_name: String(s.round_name ?? s.round ?? "Round"),
            criterion: String(s.criterion ?? "Total"),
            marks: typeof s.marks === "number" ? s.marks : Number(s.score ?? 0),
          }))
        );
      }
    });

    return () => {
      active = false;
    };
  }, [session?.access, localTeam?.teamName, user?.email, refreshTick]);

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  const firstName = getFirstName(user.full_name);
  const hasRegisteredTeam = Boolean(liveTeam || localTeam);

  const teamName = liveTeam?.name ?? localTeam?.teamName ?? "No Team Registered";
  const teamInstitution =
    liveTeam?.institution ??
    localTeam?.institution ??
    "Alva's Institute of Engineering & Technology";
  const teamSize: 1 | 2 = liveTeam?.team_size ?? localTeam?.teamSize ?? 2;
  const teamApproval = liveTeam?.approval_status ?? (localTeam ? "SUBMITTED" : "PENDING");
  const latestPaymentRow = livePayment?.payments?.[0];
  const paymentStatus =
    livePayment?.active_status ??
    livePayment?.status ??
    latestPaymentRow?.status ??
    localTeam?.paymentStatus ??
    "NOT_SUBMITTED";
  const paymentRef =
    livePayment?.payment_reference ??
    latestPaymentRow?.payment_reference ??
    localTeam?.paymentReference ??
    "—";
  const feePaise = latestPaymentRow?.amount_paise;
  const feeLabel =
    livePayment?.amount !== undefined
      ? `₹${livePayment.amount}`
      : typeof feePaise === "number"
        ? `₹${Math.round(feePaise / 100)}`
        : localTeam?.amountLabel ?? (teamSize === 2 ? "₹300" : "₹150");

  const teamLeaderName = liveTeam?.leader?.full_name ?? user.full_name;
  const teamLeaderEmail = liveTeam?.leader?.email ?? user.email;
  const isTeamLeader =
    !liveTeam?.leader?.email ||
    liveTeam.leader.email.toLowerCase() === user.email.toLowerCase();
  const needsPaymentAction =
    hasRegisteredTeam &&
    (paymentStatus === "NOT_SUBMITTED" ||
      paymentStatus === "PAYMENT_NOT_SUBMITTED" ||
      paymentStatus === "REJECTED");
  const pendingJoinRequests = joinRequests.filter((req) => req.status === "PENDING");

  const partnerLine =
    teamSize === 2
      ? liveTeam?.member_2?.email
        ? `${liveTeam.member_2.full_name ?? ""} (${liveTeam.member_2.email})`.trim()
        : localTeam?.teammateEmail
          ? `${localTeam.teammateName ? `${localTeam.teammateName} · ` : ""}${localTeam.teammateEmail} (${localTeam.teammateUsn})`
          : "Partner details pending"
      : "Solo Entry (1 Member)";

  const visibleRounds = rounds.filter((r) => {
    if (roundFilter === "registered") return hasRegisteredTeam;
    if (roundFilter === "upcoming") return !hasRegisteredTeam || r.sequence > 1;
    return true;
  });

  const handleReviewJoinRequest = async (
    requestId: string,
    status: "ACCEPTED" | "REJECTED"
  ) => {
    setReviewingRequestId(requestId);
    setJoinRequestFeedback(null);
    setJoinRequestError(null);

    try {
      const updated = await reviewTeamJoinRequest(requestId, status);
      setJoinRequests((prev) =>
        prev.map((item) => (item.id === requestId ? updated : item))
      );

      if (session?.access) {
        const [refreshedTeam, refreshedPay, refreshedReqs] = await Promise.all([
          fetchApiJson<LiveTeamData>("/api/v1/teams/me", session.access),
          fetchApiJson<LivePaymentData>("/api/v1/payments/me", session.access),
          fetchTeamJoinRequests(liveTeam?.id, liveTeam?.name),
        ]);
        if (refreshedTeam?.name) setLiveTeam(refreshedTeam);
        if (refreshedPay) setLivePayment(refreshedPay);
        setJoinRequests(refreshedReqs);
      } else {
        setLocalTeam(getSavedTeamRegistration(user.email));
        const refreshedReqs = await fetchTeamJoinRequests(undefined, localTeam?.teamName);
        setJoinRequests(refreshedReqs);
      }

      setJoinRequestFeedback(
        status === "ACCEPTED"
          ? `Accepted ${updated.requester.full_name} into ${teamName}. They can now pay their fee on Event Register.`
          : `Declined join request from ${updated.requester.full_name}.`
      );
    } catch (err) {
      setJoinRequestError(
        err instanceof Error ? err.message : "Could not update join request."
      );
    } finally {
      setReviewingRequestId(null);
    }
  };

  const openProfileEdit = () => {
    if (user.profile_edited) return;
    setEditFullName(user.full_name ?? "");
    setEditUsn(user.usn ?? "");
    setEditDepartment(user.department ?? "");
    setEditContactNumber(user.contact_number ?? "");
    setProfileFeedback(null);
    setProfileError(null);
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileFeedback(null);

    try {
      const updated = await updateAccountProfile({
        fullName: editFullName,
        usn: editUsn,
        department: editDepartment,
        contactNumber: editContactNumber,
      });
      setUserState(updated);
      setIsEditingProfile(false);
      setProfileFeedback(
        "Details updated. Your one-time edit has been used and profile details are now locked."
      );
      if (session?.access) {
        const refreshedTeam = await fetchApiJson<LiveTeamData>(
          "/api/v1/teams/me",
          session.access
        );
        if (refreshedTeam?.name) setLiveTeam(refreshedTeam);
      }
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Could not update profile details."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = () => {
    clearAuthSession();
    transitionTo("/signin", { replace: true });
  };

  const navTabs: Array<{ id: DashboardTab; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "team", label: "My Team & Pass" },
    { id: "rounds", label: "Rounds" },
    { id: "profile", label: "Profile" },
  ];

  const selectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
  };

  return (
    <div className="static-page-root">
      <div className="ud-page page_wrap" data-barba="container" data-barba-namespace="dashboard-user">
        <HomeNavbar />

        {/* Main Content */}
        <main className="ud-main">
          {/* Participant Sub-Navigation Bar */}
          <div className="ud-subbar">
            <nav className="ud-nav" aria-label="Participant dashboard navigation">
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    className={`ud-nav__btn ${isActive ? "is-active" : ""}`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="ud-nav-pill"
                        aria-hidden="true"
                        className="ud-nav__pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                      />
                    ) : null}
                    <span className="ud-nav__label">
                      {isActive ? <span className="ud-dot" /> : null}
                      <span>{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="ud-subbar__actions">
              <Link to="/event-register" className="ud-btn-secondary">
                {hasRegisteredTeam ? "Team Registration" : "Register Team"}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="ud-btn-secondary ud-btn-danger"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Editorial Hero Band */}
        <section className="ud-hero">
          <div>
            <span className="ud-pill">
              <span className="ud-dot" />
              Participant Console · {user.usn ?? user.email}
            </span>
            <h1 className="ud-hero__title">
              Welcome back, {firstName}
              <span className="ud-hero__accent">.</span>
            </h1>
            <p className="ud-hero__sub">
              {hasRegisteredTeam
                ? `${teamName} · ${teamSize === 2 ? "2-Member Duo" : "1-Member Solo"} · ${paymentStatus}`
                : "Complete team registration and payment proof submission to lock your Invictoria slot."}
            </p>
          </div>

          <div className="ud-hero__cta">
            {!hasRegisteredTeam ? (
              <button
                type="button"
                onClick={() => transitionTo("/event-register")}
                className="ud-btn-primary"
              >
                <span>Register Your Team</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => selectTab("team")}
                className="ud-btn-primary"
              >
                <Ticket className="h-4 w-4" />
                <span>View Team Pass</span>
              </button>
            )}
            <Link to="/leaderboard" className="ud-btn-secondary">
              <BarChart3 className="h-4 w-4" />
              <span>Leaderboard</span>
            </Link>
          </div>
        </section>

        {/* 4 Editorial KPI Tiles */}
        <section className="ud-stats-grid" aria-label="Participant metrics">
          <div className="ud-stat-tile">
            <div className="ud-stat-tile__top">
              <span className="ud-mono ud-mono--upper">01 · Squad</span>
              <UsersRound className="h-4 w-4 text-[#ff4500]" />
            </div>
            <p className="ud-stat-tile__value">
              {hasRegisteredTeam ? teamName : "Unregistered"}
            </p>
            <p className="ud-stat-tile__hint">
              {hasRegisteredTeam
                ? `${teamSize === 2 ? "2-Member Duo" : "Solo"} · ${teamApproval}`
                : "Action required on Event Register"}
            </p>
          </div>

          <div className="ud-stat-tile">
            <div className="ud-stat-tile__top">
              <span className="ud-mono ud-mono--upper">02 · Entry Fee</span>
              <CreditCard className="h-4 w-4 text-[#ff4500]" />
            </div>
            <p className="ud-stat-tile__value">
              {hasRegisteredTeam ? feeLabel : "Due"}
            </p>
            <p className="ud-stat-tile__hint">
              {hasRegisteredTeam
                ? `Ref: ${paymentRef}`
                : "₹150 Solo · ₹300 Duo via UPI QR"}
            </p>
          </div>

          <div className="ud-stat-tile">
            <div className="ud-stat-tile__top">
              <span className="ud-mono ud-mono--upper">03 · Next Round</span>
              <CalendarDays className="h-4 w-4 text-[#ff4500]" />
            </div>
            <p className="ud-stat-tile__value">
              {rounds[0]?.date ?? "Dec 04, 2026"}
            </p>
            <p className="ud-stat-tile__hint">
              {rounds[0]?.title ?? "Round 1 · Qualifier"}
            </p>
          </div>

          <div className="ud-stat-tile">
            <div className="ud-stat-tile__top">
              <span className="ud-mono ud-mono--upper">04 · Bulletins</span>
              <Megaphone className="h-4 w-4 text-[#ff4500]" />
            </div>
            <p className="ud-stat-tile__value">{announcements.length}</p>
            <p className="ud-stat-tile__hint">Active event updates</p>
          </div>
        </section>

        {/* Tab Workspaces */}
        {activeTab === "overview" ? (
          <section className="ud-grid-2">
            {/* Left Column */}
            <div className="ud-stack">
              {/* Squad & Entry Pass Panel */}
              <div className="ud-card">
                <div className="ud-card__head">
                  <div>
                    <span className="ud-mono ud-mono--upper">
                      Squad Registration Status
                    </span>
                    <h2 className="ud-card__title">
                      {hasRegisteredTeam
                        ? "Registered Team & Entry Pass"
                        : "Complete Event Registration"}
                    </h2>
                  </div>
                  <span
                    className={`ud-pill ${
                      hasRegisteredTeam ? "ud-pill--ok" : "ud-pill--accent"
                    }`}
                  >
                    {hasRegisteredTeam ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{paymentStatus}</span>
                      </>
                    ) : (
                      <span>Pending</span>
                    )}
                  </span>
                </div>

                {hasRegisteredTeam ? (
                  <div className="ud-stack">
                    <div className="ud-ticket">
                      <div className="ud-ticket__row">
                        <div>
                          <span className="ud-mono" style={{ color: "#817f79" }}>
                            OFFICIAL ENTRY PASS
                          </span>
                          <div
                            style={{
                              fontSize: 22,
                              fontWeight: 700,
                              letterSpacing: "-0.02em",
                              marginTop: 2,
                            }}
                          >
                            {teamName}
                          </div>
                        </div>
                        <span className="ud-pill ud-pill--accent">
                          {liveTicket?.ticket_id
                            ? "CONFIRMED"
                            : needsPaymentAction
                              ? "PAYMENT REQUIRED"
                              : "PROOF SUBMITTED"}
                        </span>
                      </div>
                      <div className="ud-ticket__row">
                        <span className="ud-ticket__id">
                          {liveTicket?.ticket_id
                            ? `TICKET #${liveTicket.ticket_id}`
                            : `REF #${paymentRef}`}
                        </span>
                        <span className="ud-mono" style={{ color: "#eae9e5" }}>
                          {localTeam?.eventTitle ?? "Invictoria Debate Championship"}
                        </span>
                      </div>
                    </div>

                    <dl className="ud-dl">
                      <div className="ud-dl__item">
                        <dt>Team Leader</dt>
                        <dd>{teamLeaderName}</dd>
                      </div>
                      <div className="ud-dl__item">
                        <dt>Partner</dt>
                        <dd>{partnerLine}</dd>
                      </div>
                      <div className="ud-dl__item">
                        <dt>Institution</dt>
                        <dd>{teamInstitution}</dd>
                      </div>
                      <div className="ud-dl__item">
                        <dt>Approval &amp; Fee</dt>
                        <dd>
                          {teamApproval} · {feeLabel}
                        </dd>
                      </div>
                    </dl>

                    {needsPaymentAction ? (
                      <div>
                        <button
                          type="button"
                          onClick={() => transitionTo("/event-register")}
                          className="ud-btn-primary"
                        >
                          <span>Complete Payment ({feeLabel})</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    ) : null}

                    {joinRequestFeedback ? (
                      <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: "#15803d" }}>
                        {joinRequestFeedback}
                      </p>
                    ) : null}
                    {joinRequestError ? (
                      <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: "#dc2626" }}>
                        {joinRequestError}
                      </p>
                    ) : null}

                    {isTeamLeader && pendingJoinRequests.length > 0 ? (
                      <div className="ud-list">
                        <span className="ud-mono ud-mono--upper" style={{ color: "#ff4500" }}>
                          Incoming Join Requests ({pendingJoinRequests.length})
                        </span>
                        {pendingJoinRequests.map((req) => (
                          <div key={req.id} className="ud-list-row">
                            <div className="ud-list-row__main">
                              <p className="ud-list-row__title">{req.requester.full_name}</p>
                              <p className="ud-list-row__meta">
                                {req.requester.email} · {req.requester.usn}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={reviewingRequestId === req.id}
                                onClick={() => handleReviewJoinRequest(req.id, "ACCEPTED")}
                                className="ud-btn-primary"
                                style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Accept</span>
                              </button>
                              <button
                                type="button"
                                disabled={reviewingRequestId === req.id}
                                onClick={() => handleReviewJoinRequest(req.id, "REJECTED")}
                                className="ud-btn-secondary"
                                style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Decline</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="ud-stack">
                    <p
                      style={{
                        margin: 0,
                        fontSize: 17.5,
                        fontWeight: 600,
                        lineHeight: "23px",
                        color: "#161716",
                      }}
                    >
                      Your participant account is active, but you have not registered
                      a team yet.
                    </p>
                    <dl className="ud-dl">
                      <div className="ud-dl__item">
                        <dt>Step 01</dt>
                        <dd>Select event &amp; 1–2 member squad</dd>
                      </div>
                      <div className="ud-dl__item">
                        <dt>Step 02</dt>
                        <dd>Pay via static UPI QR &amp; upload proof</dd>
                      </div>
                    </dl>
                    <div>
                      <button
                        type="button"
                        onClick={() => transitionTo("/event-register")}
                        className="ud-btn-primary"
                      >
                        <span>Go to Event Register</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Competition Rounds Preview */}
              <div className="ud-card ud-card--low">
                <div className="ud-card__head">
                  <div>
                    <span className="ud-mono ud-mono--upper">Schedule</span>
                    <h2 className="ud-card__title">Competition Rounds</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("rounds")}
                    className="ud-btn-secondary"
                    style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                  >
                    All Rounds →
                  </button>
                </div>

                <div className="ud-list">
                  {rounds.slice(0, 3).map((round) => (
                    <div key={round.id} className="ud-list-row">
                      <div className="ud-list-row__main">
                        <p className="ud-list-row__title">{round.title}</p>
                        <p className="ud-list-row__meta">
                          {round.date} · {round.time} · {round.venue}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedRound(round)}
                        className="ud-btn-secondary"
                        style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Event Schedule */}
              <div className="ud-card ud-card--low">
                <div className="ud-card__head">
                  <div>
                    <span className="ud-mono ud-mono--upper">Itinerary</span>
                    <h2 className="ud-card__title">Event Schedule</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("rounds")}
                    className="ud-btn-secondary"
                    style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                  >
                    Full View →
                  </button>
                </div>

                <EventSchedulePanel />
              </div>
            </div>

            {/* Right Column */}
            <div className="ud-stack">
              {/* Bulletins */}
              <div className="ud-card ud-card--low">
                <div className="ud-card__head">
                  <div>
                    <span className="ud-mono ud-mono--upper">Feed</span>
                    <h2 className="ud-card__title">Announcements</h2>
                  </div>
                  <Megaphone className="h-4 w-4 text-[#ff4500]" />
                </div>

                <div className="ud-list">
                  {announcements.map((item) => (
                    <div
                      key={item.id}
                      className="ud-list-row"
                      style={{ alignItems: "flex-start" }}
                    >
                      <div className="ud-list-row__main">
                        <p className="ud-list-row__title">{item.title}</p>
                        <p
                          style={{
                            margin: "4px 0 0",
                            fontSize: 14,
                            fontWeight: 500,
                            lineHeight: "19px",
                            color: "#817f79",
                          }}
                        >
                          {item.body}
                        </p>
                      </div>
                      <span className="ud-pill">{item.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Own Scores Snapshot */}
              <div className="ud-card">
                <div className="ud-card__head">
                  <div>
                    <span className="ud-mono ud-mono--upper">Evaluation</span>
                    <h2 className="ud-card__title">My Scores</h2>
                  </div>
                  <Award className="h-4 w-4 text-[#ff4500]" />
                </div>

                {ownScores.length > 0 ? (
                  <div className="ud-list">
                    {ownScores.map((s) => (
                      <div key={s.id} className="ud-list-row">
                        <div className="ud-list-row__main">
                          <p className="ud-list-row__title">{s.round_name}</p>
                          <p className="ud-list-row__meta">{s.criterion}</p>
                        </div>
                        <span className="ud-pill ud-pill--dark">
                          {s.marks} pts
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      fontWeight: 600,
                      lineHeight: "20px",
                      color: "#817f79",
                    }}
                  >
                    Round scorecards appear here once judges submit evaluations.
                    Track live standings on the public{" "}
                    <Link
                      to="/leaderboard"
                      style={{ color: "#ff4500", textDecoration: "underline" }}
                    >
                      Leaderboard
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
          </section>
        ) : activeTab === "team" ? (
          <section className="ud-grid-2">
            <div className="ud-card">
              <div className="ud-card__head">
                <div>
                  <span className="ud-mono ud-mono--upper">Squad &amp; Ticket</span>
                  <h2 className="ud-card__title">
                    {hasRegisteredTeam ? teamName : "No Team Registered Yet"}
                  </h2>
                </div>
                <ShieldCheck className="h-5 w-5 text-[#ff4500]" />
              </div>

              {hasRegisteredTeam ? (
                <div className="ud-stack">
                  <dl className="ud-dl">
                    <div className="ud-dl__item">
                      <dt>Event</dt>
                      <dd>
                        {localTeam?.eventTitle ??
                          liveTicket?.event ??
                          "Invictoria Debate Championship"}
                      </dd>
                    </div>
                    <div className="ud-dl__item">
                      <dt>Format</dt>
                      <dd>{teamSize === 2 ? "2-Member Duo" : "1-Member Solo"}</dd>
                    </div>
                    <div className="ud-dl__item">
                      <dt>Team Leader</dt>
                      <dd>
                        {teamLeaderName} ({teamLeaderEmail})
                      </dd>
                    </div>
                    <div className="ud-dl__item">
                      <dt>Partner</dt>
                      <dd>{partnerLine}</dd>
                    </div>
                    <div className="ud-dl__item">
                      <dt>Institution</dt>
                      <dd>{teamInstitution}</dd>
                    </div>
                    <div className="ud-dl__item">
                      <dt>Payment Status</dt>
                      <dd>
                        {paymentStatus} · Ref {paymentRef}
                      </dd>
                    </div>
                  </dl>
                  {needsPaymentAction ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => transitionTo("/event-register")}
                        className="ud-btn-primary"
                      >
                        <span>Pay Entry Fee ({feeLabel})</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="ud-stack">
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                    Register your team and upload your UPI payment proof on the
                    Event Register page to generate your pass.
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={() => transitionTo("/event-register")}
                      className="ud-btn-primary"
                    >
                      <span>Open Event Register</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="ud-card ud-card--low">
              <div className="ud-card__head">
                <div>
                  <span className="ud-mono ud-mono--upper">Verification</span>
                  <h2 className="ud-card__title">Payment Proof</h2>
                </div>
              </div>

              {localTeam?.proofPreviewUrl ? (
                <div>
                  <p className="ud-mono" style={{ marginTop: 0 }}>
                    File: {localTeam.proofFileName}
                  </p>
                  <img
                    src={localTeam.proofPreviewUrl}
                    alt="Uploaded payment proof"
                    style={{
                      maxHeight: 260,
                      width: "100%",
                      objectFit: "contain",
                      borderRadius: 4,
                      backgroundColor: "#fefcf6",
                      border: "1px solid #cccccc",
                    }}
                  />
                </div>
              ) : (
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#817f79",
                  }}
                >
                  {hasRegisteredTeam
                    ? "Payment proof is stored on the server for admin review."
                    : "No payment proof uploaded yet."}
                </p>
              )}
            </div>

            {hasRegisteredTeam && isTeamLeader ? (
              <div className="ud-card ud-card--low" style={{ gridColumn: "1 / -1" }}>
                <div className="ud-card__head">
                  <div>
                    <span className="ud-mono ud-mono--upper">Teammate Invites</span>
                    <h2 className="ud-card__title">
                      Team Join Requests ({pendingJoinRequests.length} Pending)
                    </h2>
                  </div>
                  <UserPlus className="h-5 w-5 text-[#ff4500]" />
                </div>

                {joinRequestFeedback ? (
                  <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "#15803d" }}>
                    {joinRequestFeedback}
                  </p>
                ) : null}
                {joinRequestError ? (
                  <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "#dc2626" }}>
                    {joinRequestError}
                  </p>
                ) : null}

                {joinRequests.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#817f79" }}>
                    No join requests yet. Teammates can request to join using your team name
                    (&ldquo;{teamName}&rdquo;) on the Event Register page.
                  </p>
                ) : (
                  <div className="ud-list">
                    {joinRequests.map((req) => (
                      <div key={req.id} className="ud-list-row">
                        <div className="ud-list-row__main">
                          <p className="ud-list-row__title">{req.requester.full_name}</p>
                          <p className="ud-list-row__meta">
                            {req.requester.email} · {req.requester.usn}
                          </p>
                        </div>
                        {req.status === "PENDING" ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={reviewingRequestId === req.id}
                              onClick={() => handleReviewJoinRequest(req.id, "ACCEPTED")}
                              className="ud-btn-primary"
                              style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Accept</span>
                            </button>
                            <button
                              type="button"
                              disabled={reviewingRequestId === req.id}
                              onClick={() => handleReviewJoinRequest(req.id, "REJECTED")}
                              className="ud-btn-secondary"
                              style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Decline</span>
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`ud-pill ${
                              req.status === "ACCEPTED" ? "ud-pill--ok" : "ud-pill--accent"
                            }`}
                          >
                            {req.status}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </section>
        ) : activeTab === "rounds" ? (
          <div className="ud-stack">
            <section className="ud-card">
              <div className="ud-card__head">
                <div>
                  <span className="ud-mono ud-mono--upper">Event Itinerary</span>
                  <h2 className="ud-card__title">Rounds &amp; Schedule</h2>
                </div>
                <span className="ud-pill">4 Dec – 5 Dec 2026</span>
              </div>

              <EventSchedulePanel />
            </section>

            <section className="ud-card">
              <div className="ud-card__head">
                <div>
                  <span className="ud-mono ud-mono--upper">Competition Tracks</span>
                  <h2 className="ud-card__title">Published Rounds</h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(["all", "registered", "upcoming"] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setRoundFilter(filter)}
                      className={`ud-pill cursor-pointer capitalize ${
                        roundFilter === filter ? "ud-pill--dark" : ""
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ud-list">
                {visibleRounds.length === 0 ? (
                  <p style={{ margin: 0, color: "#817f79", fontWeight: 600 }}>
                    No rounds published match this filter yet.
                  </p>
                ) : (
                  visibleRounds.map((round) => (
                    <div key={round.id} className="ud-list-row">
                      <div className="ud-list-row__main">
                        <p className="ud-list-row__title">{round.title}</p>
                        <p className="ud-list-row__meta">
                          {round.date} · {round.time} · {round.venue}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="ud-pill">{round.status}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedRound(round)}
                          className="ud-btn-secondary"
                          style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : (
          <section className="ud-card">
            <div className="ud-card__head">
              <div>
                <span className="ud-mono ud-mono--upper">Account Dossier</span>
                <h2 className="ud-card__title">{user.full_name}</h2>
              </div>
              <div className="flex items-center gap-2">
                {user.profile_edited ? (
                  <span className="ud-pill">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Edited Once · Locked</span>
                  </span>
                ) : !isEditingProfile ? (
                  <button
                    type="button"
                    onClick={openProfileEdit}
                    className="ud-btn-secondary"
                    style={{ height: 34, padding: "0 12px", fontSize: 13 }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Details (Once)</span>
                  </button>
                ) : null}
                <UserIcon className="h-5 w-5 text-[#ff4500]" />
              </div>
            </div>

            {profileFeedback ? (
              <p style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 600, color: "#15803d" }}>
                {profileFeedback}
              </p>
            ) : null}
            {profileError ? (
              <p style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 600, color: "#dc2626" }}>
                {profileError}
              </p>
            ) : null}

            {isEditingProfile && !user.profile_edited ? (
              <form onSubmit={handleSaveProfile} className="ud-stack">
                <p
                  style={{
                    margin: 0,
                    padding: "10px 12px",
                    borderRadius: 4,
                    backgroundColor: "#fff4ed",
                    border: "1px solid rgba(255, 69, 0, 0.35)",
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: "#7c2d12",
                  }}
                >
                  One-time edit: You can update your name, USN, department, and contact
                  number only once. After saving, these details will be permanently locked.
                </p>

                <dl className="ud-dl">
                  <div className="ud-dl__item">
                    <dt>
                      <label htmlFor="ud-edit-full-name">Full Name</label>
                    </dt>
                    <dd style={{ margin: 0 }}>
                      <input
                        id="ud-edit-full-name"
                        type="text"
                        required
                        maxLength={120}
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        className="ud-input"
                      />
                    </dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>Email (Locked)</dt>
                    <dd>{user.email}</dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>
                      <label htmlFor="ud-edit-usn">USN</label>
                    </dt>
                    <dd style={{ margin: 0 }}>
                      <input
                        id="ud-edit-usn"
                        type="text"
                        required
                        maxLength={20}
                        value={editUsn}
                        onChange={(e) => setEditUsn(e.target.value.toUpperCase())}
                        className="ud-input"
                      />
                    </dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>
                      <label htmlFor="ud-edit-department">Department</label>
                    </dt>
                    <dd style={{ margin: 0 }}>
                      <input
                        id="ud-edit-department"
                        type="text"
                        required
                        maxLength={80}
                        value={editDepartment}
                        onChange={(e) => setEditDepartment(e.target.value)}
                        className="ud-input"
                      />
                    </dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>
                      <label htmlFor="ud-edit-contact">Contact Number</label>
                    </dt>
                    <dd style={{ margin: 0 }}>
                      <input
                        id="ud-edit-contact"
                        type="text"
                        required
                        maxLength={15}
                        value={editContactNumber}
                        onChange={(e) => setEditContactNumber(e.target.value)}
                        className="ud-input"
                      />
                    </dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>Role &amp; Session</dt>
                    <dd>
                      {user.role} · {session?.mode.toUpperCase()}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="ud-btn-primary"
                  >
                    <Check className="h-4 w-4" />
                    <span>{savingProfile ? "Saving..." : "Save Details (Final)"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileError(null);
                    }}
                    className="ud-btn-secondary"
                  >
                    <X className="h-4 w-4" />
                    <span>Cancel</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <dl className="ud-dl">
                  <div className="ud-dl__item">
                    <dt>Full Name</dt>
                    <dd>{user.full_name}</dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>Email</dt>
                    <dd>{user.email}</dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>USN</dt>
                    <dd>{user.usn ?? "—"}</dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>Department</dt>
                    <dd>{user.department ?? "—"}</dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>Contact Number</dt>
                    <dd>{user.contact_number ?? "—"}</dd>
                  </div>
                  <div className="ud-dl__item">
                    <dt>Role &amp; Session</dt>
                    <dd>
                      {user.role} · {session?.mode.toUpperCase()}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-3">
                  <Link to="/event-register" className="ud-btn-primary">
                    <Trophy className="h-4 w-4" />
                    <span>
                      {hasRegisteredTeam ? "View Registration" : "Register Team"}
                    </span>
                  </Link>
                  {!user.profile_edited ? (
                    <button
                      type="button"
                      onClick={openProfileEdit}
                      className="ud-btn-secondary"
                    >
                      <Pencil className="h-4 w-4" />
                      <span>Edit Details (Once)</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="ud-btn-secondary ud-btn-danger"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </main>

      <HomeFooter />

      {/* Round Details Modal */}
      {selectedRound ? (
        <div className="ud-modal-wrap" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setSelectedRound(null)}
            className="ud-modal-backdrop"
          />
          <div className="ud-modal">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="ud-pill ud-pill--accent">
                  {selectedRound.status}
                </span>
                <h3
                  style={{
                    margin: "10px 0 0",
                    fontSize: 22,
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {selectedRound.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedRound(null)}
                className="ud-mobile-trigger"
                style={{ display: "inline-flex" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <img
              src={selectedRound.image}
              alt={selectedRound.title}
              style={{
                marginTop: 14,
                height: 160,
                width: "100%",
                objectFit: "cover",
                borderRadius: 12,
                border: "1px solid #cccccc",
              }}
            />

            <p
              style={{
                marginTop: 14,
                marginBottom: 14,
                fontSize: 15,
                fontWeight: 500,
                lineHeight: "22px",
                color: "#817f79",
              }}
            >
              {selectedRound.description}
            </p>

            <dl className="ud-dl">
              <div className="ud-dl__item">
                <dt>Schedule</dt>
                <dd>
                  {selectedRound.date} · {selectedRound.time}
                </dd>
              </div>
              <div className="ud-dl__item">
                <dt>Venue</dt>
                <dd>{selectedRound.venue}</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {!hasRegisteredTeam ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRound(null);
                    transitionTo("/event-register");
                  }}
                  className="ud-btn-primary"
                  style={{ flex: 1 }}
                >
                  Register Team
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedRound(null)}
                className="ud-btn-secondary"
                style={{ flex: 1, height: 44 }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
