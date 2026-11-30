import fs from "fs";
import path from "path";

export const metadata = {
  title: "Shortscut | Social Media Video Production for Brands",
  description: "Short-form video production and social media content for fast-growing companies.",
};

export default function SocialContentPage() {
  const filePath = path.join(process.cwd(), "public", "social-content-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
