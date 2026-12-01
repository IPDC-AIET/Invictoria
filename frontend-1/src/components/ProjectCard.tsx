

import React, { useState } from "react";

import { Play, ArrowUpRight, X } from "lucide-react";
import { Project } from "@/data/content";

interface ProjectCardProps {
  project: Project;
  layout?: "grid" | "featured" | "compact";
}

export default function ProjectCard({ project, layout: _layout = "grid" }: ProjectCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <div className="group relative flex flex-col bg-[#fafafa] border border-[#161716]/10 rounded-2xl overflow-hidden hover:border-[#161716]/30 transition-all duration-300 hover:shadow-lg">
        {/* Media Container */}
        <div
          className="relative aspect-video w-full overflow-hidden bg-[#161716] cursor-pointer"
          onClick={() => setModalOpen(true)}
          onMouseEnter={() => setIsPlaying(true)}
          onMouseLeave={() => setIsPlaying(false)}
        >
          {/* Fallback image thumbnail */}
          <div className="relative w-full h-full">
            <img
              src={project.thumbnailUrl} style={{ position: "absolute", inset: 0 }}
              alt={project.title}
              className={`object-cover transition-transform duration-700 group-hover:scale-105 ${
                isPlaying && project.videoUrl ? "opacity-0" : "opacity-100"
              }`}
            />
          </div>

          {/* Autoplay video preview on hover */}
          {project.videoUrl && (
            <video
              src={project.videoUrl}
              muted
              loop
              playsInline
              autoPlay={isPlaying}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            />
          )}

          {/* Overlay Tag */}
          <div className="absolute top-4 left-4 z-10">
            <span className="tag-pill bg-[#161716]/80 text-[#fefcf6] backdrop-blur-sm border-none">
              {project.tag}
            </span>
          </div>

          {/* Play Icon Badge */}
          <div className="absolute bottom-4 right-4 z-10 w-11 h-11 rounded-full bg-white/90 text-[#161716] flex items-center justify-center shadow-md transform group-hover:scale-110 group-hover:bg-[#ff4500] group-hover:text-white transition-all duration-300">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </div>
        </div>

        {/* Content Container */}
        <div className="p-6 sm:p-7 flex flex-col flex-grow justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <h3 className="text-2xl font-bold tracking-tight text-[#161716] group-hover:text-[#ff4500] transition-colors flex items-center gap-1.5">
                <span>{project.title}</span>
                <ArrowUpRight className="w-5 h-5 opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 transition-all" />
              </h3>

              {project.logoUrl && (
                <div className="h-6 w-20 relative opacity-70 group-hover:opacity-100 transition-opacity">
                  <img
                    src={project.logoUrl} style={{ position: "absolute", inset: 0 }}
                    alt={`${project.title} logo`}
                    className="object-contain object-right filter grayscale group-hover:grayscale-0"
                  />
                </div>
              )}
            </div>

            <p className="text-sm font-medium text-[#161716]/75 leading-relaxed mb-6">
              {project.description}
            </p>
          </div>

          {/* Statistics Bar */}
          {project.stats && project.stats.length > 0 && (
            <div className="pt-4 border-t border-[#161716]/10 grid grid-cols-2 gap-4">
              {project.stats.map((stat, idx) => (
                <div key={idx}>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#161716] tracking-tight">
                    {stat.value}
                  </div>
                  <div className="text-xs font-mono text-[#817f79] tracking-tight uppercase">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Video Modal Popup */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-6"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl bg-[#161716] rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#161716] border-b border-white/10 text-white">
              <div>
                <h4 className="text-lg font-bold">{project.title}</h4>
                <p className="text-xs font-mono text-[#817f79]">{project.tag} • {project.client}</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-[#ff4500] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player in Modal */}
            <div className="relative aspect-video w-full bg-black">
              {project.videoUrl ? (
                <video
                  src={project.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 p-8 text-center">
                  <Play className="w-12 h-12 mb-3 text-[#ff4500]" />
                  <p className="text-sm font-semibold">Video Showcase Preview</p>
                  <p className="text-xs text-white/40 mt-1 max-w-sm">
                    {project.description}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer info */}
            <div className="p-6 bg-[#161716] text-[#eae9e5] flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#eae9e5]/80 max-w-xl">
                {project.description}
              </p>
              <a
                href="/work-with-us"
                className="btn-primary text-xs font-bold uppercase tracking-wider py-2 px-4 h-9"
              >
                Create similar video
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
