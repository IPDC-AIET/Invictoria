import { CalendarDays, ClipboardList, Users, UsersRound } from "lucide-react";
import type { IconComponent } from "@/components/dashboard/types";
import type { VolunteerDashboardStats } from "../services/volunteerApi";

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: IconComponent;
}) {
  return (
    <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5 transition-colors hover:border-[#ff4500]/40">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#817f79]">
          {label}
        </span>
        <Icon className="h-5 w-5 shrink-0 text-[#ff4500]" aria-hidden="true" />
      </div>
      <div className="mt-4 text-4xl font-bold tracking-tight text-[#161716]">
        {value}
      </div>
      <div className="mt-2 text-xs leading-relaxed text-[#817f79]">{hint}</div>
    </div>
  );
}

export default function OverviewCards({
  stats,
  loading = false,
}: {
  stats: VolunteerDashboardStats | null;
  loading?: boolean;
}) {
  const val = (n?: number) => (loading || !stats ? "—" : n ?? 0);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Assigned Teams"
        value={val(stats?.total_assigned_teams)}
        hint="Teams currently under your coordination"
        icon={UsersRound}
      />
      <MetricCard
        label="Participants"
        value={val(stats?.total_participants)}
        hint="Total members across assigned teams"
        icon={Users}
      />
      <MetricCard
        label="Events Handled"
        value={val(stats?.total_events)}
        hint={`${val(stats?.active_rounds_count)} active scoring round${stats?.active_rounds_count === 1 ? "" : "s"}`}
        icon={CalendarDays}
      />
      <MetricCard
        label="Scores Recorded"
        value={val(stats?.total_scores_recorded)}
        hint="Criteria entries saved for assigned teams"
        icon={ClipboardList}
      />
    </div>
  );
}
