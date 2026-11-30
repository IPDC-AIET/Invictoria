import fs from "fs";
import path from "path";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Shortscut | Social Media Video Production for Brands",
  description: "Short-form video production and social media content for fast-growing companies.",
};

type SocialContentPageProps = {
  searchParams: Promise<{ project?: string | string[] }>;
};

export default async function SocialContentPage({
  searchParams,
}: SocialContentPageProps) {
  const { project } = await searchParams;
  const requestedProject = Array.isArray(project) ? project[0] : project;

  if (requestedProject?.toLowerCase() === "replit") {
    notFound();
  }

  const filePath = path.join(process.cwd(), "public", "social-content-content.html");
  const htmlContent = fs.readFileSync(filePath, "utf-8");

  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      style={{ display: "contents" }}
    />
  );
}
