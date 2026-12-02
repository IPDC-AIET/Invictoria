import fs from "fs";
import path from "path";
import LeaderboardSection from "./LeaderboardSection";

export const metadata = {
  title: "Leaderboard | InVictoria 2026",
  description:
    "Live rankings for each published round of the InVictoria technical debate competition.",
};

function sliceBetween(html: string, startMarker: string, endMarker: string) {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start);
  if (start === -1 || end === -1) return "";
  return html.slice(start, end + endMarker.length);
}

export default function LeaderboardPage() {
  const filePath = path.join(
    process.cwd(),
    "public",
    "leaderboard-content.html",
  );
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  // Reuse the existing static navbar and footer; replace the "coming soon"
  // main block with the live, API-driven standings.
  const headerHtml = sliceBetween(
    htmlContent,
    '<header class="navbar_wrap"',
    "</header>",
  );
  const footerHtml = sliceBetween(
    htmlContent,
    '<footer class="g_footer_wrap"',
    "</footer>",
  );

  return (
    <div
      className="page_wrap"
      data-barba="container"
      data-barba-namespace="leaderboard"
      style={{
        backgroundColor: "#fefcf6",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        dangerouslySetInnerHTML={{ __html: headerHtml }}
        style={{ display: "contents" }}
      />
      <LeaderboardSection />
      <div
        dangerouslySetInnerHTML={{ __html: footerHtml }}
        style={{ display: "contents" }}
      />
    </div>
  );
}
