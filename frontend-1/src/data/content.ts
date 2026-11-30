export interface Project {
  id: string;
  title: string;
  category: "launch" | "social" | "both";
  client: string;
  description: string;
  stats?: { value: string; label: string }[];
  tag: string;
  logoUrl?: string;
  thumbnailUrl: string;
  videoUrl?: string;
  slug: string;
  featured?: boolean;
}

export interface Service {
  index: string;
  title: string;
  description: string;
  deliverables: string[];
  metrics: string;
  featuredVideos: { title: string; views: string; client: string; thumbnail: string; videoUrl?: string }[];
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  company: string;
  stats?: string;
  avatarUrl?: string;
  logoUrl?: string;
  featuredVideo?: string;
}

export interface BTSVideo {
  id: string;
  title: string;
  duration: string;
  views: string;
  thumbnail: string;
  youtubeUrl: string;
}

export const SITE_METADATA = {
  name: "Shortscut",
  tagline: "We create videos people want to watch",
  subheadline: "Helping companies go viral, without getting lucky.",
  metricsHighlight: "Over 4 billion organic views generated since 2023",
  email: "invictusgrig@aiet.org.in",
  inquiryFormUrl: "/404",
  location: "Alva's (AIET), Mijar, Moodbidri",
  timezone: "GMT+5:30",
  socials: {
    x: "https://x.com/shortscut",
    instagram: "https://www.instagram.com/invictus.devs",
    linkedin: "https://www.linkedin.com/in/invictus-project-devlopment-288020449?utm_source=share_via&utm_content=profile&utm_medium=member_android",
  },
  logo: {
    mark: "https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a851d167f3a6e12e2431d0b_Favicon%20White.png",
    alt: "Shortscut Logo",
  },
};

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Timeline", href: "/timeline" },
  { label: "About", href: "/about" },
  { label: "Leaderboard", href: "/leaderboard" },
];

