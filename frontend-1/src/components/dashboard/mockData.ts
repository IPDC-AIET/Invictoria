import {
  Activity,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Megaphone,
  ReceiptText,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  UserCog,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import type {
  ActivityItem,
  DashboardRole,
  NavItem,
  NoteItem,
  ProgressItem,
  RoleOption,
  StatCardData,
  TableRow,
} from "./types";

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "super-admin",
    label: "Super Admin",
    badge: "SA",
    description: "Full platform control",
    href: "/dashboard/super-admin",
    icon: ShieldCheck,
  },
  {
    id: "admin",
    label: "Admin",
    badge: "AD",
    description: "Reviews and approvals",
    href: "/dashboard/admin",
    icon: UserCog,
  },
  {
    id: "volunteer",
    label: "Volunteer",
    badge: "VO",
    description: "Teams and scoring",
    href: "/dashboard/volunteer",
    icon: UsersRound,
  },
];

export const ROLE_META: Record<
  DashboardRole,
  {
    label: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    initials: string;
    notifications: number;
  }
> = {
  user: {
    label: "Participant",
    eyebrow: "Participant portal · IPDC 2026",
    title: "Welcome back",
    subtitle:
      "Review your registration profile, check team status, and follow upcoming competition rounds.",
    initials: "US",
    notifications: 2,
  },
  "super-admin": {
    label: "Super Admin",
    eyebrow: "Platform control · All events",
    title: "Good morning, Super Admin",
    subtitle:
      "A complete view of users, teams, revenue and platform activity across Invictoria.",
    initials: "SA",
    notifications: 4,
  },
  admin: {
    label: "Admin",
    eyebrow: "Operations · Review queue",
    title: "Good morning, Admin",
    subtitle:
      "Clear the review queue, verify teams and keep announcements on schedule.",
    initials: "AD",
    notifications: 6,
  },
  volunteer: {
    label: "Volunteer",
    eyebrow: "Field operations · Assigned teams",
    title: "Good morning, Volunteer",
    subtitle:
      "Check in your assigned teams, enter round scores and share event updates.",
    initials: "VO",
    notifications: 3,
  },
};

export const NAV_ITEMS: Record<DashboardRole, NavItem[]> = {
  user: [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "My profile", href: "#profile", icon: User },
    { label: "Team & payment", href: "#team", icon: UsersRound },
    { label: "Schedule", href: "#schedule", icon: CalendarDays },
    { label: "Announcements", href: "#announcements", icon: Megaphone, badge: 2 },
  ],
  "super-admin": [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Users", href: "#users", icon: Users },
    { label: "Teams", href: "#teams", icon: UsersRound },
    { label: "Revenue", href: "#revenue", icon: Wallet },
    { label: "Activity", href: "#activity", icon: Activity },
    { label: "Settings", href: "#", icon: Settings, soon: true },
  ],
  admin: [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Payment reviews", href: "#payments", icon: ReceiptText },
    { label: "Team approvals", href: "#teams", icon: ClipboardCheck },
    { label: "Announcements", href: "#announcements", icon: Megaphone },
    { label: "Activity", href: "#activity", icon: Activity },
  ],
  volunteer: [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Assigned teams", href: "#teams", icon: UsersRound },
    { label: "Score entry", href: "#scores", icon: ClipboardList },
    { label: "Schedule", href: "#schedule", icon: CalendarDays },
    { label: "Announcements", href: "#announcements", icon: Megaphone },
  ],
};

export const SUPER_ADMIN_STATS: StatCardData[] = [
  {
    label: "Total users",
    value: "1,284",
    hint: "+12.4% this month",
    trend: "up",
    icon: Users,
  },
  {
    label: "Registered teams",
    value: "318",
    hint: "42 awaiting review",
    trend: "up",
    icon: UsersRound,
  },
  {
    label: "Live events",
    value: "6",
    hint: "3 starting this week",
    trend: "flat",
    icon: CalendarDays,
  },
  {
    label: "Confirmed revenue",
    value: "₹2.4L",
    hint: "+8.2% vs last fest",
    trend: "up",
    icon: Wallet,
  },
];

export const SUPER_ADMIN_USERS: TableRow[] = [
  {
    id: "u-1",
    cells: ["Aarav Sharma", "4PS23CS001 · CSE", "PARTICIPANT", "12 Nov 2026"],
    status: { label: "Active", tone: "success" },
  },
  {
    id: "u-2",
    cells: ["Meera Iyer", "4PS23ISE014 · ISE", "VOLUNTEER", "10 Nov 2026"],
    status: { label: "Active", tone: "success" },
  },
  {
    id: "u-3",
    cells: ["Rohan Das", "4PS23ECE022 · ECE", "USER", "09 Nov 2026"],
    status: { label: "Eligible", tone: "info" },
  },
  {
    id: "u-4",
    cells: ["Sana Qureshi", "4PS23AIML008 · AIML", "USER", "08 Nov 2026"],
    status: { label: "Eligible", tone: "info" },
  },
];

