import fs from "fs";
import path from "path";

export default function HomePage() {
  const filePath = path.join(process.cwd(), "public", "homepage-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
