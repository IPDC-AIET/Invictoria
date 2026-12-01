import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const HTMLtoJSX = require("htmltojsx");

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const sourceDir = path.join(root, "scripts", "html");
const outputDir = path.join(root, "src", "pages", "generated");
const dataDir = path.join(root, "src", "data");

fs.mkdirSync(outputDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

const pages = [
  ["homepage-content.html", "HomePage.tsx", "HomePage"],
  ["about-content.html", "AboutPage.tsx", "AboutPage"],
  ["bts-content.html", "BtsPage.tsx", "BtsPage"],
  ["launches-content.html", "LaunchesPage.tsx", "LaunchesPage"],
  ["leaderboard-content.html", "LeaderboardPage.tsx", "LeaderboardPage"],
  ["not-found-content.html", "NotFoundPage.tsx", "NotFoundPage"],
  ["social-content-content.html", "SocialContentPage.tsx", "SocialContentPage"],
  ["timeline-content.html", "TimelinePage.tsx", "TimelinePage"],
];

const converter = new HTMLtoJSX({ createClass: false });

function prepareHtml(html) {
  return (
    html
      // Runtime behaviour is implemented in React hooks, not injected scripts.
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      // Keep the blocked Replit modal disabled even if a future export restores it.
      .replace(
        /href="\/social-content\/replit"/g,
        'href="#" aria-disabled="true" tabindex="-1" style="pointer-events:none;"'
      )
      // The exported Webflow copy still carries the old November dates even
      // though its weekday labels are for 4–5 December. Keep the canonical
      // event dates here so regeneration cannot reintroduce the typo.
      .replace(/Nov 4 &amp; 5, 2026/g, "Dec 4 &amp; 5, 2026")
      .replace(/4th November 2026/g, "4th December 2026")
      .replace(/5th November 2026/g, "5th December 2026")
      .trim()
  );
}

function normalizeJsx(jsx) {
  let normalized = jsx;

  // htmltojsx emits valueless HTML attributes as JSX booleans. React treats
  // these as `true`, which is invalid for string attributes such as alt/id/src.
  for (const attribute of ["alt", "id", "src", "target", "webkit-playsinline"]) {
    normalized = normalized.replace(
      new RegExp(`\\b${attribute}(?=\\s*\\/?>|\\s+[A-Za-z][A-Za-z0-9-]*(?:=|\\s))`, "g"),
      `${attribute}=""`
    );
  }

  // htmltojsx camel-cases CSS custom properties; React needs the literal key.
  return normalized.replace(/-cardIndex:/g, '"--card-index":');
}

for (const [sourceName, outputName, componentName] of pages) {
  const sourcePath = path.join(sourceDir, sourceName);
  const html = prepareHtml(fs.readFileSync(sourcePath, "utf8"));
  let jsx = normalizeJsx(converter.convert(html));

  // The Blindside venetian-blind hero is a React component, so it cannot live
  // in the generated markup. Keep it anchored directly after the page title.
  if (componentName === "TimelinePage") {
    jsx = jsx.replace(
      /(InVictoria<span style=\{\{color: '#ff4500'\}\}>\.<\/span>\s*<\/h1>)/,
      "$1\n      <BlindHero />"
    );
  }

  const importLine =
    componentName === "TimelinePage"
      ? 'import { BlindHero } from "@/components/BlindHero";\n\n'
      : "";

  const contents = `/* eslint-disable */
// Generated from scripts/html/${sourceName} by scripts/generate-pages.mjs.
// Edit the source HTML, run npm run generate:pages, then review the diff.

${importLine}export default function ${componentName}() {
  return (
    <div className="static-page-root">
      ${jsx}
    </div>
  );
}
`;

  fs.writeFileSync(path.join(outputDir, outputName), contents, "utf8");
  console.log(`generated ${path.relative(root, path.join(outputDir, outputName))}`);
}

function readLaunches(html) {
  const marker = 'data-launch-id="';
  const launches = [];
  let from = 0;

  while (true) {
    const at = html.indexOf(marker, from);
    if (at === -1) break;
    const idStart = at + marker.length;
    const idEnd = html.indexOf('"', idStart);
    const next = html.indexOf(marker, idEnd);
    const block = html.slice(idEnd, next === -1 ? html.length : next);
    const client = html.slice(at, idEnd).match(/>([^<]+)$/)?.[1]?.trim() ?? "";

    launches.push({
      slug: html.slice(idStart, idEnd),
      client: block.match(/data-launch-text="">([^<]+)<\/p>/)?.[1]?.trim() || client,
      title: block.match(/hero_launches_title"[^>]*>([^<]+)<\/h2>/)?.[1]?.trim() ?? "",
      videoUrl: block.match(/data-media-video-src="([^"]+)"/)?.[1] ?? "",
      posterUrl: block.match(/class="cover-image"[^>]*src="([^"]+)"/)?.[1] ?? "",
    });

    from = idEnd;
  }

  return launches;
}

const launchesHtml = fs.readFileSync(path.join(sourceDir, "launches-content.html"), "utf8");
const launches = readLaunches(launchesHtml);
fs.writeFileSync(
  path.join(dataDir, "launches.ts"),
  `/* eslint-disable */\n// Generated from scripts/html/launches-content.html.\nexport interface Launch {\n  slug: string;\n  client: string;\n  title: string;\n  videoUrl: string;\n  posterUrl: string;\n}\n\nexport const LAUNCHES: Launch[] = ${JSON.stringify(launches, null, 2)};\n`,
  "utf8"
);
console.log(`generated ${path.relative(root, path.join(dataDir, "launches.ts"))} (${launches.length} launches)`);
