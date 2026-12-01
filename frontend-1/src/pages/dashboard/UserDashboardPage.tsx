import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Home,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  QrCode,
  Settings,
  Star,
  Trophy,
  Upload,
  User,
  UsersRound,
  X,
} from "lucide-react";
import { clearAuthSession, getAuthSession } from "@/utils/auth";
import {
  fetchPaymentConfig,
  getSavedTeamRegistration,
  submitPaymentAndRegisterTeam,
  type PaymentConfigInfo,
  type TeamPaymentRecord,
} from "@/utils/teamPayment";
import { isValidEmail } from "@/utils/validation";

type ActiveTab = "dashboard" | "competitions" | "payment" | "profile" | "settings";
type CompetitionFilter = "all" | "upcoming" | "registered";

type CompetitionItem = {
  id: string;
  title: string;
  status: "Payment Due" | "Upcoming" | "Registered";
  date: string;
  time: string;
  venue: string;
  image: string;
  description: string;
};

const BASE_COMPETITIONS: CompetitionItem[] = [
  {
    id: "ndc-2026",
    title: "National Debate Championship 2026",
    status: "Payment Due",
    date: "Dec 03, 2026",
    time: "10:30 AM",
    venue: "AIET Main Auditorium, Mijar",
    image: "/orca-leap.jpg",
    description:
      "Flagship parliamentary technical debate featuring 2-member teams across three elimination rounds.",
  },
  {
    id: "icdm-2026",
    title: "Inter-College Debate Meet",
    status: "Upcoming",
    date: "Dec 12, 2026",
    time: "3:00 PM",
    venue: "Seminar Hall B, Block 2",
    image: "/orca-spyhop.webp",
    description:
      "Cross-campus rebuttal rounds focusing on AI ethics, systems architecture, and tech policy.",
  },
  {
    id: "tsf-2026",
    title: "Tech & Society Forum",
    status: "Upcoming",
    date: "Dec 20, 2026",
    time: "4:30 PM",
    venue: "Innovation Center, AIET",
    image: "/leaping-killer-whale-orca-orcinus-generative-ai_21085-26221.avif",
    description:
      "Open-floor policy synthesis and lightning cross-examination showcase.",
  },
];

const BASE_ACTIVITIES = [
  {
    id: "act-1",
    icon: UsersRound,
    iconBg: "bg-[#6366f1]/10 text-[#6366f1]",
    text: "Your participant account is verified and active.",
    time: "Just now",
  },
  {
    id: "act-2",
    icon: Star,
    iconBg: "bg-[#f59e0b]/15 text-[#d97706]",
    text: "Complete fee payment to finalize your team slot.",
    time: "Today",
  },
  {
    id: "act-3",
    icon: Trophy,
    iconBg: "bg-[#ff4500]/10 text-[#ff4500]",
    text: "National Debate Championship 2026 schedule published.",
    time: "Nov 30",
  },
];

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

function getFirstName(fullName?: string): string {
  if (!fullName) return "Participant";
  return fullName.trim().split(/\s+/)[0] || "Participant";
}

