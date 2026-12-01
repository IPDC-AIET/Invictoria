import type { Metadata } from "next";
import LeaderboardView from "@/components/leaderboard/LeaderboardView";

export const metadata: Metadata = {
  title: "Leaderboard | Invictoria \u2014 IPDC",
  description:
    "Live public leaderboard for Invictoria at IPDC. Team rank and status, refreshed every two seconds.",
};

export default function LeaderboardPage() {
  return (
    <main
      className="min-h-screen w-full"
      style={{ backgroundColor: "#fefcf6", color: "#161716" }}
    >
      <div className="mx-auto w-full max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16">
        <LeaderboardView />
      </div>
    </main>
  );
}