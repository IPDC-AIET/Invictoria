"use client";

import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, CheckCircle2, Minus, Plus } from "lucide-react";

export default function ServicesAccordion({ services }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="w-full divide-y divide-[#161716]/10 border-y border-[#161716]/10">
      {services.map((service, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={service.index} className="transition-colors duration-200">
            <button
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              className="group flex w-full items-center justify-between py-8 text-left focus:outline-none sm:py-10"
            >
              <div className="flex items-baseline gap-4 sm:gap-8">
                <span
                  className={`font-mono text-sm transition-colors sm:text-base ${
                    isOpen ? "font-bold text-[#ff4500]" : "text-[#817f79]"
                  }`}
                >
                  {service.index}
                </span>
                <h3
                  className={`text-2xl font-bold tracking-tight transition-colors sm:text-4xl md:text-5xl ${
                    isOpen ? "text-[#ff4500]" : "text-[#161716] group-hover:text-[#ff4500]"
                  }`}
                >
                  {service.title}
                </h3>
              </div>

              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                  isOpen
                    ? "rotate-180 bg-[#ff4500] text-white"
                    : "bg-[#eae9e5] text-[#161716] group-hover:bg-[#161716] group-hover:text-white"
                }`}
              >
                {isOpen ? <Minus className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              </div>
            </button>

            {isOpen && (
              <div className="pb-10 pt-2">
                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-7">
                    <p className="text-lg font-medium leading-relaxed text-[#161716]/85 sm:text-xl">
                      {service.description}
                    </p>

                    <div className="rounded-xl border border-[#161716]/5 bg-[#eae9e5]/60 p-6">
                      <div className="mb-3 font-mono text-xs uppercase tracking-wider text-[#817f79]">
                        What&apos;s included
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {service.deliverables.map((item, dIdx) => (
                          <div key={dIdx} className="flex items-center gap-2 text-sm font-semibold text-[#161716]">
                            <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-[#ff4500]" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <Link
                        href={service.href}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#161716] transition-colors hover:text-[#ff4500]"
                      >
                        <span>Explore {service.title}</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                      <span className="font-mono text-xs text-[#817f79]">• {service.metrics}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
                    {service.featuredVideos.map((video, vIdx) => (
                      <div
                        key={vIdx}
                        className="group/card relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-xl border border-black/10 bg-[#161716] p-4 sm:aspect-square"
                      >
                        <Image
                          src={video.thumbnail}
                          alt={video.title}
                          fill
                          className="object-cover opacity-80 transition-transform duration-500 group-hover/card:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                        <div className="relative z-10 text-white">
                          <span className="mb-1.5 inline-block rounded bg-[#ff4500] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                            {video.client}
                          </span>
                          <h4 className="mb-1 text-sm font-bold leading-tight">{video.title}</h4>
                          <p className="font-mono text-xs text-white/70">{video.views}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
