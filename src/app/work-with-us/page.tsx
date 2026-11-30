"use client";

import React, { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowUpRight, CheckCircle2, Send, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { SITE_METADATA } from "@/data/content";

export default function WorkWithUsPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    company: "",
    serviceType: "Launch Video",
    budget: "$10k - $25k",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#ff4500", "#161716", "#ffffff"],
      });
    } catch {
      // safe fallback
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fefcf6] text-[#161716]">
      <Header />

      <main className="flex-grow">
        <section className="pt-16 sm:pt-24 pb-20 sm:pb-28">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 sm:gap-16">
              {/* Left Column: Heading & Value Prop */}
              <div className="lg:col-span-5 space-y-6">
                <span className="text-xs font-mono uppercase tracking-widest text-[#817f79] block">
                  // Partnership Inquiry
                </span>

                <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-[#161716] leading-tight">
                  Let&apos;s build <br />
                  something <br />
                  <span className="text-[#ff4500]">unforgettable.</span>
                </h1>

                <p className="text-lg font-medium text-[#161716]/80 leading-relaxed">
                  Tell us about your upcoming launch, product roadmap, or social content goals. We reply within 24 hours with ideas and transparent scope.
                </p>

                <div className="p-6 bg-[#eae9e5]/60 rounded-xl border border-[#161716]/5 space-y-4">
                  <div className="text-xs font-mono uppercase text-[#817f79] tracking-wider">
                    Why teams work with Shortscut
                  </div>
                  <ul className="space-y-3">
                    {[
                      "Average turnaround 10-14 business days",
                      "Over 4 billion organic views tracked",
                      "Direct access to creative directors",
                      "Full turnkey production (script to sound design)",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm font-semibold text-[#161716]">
                        <CheckCircle2 className="w-4 h-4 text-[#ff4500]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 text-sm text-[#817f79]">
                  Prefer direct email?{" "}
                  <a
                    href={`mailto:${SITE_METADATA.email}`}
                    className="text-[#161716] font-mono underline hover:text-[#ff4500]"
                  >
                    {SITE_METADATA.email}
                  </a>
                </div>
              </div>

              {/* Right Column: Interactive Form */}
              <div className="lg:col-span-7">
                <div className="bg-[#fafafa] p-8 sm:p-12 rounded-2xl border border-[#161716]/10 shadow-sm">
                  {submitted ? (
                    <div className="py-16 text-center space-y-4 animate-in fade-in duration-300">
                      <div className="w-16 h-16 bg-[#ff4500]/10 text-[#ff4500] rounded-full flex items-center justify-center mx-auto">
                        <Sparkles className="w-8 h-8" />
                      </div>
                      <h3 className="text-3xl font-bold text-[#161716]">
                        Inquiry Received!
                      </h3>
                      <p className="text-base text-[#817f79] max-w-md mx-auto">
                        Thank you for reaching out, <span className="font-bold text-[#161716]">{formData.name}</span>. Our Toronto team is reviewing your project details and will be in touch shortly.
                      </p>
                      <button
                        onClick={() => setSubmitted(false)}
                        className="btn-secondary mt-4 text-xs font-mono"
                      >
                        Submit another inquiry
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-mono uppercase text-[#817f79] mb-2">
                            Your Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Alex Smith"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full bg-[#fefcf6] border border-[#161716]/15 rounded px-4 py-3 text-sm font-semibold text-[#161716] focus:border-[#ff4500] focus:outline-none transition-colors"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono uppercase text-[#817f79] mb-2">
                            Work Email *
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="alex@company.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full bg-[#fefcf6] border border-[#161716]/15 rounded px-4 py-3 text-sm font-semibold text-[#161716] focus:border-[#ff4500] focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-mono uppercase text-[#817f79] mb-2">
                            Company / Project Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Acme AI"
                            value={formData.company}
                            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                            className="w-full bg-[#fefcf6] border border-[#161716]/15 rounded px-4 py-3 text-sm font-semibold text-[#161716] focus:border-[#ff4500] focus:outline-none transition-colors"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono uppercase text-[#817f79] mb-2">
                            Service Needed
                          </label>
                          <select
                            value={formData.serviceType}
                            onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                            className="w-full bg-[#fefcf6] border border-[#161716]/15 rounded px-4 py-3 text-sm font-semibold text-[#161716] focus:border-[#ff4500] focus:outline-none transition-colors"
                          >
                            <option>Launch Video Film</option>
                            <option>Monthly Social Content Engine</option>
                            <option>Founder Personal Brand</option>
                            <option>Both Launch + Social</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-mono uppercase text-[#817f79] mb-2">
                          Estimated Budget (USD)
                        </label>
                        <select
                          value={formData.budget}
                          onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                          className="w-full bg-[#fefcf6] border border-[#161716]/15 rounded px-4 py-3 text-sm font-semibold text-[#161716] focus:border-[#ff4500] focus:outline-none transition-colors"
                        >
                          <option>$10k - $25k</option>
                          <option>$25k - $50k</option>
                          <option>$50k - $100k+</option>
                          <option>Custom Enterprise Retainer</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono uppercase text-[#817f79] mb-2">
                          Project Details & Target Timeline
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Tell us what you're launching, key product features, and what success looks like..."
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          className="w-full bg-[#fefcf6] border border-[#161716]/15 rounded px-4 py-3 text-sm font-semibold text-[#161716] focus:border-[#ff4500] focus:outline-none transition-colors resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn-primary w-full h-14 text-base font-bold flex items-center justify-center gap-2"
                      >
                        <span>Send Project Inquiry</span>
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
