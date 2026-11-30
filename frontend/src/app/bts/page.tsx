import fs from "fs";
import path from "path";

export const metadata = {
  title: "Shortscut | Behind the Scenes & Content Strategy",
  description: "Behind the scenes how we make our clients go viral. Lessons on attention engineering and media craft.",
};

export default function BTSPage() {
  const filePath = path.join(process.cwd(), "public", "bts-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
