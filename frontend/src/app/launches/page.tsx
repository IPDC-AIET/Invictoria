import fs from "fs";
import path from "path";

export const metadata = {
  title: "Shortscut | Launch Videos",
  description: "Launch videos and social content for fast-growing tech startups and established brands.",
};

export default function LaunchesPage() {
  const filePath = path.join(process.cwd(), "public", "launches-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