export default function UserDashboardPage() {
  const navigate = useNavigate();
  const session = getAuthSession();
  const user = session?.user;
  const firstName = getFirstName(user?.full_name);
  const avatarInitial = (firstName[0] ?? "P").toUpperCase();

  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [compFilter, setCompFilter] = useState<CompetitionFilter>("all");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCompetition, setSelectedCompetition] =
    useState<CompetitionItem | null>(null);

  const [registeredTeam, setRegisteredTeam] = useState<TeamPaymentRecord | null>(
    () => getSavedTeamRegistration(user?.email)
  );

  // Payment-gated team registration flow (Step 1: Team details -> Step 2: Payment & proof)
  const [flowStep, setFlowStep] = useState<1 | 2>(1);
  const [teamSize, setTeamSize] = useState<1 | 2>(2);
  const [teamName, setTeamName] = useState("");
  const [institution, setInstitution] = useState(
    "Alva's Institute of Engineering & Technology"
  );
  const [teammateEmail, setTeammateEmail] = useState("");
  const [teammateUsn, setTeammateUsn] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigInfo>({
    amountLabel: "₹300",
    payeeName: "IPDC Invictoria AIET",
    payeeUpiId: "invictoria.ipdc@sbi",
    qrImageUrl: null,
  });
  const [flowError, setFlowError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync local registration snapshot when session user changes
    setRegisteredTeam(getSavedTeamRegistration(user?.email));
  }, [user?.email]);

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
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedCompetition(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  const competitions: CompetitionItem[] = BASE_COMPETITIONS.map((item) =>
    item.id === "ndc-2026" && registeredTeam
      ? { ...item, status: "Registered" }
      : item
  );

  const visibleCompetitions = competitions.filter((item) => {
    if (compFilter === "registered") return item.status === "Registered";
    if (compFilter === "upcoming") return item.status !== "Registered";
    return true;
  });

  const upcomingCount = competitions.filter(
    (item) => item.status !== "Registered"
  ).length;
  const registeredCount = competitions.filter(
    (item) => item.status === "Registered"
  ).length;

  const recentActivities = registeredTeam
    ? [
        {
          id: "act-paid",
          icon: CheckCircle2,
          iconBg: "bg-emerald-50 text-emerald-600",
          text: `Team "${registeredTeam.teamName}" registered after payment (Ref: ${registeredTeam.paymentReference}).`,
          time: registeredTeam.registeredAt,
        },
        ...BASE_ACTIVITIES.slice(0, 2),
      ]
    : BASE_ACTIVITIES;

  const handleLogout = () => {
    clearAuthSession();
    navigate("/signin");
  };

  const openPaymentFlow = () => {
    setActiveTab("payment");
    setMobileMenuOpen(false);
    setFlowError("");
  };

  const handleProofFileChange = (file: File | null) => {
    setFlowError("");
    if (!file) {
      setProofFile(null);
      setProofPreview(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setFlowError("Please upload a valid image file (PNG, JPG, WEBP).");
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setFlowError("Screenshot size must be under 5 MB.");
      return;
    }
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setProofPreview(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(paymentConfig.payeeUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setFlowError("Please enter a team name.");
      return;
    }
    if (!institution.trim()) {
      setFlowError("Please enter your institution name.");
      return;
    }
    if (teamSize === 2) {
      if (!isValidEmail(teammateEmail)) {
        setFlowError("Please enter a valid teammate email (e.g. abcd@gmail.com).");
        return;
      }
      if (teammateEmail.trim().toLowerCase() === user.email.toLowerCase()) {
        setFlowError("Teammate email must be different from your own email.");
        return;
      }
      if (!teammateUsn.trim()) {
        setFlowError("Please enter your teammate's USN.");
        return;
      }
    }

    setFlowError("");
    setFlowStep(2);
  };

  const handleCompletePaymentAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedRef = paymentReference.trim();
    if (cleanedRef.length < 6 || !/^[A-Za-z0-9-]+$/.test(cleanedRef)) {
      setFlowError(
        "Enter a valid UPI / transaction reference (at least 6 letters or digits)."
      );
      return;
    }
    if (!proofFile) {
      setFlowError("Please upload your payment screenshot before registering the team.");
      return;
    }

    setIsSubmitting(true);
    setFlowError("");

    try {
      const saved = await submitPaymentAndRegisterTeam({
        userEmail: user.email,
        teamName,
        institution,
        teamSize,
        teammateEmail,
        teammateUsn,
        paymentReference: cleanedRef,
        proofFile,
        config: paymentConfig,
      });
      setRegisteredTeam(saved);
    } catch (err) {
      setFlowError(
        err instanceof Error ? err.message : "Failed to submit payment. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const sidebarItems: {
    id: ActiveTab | "timeline" | "leaderboard";
    label: string;
    icon: typeof Home;
    href?: string;
    badge?: string;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "timeline", label: "Timeline", icon: CalendarDays, href: "/timeline" },
    { id: "competitions", label: "Competitions", icon: Trophy },
    {
      id: "payment",
      label: "Payment",
      icon: CreditCard,
      badge: registeredTeam ? "Paid" : "Due",
    },
    { id: "leaderboard", label: "Leaderboard", icon: BarChart3, href: "/leaderboard" },
    { id: "profile", label: "Profile", icon: User },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const renderSidebarNav = (closeOnClick = false) => (
    <div className="flex h-full flex-col justify-between py-2">
      <nav className="space-y-1.5">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;

          if (item.href) {
            return (
              <Link
                key={item.id}
                to={item.href}
                onClick={closeOnClick ? () => setMobileMenuOpen(false) : undefined}
                className="flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#161716]/5 hover:text-[#161716]"
              >
                <Icon className="h-4 w-4 shrink-0 text-[#817f79]" />
                <span>{item.label}</span>
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id as ActiveTab);
                if (closeOnClick) setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-4 py-2.5 text-left text-sm font-medium transition-all ${
                isActive
                  ? "bg-gradient-to-r from-[#ff5a1f] to-[#ff4500] font-semibold text-white shadow-[0_6px_18px_rgba(255,69,0,0.28)]"
                  : "text-[#161716]/75 hover:bg-[#161716]/5 hover:text-[#161716]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-white" : "text-[#817f79]"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.badge ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isActive
                      ? "bg-white/20 text-white"
                      : registeredTeam
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-[#ff4500]/12 text-[#ff4500]"
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-10 flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left text-sm font-medium text-[#161716]/75 transition-colors hover:bg-[#ba1a1a]/10 hover:text-[#ba1a1a]"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        <span>Logout</span>
      </button>
    </div>
  );

  const renderCompetitionsSection = (items: CompetitionItem[], showHeaderControls: boolean) => (
    <section className="rounded-3xl border border-[#ECE7DE] bg-white p-5 shadow-[0_8px_28px_rgba(0,0,0,0.03)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 flex items-center gap-2.5 text-base font-bold text-[#161716] sm:text-lg">
          <span className="h-4 w-1 rounded-full bg-[#ff4500]" />
          <span>My Competitions</span>
        </h2>

        {showHeaderControls ? (
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "upcoming", "registered"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setCompFilter(filter)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                  compFilter === filter
                    ? "bg-[#161716] text-white"
                    : "bg-[#FAF8F5] text-[#6b6963] hover:text-[#161716]"
                }`}
              >
                {filter}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className="rounded-full border border-[#161716]/15 px-3 py-1 text-xs font-semibold text-[#161716] hover:bg-[#FAF8F5]"
            >
              ← Back
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setActiveTab("competitions")}
            className="text-xs font-semibold text-[#ff4500] hover:underline"
          >
            View All →
          </button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#817f79]">
            No competitions match this filter yet.
          </p>
        ) : (
          items.map((comp) => (
            <div
              key={comp.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECE7DE] bg-[#FAF9F6] p-3 transition-colors hover:border-[#161716]/20"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <img
                  src={comp.image}
                  alt={comp.title}
                  className="h-12 w-16 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="m-0 truncate text-sm font-bold text-[#161716]">
                    {comp.title}
                  </p>
                  <p className="mt-0.5 mb-0 truncate text-xs text-[#817f79]">
                    <span
                      className={`font-semibold ${
                        comp.status === "Registered"
                          ? "text-emerald-600"
                          : "text-[#ff4500]"
                      }`}
                    >
                      {comp.status}
                    </span>{" "}
                    · {comp.date} · {comp.time}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompetition(comp)}
                className="shrink-0 rounded-full border border-[#161716]/20 bg-white px-4 py-1.5 text-xs font-semibold text-[#161716] transition-colors hover:border-[#161716] hover:bg-[#161716] hover:text-white"
              >
                View Details
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );

  return (
    <div className="dashboard-root u-text-trim-off relative min-h-screen overflow-x-hidden bg-[#FAF8F5] text-[#161716]">
      {/* Decorative Subtle Background Contours */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-80,140 C260,80 560,260 940,180 C1220,120 1360,60 1520,110"
          stroke="#ECE6DB"
          strokeWidth="1.2"
        />
        <path
          d="M-60,690 C280,780 620,680 960,520 C1200,410 1360,330 1520,250"
          stroke="#FF4500"
          strokeOpacity="0.22"
          strokeWidth="1.1"
        />
        <path
          d="M-80,760 C320,830 740,740 1080,610 C1280,535 1400,495 1520,460"
          stroke="#E8E1D5"
          strokeWidth="1.2"
        />
      </svg>

      {/* Top Header */}
      <header className="relative z-20 mx-auto flex max-w-[1340px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#161716]/10 bg-white text-[#161716] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Link to="/" className="flex items-center">
            <img
              src="/logo.png"
              alt="IPDC Logo"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </Link>
        </div>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#161716]/80 md:flex">
          <Link to="/" className="transition-colors hover:text-[#ff4500]">
            Home
          </Link>
          <Link to="/timeline" className="transition-colors hover:text-[#ff4500]">
            Timeline
          </Link>
          <Link to="/about" className="transition-colors hover:text-[#ff4500]">
            About
          </Link>
          <Link to="/leaderboard" className="transition-colors hover:text-[#ff4500]">
            Leaderboard
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="font-medium text-[#161716]/80 transition-colors hover:text-[#ff4500]"
          >
            Sign Out
          </button>
        </nav>

        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className="inline-flex items-center gap-2 rounded-full border border-[#161716]/15 bg-white/90 py-1.5 pl-2 pr-4 text-xs font-semibold text-[#161716] transition-all hover:border-[#161716] sm:text-sm"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#161716] text-[11px] font-bold text-white">
            {avatarInitial}
          </span>
          <span>{firstName}</span>
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
        </button>
      </header>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#161716]/40"
          />
          <aside className="fixed inset-y-0 left-0 z-10 flex w-64 flex-col bg-[#FAF8F5] p-5 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <img src="/logo.png" alt="IPDC" className="h-8 w-auto object-contain" />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[#161716] hover:bg-[#161716]/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarNav(true)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Layout */}
      <div className="relative z-10 mx-auto max-w-[1340px] px-5 pb-10 pt-2 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:block lg:pt-2">
            {renderSidebarNav(false)}
          </aside>

          {/* Main Dashboard Workspace */}
          <main className="min-w-0">
            {activeTab === "payment" ? (
              <section className="rounded-3xl border border-[#ECE7DE] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.03)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECE7DE] pb-5">
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ff4500]">
                      Team Registration & Payment
                    </span>
                    <h1 className="mt-1 mb-0 text-2xl font-bold tracking-tight text-[#161716]">
                      {registeredTeam
                        ? "Payment Completed · Team Registered"
                        : "Pay Registration Fee to Register Your Team"}
                    </h1>
                    <p className="mt-1 mb-0 text-sm text-[#817f79]">
                      {registeredTeam
                        ? "Your payment proof has been submitted and your team slot is confirmed."
                        : "A team is registered only after completing QR/UPI payment and uploading payment proof."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="rounded-full border border-[#161716]/15 px-4 py-2 text-xs font-semibold text-[#161716] hover:bg-[#FAF8F5]"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                {registeredTeam ? (
                  <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-800">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        <div>
                          <p className="m-0 text-sm font-bold">
                            Team Registered: {registeredTeam.teamName}
                          </p>
                          <p className="mt-0.5 mb-0 text-xs">
                            Registered on {registeredTeam.registeredAt} · Payment Ref:{" "}
                            <strong>{registeredTeam.paymentReference}</strong>
                          </p>
                        </div>
                      </div>

                      <dl className="grid gap-3 sm:grid-cols-2">
                        {[
                          { label: "Team Name", value: registeredTeam.teamName },
                          {
                            label: "Team Format",
                            value:
                              registeredTeam.teamSize === 2
                                ? "2-Member Team"
                                : "1-Member Solo",
                          },
                          {
                            label: "Team Leader",
                            value: `${user.full_name} (${user.email})`,
                          },
                          {
                            label: "Teammate",
                            value:
                              registeredTeam.teamSize === 2
                                ? `${registeredTeam.teammateEmail} (${registeredTeam.teammateUsn})`
                                : "Solo Entry",
                          },
                          { label: "Institution", value: registeredTeam.institution },
                          {
                            label: "Fee Paid",
                            value: `${registeredTeam.amountLabel} · ${registeredTeam.paymentStatus}`,
                          },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] px-4 py-3"
                          >
                            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                              {row.label}
                            </dt>
                            <dd className="mt-1 mb-0 truncate text-sm font-semibold text-[#161716]">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] p-5">
                      <p className="m-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                        Uploaded Payment Proof
                      </p>
                      <p className="mt-1 mb-3 truncate text-xs font-semibold text-[#161716]">
                        {registeredTeam.proofFileName}
                      </p>
                      {registeredTeam.proofPreviewUrl ? (
                        <img
                          src={registeredTeam.proofPreviewUrl}
                          alt="Payment proof"
                          className="max-h-56 w-full rounded-xl border border-[#ECE7DE] bg-white object-contain"
                        />
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="mt-6">
                    {/* 2-Step Gate Indicator */}
                    <div className="mb-6 flex flex-wrap items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                          flowStep === 1
                            ? "bg-[#161716] text-white"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        <span>1. Team Details</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#817f79]" />
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                          flowStep === 2
                            ? "bg-[#ff4500] text-white"
                            : "bg-[#FAF8F5] text-[#817f79]"
                        }`}
                      >
                        {flowStep === 1 ? <Lock className="h-3 w-3" /> : null}
                        <span>2. Pay {paymentConfig.amountLabel} & Register Team</span>
                      </span>
                    </div>

                    {flowStep === 1 ? (
                      <form onSubmit={handleProceedToPayment} className="max-w-2xl space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                              Team Format
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {([2, 1] as const).map((size) => (
                                <button
                                  key={size}
                                  type="button"
                                  onClick={() => {
                                    setTeamSize(size);
                                    setFlowError("");
                                  }}
                                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                                    teamSize === size
                                      ? "border-[#161716] bg-[#161716] text-white"
                                      : "border-[#DCD6CC] bg-[#FAF9F6] text-[#161716]"
                                  }`}
                                >
                                  {size === 2 ? "2 Members (₹300)" : "Solo (₹150)"}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                              Team Name
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Logic Warriors"
                              value={teamName}
                              onChange={(e) => {
                                setTeamName(e.target.value);
                                setFlowError("");
                              }}
                              className="w-full rounded-xl border border-[#DCD6CC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#161716] outline-none focus:border-[#161716]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                            Institution
                          </label>
                          <input
                            type="text"
                            required
                            value={institution}
                            onChange={(e) => {
                              setInstitution(e.target.value);
                              setFlowError("");
                            }}
                            className="w-full rounded-xl border border-[#DCD6CC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#161716] outline-none focus:border-[#161716]"
                          />
                        </div>

                        {teamSize === 2 ? (
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                                Teammate Email
                              </label>
                              <input
                                type="email"
                                required
                                placeholder="partner@gmail.com"
                                value={teammateEmail}
                                onChange={(e) => {
                                  setTeammateEmail(e.target.value);
                                  setFlowError("");
                                }}
                                className="w-full rounded-xl border border-[#DCD6CC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#161716] outline-none focus:border-[#161716]"
                              />
                            </div>
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                                Teammate USN
                              </label>
                              <input
                                type="text"
                                required
                                placeholder="4AL25CS131"
                                value={teammateUsn}
                                onChange={(e) => {
                                  setTeammateUsn(e.target.value.toUpperCase());
                                  setFlowError("");
                                }}
                                className="w-full rounded-xl border border-[#DCD6CC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#161716] outline-none focus:border-[#161716]"
                              />
                            </div>
                          </div>
                        ) : null}

                        {flowError ? (
                          <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
                            {flowError}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-2 rounded-full bg-[#ff4500] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#e03d00]"
                          >
                            <span>Proceed to Payment ({paymentConfig.amountLabel})</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs text-[#817f79]">
                            Team is registered only after payment submission.
                          </span>
                        </div>
                      </form>
                    ) : (
                      <form
                        onSubmit={handleCompletePaymentAndRegister}
                        className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]"
                      >
                        {/* QR / UPI Card */}
                        <div className="flex flex-col items-center rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] p-5 text-center">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ff4500]">
                            Scan & Pay {paymentConfig.amountLabel}
                          </span>
                          <div className="mt-3 flex h-44 w-44 items-center justify-center rounded-2xl border border-[#ECE7DE] bg-white p-3">
                            {paymentConfig.qrImageUrl ? (
                              <img
                                src={paymentConfig.qrImageUrl}
                                alt="UPI Payment QR"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-2 text-[#161716]">
                                <QrCode className="h-28 w-28 stroke-[1.5]" />
                                <span className="font-mono text-[10px] text-[#817f79]">
                                  UPI QR · {paymentConfig.amountLabel}
                                </span>
                              </div>
                            )}
                          </div>
                          <p className="mt-3 mb-0 text-xs font-bold text-[#161716]">
                            {paymentConfig.payeeName}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-[#817f79]">
                              {paymentConfig.payeeUpiId}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              aria-label="Copy UPI ID"
                              className="inline-flex items-center gap-1 rounded-full border border-[#DCD6CC] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#161716] hover:border-[#161716]"
                            >
                              {copiedUpi ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-emerald-600" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Transaction Reference + Screenshot Upload */}
                        <div className="space-y-4">
                          <div className="rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] px-4 py-3 text-xs text-[#161716]">
                            <strong>Team Pending Payment:</strong> {teamName} (
                            {teamSize === 2 ? `Partner: ${teammateUsn}` : "Solo"}) · Fee:{" "}
                            <strong>{paymentConfig.amountLabel}</strong>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                              UPI / Transaction Reference Number
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 432198765432"
                              value={paymentReference}
                              onChange={(e) => {
                                setPaymentReference(e.target.value.toUpperCase());
                                setFlowError("");
                              }}
                              className="w-full rounded-xl border border-[#DCD6CC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#161716] outline-none focus:border-[#161716]"
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-[#161716]">
                              Upload Payment Screenshot
                            </label>
                            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#161716]/25 bg-[#FAF9F6] px-4 py-3 text-xs text-[#161716] hover:border-[#ff4500]">
                              <span className="flex items-center gap-2 truncate font-medium">
                                <Upload className="h-4 w-4 shrink-0 text-[#ff4500]" />
                                <span className="truncate">
                                  {proofFile
                                    ? proofFile.name
                                    : "Choose payment proof image (PNG, JPG, WEBP)"}
                                </span>
                              </span>
                              <span className="shrink-0 rounded-full bg-white px-3 py-1 font-semibold shadow-xs">
                                Browse
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleProofFileChange(e.target.files?.[0] ?? null)
                                }
                                className="hidden"
                              />
                            </label>
                            {proofPreview ? (
                              <div className="mt-2.5 overflow-hidden rounded-xl border border-[#ECE7DE] bg-[#FAF8F5] p-2">
                                <img
                                  src={proofPreview}
                                  alt="Selected payment proof preview"
                                  className="max-h-36 w-full rounded-lg object-contain"
                                />
                              </div>
                            ) : null}
                          </div>

                          {flowError ? (
                            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
                              {flowError}
                            </p>
                          ) : null}

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setFlowStep(1);
                                setFlowError("");
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD6CC] px-4 py-2.5 text-xs font-semibold text-[#161716] hover:bg-[#FAF8F5]"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" />
                              <span>Edit Team</span>
                            </button>
                            <button
                              type="submit"
                              disabled={isSubmitting}
                              className="inline-flex items-center gap-2 rounded-full bg-[#161716] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff4500] disabled:opacity-50"
                            >
                              <span>
                                {isSubmitting
                                  ? "Confirming Payment..."
                                  : "Complete Payment & Register Team"}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </section>
            ) : activeTab === "competitions" ? (
              <div className="space-y-6">
                {renderCompetitionsSection(visibleCompetitions, true)}
              </div>
            ) : activeTab === "profile" ? (
              <section className="rounded-3xl border border-[#ECE7DE] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.03)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECE7DE] pb-5">
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#161716] text-lg font-bold text-white">
                      {avatarInitial}
                      <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                    </div>
                    <div>
                      <h1 className="m-0 text-2xl font-bold tracking-tight text-[#161716]">
                        {user.full_name}
                      </h1>
                      <p className="mt-0.5 mb-0 text-sm text-[#817f79]">
                        {user.department ?? "Debater"} · {user.usn ?? "IPDC Participant"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="rounded-full border border-[#161716]/15 px-4 py-2 text-xs font-semibold text-[#161716] hover:bg-[#FAF8F5]"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    { label: "Full Name", value: user.full_name },
                    { label: "Email Address", value: user.email },
                    { label: "USN", value: user.usn ?? "—" },
                    { label: "Department", value: user.department ?? "—" },
                    { label: "Contact Number", value: user.contact_number ?? "—" },
                    {
                      label: "Team & Payment",
                      value: registeredTeam
                        ? `${registeredTeam.teamName} (Paid)`
                        : "Payment Pending",
                    },
                  ].map((field) => (
                    <div
                      key={field.label}
                      className="rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] px-4 py-3.5"
                    >
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">
                        {field.label}
                      </dt>
                      <dd className="mt-1 mb-0 truncate text-sm font-semibold text-[#161716]">
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : activeTab === "settings" ? (
              <section className="rounded-3xl border border-[#ECE7DE] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.03)] sm:p-8">
                <div className="flex items-center justify-between gap-4 border-b border-[#ECE7DE] pb-5">
                  <div>
                    <h1 className="m-0 text-2xl font-bold tracking-tight text-[#161716]">
                      Account Settings
                    </h1>
                    <p className="mt-1 mb-0 text-sm text-[#817f79]">
                      Manage your payment status, team pairing, and session.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="rounded-full border border-[#161716]/15 px-4 py-2 text-xs font-semibold text-[#161716] hover:bg-[#FAF8F5]"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] p-4">
                    <div>
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        Team & Payment Registration
                      </p>
                      <p className="mt-0.5 mb-0 text-xs text-[#817f79]">
                        {registeredTeam
                          ? `${registeredTeam.teamName} · Ref ${registeredTeam.paymentReference}`
                          : "Payment is required before your team can be registered."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openPaymentFlow}
                      className="rounded-full bg-[#161716] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff4500]"
                    >
                      {registeredTeam ? "View Receipt" : "Pay & Register Team"}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECE7DE] bg-[#FAF8F5] p-4">
                    <div>
                      <p className="m-0 text-sm font-semibold text-[#161716]">
                        Active Session
                      </p>
                      <p className="mt-0.5 mb-0 text-xs text-[#817f79]">
                        Signed in as {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-full border border-[#ba1a1a]/30 px-4 py-2 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ba1a1a]/10"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <>
                {/* Top Hero Row: Welcome Back + Profile Summary Card */}
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px] xl:items-start">
                  <div className="pt-1">
                    <p className="m-0 text-2xl font-medium tracking-tight text-[#161716] sm:text-3xl">
                      Welcome Back,
                    </p>
                    <h1 className="relative mt-0.5 mb-0 inline-block text-4xl font-black tracking-[-0.04em] text-[#000000] sm:text-5xl">
                      {firstName}!
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 220 14"
                        fill="none"
                        className="mt-1 block h-2.5 w-full max-w-[210px]"
                      >
                        <path
                          d="M2 10C58 4 148 2 218 8"
                          stroke="#ff4500"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                    </h1>

                    <p className="mt-2 mb-0 text-sm text-[#6b6963]">
                      Keep debating, keep growing. 🎤
                    </p>

                    {/* Next Competition Pill */}
                    <div className="mt-5 inline-flex max-w-full flex-wrap items-center gap-3 rounded-2xl border border-[#ECE7DE] bg-white px-4 py-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.03)]">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F5] text-[#161716]">
                        <CalendarDays className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-[#817f79]">
                          Next Competition
                        </span>
                        <span className="block truncate text-xs font-bold text-[#161716] sm:text-sm">
                          National Debate Championship 2026
                        </span>
                      </div>
                      <span className="rounded-lg bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#161716]">
                        Dec 03, 2026
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedCompetition(competitions[0])}
                        aria-label="Open next competition details"
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-[#ECE7DE] text-[#817f79] hover:border-[#161716] hover:text-[#161716]"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Right Profile Card */}
                  <div className="rounded-3xl border border-[#ECE7DE] bg-white p-5 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                    <div className="flex items-center gap-3.5">
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#161716] text-base font-bold text-white">
                        {avatarInitial}
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-base font-bold text-[#161716]">
                          {firstName}
                        </p>
                        <p className="mt-0.5 mb-0 truncate text-xs text-[#817f79]">
                          Debater · {user.department || "Participant"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 divide-x divide-[#ECE7DE] rounded-2xl bg-[#FAF8F5] py-2.5 text-center">
                      <div className="px-2">
                        <p className="m-0 flex items-center justify-center gap-1 text-sm font-bold text-[#161716]">
                          <Award className="h-3.5 w-3.5 text-[#ff4500]" />
                          <span>{registeredCount}</span>
                        </p>
                        <p className="mt-0.5 mb-0 text-[10px] text-[#817f79]">
                          Registered
                        </p>
                      </div>
                      <div className="px-2">
                        <p className="m-0 flex items-center justify-center gap-1 text-sm font-bold text-[#161716]">
                          <CalendarDays className="h-3.5 w-3.5 text-[#f59e0b]" />
                          <span>{upcomingCount}</span>
                        </p>
                        <p className="mt-0.5 mb-0 text-[10px] text-[#817f79]">
                          Upcoming
                        </p>
                      </div>
                      <div className="px-2">
                        <p className="m-0 flex items-center justify-center gap-1 text-sm font-bold text-[#161716]">
                          <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{registeredTeam ? "Paid" : "Due"}</span>
                        </p>
                        <p className="mt-0.5 mb-0 text-[10px] text-[#817f79]">
                          Fee
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("profile")}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#161716] py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#ff4500]"
                    >
                      <span>View Profile</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Middle Row: My Competitions + 3 Stacked Summary Cards */}
                <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
                  {renderCompetitionsSection(competitions, false)}

                  {/* 3 Stacked Right Cards: Payment, Active Teams, Upcoming */}
                  <div className="flex flex-col justify-between gap-4">
                    <button
                      type="button"
                      onClick={openPaymentFlow}
                      className="flex w-full items-center justify-between gap-3 rounded-3xl border border-[#ECE7DE] bg-white p-4 text-left shadow-[0_6px_24px_rgba(0,0,0,0.03)] transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            registeredTeam
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-[#ff4500]/10 text-[#ff4500]"
                          }`}
                        >
                          <CreditCard className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="block text-sm font-bold text-[#161716]">
                            {registeredTeam
                              ? `Paid (${registeredTeam.amountLabel})`
                              : `Pay Fee (${paymentConfig.amountLabel})`}
                          </span>
                          <span className="block text-xs text-[#6b6963]">
                            {registeredTeam
                              ? `Ref: ${registeredTeam.paymentReference}`
                              : "Required to register team"}
                          </span>
                        </div>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ECE7DE] text-[#817f79]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={openPaymentFlow}
                      className="flex w-full items-center justify-between gap-3 rounded-3xl border border-[#ECE7DE] bg-white p-4 text-left shadow-[0_6px_24px_rgba(0,0,0,0.03)] transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#6366f1]/10 text-[#6366f1]">
                          <UsersRound className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="text-2xl font-black tracking-tight text-[#161716]">
                            {registeredTeam ? 1 : 0}
                          </span>
                          <span className="ml-2 text-xs font-medium text-[#6b6963]">
                            {registeredTeam ? registeredTeam.teamName : "Active Teams"}
                          </span>
                        </div>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ECE7DE] text-[#817f79]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("competitions")}
                      className="flex w-full items-center justify-between gap-3 rounded-3xl border border-[#ECE7DE] bg-white p-4 text-left shadow-[0_6px_24px_rgba(0,0,0,0.03)] transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f59e0b]/15 text-[#d97706]">
                          <Trophy className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="text-2xl font-black tracking-tight text-[#161716]">
                            {upcomingCount}
                          </span>
                          <span className="ml-2 text-xs font-medium text-[#6b6963]">
                            Upcoming Competitions
                          </span>
                        </div>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ECE7DE] text-[#817f79]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Bottom Row: Recent Activities + Announcements */}
                <div className="mt-6 grid gap-6 xl:grid-cols-2">
                  <section className="rounded-3xl border border-[#ECE7DE] bg-white p-5 shadow-[0_8px_28px_rgba(0,0,0,0.03)] sm:p-6">
                    <h2 className="m-0 flex items-center gap-2.5 text-base font-bold text-[#161716] sm:text-lg">
                      <span className="h-4 w-1 rounded-full bg-[#ff4500]" />
                      <span>Recent Activities</span>
                    </h2>

                    <ul className="mt-4 space-y-3.5">
                      {recentActivities.map((activity) => {
                        const Icon = activity.icon;
                        return (
                          <li
                            key={activity.id}
                            className="flex items-center justify-between gap-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${activity.iconBg}`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              <p className="m-0 truncate text-xs font-medium text-[#161716]/85 sm:text-sm">
                                {activity.text}
                              </p>
                            </div>
                            <span className="shrink-0 text-xs text-[#817f79]">
                              {activity.time}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </section>

                  <section className="rounded-3xl border border-[#ECE7DE] bg-white p-5 shadow-[0_8px_28px_rgba(0,0,0,0.03)] sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="m-0 flex items-center gap-2.5 text-base font-bold text-[#161716] sm:text-lg">
                        <span className="h-4 w-1 rounded-full bg-[#ff4500]" />
                        <span>Announcements</span>
                      </h2>
                      <Link
                        to="/timeline"
                        className="text-xs font-semibold text-[#ff4500] hover:underline"
                      >
                        View All →
                      </Link>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECE7DE] bg-[#FAF9F6] p-4">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff4500]/10 text-[#ff4500]">
                          <Megaphone className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="m-0 text-sm font-bold text-[#161716]">
                            {registeredTeam
                              ? `Team "${registeredTeam.teamName}" Confirmed!`
                              : "Complete Payment to Register Your Team"}
                          </p>
                          <p className="mt-0.5 mb-0 text-xs leading-relaxed text-[#6b6963]">
                            {registeredTeam
                              ? `Payment reference ${registeredTeam.paymentReference} recorded for National Debate Championship 2026.`
                              : "Pay the entry fee via QR/UPI and upload your receipt to finalize team registration."}
                          </p>
                          <p className="mt-1.5 mb-0 flex items-center gap-1.5 text-[11px] text-[#817f79]">
                            <CalendarDays className="h-3 w-3" />
                            <span>Nov 30, 2026</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={openPaymentFlow}
                        className="shrink-0 rounded-full bg-[#161716] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#ff4500]"
                      >
                        {registeredTeam ? "View Receipt →" : "Pay & Register →"}
                      </button>
                    </div>
                  </section>
                </div>
              </>
            )}

            <footer className="mt-10 text-center font-mono text-xs text-[#817f79]">
              Debate, Discuss, Decide.
            </footer>
          </main>
        </div>
      </div>

      {/* Competition Details Modal */}
      {selectedCompetition ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setSelectedCompetition(null)}
            className="fixed inset-0 bg-[#161716]/45"
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#ECE7DE] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#ff4500]">
                  {selectedCompetition.status}
                </span>
                <h3 className="mt-1 mb-0 text-xl font-bold text-[#161716]">
                  {selectedCompetition.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedCompetition(null)}
                className="rounded-full p-1.5 text-[#817f79] hover:bg-[#FAF8F5] hover:text-[#161716]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={selectedCompetition.image}
              alt={selectedCompetition.title}
              className="mt-4 h-40 w-full rounded-2xl object-cover"
            />
            <p className="mt-4 mb-0 text-sm leading-relaxed text-[#6b6963]">
              {selectedCompetition.description}
            </p>
            <div className="mt-4 space-y-1 rounded-2xl bg-[#FAF8F5] p-3.5 text-xs text-[#161716]">
              <p className="m-0">
                <strong>Schedule:</strong> {selectedCompetition.date} at{" "}
                {selectedCompetition.time}
              </p>
              <p className="m-0">
                <strong>Venue:</strong> {selectedCompetition.venue}
              </p>
            </div>
            <div className="mt-5 flex gap-2.5">
              {!registeredTeam && selectedCompetition.id === "ndc-2026" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCompetition(null);
                    openPaymentFlow();
                  }}
                  className="flex-1 rounded-full bg-[#ff4500] py-2.5 text-xs font-semibold text-white hover:bg-[#e03d00]"
                >
                  Pay & Register Team
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedCompetition(null)}
                className="flex-1 rounded-full bg-[#161716] py-2.5 text-xs font-semibold text-white hover:bg-[#333333]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
