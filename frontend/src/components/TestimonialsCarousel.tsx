"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { TESTIMONIALS } from "@/data/content";

export default function TestimonialsCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const prev = () => {
    setCurrentIndex((prev) => (prev === 0 ? TESTIMONIALS.length - 1 : prev - 1));
  };

  const next = () => {
    setCurrentIndex((prev) => (prev === TESTIMONIALS.length - 1 ? 0 : prev + 1));
  };

  const item = TESTIMONIALS[currentIndex];

  return (
    <div className="w-full">
      <div className="relative bg-[#fafafa] rounded-2xl sm:rounded-3xl p-8 sm:p-14 border border-[#161716]/10 overflow-hidden">
        {/* Subtle background quote mark */}
        <Quote className="absolute right-8 bottom-8 w-32 h-32 text-[#161716]/5 pointer-events-none" />

        <div className="relative z-10 max-w-4xl">
          {/* Client Logo if present */}
          {item.logoUrl && (
            <div className="h-8 w-24 relative mb-8 opacity-85">
              <Image
                src={item.logoUrl}
                alt={`${item.company} logo`}
                fill
                className="object-contain object-left"
              />
            </div>
          )}

          {/* Large Expressive Quote */}
          <blockquote className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#161716] leading-snug sm:leading-tight mb-10">
            &ldquo;{item.quote}&rdquo;
          </blockquote>

          {/* Author Details & Carousel Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-[#161716]/10">
            <div>
              <div className="text-xl font-extrabold text-[#161716]">
                {item.name}
              </div>
              <div className="text-sm font-semibold text-[#817f79]">
                {item.role}, <span className="text-[#161716]">{item.company}</span>
              </div>
              {item.stats && (
                <div className="text-xs font-mono text-[#ff4500] font-bold mt-1">
                  ★ {item.stats}
                </div>
              )}
            </div>

            {/* Slider Navigation Arrows */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#817f79] mr-2">
                {String(currentIndex + 1).padStart(2, "0")} / {String(TESTIMONIALS.length).padStart(2, "0")}
              </span>
              <button
                onClick={prev}
                className="w-12 h-12 rounded-full border border-[#161716]/15 bg-white text-[#161716] flex items-center justify-center hover:bg-[#ff4500] hover:text-white hover:border-[#ff4500] transition-colors"
                aria-label="Previous testimonial"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                onClick={next}
                className="w-12 h-12 rounded-full border border-[#161716]/15 bg-white text-[#161716] flex items-center justify-center hover:bg-[#ff4500] hover:text-white hover:border-[#ff4500] transition-colors"
                aria-label="Next testimonial"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of All Client Quotes Below on Larger Displays */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {TESTIMONIALS.map((t, idx) => (
          <div
            key={t.id}
            onClick={() => setCurrentIndex(idx)}
            className={`p-6 rounded-xl border transition-all cursor-pointer ${
              currentIndex === idx
                ? "bg-[#eae9e5] border-[#ff4500]/60 shadow-sm"
                : "bg-[#fafafa] border-[#161716]/10 hover:border-[#161716]/20"
            }`}
          >
            <p className="text-sm font-medium text-[#161716]/80 line-clamp-2 mb-3">
              &ldquo;{t.quote}&rdquo;
            </p>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#161716] font-bold">{t.name} • {t.company}</span>
              <span className="font-mono text-[#ff4500]">{t.stats}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
