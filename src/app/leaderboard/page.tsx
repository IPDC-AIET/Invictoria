import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LeaderboardView from "@/components/leaderboard/LeaderboardView";

export const metadata: Metadata = {
  title: "Leaderboard | Invictoria \u2014 IPDC",
  description:
    "Live public leaderboard for Invictoria at IPDC. Team rank and status, refreshed every two seconds.",
};

export default function LeaderboardPage() {
  return (
    <div
      className="flex min-h-screen w-full flex-col"
      style={{ backgroundColor: "#fefcf6", color: "#161716" }}
    >
      <Header />
      <main className="w-full flex-1">
        <LeaderboardView />
      </main>
      <Footer />
    </div>
  );
}