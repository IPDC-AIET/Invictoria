import fs from "fs";
import path from "path";

export const metadata = {
  title: "Leaderboard | Shortscut",
  description: "Leaderboard coming soon.",
};

export default function LeaderboardPage() {
  const filePath = path.join(process.cwd(), "public", "leaderboard-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
