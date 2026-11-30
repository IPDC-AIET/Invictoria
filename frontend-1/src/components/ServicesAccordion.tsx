

import React, { useState } from "react";

import { Link } from "react-router-dom";
import { Plus, Minus, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Service } from "@/data/content";

interface ServicesAccordionProps {
  services: Service[];
}

export default function ServicesAccordion({ services }: ServicesAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="w-full divide-y divide-[#161716]/10 border-y border-[#161716]/10">
      {services.map((service, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={service.index} className="transition-colors duration-200">
            {/* Header Accordion Bar */}
            <button
              onClick={() => toggle(idx)}
              className="w-full py-8 sm:py-10 flex items-center justify-between text-left group focus:outline-none"
            >
              <div className="flex items-baseline gap-4 sm:gap-8">
                <span
                  className={`text-sm sm:text-base font-mono transition-colors ${
                    isOpen ? "text-[#ff4500] font-bold" : "text-[#817f79]"
                  }`}
                >
                  {service.index}
                </span>
                <h3
                  className={`text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight transition-colors ${
                    isOpen
                      ? "text-[#ff4500]"
                      : "text-[#161716] group-hover:text-[#ff4500]"
                  }`}
                >
                  {service.title}
                </h3>
              </div>

              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isOpen
                    ? "bg-[#ff4500] text-white rotate-180"
                    : "bg-[#eae9e5] text-[#161716] group-hover:bg-[#161716] group-hover:text-white"
                }`}
              >
                {isOpen ? <Minus className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              </div>
            </button>

            {/* Expandable Accordion Body */}
            {isOpen && (
              <div className="pb-10 pt-2 animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left Column: Description & Deliverables */}
                  <div className="lg:col-span-7 space-y-6">
                    <p className="text-lg sm:text-xl font-medium text-[#161716]/85 leading-relaxed">
                      {service.description}
                    </p>

                    <div className="bg-[#eae9e5]/60 p-6 rounded-xl border border-[#161716]/5">
                      <div className="text-xs font-mono uppercase text-[#817f79] tracking-wider mb-3">
                        What&apos;s Included
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {service.deliverables.map((item, dIdx) => (
                          <div key={dIdx} className="flex items-center gap-2 text-sm font-semibold text-[#161716]">
                            <CheckCircle2 className="w-4 h-4 text-[#ff4500] flex-shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pt-2">
                      <Link
                        to={service.index === "01" ? "/launches" : "/social-content"}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#161716] hover:text-[#ff4500] transition-colors"
                      >
                        <span>View {service.title} Portfolio</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                      <span className="text-xs font-mono text-[#817f79]">
                        • {service.metrics}
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Mini Project Showcases */}
                  <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {service.featuredVideos.map((video, vIdx) => (
                      <div
                        key={vIdx}
                        className="group/card relative rounded-xl overflow-hidden bg-[#161716] aspect-[4/5] sm:aspect-square flex flex-col justify-end p-4 border border-black/10"
                      >
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          style={{ position: "absolute", inset: 0 }}
                          className="object-cover opacity-80 group-hover/card:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        
                        <div className="relative z-10 text-white">
                          <span className="text-[10px] font-mono uppercase bg-[#ff4500] px-2 py-0.5 rounded text-white font-bold inline-block mb-1.5">
                            {video.client}
                          </span>
                          <h4 className="text-sm font-bold leading-tight mb-1">
                            {video.title}
                          </h4>
                          <p className="text-xs font-mono text-white/70">
                            {video.views}
                          </p>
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