export const SUPER_ADMIN_TEAMS: TableRow[] = [
  {
    id: "t-1",
    cells: ["Logic Warriors", "Technical Debate", "2 / 2", "₹1,000"],
    status: { label: "Paid", tone: "success" },
  },
  {
    id: "t-2",
    cells: ["The Pivot", "Hackathon", "1 / 2", "₹1,500"],
    status: { label: "Pending", tone: "warning" },
  },
  {
    id: "t-3",
    cells: ["Byte Sized", "Technical Debate", "2 / 2", "₹1,000"],
    status: { label: "Paid", tone: "success" },
  },
  {
    id: "t-4",
    cells: ["Null Pointers", "Quiz Sprint", "1 / 2", "₹500"],
    status: { label: "Failed", tone: "danger" },
  },
];

export const SUPER_ADMIN_PROGRESS: ProgressItem[] = [
  {
    label: "Registrations this week",
    value: "86 / 120",
    detail: "Weekly target",
    progress: 72,
  },
  {
    label: "Payments approved",
    value: "142 / 168",
    detail: "84% of submissions reviewed",
    progress: 84,
  },
  {
    label: "Volunteer coverage",
    value: "18 / 24",
    detail: "6 teams still unassigned",
    progress: 75,
  },
];

export const SUPER_ADMIN_ACTIVITY: ActivityItem[] = [
  {
    id: "a-1",
    title: "New team registered",
    detail: "Logic Warriors joined Technical Debate",
    time: "4 min ago",
    tone: "success",
  },
  {
    id: "a-2",
    title: "Volunteer promoted",
    detail: "Meera Iyer is now a volunteer",
    time: "28 min ago",
    tone: "info",
  },
  {
    id: "a-3",
    title: "Payment proof rejected",
    detail: "Null Pointers · needs a clearer image",
    time: "1 hr ago",
    tone: "danger",
  },
  {
    id: "a-4",
    title: "Round published",
    detail: "Hackathon · Round 2 is now live",
    time: "3 hrs ago",
    tone: "warning",
  },
];

export const ADMIN_STATS: StatCardData[] = [
  {
    label: "Payments to review",
    value: "14",
    hint: "6 uploaded today",
    trend: "up",
    icon: ReceiptText,
  },
  {
    label: "Teams awaiting approval",
    value: "9",
    hint: "3 submitted this hour",
    trend: "up",
    icon: ClipboardCheck,
  },
  {
    label: "Confirmed revenue",
    value: "₹1.8L",
    hint: "Across 142 teams",
    trend: "up",
    icon: Wallet,
  },
  {
    label: "Published events",
    value: "5",
    hint: "2 registrations open",
    trend: "flat",
    icon: CalendarDays,
  },
];

export const ADMIN_PAYMENTS: TableRow[] = [
  {
    id: "p-1",
    cells: ["Logic Warriors", "Technical Debate", "10:42 AM", "₹1,000"],
    status: { label: "Awaiting review", tone: "warning" },
  },
  {
    id: "p-2",
    cells: ["The Pivot", "Hackathon", "10:18 AM", "₹1,500"],
    status: { label: "Awaiting review", tone: "warning" },
  },
  {
    id: "p-3",
    cells: ["Byte Sized", "Technical Debate", "09:56 AM", "₹1,000"],
    status: { label: "Approved", tone: "success" },
  },
  {
    id: "p-4",
    cells: ["Null Pointers", "Quiz Sprint", "Yesterday", "₹500"],
    status: { label: "Rejected", tone: "danger" },
  },
];

export const ADMIN_TEAMS: TableRow[] = [
  {
    id: "at-1",
    cells: ["Logic Warriors", "Aarav Sharma", "2 / 2", "4 min ago"],
    status: { label: "Pending", tone: "warning" },
  },
  {
    id: "at-2",
    cells: ["The Pivot", "Kabir Menon", "1 / 2", "22 min ago"],
    status: { label: "Pending", tone: "warning" },
  },
  {
    id: "at-3",
    cells: ["Byte Sized", "Ira Nair", "2 / 2", "1 hr ago"],
    status: { label: "Approved", tone: "success" },
  },
  {
    id: "at-4",
    cells: ["Code & Coffee", "Dev Patel", "2 / 2", "2 hrs ago"],
    status: { label: "Changes requested", tone: "info" },
  },
];

