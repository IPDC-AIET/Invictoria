// Shared copy for the Invictoria site shell and marketing pages.
// Ported from frontend-2 as plain JS data with Invictoria branding.

export const SITE_METADATA = {
  name: "Invictoria",
  tagline: "Technical debate, built for the stage.",
  subheadline: "IPDC · 4–5 December — ideas tested live, in public, in real time.",
  metricsHighlight: "15 contributors · 3 technical tracks · 2 days of competition",
  email: "hello@invictoria.dev",
  location: "IPDC · 4–5 December",
  socials: {
    x: "https://x.com",
    instagram: "https://www.instagram.com",
    linkedin: "https://www.linkedin.com",
  },
  logo: "/mascot.png",
};

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Rounds", href: "/launches" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Highlights", href: "/social-content" },
  { label: "BTS", href: "/bts" },
];

export const PLATFORM_LINKS = [
  { label: "Register team", href: "/register" },
  { label: "Teams", href: "/teams/me" },
  { label: "Competition", href: "/competition" },
  { label: "Scores", href: "/scores" },
  { label: "Announcements", href: "/announcements" },
  { label: "Admin", href: "/admin" },
];

export const TEAM_STREAMS = [
  "Backend",
  "Frontend",
  "Database",
  "Debate",
  "Rebuttal",
  "Demo",
  "Judging",
  "Live stage",
];

export const EVENT_STATS = [
  { value: "15", label: "Contributors", detail: "Across three technical teams" },
  { value: "03", label: "Tracks", detail: "Backend, frontend & database" },
  { value: "02", label: "Days", detail: "4–5 December at IPDC" },
  { value: "01", label: "Stage", detail: "One live competition floor" },
];

export const FEATURED_ROUNDS = [
  {
    id: "opening-round",
    title: "Opening Round",
    category: "both",
    client: "All teams",
    description:
      "Every team takes the mic. Crisp positions, clean architecture, and a first impression that sets the tone for the whole competition.",
    stats: [
      { value: "15", label: "Speakers" },
      { value: "3", label: "Tracks" },
    ],
    tag: "Round 01",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80",
    videoUrl:
      "https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42898-large.mp4",
    slug: "opening-round",
    featured: true,
  },
  {
    id: "technical-pitch",
    title: "Technical Pitch",
    category: "launch",
    client: "Backend + Database",
    description:
      "Schema decisions, API contracts, and scaling arguments made in public. The round where the architecture has to hold up under questions.",
    stats: [
      { value: "7", label: "Backend leads" },
      { value: "4", label: "Database owners" },
    ],
    tag: "Round 02",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
    videoUrl:
      "https://assets.mixkit.co/videos/preview/mixkit-data-center-network-servers-hardware-concept-43183-large.mp4",
    slug: "technical-pitch",
    featured: true,
  },
  {
    id: "interface defending",
    title: "Interface Defending",
    category: "social",
    client: "Frontend",
    description:
      "Four builders defend every interaction. Accessibility, state, and performance arguments tested against a live panel.",
    stats: [{ value: "04", label: "Frontend owners" }],
    tag: "Round 03",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
    videoUrl:
      "https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-screens-41974-large.mp4",
    slug: "interface-defending",
    featured: true,
  },
  {
    id: "rebuttal-lab",
    title: "Rebuttal Lab",
    category: "both",
    client: "All teams",
    description:
      "Fast-fire questions, no slides to hide behind. The round that rewards clarity of thought more than polish.",
    stats: [{ value: "60s", label: "Per rebuttal" }],
    tag: "Round 04",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80",
    videoUrl:
      "https://assets.mixkit.co/videos/preview/mixkit-colleagues-discussing-work-over-a-tablet-42804-large.mp4",
    slug: "rebuttal-lab",
    featured: true,
  },
  {
    id: "finals",
    title: "Grand Final",
    category: "launch",
    client: "Finalists",
    description:
      "The last word on the main stage. One argument, one demo, one decision — and a champion for Invictoria.",
    stats: [
      { value: "Top 3", label: "Teams compete" },
      { value: "1", label: "Winner" },
    ],
    tag: "Round 05",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
    videoUrl:
      "https://assets.mixkit.co/videos/preview/mixkit-space-odyssey-with-earth-in-the-background-41481-large.mp4",
    slug: "finals",
    featured: true,
  },
];

