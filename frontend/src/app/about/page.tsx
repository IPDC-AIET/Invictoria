import fs from "fs";
import path from "path";

export const metadata = {
  title: "About Shortscut | AI-Native Creative Content Agency Toronto",
  description: "Shortscut started in 2023 with a simple observation: most brands don't understand how new media works.",
};

export default function AboutPage() {
  const filePath = path.join(process.cwd(), "public", "about-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
