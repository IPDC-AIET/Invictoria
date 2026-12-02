import { Link } from "react-router-dom";
import { ArrowRight, Trophy, Users } from "lucide-react";
import { StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import type { VolunteerTeam } from "../services/volunteerApi";

const APPROVAL_TONE: Record<string, StatusTone> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
};

const PAYMENT_TONE: Record<string, StatusTone> = {
  VERIFIED: "success",
  SUBMITTED: "info",
  REJECTED: "danger",
  NOT_SUBMITTED: "neutral",
};

export default function TeamCard({ team }: { team: VolunteerTeam }) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-5 transition-colors hover:bg-[#eae9e5]/55">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#817f79]">
              #{team.identifier}
            </span>
            <h3 className="mt-1 mb-0 truncate text-lg font-bold tracking-tight text-[#161716]">
              {team.name}
            </h3>
            <p className="mt-0.5 mb-0 truncate text-xs text-[#817f79]">
              {team.institution}
            </p>
          </div>
          <StatusPill
            label={team.approval_status}
            tone={APPROVAL_TONE[team.approval_status] ?? "neutral"}
          />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-3">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#817f79]">
              Participants
            </dt>
            <dd className="mt-1 m-0 flex items-center gap-1.5 text-sm font-semibold text-[#161716]">
              <Users className="h-3.5 w-3.5 text-[#ff4500]" />
              {team.team_size} / 2
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#817f79]">
              Total Score
            </dt>
            <dd className="mt-1 m-0 flex items-center gap-1.5 text-sm font-semibold text-[#161716]">
              <Trophy className="h-3.5 w-3.5 text-[#ff4500]" />
              {team.scores_count > 0 ? team.total_score.toFixed(2) : "—"}
            </dd>
          </div>
          <div className="col-span-2 border-t border-[#161716]/10 pt-2">
            <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#817f79]">
              Event &amp; Payment
            </dt>
            <dd className="mt-1 m-0 flex flex-wrap items-center justify-between gap-2 text-xs text-[#161716]">
              <span className="truncate font-semibold">
                {team.event_title ?? "Competition Event"}
              </span>
              <StatusPill
                label={team.payment_status}
                tone={PAYMENT_TONE[team.payment_status] ?? "neutral"}
              />
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-1">
        <span className="truncate text-xs text-[#817f79]">
          Leader: <strong className="text-[#161716]">{team.leader.full_name}</strong>
        </span>
        <Link
          to={`/dashboard/volunteer/teams/${team.id}`}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded bg-[#161716] px-3.5 text-xs font-semibold text-[#fefcf6] transition-colors hover:bg-[#ff4500]"
        >
          <span>Manage team</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
