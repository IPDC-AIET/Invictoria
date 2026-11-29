"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Play, X } from "lucide-react";

export default function ProjectCard({ project }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#161716]/10 bg-[#fafafa] transition-all duration-300 hover:border-[#161716]/30 hover:shadow-lg">
        <div
          className="relative aspect-video w-full cursor-pointer overflow-hidden bg-[#161716]"
          onClick={() => setModalOpen(true)}
          onMouseEnter={() => setIsPlaying(true)}
          onMouseLeave={() => setIsPlaying(false)}
        >
          <Image
            src={project.thumbnailUrl}
            alt={project.title}
            fill
            className={`object-cover transition-transform duration-700 group-hover:scale-105 ${
              isPlaying && project.videoUrl ? "opacity-0" : "opacity-100"
            }`}
          />

          {project.videoUrl && (
            <video
              src={project.videoUrl}
              muted
              loop
              playsInline
              autoPlay={isPlaying}
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                isPlaying ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          <div className="absolute left-4 top-4 z-10">
            <span className="tag-pill border-none bg-[#161716]/80 text-[#fefcf6] backdrop-blur-sm">
              {project.tag}
            </span>
          </div>

          <div className="absolute bottom-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#161716] shadow-md transition-all duration-300 group-hover:scale-110 group-hover:bg-[#ff4500] group-hover:text-white">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </div>
        </div>

        <div className="flex flex-grow flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-1.5 text-2xl font-bold tracking-tight text-[#161716] transition-colors group-hover:text-[#ff4500]">
                <span>{project.title}</span>
                <ArrowUpRight className="h-5 w-5 -translate-x-1 translate-y-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" />
              </h3>
              {project.client && (
                <span className="font-mono text-xs uppercase text-[#817f79]">{project.client}</span>
              )}
            </div>

            <p className="mb-6 text-sm font-medium leading-relaxed text-[#161716]/75">
              {project.description}
            </p>
          </div>

          {project.stats?.length > 0 && (
            <div className="grid grid-cols-2 gap-4 border-t border-[#161716]/10 pt-4">
              {project.stats.map((stat, idx) => (
                <div key={idx}>
                  <div className="text-xl font-extrabold tracking-tight text-[#161716] sm:text-2xl">
                    {stat.value}
                  </div>
                  <div className="font-mono text-xs uppercase tracking-tight text-[#817f79]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md sm:p-6"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#161716] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-[#161716] px-6 py-4 text-white">
              <div>
                <h4 className="text-lg font-bold">{project.title}</h4>
                <p className="font-mono text-xs text-[#817f79]">
                  {project.tag} · {project.client}
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-[#ff4500]"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-video w-full bg-black">
              {project.videoUrl ? (
                <video src={project.videoUrl} controls autoPlay playsInline className="h-full w-full object-contain" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center text-white/60">
                  <Play className="mb-3 h-12 w-12 text-[#ff4500]" />
                  <p className="text-sm font-semibold">Round preview</p>
                  <p className="mt-1 max-w-sm text-xs text-white/40">{project.description}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#161716] p-6 text-[#eae9e5]">
              <p className="max-w-xl text-sm text-[#eae9e5]/80">{project.description}</p>
              <Link href="/register" className="btn-primary h-9 px-4 py-2 text-xs font-bold uppercase tracking-wider">
                Join a team
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
