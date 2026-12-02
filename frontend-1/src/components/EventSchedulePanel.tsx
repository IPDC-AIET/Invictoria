import { useState } from "react";
import { Coffee, Flag, Trophy } from "lucide-react";
import {
  EVENT_SCHEDULE,
  type ScheduleDay,
  type ScheduleItem,
} from "@/data/eventSchedule";

const KIND_ICON = {
  ceremony: Flag,
  round: Trophy,
  break: Coffee,
} as const;

const KIND_CARD: Record<ScheduleItem["kind"], string> = {
  ceremony:
    "border-[#161716]/10 bg-[#fefcf6] hover:border-[#161716]/25",
  round:
    "border-[#ff4500]/35 bg-[#fff4ed] hover:border-[#ff4500]/60",
  break: "border-dashed border-[#161716]/15 bg-[#fafafa]",
};

const KIND_INDEX: Record<ScheduleItem["kind"], string> = {
  ceremony: "bg-[#161716] text-[#fefcf6]",
  round: "bg-[#ff4500] text-[#111111]",
  break: "bg-[#eae9e5] text-[#62605a]",
};

const KIND_TAG: Record<ScheduleItem["kind"], string> = {
  ceremony: "border-[#161716]/20 bg-transparent text-[#161716]",
  round: "border-[#ff4500] bg-[#ff4500] text-[#111111]",
  break: "border-transparent bg-[#eae9e5] text-[#62605a]",
};

interface EventSchedulePanelProps {
  initialDayId?: ScheduleDay["id"];
  className?: string;
}

export default function EventSchedulePanel({
  initialDayId = "day1",
  className = "",
}: EventSchedulePanelProps) {
  const [activeDayId, setActiveDayId] = useState<ScheduleDay["id"]>(initialDayId);
  const activeDay =
    EVENT_SCHEDULE.find((day) => day.id === activeDayId) ?? EVENT_SCHEDULE[0];

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Event schedule day"
          className="inline-flex rounded-full border border-[#161716]/10 bg-[#eae9e5] p-1"
        >
          {EVENT_SCHEDULE.map((day) => {
            const isActive = day.id === activeDayId;
            return (
              <button
                key={day.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveDayId(day.id)}
                className={`rounded-full px-5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
                  isActive
                    ? "bg-[#161716] text-[#fefcf6]"
                    : "text-[#62605a] hover:text-[#161716]"
                }`}
              >
                {day.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
          {activeDay.date}
        </span>
      </div>

      <div className="mt-5 space-y-3">
        {activeDay.items.map((item) => {
          const Icon = KIND_ICON[item.kind];
          return (
            <article
              key={`${activeDay.id}-${item.index}`}
              className={`grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border px-4 py-3.5 transition-colors sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center ${KIND_CARD[item.kind]}`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold ${KIND_INDEX[item.kind]}`}
                >
                  {item.index}
                </span>
                <span className="mt-2 text-[#817f79]" aria-hidden="true">
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="m-0 text-[15px] font-bold tracking-tight text-[#161716]">
                    {item.title}
                  </h3>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ff4500]">
                    {item.time}
                  </span>
                </div>
                <p className="mt-1 mb-0 text-[13px] leading-relaxed text-[#62605a]">
                  {item.lead ? (
                    <strong className="font-semibold text-[#161716]">
                      {item.lead}
                    </strong>
                  ) : null}
                  {item.lead ? (item.lead.endsWith(".") ? " " : " — ") : null}
                  {item.description}
                </p>
              </div>

              <span
                className={`col-start-2 justify-self-start rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider sm:col-start-3 sm:justify-self-end ${KIND_TAG[item.kind]}`}
              >
                {item.tag}
              </span>
            </article>
          );
        })}
      </div>

      {activeDay.note ? (
        <p className="mt-4 mb-0 rounded-lg border-l-4 border-[#161716] bg-[#161716]/5 px-4 py-3 text-xs leading-relaxed text-[#43413d]">
          <strong className="font-semibold text-[#161716]">Note:</strong>{" "}
          {activeDay.note}
        </p>
      ) : null}
    </div>
  );
}
