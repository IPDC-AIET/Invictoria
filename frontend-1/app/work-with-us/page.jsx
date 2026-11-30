"use client";

import { useState } from "react";
import confetti from "canvas-confetti";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Send, Sparkles } from "lucide-react";
import { SITE_METADATA } from "../../src/data/content";

const BENEFITS = [
  "Two days of live technical debate at IPDC",
  "Three tracks: backend, frontend and database",
  "Direct access to every contributing team",
  "Full run of show from registration to final",
];

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    team: "",
    track: "Backend",
    role: "Team member",
    message: "",
  });

  const update = (field) => (event) => setFormData({ ...formData, [field]: event.target.value });

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#ff4500", "#161716", "#ffffff"],
      });
    } catch {
      // Confetti is a nice-to-have; the form still submits.
    }
  };

  const inputClass =
    "w-full rounded border border-[#161716]/15 bg-[#fefcf6] px-4 py-3 text-sm font-semibold text-[#161716] transition-colors focus:border-[#ff4500] focus:outline-none";
  const labelClass = "mb-2 block font-mono text-xs uppercase text-[#817f79]";

  return (
    <div className="bg-[#fefcf6] text-[#161716]">
      <div>
        <section className="pt-16 sm:pt-24 pb-20 sm:pb-28">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 sm:gap-16">
              <div className="space-y-6 lg:col-span-5">
                <span className="block font-mono text-xs uppercase tracking-widest text-[#817f79]">
                  // Team inquiry
                </span>

                <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
                  Let&apos;s put your team <span className="text-[#ff4500]">on the stage.</span>
                </h1>

                <p className="text-lg font-medium leading-relaxed text-[#161716]/80">
                  Tell us about your team and the track you want to defend. We&apos;ll reply with registration
                  details and the next steps for IPDC, 4–5 December.
                </p>

                <div className="space-y-4 rounded-xl border border-[#161716]/5 bg-[#eae9e5]/60 p-6">
                  <div className="font-mono text-xs uppercase tracking-wider text-[#817f79]">
                    Why teams join Invictoria
                  </div>
                  <ul className="space-y-3">
                    {BENEFITS.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-sm font-semibold text-[#161716]">
                        <CheckCircle2 className="h-4 w-4 text-[#ff4500]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 text-sm text-[#817f79]">
                  Prefer direct email?{" "}
                  <a
                    href={`mailto:${SITE_METADATA.email}`}
                    className="font-mono text-[#161716] underline hover:text-[#ff4500]"
                  >
                    {SITE_METADATA.email}
                  </a>
                </div>

                <Link href="/register" className="inline-flex items-center gap-1.5 text-sm font-bold hover:text-[#ff4500]">
                  Go straight to registration <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[#161716]/10 bg-[#fafafa] p-8 shadow-sm sm:p-12">
                  {submitted ? (
                    <div className="space-y-4 py-16 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ff4500]/10 text-[#ff4500]">
                        <Sparkles className="h-8 w-8" />
                      </div>
                      <h2 className="text-3xl font-bold text-[#161716]">Inquiry received!</h2>
                      <p className="mx-auto max-w-md text-base text-[#817f79]">
                        Thanks, <span className="font-bold text-[#161716]">{formData.name}</span>. We&apos;ll be in
                        touch with the next steps for {formData.team || "your team"} shortly.
                      </p>
                      <button onClick={() => setSubmitted(false)} className="btn-secondary mt-4 font-mono text-xs">
                        Submit another inquiry
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>Your name *</label>
                          <input required placeholder="Alex Smith" value={formData.name} onChange={update("name")} className={inputClass} />
                        </div>
                        <div>
                          <label className={labelClass}>Email *</label>
                          <input required type="email" placeholder="alex@team.dev" value={formData.email} onChange={update("email")} className={inputClass} />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>Team name *</label>
                          <input required placeholder="Team Vector" value={formData.team} onChange={update("team")} className={inputClass} />
                        </div>
                        <div>
                          <label className={labelClass}>Track</label>
                          <select value={formData.track} onChange={update("track")} className={inputClass}>
                            <option>Backend</option>
                            <option>Frontend</option>
                            <option>Database</option>
                            <option>Cross-track</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Your role</label>
                        <select value={formData.role} onChange={update("role")} className={inputClass}>
                          <option>Team member</option>
                          <option>Team lead</option>
                          <option>Faculty advisor</option>
                          <option>Organiser</option>
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>What will you defend?</label>
                        <textarea
                          rows={4}
                          placeholder="Tell us about your system, your interface or your data model..."
                          value={formData.message}
                          onChange={update("message")}
                          className={`${inputClass} resize-none`}
                        />
                      </div>

                      <button type="submit" className="btn-primary h-14 w-full gap-2 text-base font-bold">
                        <span>Send team inquiry</span>
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
