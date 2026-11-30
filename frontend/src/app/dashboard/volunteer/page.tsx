import type { Metadata } from "next";
import DashboardShell from "@/components/dashboard/DashboardShell";
import {
  VOLUNTEER_ANNOUNCEMENTS,
  VOLUNTEER_SCHEDULE,
  VOLUNTEER_SCORES,
  VOLUNTEER_STATS,
  VOLUNTEER_TEAMS,
} from "@/components/dashboard/mockData";
import {
  DataTable,
  NoteList,
  Panel,
  StatCard,
} from "@/components/dashboard/ui";

export const metadata: Metadata = {
  title: "Volunteer Dashboard | Invictoria",
  description:
    "Assigned teams, score entry queue and event schedule for volunteers.",
};

export default function VolunteerDashboardPage() {
  return (
    <DashboardShell role="volunteer">
      <div
        id="overview"
        className="grid scroll-mt-28 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {VOLUNTEER_STATS.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="teams"
          title="Assigned teams"
          subtitle="Teams under your coordination"
          action="8 assigned"
        >
          <DataTable
            columns={["Team", "Event", "Slots", "Check-in"]}
            rows={VOLUNTEER_TEAMS}
          />
        </Panel>

        <Panel
          id="schedule"
          title="Today's schedule"
          subtitle="Your next check-in and scoring slots"
          action="3 slots"
        >
          <NoteList items={VOLUNTEER_SCHEDULE} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="scores"
          title="Score entry queue"
          subtitle="Round scores waiting to be saved"
          action="5 to enter"
        >
          <DataTable
            columns={["Team", "Round", "Due", "Points"]}
            rows={VOLUNTEER_SCORES}
          />
        </Panel>

        <Panel
          id="announcements"
          title="Event updates"
          subtitle="Latest posts from the operations team"
        >
          <NoteList items={VOLUNTEER_ANNOUNCEMENTS} />
        </Panel>
      </div>
    </DashboardShell>
  );
}
