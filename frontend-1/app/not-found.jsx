import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-[1380px] flex-col items-start px-4 py-24 sm:px-6">
      <span className="mb-6 font-mono text-xs uppercase tracking-widest text-[#ff4500]">// 404</span>
      <h1 className="u-text-display text-[#161716]">This round doesn&apos;t exist.</h1>
      <p className="mt-6 max-w-lg text-lg text-[#817f79]">
        The page you were looking for isn&apos;t on the competition floor. Head back to the homepage and pick
        a track.
      </p>
      <Link href="/" className="btn-primary mt-10 text-base font-bold">
        Back to home <ArrowUpRight className="ml-2 h-4 w-4" />
      </Link>
    </section>
  );
}