export const ALL_ROUNDS = [
  ...FEATURED_ROUNDS,
  {
    id: "judges-panel",
    title: "Judges' Panel",
    category: "both",
    client: "Invictoria jury",
    description:
      "A cross-track panel breaks down the decisions behind the scores and what separated the finalists.",
    stats: [{ value: "5", label: "Judges" }],
    tag: "Special",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80",
    slug: "judges-panel",
  },
];

export const ALL_HIGHLIGHTS = [
  ...FEATURED_ROUNDS.filter((item) => item.category === "social" || item.category === "both"),
  {
    id: "stage-clips",
    title: "Stage Clips",
    category: "social",
    client: "Invictoria",
    description:
      "Short, shareable cuts from the competition floor — the hooks, the comebacks, and the moments the room reacted to.",
    stats: [{ value: "20+", label: "Clips" }],
    tag: "Highlights",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1516251193007-45ef944ab0c6?auto=format&fit=crop&w=800&q=80",
    slug: "stage-clips",
  },
];

export const SERVICES = [
  {
    index: "01",
    title: "Backend track",
    description:
      "Seven contributors own setup, auth, approvals, payments, competition logic, scores, announcements and integration. Their round is about systems that survive scrutiny.",
    deliverables: [
      "Django REST API architecture",
      "Team auth & approval flows",
      "Payment proof verification",
      "Rounds, scores & common APIs",
    ],
    metrics: "7 backend contributors · D1–D7",
    href: "/competition",
    featuredVideos: [
      {
        title: "API Design Under Fire",
        views: "Round 02",
        client: "Backend",
        thumbnail:
          "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80",
      },
      {
        title: "Scoring Systems Live",
        views: "Round 04",
        client: "Scores",
        thumbnail:
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80",
      },
    ],
  },
  {
    index: "02",
    title: "Frontend track",
    description:
      "Four contributors build the app shell, team and payment screens, competition views and the shared design system. Their round is about interfaces that hold up on stage.",
    deliverables: [
      "Next.js App Router shell",
      "Teams & payments screens",
      "Competition, scores & announcements",
      "Shared styles, mocks & QA",
    ],
    metrics: "4 frontend contributors · F1–F4",
    href: "/scores",
    featuredVideos: [
      {
        title: "Interface Defending",
        views: "Round 03",
        client: "Frontend",
        thumbnail:
          "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80",
      },
      {
        title: "Leaderboard Reveal",
        views: "Finals",
        client: "Scores",
        thumbnail:
          "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80",
      },
    ],
  },
  {
    index: "03",
    title: "Database track",
    description:
      "Four contributors design topics, teams, rounds and leaderboard data. Their round is about a schema that keeps every claim on stage honest.",
    deliverables: [
      "Canonical platform schema",
      "Topics & admin tables",
      "Teams, rounds & matches",
      "Scores, leaderboard & seeds",
    ],
    metrics: "4 database contributors · DB1–DB4",
    href: "/leaderboard",
    featuredVideos: [
      {
        title: "Schema Walkthrough",
        views: "Round 02",
        client: "Database",
        thumbnail:
          "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=600&q=80",
      },
      {
        title: "Leaderboard Queries",
        views: "Round 05",
        client: "Database",
        thumbnail:
          "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80",
      },
    ],
  },
];

