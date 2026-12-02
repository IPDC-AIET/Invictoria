import type { ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useDashboardSearch } from "./searchContext";
import type {
  ActivityItem,
  NoteItem,
  ProgressItem,
  StatCardData,
  StatusTone,
  TableRow,
} from "./types";

const toneStyles: Record<StatusTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-sky-200 bg-sky-50 text-sky-700",
  neutral: "border-[#161716]/10 bg-[#eae9e5] text-[#161716]",
};

const toneDots: Record<StatusTone, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  info: "bg-sky-500",
  neutral: "bg-[#817f79]",
};

export function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: StatusTone;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneStyles[tone]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${toneDots[tone]}`} />
      {label}
    </span>
  );
}

export function StatCard({ stat }: { stat: StatCardData }) {
  const Icon = stat.icon;
  const TrendIcon =
    stat.trend === "up"
      ? TrendingUp
      : stat.trend === "down"
        ? TrendingDown
        : null;

  return (
    <div className="rounded-xl border border-[#161716]/10 bg-[#fefcf6] p-5 shadow-[0_1px_0_rgba(22,23,22,0.04)] transition-colors hover:border-[#ff4500]/40">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#817f79]">
          {stat.label}
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eae9e5] text-[#161716]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-4 text-3xl font-bold tracking-tight text-[#161716]">
        {stat.value}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-xs text-[#817f79]">
        {TrendIcon ? (
          <TrendIcon
            className={`h-3.5 w-3.5 ${stat.trend === "down" ? "text-red-500" : "text-[#ff4500]"}`}
          />
        ) : null}
        <span>{stat.hint}</span>
      </div>
    </div>
  );
}

export function Panel({
  id,
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-28 min-w-0 rounded-xl border border-[#161716]/10 bg-[#fefcf6] ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#161716]/10 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#161716]">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1 text-xs text-[#817f79]">{subtitle}</p>
          ) : null}
        </div>
        {action ? (
          <span className="rounded-full bg-[#eae9e5] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
            {action}
          </span>
        ) : null}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: TableRow[];
}) {
  const query = useDashboardSearch().trim().toLowerCase();
  const filteredRows = query
    ? rows.filter(
        (row) =>
          row.cells.some((cell) => cell.toLowerCase().includes(query)) ||
          (row.status?.label.toLowerCase().includes(query) ?? false)
      )
    : rows;
  const hasStatus = filteredRows.some((row) => row.status);

  if (filteredRows.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-[#817f79]">
        No matching records found for “{query}”.
      </p>
    );
  }

  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full min-w-[540px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#161716]/10">
            {columns.map((column) => (
              <th
                key={column}
                className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79] first:pl-0"
              >
                {column}
              </th>
            ))}
            {hasStatus ? (
              <th className="px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                Status
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {filteredRows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-[#161716]/5 transition-colors last:border-0 hover:bg-[#fafafa]"
            >
              {row.cells.map((cell, index) => (
                <td
                  key={`${row.id}-${index}`}
                  className={`whitespace-nowrap px-3 py-3.5 text-sm first:pl-0 ${
                    index === 0
                      ? "font-semibold text-[#161716]"
                      : "text-[#817f79]"
                  }`}
                >
                  {cell}
                </td>
              ))}
              {hasStatus ? (
                <td className="px-3 py-3.5 pr-0 text-right">
                  {row.status ? (
                    <StatusPill label={row.status.label} tone={row.status.tone} />
                  ) : (
                    <span className="text-xs text-[#817f79]">—</span>
                  )}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProgressList({ items }: { items: ProgressItem[] }) {
  return (
    <div className="space-y-5">
      {items.map((item) => {
        const width = Math.min(100, Math.max(0, item.progress));
        return (
          <div key={item.label} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-[#161716]">
                {item.label}
              </span>
              <span className="font-mono text-xs text-[#817f79]">
                {item.value}
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-[#eae9e5]"
              role="progressbar"
              aria-label={item.label}
              aria-valuenow={width}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[#ff4500]"
                style={{ width: `${width}%` }}
              />
            </div>
            <p className="text-xs text-[#817f79]">{item.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3">
          <span
            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${toneDots[item.tone]}`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-sm font-semibold text-[#161716]">{item.title}</p>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
                {item.time}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#817f79]">
              {item.detail}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function NoteList({ items }: { items: NoteItem[] }) {
  return (
    <ul className="divide-y divide-[#161716]/10">
      {items.map((item) => (
        <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#eae9e5] text-xs font-bold text-[#161716]">
            {item.tag ? item.tag.slice(0, 2).toUpperCase() : "•"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-snug text-[#161716]">
              {item.title}
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
              {item.meta}
            </p>
          </div>
          {item.tag ? (
            <StatusPill
              label={item.tag}
              tone={
                item.tag.toLowerCase().includes("urgent")
                  ? "danger"
                  : item.tag.toLowerCase().includes("schedule")
                    ? "warning"
                    : "neutral"
              }
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