export const TRUSTED_BRANDS = [
  { name: "Replit", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a8a750891d4be6f176c6346_Frame.svg" },
  { name: "Cognition", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a8a74c2c9bd1a4f47b02911_Frame-2.svg" },
  { name: "Stan Store", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911222f2b270cc9f3b4d36_Frame-3.svg" },
  { name: "Buldak", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911208de5562391f76157a_Frame-4.svg" },
  { name: "Weave", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb5489965b14a6c7115070_weave.svg" },
  { name: "Airalo", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a9112644a80dca8e1d323ce_airlo.svg" },
  { name: "Composio", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb523a3e2cfe72145eee08_composio-full-black.svg" },
  { name: "Fizz", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb55a3395e29fb5e9a8924_fizz_1.svg" },
  { name: "CookUnity", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb56fc3e852c74a03d58e9_cookunity.svg" },
  { name: "11x", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb55ac87baec4f0524efdb_11x.svg" },
  { name: "Melius", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb5462daf7601acfc9f0c5_melius.svg" },
  { name: "Rox", logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6af63af8276567eff813bfe0_rox-logo-dark.svg" },
];

export const FEATURED_PROJECTS: Project[] = [
  {
    id: "replit",
    title: "Replit",
    category: "both",
    client: "Replit",
    description: "Launch videos and social content that make building with AI feel possible. Turning product updates into stories people want to watch.",
    stats: [
      { value: "77.5M", label: "Organic views" },
      { value: "450K+", label: "New community members" }
    ],
    tag: "Launch + Social",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911217b30fe835001e487d_Frame-1.svg",
    thumbnailUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42898-large.mp4",
    slug: "replit",
    featured: true,
  },
  {
    id: "buldak",
    title: "Buldak",
    category: "social",
    client: "Samyang / Buldak",
    description: "Relatable, entertaining content that keeps an iconic brand in the conversation. Built to earn shares, grow its audience, and bring fans back.",
    stats: [
      { value: "1M+", label: "TikTok followers reached" },
      { value: "180M+", label: "Total video plays" }
    ],
    tag: "Social Content",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911208de5562391f76157a_Frame-4.svg",
    thumbnailUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-hands-holding-a-smartphone-scrolling-social-media-42805-large.mp4",
    slug: "buldak",
    featured: true,
  },
  {
    id: "stan-store",
    title: "Stan Store",
    category: "social",
    client: "Stan Store / John Hu",
    description: "Building John Hu’s personal brand through stories people connect with. Creating content that grows engagement around the founder and Stan.",
    stats: [
      { value: "2.5M", label: "LinkedIn views on launch post" },
      { value: "600K", label: "TikTok views" }
    ],
    tag: "Creator Brand",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911222f2b270cc9f3b4d36_Frame-3.svg",
    thumbnailUrl: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-young-man-vlogging-with-his-smartphone-41659-large.mp4",
    slug: "stan-store",
    featured: true,
  },
  {
    id: "cognition",
    title: "Cognition",
    category: "launch",
    client: "Cognition / Devin & Windsurf",
    description: "Making complex AI products easy to understand. Launch films that turn technical capabilities into a story worth watching.",
    stats: [
      { value: "782K", label: "Views across X" },
      { value: "#1", label: "Trending developer launch" }
    ],
    tag: "Launch Video",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a8a74c2c9bd1a4f47b02911_Frame-2.svg",
    thumbnailUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-data-center-network-servers-hardware-concept-43183-large.mp4",
    slug: "cognition",
    featured: true,
  },
  {
    id: "castform",
    title: "Castform",
    category: "launch",
    client: "Castform",
    description: "Turning a new product into a clear, compelling story. A launch video built to show its value and give people a reason to care.",
    stats: [
      { value: "448K+", label: "Views across socials" }
    ],
    tag: "Launch Video",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a910e9ba50c021ce422ee7d_Frame%2011109.svg",
    thumbnailUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-young-woman-working-on-a-creative-project-in-the-office-42790-large.mp4",
    slug: "castform",
    featured: true,
  },
  {
    id: "weave-series-a",
    title: "Weave Series A",
    category: "launch",
    client: "Weave",
    description: "Bringing Weave’s Series A announcement to life. A launch film that makes the company’s story clear and gives people a reason to pay attention.",
    stats: [
      { value: "$12M", label: "Announced Round" },
      { value: "320K", label: "Target Audience Impressions" }
    ],
    tag: "Funding Launch",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6aeb5489965b14a6c7115070_weave.svg",
    thumbnailUrl: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-woman-working-at-a-laptop-in-a-coffee-shop-42801-large.mp4",
    slug: "weave-series-a",
    featured: true,
  },
];

export const ALL_LAUNCHES: Project[] = [
  ...FEATURED_PROJECTS.filter((p) => p.category === "launch" || p.category === "both"),
  {
    id: "modal-auto-endpoint",
    title: "Modal Auto Endpoint",
    category: "launch",
    client: "Modal Labs",
    description: "High-octane technical product demonstration explaining serverless GPU cold starts and instant scaling in 60 seconds.",
    stats: [{ value: "1.2M", label: "Developer impressions" }],
    tag: "DevTools Launch",
    thumbnailUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-screens-41974-large.mp4",
    slug: "modal-auto-endpoint",
  },
  {
    id: "replit-space-launch",
    title: "Replit Space Launch",
    category: "launch",
    client: "Replit",
    description: "Live interactive coding stream cut into viral micro-episodes showcasing software launched from a stratosphere balloon.",
    stats: [{ value: "3.4M", label: "Live & recap views" }],
    tag: "Stunt Launch",
    thumbnailUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-space-odyssey-with-earth-in-the-background-41481-large.mp4",
    slug: "replit-space-launch",
  },
  {
    id: "listen-labs-twins",
    title: "Listen Labs Twins",
    category: "launch",
    client: "Listen Labs",
    description: "A cinematic parallel story showing two product managers—one trapped in meetings, one accelerated by AI user interviews.",
    stats: [{ value: "540K", label: "Views" }],
    tag: "Narrative Launch",
    thumbnailUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-colleagues-discussing-work-over-a-tablet-42804-large.mp4",
    slug: "listen-labs-twins",
  },
  {
    id: "rox-series-round",
    title: "Rox Round Announcement",
    category: "launch",
    client: "Rox",
    description: "Fundraising cinematic trailer pairing fast 3D cuts with raw audio testimonials from customer sales teams.",
    stats: [{ value: "$8.5M", label: "Seed Announcement" }],
    tag: "Funding Film",
    thumbnailUrl: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-financial-analytics-graphs-42823-large.mp4",
    slug: "rox-series-round",
  },
];

export const ALL_SOCIALS: Project[] = [
  ...FEATURED_PROJECTS.filter((p) => p.category === "social" || p.category === "both"),
  {
    id: "fizz-mobile",
    title: "Fizz Mobile",
    category: "social",
    client: "Fizz Mobile",
    description: "Humorous street-interview clips exposing overpriced telecom plans, driving Gen-Z app downloads across Canada.",
    stats: [{ value: "4.8M", label: "Organic views" }],
    tag: "Street Interviews",
    thumbnailUrl: "https://images.unsplash.com/photo-1516251193007-45ef944ab0c6?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-young-woman-talking-on-the-phone-outside-42807-large.mp4",
    slug: "fizz-mobile",
  },
  {
    id: "elevenlabs",
    title: "ElevenLabs Voice Experiments",
    category: "social",
    client: "ElevenLabs",
    description: "Weekly viral showcases testing AI voice cloning against real-life prank phone calls and historical character readings.",
    stats: [{ value: "12M+", label: "Viral reach" }],
    tag: "Product Demo Series",
    thumbnailUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-sound-mixer-panel-in-a-recording-studio-42838-large.mp4",
    slug: "elevenlabs",
  },
];

export const SERVICES: Service[] = [
  {
    index: "01",
    title: "Launch videos",
    description:
      "A launch day is your single best shot to recruit talent, land marquee customers, and reset the narrative. We script, produce, and edit cinematic product videos that cut through the noise.",
    deliverables: [
      "Hero Launch Film (60-90s 4K)",
      "Cutdowns for X, LinkedIn & TikTok (15s, 30s)",
      "High-res Video Thumbnails & Posters",
      "Storyboards, Voiceover & Sound Design",
    ],
    metrics: "Average 650K+ organic impressions per launch film",
    featuredVideos: [
      {
        title: "Replit Core Launch",
        views: "4.2M views",
        client: "Replit",
        thumbnail: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80",
      },
      {
        title: "Windsurf AI by Cognition",
        views: "782K views",
        client: "Cognition",
        thumbnail: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80",
      },
    ],
  },
  {
    index: "02",
    title: "Social content",
    description:
      "Your brand isn't competing with competitors for attention, it's competing with everything else in the feed—memes, dogs, and creators. We turn your company into an unstoppable media machine.",
    deliverables: [
      "Full Social Strategy & Concept Pipelines",
      "Short-form Production (10-20 videos/mo)",
      "Founder Brand Building & Talking Head",
      "Trend Hijacking & Community Engagement",
    ],
    metrics: "Over 4 billion views generated for client accounts",
    featuredVideos: [
      {
        title: "Buldak Spicy Challenge Series",
        views: "24M views",
        client: "Buldak",
        thumbnail: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80",
      },
      {
        title: "Stan Store Founder Stories",
        views: "3.1M views",
        client: "Stan Store",
        thumbnail: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=80",
      },
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "alex-lin",
    quote:
      "Shortscut moves fast and produces really high quality content, fills in the gap that we didn't know possible! The first piece of content was so good it set a new internal bar for product storytelling.",
    name: "Alex Lin",
    role: "Head of Marketing",
    company: "Replit",
    stats: "77.5M+ views generated",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a8a750891d4be6f176c6346_Frame.svg",
  },
  {
    id: "ari-buldak",
    quote:
      "We've hit 1 million followers on TikTok! Thank you so much for all your hard work! It's all thanks to your efforts. I'm looking forward to working with you for a long time.",
    name: "Ari (조아라)",
    role: "Marketing Manager",
    company: "Buldak",
    stats: "1M followers milestone",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911208de5562391f76157a_Frame-4.svg",
  },
  {
    id: "john-hu",
    quote:
      "The very first video I posted got 2.5M views on LinkedIn and 600K views on TikTok! They helped us build rapport and emotional connection with our audience in a way traditional PR never could.",
    name: "John Hu",
    role: "Founder",
    company: "Stan Store",
    stats: "2.5M views on launch video",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911222f2b270cc9f3b4d36_Frame-3.svg",
  },
  {
    id: "matt-rice",
    quote:
      "Shortscut took over our social strategy, slapped their magic on it, and boom - videos that go viral without getting lucky. They aren't just a video agency, they are growth partners.",
    name: "Matt Rice",
    role: "Growth Lead",
    company: "Airalo",
    stats: "14x organic impressions",
    logoUrl: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a9112644a80dca8e1d323ce_airlo.svg",
  },
];

export const BTS_VIDEOS: BTSVideo[] = [
  {
    id: "bts-1",
    title: 'Why "Taste" Is the New Superpower (And How to Build It)',
    duration: "14:22",
    views: "142K views",
    thumbnail: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
  {
    id: "bts-2",
    title: "The Science Behind Breaking the Algorithm in 2026",
    duration: "19:05",
    views: "215K views",
    thumbnail: "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
  {
    id: "bts-3",
    title: "How to Go Insanely Viral (Almost) Every Time by Hacking Attention",
    duration: "23:48",
    views: "389K views",
    thumbnail: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
  {
    id: "bts-4",
    title: "Deconstructing a $10M Tech Launch Video Frame by Frame",
    duration: "17:31",
    views: "98K views",
    thumbnail: "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=800&q=80",
    youtubeUrl: "https://www.youtube.com",
  },
];