export const TESTIMONIALS = [
  {
    id: "organiser",
    quote:
      "Invictoria turned a technical review into a spectator sport. The arguments were sharp, the demos were live, and the room stayed with every round.",
    name: "IPDC Organising Team",
    role: "Event hosts",
    company: "IPDC",
    stats: "4–5 December",
  },
  {
    id: "backend-lead",
    quote:
      "The best part was defending decisions we actually made. No slide magic — just the API, the trade-offs, and a panel that asked the right questions.",
    name: "Backend Lead",
    role: "D1 · Setup & auth",
    company: "Backend",
    stats: "7 contributors",
  },
  {
    id: "frontend-lead",
    quote:
      "Our round proved that the interface is part of the argument. Every interaction had a reason, and every reason had to survive a rebuttal.",
    name: "Frontend Lead",
    role: "F1 · App shell & API client",
    company: "Frontend",
    stats: "4 contributors",
  },
  {
    id: "database-owner",
    quote:
      "A clean schema makes a stronger case than a loud claim. Watching the leaderboard queries run live was the highlight of the whole event.",
    name: "Database Contributor",
    role: "DB4 · Scores & leaderboard",
    company: "Database",
    stats: "4 contributors",
  },
];

export const LEADERBOARD_DATA = [
  {
    rank: 1,
    client: "Team Vector",
    category: "Backend",
    score: "94.5",
    wins: "4 / 4",
    impact: "Best system design",
    highlight: "Flawless API walkthrough and a rebuttal round that shut down every scaling objection.",
    badge: "Champion",
  },
  {
    rank: 2,
    client: "Team Cipher",
    category: "Database",
    score: "91.0",
    wins: "3 / 4",
    impact: "Cleanest schema",
    highlight: "A canonical schema that made complex scoring questions look simple under pressure.",
    badge: "Runner-up",
  },
  {
    rank: 3,
    client: "Team Prism",
    category: "Frontend",
    score: "88.5",
    wins: "3 / 4",
    impact: "Best live demo",
    highlight: "Interface decisions defended with clarity, accessibility and a very calm stage presence.",
    badge: "Third place",
  },
  {
    rank: 4,
    client: "Team Beacon",
    category: "Backend",
    score: "85.0",
    wins: "2 / 4",
    impact: "Strongest comeback",
    highlight: "Turned a rough opening round into a confident finals argument about payments and approvals.",
    badge: "Comeback",
  },
  {
    rank: 5,
    client: "Team Lattice",
    category: "Database",
    score: "82.5",
    wins: "2 / 4",
    impact: "Best questions",
    highlight: "Asked the panel questions that changed how the whole room thought about the data model.",
    badge: "Sharpest mind",
  },
  {
    rank: 6,
    client: "Team Orbit",
    category: "Frontend",
    score: "80.0",
    wins: "1 / 4",
    impact: "Crowd favourite",
    highlight: "High-energy delivery and a design system pitch the audience never stopped talking about.",
    badge: "Crowd pick",
  },
];

export const TIMELINE = [
  {
    day: "Day 01",
    date: "4 December",
    title: "Openings & technical rounds",
    detail: "Registration, opening statements, backend and database pitches, then the first rebuttals.",
  },
  {
    day: "Day 02",
    date: "5 December",
    title: "Interfaces & grand final",
    detail: "Frontend defending, leaderboard reveal, judging panel and the final argument on the main stage.",
  },
];

export const BTS_VIDEOS = [
  {
    id: "bts-1",
    title: "How we built the competition floor",
    duration: "12:40",
    views: "Backstage",
    thumbnail:
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
  {
    id: "bts-2",
    title: "From schema argument to live scoreboard",
    duration: "18:05",
    views: "Database track",
    thumbnail:
      "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
  {
    id: "bts-3",
    title: "Rebuttal prep in 20 minutes",
    duration: "09:32",
    views: "All teams",
    thumbnail:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
  {
    id: "bts-4",
    title: "The final round, frame by frame",
    duration: "15:18",
    views: "Grand final",
    thumbnail:
      "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
];
