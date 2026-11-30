import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Leaderboard | Coming Soon",
  description: "Leaderboard coming soon.",
};

export default function LeaderboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fefcf6] text-[#161716]">
      <Header />
      <main className="flex flex-1 items-center justify-center px-6 py-40">
        <div className="text-center">
          <h1 className="text-5xl font-bold tracking-tight md:text-7xl lg:text-8xl">
            Coming Soon
          </h1>
        </div>
      </main>
      <Footer />
    </div>
  );
}
