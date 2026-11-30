import fs from "fs";
import path from "path";
import Link from "next/link";
import { notFound } from "next/navigation";

type Launch = {
  slug: string;
  client: string;
  title: string;
  videoUrl: string;
  posterUrl: string;
};

function readLaunches(): Launch[] {
  const filePath = path.join(process.cwd(), "public", "launches-content.html");
  const html = fs.readFileSync(filePath, "utf-8");
  const launches: Launch[] = [];
  const marker = 'data-launch-id="';
  let from = 0;

  while (true) {
    const at = html.indexOf(marker, from);
    if (at === -1) break;
    const idStart = at + marker.length;
    const idEnd = html.indexOf('"', idStart);
    const next = html.indexOf(marker, idEnd);
    const block = html.slice(idEnd, next === -1 ? html.length : next);

    const client = html.slice(at, idEnd).match(/>([^<]+)$/)?.[1]?.trim() ?? "";
    const title = block.match(/hero_launches_title"[^>]*>([^<]+)<\/h2>/)?.[1]?.trim() ?? "";
    const videoUrl = block.match(/data-media-video-src="([^"]+)"/)?.[1] ?? "";
    const posterUrl = block.match(/class="cover-image"[^>]*src="([^"]+)"/)?.[1] ?? "";

    launches.push({
      slug: html.slice(idStart, idEnd),
      client: block.match(/data-launch-text="">([^<]+)<\/p>/)?.[1]?.trim() || client,
      title,
      videoUrl,
      posterUrl,
    });
    from = idEnd;
  }

  return launches;
}

export function generateStaticParams() {
  return readLaunches().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const launch = readLaunches().find((item) => item.slug === slug);
  return {
    title: launch ? `${launch.title} | Shortscut Launches` : "Launch | Shortscut",
    description: launch ? `${launch.title} launch video for ${launch.client}.` : undefined,
  };
}

export default async function LaunchDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const launch = readLaunches().find((item) => item.slug === slug);
  if (!launch) notFound();

  return (
    <main className="min-h-screen bg-[#fefcf6] px-6 py-16 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/launches" className="text-sm font-medium text-[#161716]/60 hover:text-[#ff4500]">
          ← All launches
        </Link>

        <p className="mt-10 text-xs font-mono uppercase tracking-widest text-[#817f79]">
          {launch.client}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-[#161716] sm:text-6xl">
          {launch.title}
        </h1>

        <div className="mt-10 aspect-video w-full overflow-hidden rounded-2xl bg-[#161716] shadow-lg">
          <video
            src={launch.videoUrl}
            poster={launch.posterUrl}
            controls
            playsInline
            className="h-full w-full object-contain"
          />
        </div>
      </div>
    </main>
  );
}
