import { useMemo, useState } from "react";
import { Pencil, Search, Trash2, Users } from "lucide-react";
import { StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import type { VolunteerParticipant } from "../services/volunteerApi";

const PAYMENT_TONE: Record<string, StatusTone> = {
  VERIFIED: "success",
  SUBMITTED: "info",
  REJECTED: "danger",
  NOT_SUBMITTED: "neutral",
};

export default function ParticipantTable({
  participants,
  showTeamColumn = true,
  onEdit,
  onDelete,
}: {
  participants: VolunteerParticipant[];
  showTeamColumn?: boolean;
  onEdit: (participant: VolunteerParticipant) => void;
  onDelete: (participant: VolunteerParticipant) => void;
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "LEADER" | "MEMBER_2">("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (roleFilter !== "ALL" && p.role_in_team !== roleFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.usn.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.team_name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [participants, search, roleFilter]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-[#817f79]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, USN, email or ID…"
            aria-label="Search participants"
            className="w-full bg-transparent text-sm text-[#161716] outline-none placeholder:text-[#817f79]"
          />
        </label>
        <select
          aria-label="Filter by team slot"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as "ALL" | "LEADER" | "MEMBER_2")}
          className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none"
        >
          <option value="ALL">All members</option>
          <option value="LEADER">Team Leaders</option>
          <option value="MEMBER_2">Second Members</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Users className="h-6 w-6 text-[#ff4500]" />
          <p className="m-0 text-sm font-semibold text-[#161716]">
            {participants.length === 0
              ? "No participants found"
              : "No matching participants"}
          </p>
          <p className="m-0 text-xs text-[#817f79]">
            {participants.length === 0
              ? "Participants in your assigned teams will appear here."
              : "Try adjusting your search or filter."}
          </p>
        </div>
      ) : (
        <div className="mt-4 -mx-2 overflow-x-auto px-2">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#161716]/10">
                <th className="whitespace-nowrap px-3 py-2.5 pl-0 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                  Participant
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                  USN &amp; Dept
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                  Contact
                </th>
                {showTeamColumn ? (
                  <th className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                    Assigned Team
                  </th>
                ) : null}
                <th className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                  Payment
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#817f79]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={`${p.team_id}-${p.id}`}
                  className="border-b border-[#161716]/5 transition-colors last:border-0 hover:bg-[#fafafa]"
                >
                  <td className="px-3 py-3.5 pl-0">
                    <span className="block text-sm font-semibold text-[#161716]">
                      {p.full_name}
                    </span>
                    <span className="block text-xs text-[#817f79]">{p.email}</span>
                  </td>
                  <td className="px-3 py-3.5 text-xs text-[#817f79]">
                    <span className="font-mono font-semibold text-[#161716]">
                      {p.usn}
                    </span>{" "}
                    · {p.department}
                  </td>
                  <td className="px-3 py-3.5 font-mono text-xs text-[#161716]">
                    {p.contact_number}
                  </td>
                  {showTeamColumn ? (
                    <td className="px-3 py-3.5 text-xs">
                      <span className="block font-semibold text-[#161716]">
                        {p.team_name}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#817f79]">
                        {p.role_in_team === "LEADER" ? "Leader" : "Member 2"}
                      </span>
                    </td>
                  ) : null}
                  <td className="px-3 py-3.5">
                    <StatusPill
                      label={p.payment_status}
                      tone={PAYMENT_TONE[p.payment_status] ?? "neutral"}
                    />
                  </td>
                  <td className="px-3 py-3.5 pr-0 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(p)}
                        className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/15 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#161716] transition-colors hover:bg-[#eae9e5]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(p)}
                        title={
                          p.role_in_team === "LEADER"
                            ? "Team leader cannot be removed directly"
                            : "Remove participant from team"
                        }
                        className="inline-flex h-8 items-center gap-1 rounded border border-[#161716]/15 bg-[#fefcf6] px-2.5 text-xs font-semibold text-[#ba1a1a] transition-colors hover:bg-[#ffdad6]/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
