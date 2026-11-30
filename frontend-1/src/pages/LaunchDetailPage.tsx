import { Link, useParams } from "react-router-dom";
import { LAUNCHES } from "@/data/launches";
import NotFoundPage from "./NotFoundPage";

export default function LaunchDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const launch = LAUNCHES.find((item) => item.slug === slug);

  if (!launch) return <NotFoundPage />;

  return (
    <main className="min-h-screen bg-[#fefcf6] px-6 py-16 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/launches"
          className="text-sm font-medium text-[#161716]/60 hover:text-[#ff4500]"
        >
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