export const ADMIN_ANNOUNCEMENTS: NoteItem[] = [
  {
    id: "an-1",
    title: "Technical Debate: reporting time moved to 9:00 AM",
    meta: "Posted globally · 12 min ago",
    tag: "Schedule change",
  },
  {
    id: "an-2",
    title: "Hackathon Round 2 brief is now available",
    meta: "Posted to Hackathon · 1 hr ago",
    tag: "Info",
  },
  {
    id: "an-3",
    title: "Bring your college ID to the verification desk",
    meta: "Posted globally · Yesterday",
    tag: "Urgent",
  },
];

export const ADMIN_ACTIVITY: ActivityItem[] = [
  {
    id: "aa-1",
    title: "Payment proof approved",
    detail: "Byte Sized · ₹1,000 confirmed",
    time: "6 min ago",
    tone: "success",
  },
  {
    id: "aa-2",
    title: "Announcement published",
    detail: "Schedule change sent to all users",
    time: "12 min ago",
    tone: "info",
  },
  {
    id: "aa-3",
    title: "Payment proof rejected",
    detail: "Null Pointers · unreadable proof",
    time: "1 hr ago",
    tone: "danger",
  },
  {
    id: "aa-4",
    title: "Team details updated",
    detail: "Code & Coffee · member USN corrected",
    time: "2 hrs ago",
    tone: "warning",
  },
];

export const VOLUNTEER_STATS: StatCardData[] = [
  {
    label: "Assigned teams",
    value: "8",
    hint: "Across 3 events",
    trend: "flat",
    icon: UsersRound,
  },
  {
    label: "Scores to enter",
    value: "5",
    hint: "2 rounds closing soon",
    trend: "up",
    icon: ClipboardList,
  },
  {
    label: "Active rounds",
    value: "2",
    hint: "Debate · Hackathon",
    trend: "flat",
    icon: Trophy,
  },
  {
    label: "Updates to post",
    value: "3",
    hint: "1 marked urgent",
    trend: "up",
    icon: Megaphone,
  },
];

export const VOLUNTEER_TEAMS: TableRow[] = [
  {
    id: "vt-1",
    cells: ["Logic Warriors", "Technical Debate", "2 / 2", "10:30 AM"],
    status: { label: "Checked in", tone: "success" },
  },
  {
    id: "vt-2",
    cells: ["Byte Sized", "Technical Debate", "2 / 2", "10:26 AM"],
    status: { label: "Checked in", tone: "success" },
  },
  {
    id: "vt-3",
    cells: ["The Pivot", "Hackathon", "1 / 2", "—"],
    status: { label: "Not checked in", tone: "warning" },
  },
  {
    id: "vt-4",
    cells: ["Code & Coffee", "Hackathon", "2 / 2", "09:58 AM"],
    status: { label: "Checked in", tone: "success" },
  },
];

export const VOLUNTEER_SCORES: TableRow[] = [
  {
    id: "vs-1",
    cells: ["Logic Warriors", "Round 1 · Quiz", "11:30 AM", "—"],
    status: { label: "Needs entry", tone: "warning" },
  },
  {
    id: "vs-2",
    cells: ["Byte Sized", "Round 1 · Quiz", "11:30 AM", "—"],
    status: { label: "Needs entry", tone: "warning" },
  },
  {
    id: "vs-3",
    cells: ["Code & Coffee", "Round 2 · Coding", "01:00 PM", "88.5"],
    status: { label: "Saved", tone: "success" },
  },
  {
    id: "vs-4",
    cells: ["The Pivot", "Round 2 · Coding", "01:00 PM", "—"],
    status: { label: "Locked", tone: "neutral" },
  },
];

export const VOLUNTEER_SCHEDULE: NoteItem[] = [
  {
    id: "sc-1",
    title: "Team check-in · Technical Debate",
    meta: "10:00 AM – 10:45 AM · Main Hall",
    tag: "Now",
  },
  {
    id: "sc-2",
    title: "Round 1 scoring · Quiz",
    meta: "11:30 AM – 12:15 PM · Room 204",
    tag: "Next",
  },
  {
    id: "sc-3",
    title: "Round 2 scoring · Coding",
    meta: "01:00 PM – 03:00 PM · Lab B",
    tag: "Later",
  },
];

export const VOLUNTEER_ANNOUNCEMENTS: NoteItem[] = [
  {
    id: "va-1",
    title: "Debate teams must report by 9:00 AM tomorrow",
    meta: "Event update · 18 min ago",
    tag: "Schedule change",
  },
  {
    id: "va-2",
    title: "Judge briefing notes are pinned in the ops channel",
    meta: "Event update · 2 hrs ago",
    tag: "Info",
  },
];
