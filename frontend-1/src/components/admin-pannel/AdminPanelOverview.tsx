import { CalendarDays, ReceiptText, Trophy, Users, UsersRound } from "lucide-react";
import { Panel } from "@/components/dashboard/ui";
import type { IconComponent } from "@/components/dashboard/types";
import { ADMIN_PANEL_OVERVIEW } from "./adminPannel.constants";

/**
 * Admin Dashboard Overview — information architecture unchanged; theme
 * matched to the actual Invictoria public website.
 *
 * Design language: warm ivory `#fefcf6`, near-black `#161716`, orange-red
 * `#ff4500` accent (selective, restrained), muted `#817f79`, hairline
 * `#161716/10`, consistent `rounded-xl`, Gt Standard (set by shell), bold
 * black headings + tight tracking + 0.01em label tracking, clean spacing.
 * No excessive grey surfaces or grey icon tiles.
 *
 * NOTHING is connected (frontend-only phase): metric values are an em dash
 * (`—`), hints honestly say "Awaiting connection", lists are honest empty
 * states. No fabricated stats/records/rankings/charts; no fake buttons; no
 * APIs; no new fonts. Existing `Panel` reused; `StatCard` not modified.
 */
const AWAITING = "Awaiting connection";

interface SummaryCard {
  label: string;
  value: string;
  hint: string;
  icon: IconComponent;
}

const SUMMARY_CARDS: SummaryCard[] = [
  { label: "Total Members", value: "—", hint: `Member count · ${AWAITING}`, icon: Users },
  { label: "Total Teams", value: "—", hint: `Team count · ${AWAITING}`, icon: UsersRound },
  { label: "Pending Payments", value: "—", hint: `Payments awaiting review · ${AWAITING}`, icon: ReceiptText },
  { label: "Active Rounds", value: "—", hint: `Active competition rounds · ${AWAITING}`, icon: CalendarDays },
];

/** Invictoria summary card — warm ivory, hairline border, `#ff4500` icon, prominent value. */
function SummaryCard({ card }: { card: SummaryCard }) {
  const Icon = card.icon;
  return (
    <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
          {card.label}
        </span>
        <Icon className="h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
      </div>
      <div className="mt-4 text-4xl font-bold tracking-tight text-[#161716]">
        {card.value}
      </div>
      <div className="mt-2 text-xs leading-relaxed text-[#817f79]">{card.hint}</div>
    </div>
  );
}

/** Minimal honest empty state — no grey tile; `#ff4500` icon; readable copy. */
function EmptyPanelState({
  icon: Icon,
  title,
  body,
}: {
  icon: IconComponent;
  title: string;
  body: string;
}) {
  return (
    <div className="flex items-start gap-3 py-1">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
      <div className="min-w-0">
        <p className="m-0 text-sm font-semibold tracking-tight text-[#161716]">{title}</p>
        <p className="mt-1 mb-0 max-w-xl text-xs leading-relaxed text-[#817f79]">{body}</p>
      </div>
    </div>
  );
}

export default function AdminPanelOverview() {
  return (
    <section id="overview" className="scroll-mt-28">
      {/* A. Page heading */}
      <header className="mb-6 max-w-2xl">
        <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
          {ADMIN_PANEL_OVERVIEW.eyebrow}
        </p>
        <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
          {ADMIN_PANEL_OVERVIEW.title}
        </h1>
        <p className="mt-3 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
          {ADMIN_PANEL_OVERVIEW.subtitle}
        </p>
      </header>

      {/* B. Four summary / statistic cards — `—` for unavailable values; nothing fabricated */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SUMMARY_CARDS.map((card) => (
          <SummaryCard key={card.label} card={card} />
        ))}
      </div>

      {/* C. Payment Approvals — prominent full-width panel; no approval functionality */}
      <div className="mt-6">
        <Panel
          id="payment-approvals"
          title="Payment Approvals"
          subtitle="Payment submissions awaiting admin review"
        >
          <EmptyPanelState
            icon={ReceiptText}
            title="No payment records to review"
            body="Payment records will appear here when the payment data source is connected. Payment approval is not available in this phase."
          />
        </Panel>
      </div>

      {/* D + E. Members & Leaderboard — side by side where space permits; honest empty states */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel id="members" title="Members" subtitle="Member overview">
          <EmptyPanelState
            icon={Users}
            title="No member data yet"
            body="Member information will appear here when member data is connected. Member management is not available in this phase."
          />
        </Panel>

        <Panel id="leaderboard" title="Leaderboard" subtitle="Competition standings overview">
          <EmptyPanelState
            icon={Trophy}
            title="No leaderboard data yet"
            body="Competition standings will appear here when leaderboard data is connected. This uses the existing leaderboard; no separate system is created."
          />
        </Panel>
      </div>
    </section>
  );
}
