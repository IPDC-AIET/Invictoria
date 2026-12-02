import { useCallback, useEffect, useState } from "react";
import { useAutoRefreshKey } from "@/hooks/useAutoRefreshKey";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileCheck2,
  FileX2,
  FilterX,
  Loader2,
  Lock,
  ReceiptText,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import type { IconComponent } from "@/components/dashboard/types";
import { AdminButton } from "./components/AdminButton";
import { useDocumentScrollLock } from "./components/useDocumentScrollLock";
import PaymentProofViewer from "./PaymentProofViewer";
import {
  approvePayment,
  fetchPaymentConfigs,
  fetchPaymentCounts,
  fetchPaymentSubmissions,
  isAuthorizedAdmin,
  PaymentApiError,
  rejectPayment,
  updatePaymentConfig,
  type PaymentConfigItem,
  type PaymentCounts,
  type PaymentPage,
} from "./paymentApi";

/**
 * Phase 2 — Payment Approval dashboard (REAL backend integration).
 *
 * Canonical `apps/payments`, `MemberPayment`, `AdminMemberPaymentSerializer`,
 * `IsAdmin`. Verified fields/statuses (NOT assumed). `GET /api/v1/admin/
 * payments`, `GET .../{id}`, `GET .../{id}/proof`, `POST .../approve`,
 * `POST .../reject {reason}`. `SuccessEnvelopeRenderer` `{success,data}`,
 * `PageNumberPagination {count,next,previous,results}` `page`, `?status=`,
 * `?event_id=`, `?payment_type=`, `?search=`. NO mock data, NO fake counts
 * (`—`/real `count` only), NO local mutation, NO fake success. Approve/Reject
 * only when authorized ADMIN + `SUBMITTED`, backend-confirmed, then refresh.
 */
export type PaymentStatus = "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
export type PaymentType = "SOLO" | "PAIR_TOTAL" | "JOINER";

/** Fields from `MemberPaymentSerializer` + `AdminMemberPaymentSerializer`. */
export interface PaymentSubmission {
  id: string;
  payment_type: PaymentType;
  amount_paise: number;
  proof_amount_paise: number;
  currency: string;
  status: PaymentStatus;
  payment_reference: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  proof_url: string | null;
  created_at: string;
  updated_at: string;
  // Admin-only safe identity (minimum backend serializer addition; verified):
  participant_id: string | null;
  participant_name: string | null;
  participant_email: string | null;
  participant_usn: string | null;
  proof_owner_name: string | null;
  team_id: string | null;
  team_name: string | null;
  team_institution: string | null;
}

const PAGE_SIZE = 20;
const STATUS_OPTIONS: { value: PaymentStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
];
const TYPE_OPTIONS: { value: PaymentType | "ALL"; label: string }[] = [
  { value: "ALL", label: "All types" },
  { value: "SOLO", label: "SOLO" },
  { value: "PAIR_TOTAL", label: "PAIR_TOTAL" },
  { value: "JOINER", label: "JOINER" },
];

const STATUS_TONE: Record<PaymentStatus, StatusTone> = {
  SUBMITTED: "warning",
  VERIFIED: "success",
  REJECTED: "danger",
  NOT_SUBMITTED: "neutral",
};
const STATUS_LABEL: Record<PaymentStatus, string> = {
  SUBMITTED: "Submitted · pending",
  VERIFIED: "Verified · approved",
  REJECTED: "Rejected",
  NOT_SUBMITTED: "Not submitted",
};

function formatINR(paise: number | null | undefined, currency = "INR"): string {
  if (paise === null || paise === undefined || Number.isNaN(paise)) return "—";
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", minimumFractionDigits: 2 }).format(paise / 100);
  } catch {
    return `${currency} ${(paise / 100).toFixed(2)}`;
  }
}
function formatDate(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}
const dash = (v: string | null | undefined) => (v && v.trim() ? v : "—");

