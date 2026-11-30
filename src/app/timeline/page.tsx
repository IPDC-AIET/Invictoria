import fs from "fs";
import path from "path";

export const metadata = {
  title: "Timeline & Schedule | InVictoria 2026",
  description:
    "Event Wise Plan & Schedule for InVictoria at Alva's Institute of Engineering & Technology (Nov 4-5, 2026).",
};

export default function TimelinePage() {
  const filePath = path.join(process.cwd(), "public", "timeline-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
