import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { ArrowUpRight, Trophy, TrendingUp, Eye, Heart, Users } from "lucide-react";

export const metadata = {
  title: "Leaderboard | Shortscut",
  description:
    "Explore the top performing launch videos and social campaigns by views, engagement, and audience reach.",
};

const LEADERBOARD_DATA = [
  {
    rank: 1,
    client: "Buldak",
    category: "Social Content",
    views: "900M+",
    engagement: "5M+",
    growth: "1.5M+ Followers",
    highlight: "Viral entertainment series driving massive organic brand awareness & retail sell-out.",
    badge: "Most Viewed",
    logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911208de5562391f76157a_Frame-4.svg",
    color: "#ff4500",
  },
  {
    rank: 2,
    client: "Replit",
    category: "Launch Video & Social",
    views: "77.5M+",
    engagement: "22.6K+",
    growth: "Global Tech Reach",
    highlight: "Launch videos and social content making AI development feel intuitive and exciting.",
    badge: "Top Tech Launch",
    logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911217b30fe835001e487d_Frame-1.svg",
    color: "#ff4500",
  },
  {
    rank: 3,
    client: "Stan Store",
    category: "Founder Brand",
    views: "50M+",
    engagement: "2M+",
    growth: "Top Creator Tool",
    highlight: "Building founder personal brand with high-retention storytelling and product conversion.",
    badge: "Top ROI",
    logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a911222f2b270cc9f3b4d36_Frame-3.svg",
    color: "#161716",
  },
  {
    rank: 4,
    client: "Cognition (Devin)",
    category: "Product Launch",
    views: "782K",
    engagement: "5.4K",
    growth: "Developer Community",
    highlight: "First autonomous AI software engineer demonstration and workflow breakdown.",
    badge: "Developer Impact",
    logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a8a74c2c9bd1a4f47b02911_Frame-2.svg",
    color: "#161716",
  },
  {
    rank: 5,
    client: "Weave Series A",
    category: "Fundraise Film",
    views: "~800K",
    engagement: "5.7K",
    growth: "Investor & Customer Hype",
    highlight: "Series A announcement launch film making company vision crystal clear and impossible to ignore.",
    badge: "Fundraise Campaign",
    logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a91122c676d1a9386c478a5_Frame-5.svg",
    color: "#161716",
  },
  {
    rank: 6,
    client: "Castform",
    category: "SaaS Launch",
    views: "448K+",
    engagement: "5.3K+",
    growth: "Early Access Signups",
    highlight: "Fast-paced SaaS feature reveal converting casual viewers into active beta testers.",
    badge: "High Conversion",
    logo: "https://cdn.prod.website-files.com/6a851e0c94ec29996feca326/6a8a74c2c9bd1a4f47b02911_Frame-2.svg",
    color: "#161716",
  },
];

