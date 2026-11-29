"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { TESTIMONIALS } from "../../data/content";

export default function TestimonialsCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const prev = () => setCurrentIndex((index) => (index === 0 ? TESTIMONIALS.length - 1 : index - 1));
  const next = () => setCurrentIndex((index) => (index === TESTIMONIALS.length - 1 ? 0 : index + 1));

  const item = TESTIMONIALS[currentIndex];

  return (
    <div className="w-full">
      <div className="relative overflow-hidden rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-8 sm:rounded-3xl sm:p-14">
        <Quote className="pointer-events-none absolute bottom-8 right-8 h-32 w-32 text-[#161716]/5" />

        <div className="relative z-10 max-w-4xl">
          <div className="mb-8 font-mono text-xs uppercase tracking-widest text-[#ff4500]">From the floor</div>

          <blockquote className="mb-10 text-2xl font-bold leading-snug tracking-tight text-[#161716] sm:text-3xl md:text-4xl sm:leading-tight">
            &ldquo;{item.quote}&rdquo;
          </blockquote>

          <div className="flex flex-col justify-between gap-6 border-t border-[#161716]/10 pt-6 sm:flex-row sm:items-center">
            <div>
              <div className="text-xl font-extrabold text-[#161716]">{item.name}</div>
              <div className="text-sm font-semibold text-[#817f79]">
                {item.role}, <span className="text-[#161716]">{item.company}</span>
              </div>
              {item.stats && (
                <div className="mt-1 font-mono text-xs font-bold text-[#ff4500]">★ {item.stats}</div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="mr-2 font-mono text-xs text-[#817f79]">
                {String(currentIndex + 1).padStart(2, "0")} / {String(TESTIMONIALS.length).padStart(2, "0")}
              </span>
              <button
                onClick={prev}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#161716]/15 bg-white text-[#161716] transition-colors hover:border-[#ff4500] hover:bg-[#ff4500] hover:text-white"
                aria-label="Previous testimonial"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                onClick={next}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#161716]/15 bg-white text-[#161716] transition-colors hover:border-[#ff4500] hover:bg-[#ff4500] hover:text-white"
                aria-label="Next testimonial"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {TESTIMONIALS.map((t, idx) => (
          <div
            key={t.id}
            onClick={() => setCurrentIndex(idx)}
            className={`cursor-pointer rounded-xl border p-6 transition-all ${
              currentIndex === idx
                ? "border-[#ff4500]/60 bg-[#eae9e5] shadow-sm"
                : "border-[#161716]/10 bg-[#fafafa] hover:border-[#161716]/20"
            }`}
          >
            <p className="mb-3 line-clamp-2 text-sm font-medium text-[#161716]/80">&ldquo;{t.quote}&rdquo;</p>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="font-bold text-[#161716]">
                {t.name} · {t.company}
              </span>
              <span className="font-mono text-[#ff4500]">{t.stats}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
