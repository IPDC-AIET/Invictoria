export type ScheduleKind = "ceremony" | "round" | "break";

export interface ScheduleItem {
  index: string;
  title: string;
  time: string;
  tag: string;
  description: string;
  /** Bold lead-in shown before the description. */
  lead?: string;
  kind: ScheduleKind;
}

export interface ScheduleDay {
  id: "day1" | "day2";
  label: string;
  date: string;
  items: ScheduleItem[];
  note?: string;
}

export const EVENT_SCHEDULE: ScheduleDay[] = [
  {
    id: "day1",
    label: "Day 1",
    date: "4TH DECEMBER 2026 (FRIDAY)",
    items: [
      {
        index: "01",
        title: "Inauguration Ceremony",
        time: "9:00 AM – 9:45 AM",
        tag: "Ceremony",
        description: "Formal inauguration, welcome address, and event briefing.",
        kind: "ceremony",
      },
      {
        index: "02",
        title: "Events Commence",
        time: "9:00 AM – 9:45 AM",
        tag: "Kickoff",
        description:
          "Official commencement of all 4 Rounds across departments and tracks.",
        kind: "ceremony",
      },
      {
        index: "03",
        title: "Round 1 (Idea Ignition)",
        time: "10:00 AM",
        tag: "Elimination",
        lead: "Elimination Round",
        description:
          "High-intensity individual round evaluating core conceptual and problem-solving fundamentals.",
        kind: "round",
      },
      {
        index: "04",
        title: "Short Break",
        time: "10:00 AM onwards",
        tag: "Intermission",
        description: "Short Break for Participants and track refreshments.",
        kind: "break",
      },
      {
        index: "05",
        title: "Round 2 (Preliminary)",
        time: "Rapid Fire",
        tag: "Preliminary",
        lead: "TECH BLITZ",
        description:
          "Rapid-fire technical elimination challenge testing speed, precision, and quick problem-solving.",
        kind: "round",
      },
      {
        index: "06",
        title: "Lunch Break",
        time: "Midday",
        tag: "Lunch",
        description:
          "Lunch Break for all registered participants, mentors, and organizing staff.",
        kind: "break",
      },
      {
        index: "07",
        title: "Round 3 Continues (Semifinal)",
        time: "The Battle of Brains",
        tag: "Semifinal",
        lead: "CLASH OF CONCEPTS",
        description:
          "In-depth technical semifinal showdown determining the qualified finalists for Day 2.",
        kind: "round",
      },
    ],
    note: "The official names of the 4 Rounds will be finalized and announced prior to the event. Categories include technical quizzes, coding challenges, project showcases, presentations and similar technical activities.",
  },
  {
    id: "day2",
    label: "Day 2",
    date: "5TH DECEMBER 2026 (SATURDAY)",
    items: [
      {
        index: "01",
        title: "Round 4 (Finals)",
        time: "9:00 AM – 11:00 AM",
        tag: "Championship",
        lead: "Championship Final — Tech Knockout.",
        description:
          "The pinnacle championship battle for ultimate technical supremacy.",
        kind: "round",
      },
      {
        index: "02",
        title: "Short Break",
        time: "Post-Finals",
        tag: "Intermission",
        description:
          "Short Break for Participants, Judges deliberation, and score tallying.",
        kind: "break",
      },
      {
        index: "03",
        title: "Valedictory Ceremony",
        time: "Grand Concluding Event",
        tag: "Valedictory",
        description:
          "Prize distribution, formal closing address, trophy awards, and vote of thanks.",
        kind: "ceremony",
      },
    ],
  },
];