export default function LeaderboardPage() {
  return (
    <div className="min-h-screen bg-[#fefcf6] text-[#161716]">
      <Header />

      <main className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 md:py-20">
        {/* Header Section */}
        <div className="mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#eae9e5] text-xs font-mono uppercase tracking-wider text-[#161716] mb-4">
            <Trophy className="w-3.5 h-3.5 text-[#ff4500]" />
            <span>Campaign Rankings • 2026</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#161716] leading-[0.95] mb-6">
            Performance <br />
            <span className="text-[#ff4500]">Leaderboard</span>
          </h1>

          <p className="text-lg sm:text-xl text-[#817f79] max-w-2xl leading-relaxed">
            The views are nice. What matters is who signed, who applied, and who changed how they saw you. Here are our top campaign results to date.
          </p>
        </div>

        {/* Aggregate Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-16 p-6 sm:p-8 bg-[#eae9e5]/60 rounded-xl border border-[#161716]/5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#817f79] uppercase mb-1">
              <Eye className="w-3.5 h-3.5 text-[#ff4500]" />
              <span>Total Reach</span>
            </div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#161716]">
              1.07B+
            </div>
            <div className="text-xs text-[#817f79] mt-0.5">Organic impressions</div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#817f79] uppercase mb-1">
              <Heart className="w-3.5 h-3.5 text-[#ff4500]" />
              <span>Engagement</span>
            </div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#ff4500]">
              7.1M+
            </div>
            <div className="text-xs text-[#817f79] mt-0.5">Likes, comments & shares</div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#817f79] uppercase mb-1">
              <Users className="w-3.5 h-3.5 text-[#ff4500]" />
              <span>Followers Built</span>
            </div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#161716]">
              1.5M+
            </div>
            <div className="text-xs text-[#817f79] mt-0.5">Net new followers</div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#817f79] uppercase mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-[#ff4500]" />
              <span>Avg. Retention</span>
            </div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#ff4500]">
              84.6%
            </div>
            <div className="text-xs text-[#817f79] mt-0.5">Through initial hook</div>
          </div>
        </div>

        {/* Leaderboard Table / Cards */}
        <div className="space-y-4 mb-20">
          {LEADERBOARD_DATA.map((entry) => (
            <div
              key={entry.client}
              className="group p-6 sm:p-8 bg-[#fafafa] hover:bg-[#eae9e5]/80 rounded-xl border border-[#161716]/10 transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              {/* Left: Rank & Client Details */}
              <div className="flex items-start sm:items-center gap-5 sm:gap-6">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold text-xl sm:text-2xl shrink-0 ${
                    entry.rank === 1
                      ? "bg-[#ff4500] text-white"
                      : entry.rank === 2
                      ? "bg-[#161716] text-white"
                      : entry.rank === 3
                      ? "bg-[#817f79] text-white"
                      : "bg-[#eae9e5] text-[#161716]"
                  }`}
                >
                  #{entry.rank}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#161716] group-hover:text-[#ff4500] transition-colors">
                      {entry.client}
                    </h2>
                    <span className="text-xs font-mono px-2 py-0.5 bg-[#eae9e5] rounded text-[#817f79]">
                      {entry.category}
                    </span>
                    <span className="text-xs font-mono px-2 py-0.5 bg-[#ff4500]/10 text-[#ff4500] rounded font-semibold">
                      {entry.badge}
                    </span>
                  </div>
                  <p className="text-sm text-[#817f79] max-w-xl leading-relaxed">
                    {entry.highlight}
                  </p>
                </div>
              </div>

              {/* Right: Key Performance Numbers */}
              <div className="flex items-center gap-6 sm:gap-10 border-t md:border-t-0 pt-4 md:pt-0 border-[#161716]/10 shrink-0">
                <div>
                  <div className="text-xs font-mono uppercase text-[#817f79] mb-0.5">
                    Views
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold text-[#ff4500]">
                    {entry.views}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-mono uppercase text-[#817f79] mb-0.5">
                    Engagement
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold text-[#161716]">
                    {entry.engagement}
                  </div>
                </div>

                <div className="hidden sm:block">
                  <div className="text-xs font-mono uppercase text-[#817f79] mb-0.5">
                    Impact
                  </div>
                  <div className="text-sm font-semibold text-[#161716]">
                    {entry.growth}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Call to action */}
        <div className="p-8 sm:p-12 bg-[#161716] text-[#fefcf6] rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-8 mb-20">
          <div>
            <h3 className="text-2xl sm:text-4xl font-bold mb-2">
              Want your brand on this leaderboard?
            </h3>
            <p className="text-[#817f79] text-base max-w-lg">
              We design launch videos and high-retention social content that people actually watch and talk about.
            </p>
          </div>

          <Link
            href="/work-with-us"
            className="inline-flex items-center gap-2 bg-[#ff4500] text-white px-8 py-4 rounded font-bold text-lg hover:bg-white hover:text-[#161716] transition-all shrink-0"
          >
            <span>Start a project</span>
            <ArrowUpRight className="w-5 h-5" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