interface SummaryCard { label: string; value: string | number; hint: string; icon: IconComponent }

function SummaryCardView({ card }: { card: SummaryCard }) {
  const Icon = card.icon;
  return (
    <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">{card.label}</span>
        <Icon className="h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
      </div>
      <div className="mt-4 text-4xl font-bold tracking-tight text-[#161716]">{card.value}</div>
      <div className="mt-2 text-xs leading-relaxed text-[#817f79]">{card.hint}</div>
    </div>
  );
}

export default function PaymentApprovalPage() {
  const [counts, setCounts] = useState<PaymentCounts | null>(null);
  const [page, setPage] = useState<PaymentPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PaymentApiError | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "ALL">("ALL");
  const [typeFilter, setTypeFilter] = useState<PaymentType | "ALL">("ALL");
  const [pageNumber, setPageNumber] = useState(1);

  const [selected, setSelected] = useState<PaymentSubmission | null>(null);
  const { refreshKey, setRefreshKey, autoRefreshRef } = useAutoRefreshKey();
  const [configs, setConfigs] = useState<PaymentConfigItem[]>([]);
  const [editingConfig, setEditingConfig] = useState<PaymentConfigItem | null>(null);
  const [configAmountRupees, setConfigAmountRupees] = useState("");
  const [configPayeeUpi, setConfigPayeeUpi] = useState("");
  const [configPayeeName, setConfigPayeeName] = useState("");
  const [configQrPath, setConfigQrPath] = useState("");
  const [configActive, setConfigActive] = useState(true);
  const [configBusy, setConfigBusy] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  const [confirm, setConfirm] = useState<{ type: "approve" | "reject"; payment: PaymentSubmission } | null>(null);
  useDocumentScrollLock(Boolean(selected || editingConfig || confirm));
  const [rejectReason, setRejectReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Re-evaluate UX-only admin check each render/refresh (backend `IsAdmin` is the real boundary).
  const authorized = isAuthorizedAdmin();

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    // Background/auto refreshes must not flash the loading skeleton.
    const isAutoRefresh = autoRefreshRef.current;
    autoRefreshRef.current = false;
    if (!isAutoRefresh) {
      setLoading(true);
      setError(null);
    }

    const statusParam = statusFilter === "ALL" ? null : statusFilter;
    const typeParam = typeFilter === "ALL" ? null : typeFilter;

    Promise.allSettled([
      fetchPaymentSubmissions(
        { status: statusParam, paymentType: typeParam, search, page: pageNumber },
        controller.signal,
      ),
      fetchPaymentCounts(controller.signal),
      fetchPaymentConfigs(undefined, controller.signal),
    ]).then(([listRes, countsRes, configsRes]) => {
      if (cancelled) return;
      if (listRes.status === "fulfilled") {
        setPage(listRes.value);
        setUnauthorized(false);
        setError(null);
      } else {
        const e = listRes.reason;
        if (e instanceof PaymentApiError && (e.kind === "unauthorized" || e.kind === "forbidden")) {
          setUnauthorized(true); setPage(null);
        } else {
          setError(e instanceof PaymentApiError ? e : new PaymentApiError("network", "Failed to load payments", null));
        }
      }
      if (countsRes.status === "fulfilled") setCounts(countsRes.value);
      else if (countsRes.reason instanceof PaymentApiError && (countsRes.reason.kind === "unauthorized" || countsRes.reason.kind === "forbidden")) setUnauthorized(true);
      if (configsRes.status === "fulfilled") setConfigs(configsRes.value);
      if (!isAutoRefresh) setLoading(false);
    });

    return () => { cancelled = true; controller.abort(); };
  }, [statusFilter, typeFilter, search, pageNumber, refreshKey, autoRefreshRef]);

  const totalPages = page ? Math.max(1, Math.ceil(page.count / PAGE_SIZE)) : 1;
  const results = page?.results ?? [];

  const clearFilters = () => { setSearch(""); setStatusFilter("ALL"); setTypeFilter("ALL"); setPageNumber(1); };
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), [setRefreshKey]);

  const summaryCards: SummaryCard[] = [
    { label: "Total submissions", value: counts ? counts.total : "—", hint: "All payment submissions", icon: ReceiptText },
    { label: "Pending reviews", value: counts ? counts.pending : "—", hint: "Submitted, awaiting review", icon: Clock },
    { label: "Verified payments", value: counts ? counts.verified : "—", hint: "Approved payments", icon: FileCheck2 },
    { label: "Rejected payments", value: counts ? counts.rejected : "—", hint: "Rejected payments", icon: FileX2 },
  ];

  const runAction = useCallback(async () => {
    if (!confirm) return;
    const { type, payment } = confirm;
    if (!authorized || payment.status !== "SUBMITTED") return;
    if (type === "reject" && !rejectReason.trim()) { setActionError("A rejection reason is required."); return; }
    setActionBusy(true); setActionError(null); setActionNotice(null);
    try {
      const decision = type === "approve"
        ? await approvePayment(payment.id)
        : await rejectPayment(payment.id, rejectReason.trim());
      // Backend-confirmed only; no fake local status change.
      setActionNotice(
        type === "approve"
          ? `Backend confirmed: payment ${decision.payment_id} → ${decision.status}${decision.already_verified ? " (already verified)" : ""}.`
          : `Backend confirmed: payment ${decision.payment_id} → ${decision.status}.`,
      );
      setConfirm(null); setRejectReason(""); setSelected(null);
      refresh(); // re-fetch list + summary counts from backend
    } catch (err) {
      setActionError(err instanceof PaymentApiError ? err.message : "Action failed. No changes were made.");
    } finally {
      setActionBusy(false);
    }
  }, [confirm, authorized, rejectReason, refresh]);

  return (
    <section id="payment-approval" className="scroll-mt-28">
      {/* Page heading */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">Admin panel</p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">Payment Approval</h1>
          <p className="mt-3 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">Administrators review submitted payment proofs.</p>
        </div>
        <AdminButton variant="secondary" size="lg" onClick={refresh}>
          <RefreshCw className="h-4 w-4 text-[#ff4500]" aria-hidden="true" /> Refresh
        </AdminButton>
      </header>

      {/* Summary cards — real backend `count`; never fabricated */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((c) => <SummaryCardView key={c.label} card={c} />)}
      </div>

      {/* Authentication / authorization notice */}
      {unauthorized || !authorized ? (
        <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold tracking-tight text-[#161716]">
              {unauthorized ? "Unauthorized" : "Authenticated administrator session required"}
            </p>
            <p className="mt-1 mb-0 text-xs leading-relaxed text-[#817f79]">
              Payment data and actions require an authorized administrator session. This `/admin` preview has no credentials; nothing is bypassed. An `actor_type="admin"` ADMIN or SUPER_ADMIN JWT stored in `invictoria_auth_session` is required by the backend (`IsAdmin`).
            </p>
          </div>
        </div>
      ) : null}

      {actionNotice ? (
        <div role="status" className="mt-4 flex items-start gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
          <p className="m-0 text-sm text-[#161716]">{actionNotice}</p>
        </div>
      ) : null}

      {/* Payment submissions */}
      <div className="mt-6">
        <Panel id="payment-submissions" title="Payment submissions" subtitle="Real submissions from the backend">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-[#817f79]" aria-hidden="true" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPageNumber(1); }}
                placeholder="Search participant, team or payment reference"
                aria-label="Search participant name, team name or payment reference"
                className="w-full bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79]"
              />
            </label>
            <label className="text-xs text-[#817f79]">
              <span className="sr-only">Status filter</span>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as PaymentStatus | "ALL"); setPageNumber(1); }}
                className="h-10 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
              >
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label className="text-xs text-[#817f79]">
              <span className="sr-only">Payment type filter</span>
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as PaymentType | "ALL"); setPageNumber(1); }}
                className="h-10 rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
              >
                {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <AdminButton variant="outline" size="lg" onClick={clearFilters}>
              <FilterX className="h-4 w-4 text-[#817f79]" aria-hidden="true" /> Clear filters
            </AdminButton>
          </div>

          {/* States */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]"><Loader2 className="h-4 w-4 animate-spin" /> Loading payments…</div>
          ) : unauthorized ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <Lock className="h-6 w-6 text-[#ff4500]" />
              <p className="m-0 text-sm font-semibold text-[#161716]">Unauthorized</p>
              <p className="m-0 max-w-md text-xs text-[#817f79]">An authenticated administrator session is required to view payment submissions.</p>
            </div>
          ) : error ? (
            <div role="alert" className="flex flex-col items-center gap-2 py-12 text-center">
              <AlertCircle className="h-6 w-6 text-[#ba1a1a]" />
              <p className="m-0 text-sm font-semibold text-[#161716]">Could not load payments</p>
              <p className="m-0 max-w-md text-xs text-[#817f79]">{error.message}</p>
              <button type="button" onClick={refresh} className="mt-2 inline-flex h-9 items-center gap-2 rounded-md border border-[#161716]/10 bg-[#fefcf6] px-3 text-xs font-semibold text-[#161716] hover:bg-[#eae9e5]"><RefreshCw className="h-3.5 w-3.5" /> Retry</button>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <ClipboardCheck className="h-6 w-6 text-[#ff4500]" />
              <p className="m-0 text-sm font-semibold text-[#161716]">No payment submissions</p>
              <p className="m-0 max-w-md text-xs text-[#817f79]">
                No payments match your current filters. A payment appears here only after a participant
                submits proof through the site while signed in. This list refreshes automatically every
                10 seconds.
              </p>
              {statusFilter === "ALL" && typeFilter === "ALL" && !search.trim() ? (
                <p className="m-0 max-w-md text-xs text-[#817f79]">
                  If a participant says they paid but no row appears, their proof never reached the
                  server. Ask them to sign in again and resubmit the payment reference and screenshot.
                </p>
              ) : null}
            </div>
          ) : (
            <>
              {/* Professional responsive table */}
              <div className="mt-4 -mx-2 overflow-x-auto px-2">
                <table className="w-full min-w-[820px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#161716]/10">
                      {["Payment ID", "Participant / Team", "Payment reference", "Payment type", "Submitted amount", "Submission date", "Payment status", "Action"].map((h) => (
                        <th key={h} className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((p) => (
                      <tr key={p.id} className="border-b border-[#161716]/5 transition-colors last:border-0 hover:bg-[#fafafa]">
                        <td className="px-3 py-3.5 align-top text-xs font-mono text-[#161716] first:pl-0">{p.id.slice(0, 8)}…</td>
                        <td className="px-3 py-3.5 align-top">
                          <span className="block text-sm font-semibold text-[#161716]">{dash(p.participant_name)}</span>
                          <span className="block text-xs text-[#817f79]">{dash(p.team_name)}{p.team_institution ? ` · ${p.team_institution}` : ""}</span>
                        </td>
                        <td className="px-3 py-3.5 align-top text-sm text-[#817f79]">{dash(p.payment_reference)}</td>
                        <td className="px-3 py-3.5 align-top text-sm text-[#161716]">{p.payment_type}</td>
                        <td className="px-3 py-3.5 align-top text-sm font-semibold text-[#161716]">{formatINR(p.proof_amount_paise ?? p.amount_paise, p.currency)}</td>
                        <td className="px-3 py-3.5 align-top text-sm text-[#817f79]">{formatDate(p.submitted_at ?? p.created_at)}</td>
                        <td className="px-3 py-3.5 align-top"><StatusPill label={STATUS_LABEL[p.status]} tone={STATUS_TONE[p.status]} /></td>
                        <td className="px-3 py-3.5 align-top pr-0">
                          <AdminButton variant="outline" size="md" onClick={() => setSelected(p)}>View details</AdminButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination — backend `PageNumberPagination` `count`/`page` */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
                <span className="font-mono text-[11px] text-[#817f79]">{page?.count ?? 0} total · page {pageNumber} of {totalPages}</span>
                <div className="flex items-center gap-2">
                  <AdminButton variant="outline" size="md" onClick={() => setPageNumber((n) => Math.max(1, n - 1))} disabled={pageNumber <= 1}><ChevronLeft className="h-4 w-4" /> Prev</AdminButton>
                  <AdminButton variant="outline" size="md" onClick={() => setPageNumber((n) => Math.min(totalPages, n + 1))} disabled={pageNumber >= totalPages}>Next <ChevronRight className="h-4 w-4" /></AdminButton>
                </div>
              </div>
            </>
          )}
        </Panel>
      </div>

      {/* Payment detail side panel */}
      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#161716]/40" onClick={() => setSelected(null)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Payment detail"
            data-lenis-prevent=""
            className="h-full w-full max-w-md overflow-y-auto overscroll-contain border-l border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#161716]/10 pb-4">
              <h2 className="m-0 text-lg font-bold tracking-tight text-[#161716]">Payment detail</h2>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="rounded-md p-2 text-[#161716] hover:bg-[#eae9e5]"><X className="h-4 w-4" /></button>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm">
              <DetailRow label="Payment ID" value={selected.id} mono />
              <DetailRow label="Participant" value={`${dash(selected.participant_name)}${selected.participant_email ? ` · ${selected.participant_email}` : ""}${selected.participant_usn ? ` · ${selected.participant_usn}` : ""}`} />
              <DetailRow label="Team" value={`${dash(selected.team_name)}${selected.team_institution ? ` · ${selected.team_institution}` : ""}`} />
              <DetailRow label="Payment type" value={selected.payment_type} />
              <DetailRow label="Amount" value={`${formatINR(selected.amount_paise, selected.currency)} · proof ${formatINR(selected.proof_amount_paise, selected.currency)} · ${selected.currency}`} />
              <DetailRow label="Payment reference" value={dash(selected.payment_reference)} />
              <DetailRow label="Submitted date" value={formatDate(selected.submitted_at ?? selected.created_at)} />
              <DetailRow label="Current payment status" value={STATUS_LABEL[selected.status]} />
              <DetailRow label="Reviewed at" value={formatDate(selected.reviewed_at)} />
              {selected.status === "REJECTED" && selected.rejection_reason ? <DetailRow label="Rejection reason" value={selected.rejection_reason} /> : null}
              <DetailRow label="Proof owner" value={dash(selected.proof_owner_name)} />
            </dl>

            {/* Payment proof */}
            <div className="mt-5 border-t border-[#161716]/10 pt-5">
              <p className="m-0 mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">Payment proof</p>
              <PaymentProofViewer paymentId={selected.id} hasProof={!!selected.proof_url} proofLabel={`Payment proof · ${selected.participant_name ?? selected.id}`} />
            </div>

            {/* Approve / Reject — only authorized administrator + SUBMITTED + real endpoint; no fake success */}
            <div className="mt-5 border-t border-[#161716]/10 pt-5">
              {selected.status === "SUBMITTED" && authorized ? (
                <div className="flex flex-wrap items-center gap-2">
                  <AdminButton variant="approve" size="lg" onClick={() => { setConfirm({ type: "approve", payment: selected }); setActionError(null); }}><FileCheck2 className="h-4 w-4 text-[#ff4500]" /> Approve</AdminButton>
                  <AdminButton variant="destructive" size="lg" onClick={() => { setConfirm({ type: "reject", payment: selected }); setRejectReason(""); setActionError(null); }}><FileX2 className="h-4 w-4" /> Reject</AdminButton>
                </div>
              ) : (
                <p className="m-0 text-xs text-[#817f79]">
                  {selected.status !== "SUBMITTED"
                    ? `Only SUBMITTED payments can be reviewed. This payment is ${selected.status}.`
                    : "An authenticated administrator session is required to approve or reject."}
                </p>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Confirmation dialog */}
      {confirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4" onClick={() => !actionBusy && setConfirm(null)}>
          <div role="dialog" aria-modal="true" aria-label={confirm.type === "approve" ? "Confirm approval" : "Confirm rejection"} data-lenis-prevent="" className="max-h-[90vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">{confirm.type === "approve" ? "Approve payment?" : "Reject payment?"}</h3>
            <p className="mt-2 text-sm text-[#817f79]">
              {confirm.type === "approve"
                ? `Mark payment ${confirm.payment.id} as VERIFIED. This is sent to the backend; nothing changes until it confirms.`
                : `Mark payment ${confirm.payment.id} as REJECTED. A rejection reason is required.`}
            </p>
            {confirm.type === "reject" ? (
              <label className="mt-3 block">
                <span className="text-xs font-semibold text-[#161716]">Rejection reason (required)</span>
                <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} maxLength={500} rows={3} placeholder="Why is this proof rejected?" className="mt-1 w-full rounded-md border border-[#161716]/10 bg-[#fafafa] px-3 py-2 text-sm text-[#161716] outline-none" />
              </label>
            ) : null}
            {actionError ? <p role="alert" className="mt-3 text-xs font-semibold text-[#ba1a1a]">{actionError}</p> : null}
            <div className="mt-4 flex items-center justify-end gap-2">
              <AdminButton variant="outline" size="lg" onClick={() => setConfirm(null)} disabled={actionBusy}>Cancel</AdminButton>
              <AdminButton
                variant={confirm.type === "approve" ? "primary" : "destructive-solid"}
                size="lg"
                accentDot={confirm.type === "approve"}
                loading={actionBusy}
                onClick={runAction}
                disabled={confirm.type === "reject" && !rejectReason.trim()}
              >
                {confirm.type === "approve" ? "Approve" : "Reject"}
              </AdminButton>
            </div>
          </div>
        </div>
      ) : null}

      {/* Payment Fee & UPI Configuration (backed by /api/v1/admin/payment-config) */}
      <div className="mt-6">
        <Panel
          id="payment-config"
          title="Payment QR & Fee Configuration"
          subtitle="Server-owned payment tiers for the active competition event"
          action={`${configs.length} tiers`}
        >
          {configs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#817f79]">
              {unauthorized || !authorized
                ? "Sign in as an administrator to view and update payment tier configurations."
                : "No payment configurations found for the active event."}
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {configs.map((cfg) => (
                <div
                  key={cfg.id}
                  className="flex flex-col justify-between rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ff4500]">
                        {cfg.payment_type}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#161716]">
                        {formatINR(cfg.amount_paise, cfg.currency)}
                      </span>
                    </div>
                    <p className="m-0 mt-2 text-sm font-semibold text-[#161716]">
                      {cfg.payee_name}
                    </p>
                    <p className="m-0 font-mono text-xs text-[#817f79]">
                      {cfg.payee_upi_id}
                    </p>
                    <p className="m-0 mt-1 text-[11px] text-[#817f79]">
                      {cfg.event_title}
                    </p>
                  </div>
                  <div className="mt-3 flex justify-end border-t border-[#161716]/10 pt-3">
                    <AdminButton
                      variant="outline"
                      size="sm"
                      disabled={!authorized}
                      onClick={() => {
                        setEditingConfig(cfg);
                        setConfigAmountRupees(String(cfg.amount_paise / 100));
                        setConfigPayeeUpi(cfg.payee_upi_id ?? "");
                        setConfigPayeeName(cfg.payee_name ?? "");
                        setConfigQrPath("");
                        setConfigActive(true);
                        setConfigError(null);
                      }}
                    >
                      Edit Config
                    </AdminButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {editingConfig ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
          onClick={() => !configBusy && setEditingConfig(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingConfig.payment_type} config`}
            data-lenis-prevent=""
            className="max-h-[90vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#161716]/10 pb-3">
              <h3 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
                Edit {editingConfig.payment_type} Tier
              </h3>
              <button
                type="button"
                disabled={configBusy}
                onClick={() => setEditingConfig(null)}
                aria-label="Close"
                className="inv-btn inv-btn--ghost inv-btn--icon"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Fee Amount ({editingConfig.currency}) *
                </span>
                <input
                  type="number"
                  min={1}
                  step="1"
                  value={configAmountRupees}
                  onChange={(e) => setConfigAmountRupees(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Payee Name *
                </span>
                <input
                  value={configPayeeName}
                  onChange={(e) => setConfigPayeeName(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  Payee UPI ID *
                </span>
                <input
                  value={configPayeeUpi}
                  onChange={(e) => setConfigPayeeUpi(e.target.value)}
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-sm text-[#161716]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#161716]">
                  QR Image Path (optional override)
                </span>
                <input
                  value={configQrPath}
                  onChange={(e) => setConfigQrPath(e.target.value)}
                  placeholder="Leave blank to keep existing QR path"
                  className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 font-mono text-xs text-[#161716]"
                />
              </label>
              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#161716]">
                <input
                  type="checkbox"
                  checked={configActive}
                  onChange={(e) => setConfigActive(e.target.checked)}
                  className="h-4 w-4 accent-[#ff4500]"
                />
                Configuration active
              </label>
              {configError ? (
                <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
                  {configError}
                </p>
              ) : null}
              <div className="flex justify-end gap-2 border-t border-[#161716]/10 pt-4">
                <AdminButton
                  variant="outline"
                  size="lg"
                  disabled={configBusy}
                  onClick={() => setEditingConfig(null)}
                >
                  Cancel
                </AdminButton>
                <AdminButton
                  variant="primary"
                  size="lg"
                  accentDot
                  loading={configBusy}
                  onClick={async () => {
                    const amount = Number(configAmountRupees);
                    if (Number.isNaN(amount) || amount <= 0) {
                      setConfigError("Enter a valid positive fee amount.");
                      return;
                    }
                    if (!configPayeeName.trim() || !configPayeeUpi.trim()) {
                      setConfigError("Payee name and UPI ID are required.");
                      return;
                    }
                    setConfigBusy(true);
                    setConfigError(null);
                    try {
                      await updatePaymentConfig(editingConfig.id, {
                        amount_paise: Math.round(amount * 100),
                        payee_name: configPayeeName.trim(),
                        payee_upi_id: configPayeeUpi.trim(),
                        is_active: configActive,
                        ...(configQrPath.trim()
                          ? { qr_image_path: configQrPath.trim() }
                          : {}),
                      });
                      setActionNotice(
                        `Updated ${editingConfig.payment_type} payment configuration.`,
                      );
                      setEditingConfig(null);
                      refresh();
                    } catch (err) {
                      setConfigError(
                        err instanceof PaymentApiError
                          ? err.message
                          : "Could not update payment configuration.",
                      );
                    } finally {
                      setConfigBusy(false);
                    }
                  }}
                >
                  Save Config
                </AdminButton>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-lg border border-[#161716]/10 bg-[#fafafa] px-3 py-2">
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#817f79]">{label}</dt>
      <dd className={`mt-1 m-0 text-[#161716] ${mono ? "font-mono text-xs" : "text-sm font-semibold"}`}>{value}</dd>
    </div>
  );
}
