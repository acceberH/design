"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import GenerativeLab, { GENERATIVE_COUNT } from "@/components/playground/GenerativeLab";
import InteractionLab, { INTERACTION_COUNT } from "@/components/playground/InteractionLab";
import DeepDiveLab, { DEEP_DIVE_COUNT } from "@/components/playground/DeepDiveLab";
import MotionLab, { MOTION_COUNT } from "@/components/playground/MotionLab";

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

/** The page is one long scroll, in this order. The count is how many experiments are in each part. */
const SECTIONS = [
  { key: "generative", label: "Generative", count: GENERATIVE_COUNT, Lab: GenerativeLab },
  { key: "interaction", label: "Interaction", count: INTERACTION_COUNT, Lab: InteractionLab },
  { key: "engineering", label: "Engineering", count: DEEP_DIVE_COUNT, Lab: DeepDiveLab },
  { key: "motion", label: "Motion", count: MOTION_COUNT, Lab: MotionLab },
] as const;

const TOTAL = SECTIONS.reduce((sum, section) => sum + section.count, 0);

type SectionKey = (typeof SECTIONS)[number]["key"];

/** Jump links for the four parts. Sticks under the top bar and follows where you are on the page. */
function SectionNav({ active }: { active: SectionKey }) {
  const jump = (key: SectionKey) => {
    document.getElementById(key)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${key}`);
  };
  return (
    <nav aria-label="Playground sections" className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/80 bg-white/92 p-1 shadow-[0_6px_24px_rgba(46,73,94,0.08)]">
      {SECTIONS.map((section) => (
        <button
          key={section.key}
          type="button"
          aria-current={active === section.key ? "true" : undefined}
          onClick={() => jump(section.key)}
          className={`relative rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active === section.key ? "text-white" : "text-[#637f91] hover:text-[#102033]"}`}
        >
          {active === section.key && (
            <motion.span
              layoutId="playground-nav-pill"
              className="absolute inset-0 rounded-full bg-[#102033]"
              transition={{ type: "spring", stiffness: 440, damping: 32 }}
            />
          )}
          <span className="relative z-[1]">
            {section.label}
            <span className={`ml-1.5 text-[11px] font-medium ${active === section.key ? "text-white/60" : "text-[#637f91]/60"}`}>{section.count}</span>
          </span>
        </button>
      ))}
    </nav>
  );
}

const cardShadow = { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.86), 0 18px 60px rgba(46,73,94,0.06)" };

export default function PlaygroundPage() {
  const [active, setActive] = useState<SectionKey>("generative");

  // Highlight whichever part is crossing the upper third of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id as SectionKey);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    for (const section of SECTIONS) {
      const el = document.getElementById(section.key);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return <main className="min-h-screen overflow-x-clip px-4 pb-24 pt-24 sm:px-6 lg:px-8" style={{ background: "#f4f7f8" }}>
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true"><div className="absolute -left-24 -top-40 h-[560px] w-[560px] rounded-full" style={{ background: "radial-gradient(circle, rgba(99,142,168,0.22), transparent 68%)" }} /><div className="absolute -right-32 bottom-0 h-[540px] w-[540px] rounded-full" style={{ background: "radial-gradient(circle, rgba(126,158,141,0.16), transparent 70%)" }} /></div>
    <div className="relative mx-auto max-w-[75vw]">
      <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease }} className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Playground · {TOTAL} experiments</p>
          <h1 className="mt-3 text-[clamp(2.2rem,4.6vw,3.8rem)] font-semibold leading-[0.95] tracking-[-0.055em] text-[#102033]">
            Play with <span style={{ fontFamily: "'Instrument Serif', serif", fontStyle: "italic", fontWeight: 400, color: "#577d98" }}>motion.</span>
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#657987]">Interaction and visual studies, all running live. Press Copy code on any card to take it with you.</p>
      </motion.header>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1, ease }} className="sticky top-[72px] z-40 mb-8 w-fit">
        <SectionNav active={active} />
      </motion.div>

      <div className="flex flex-col gap-6">
        {SECTIONS.map(({ key, Lab }) => (
          <section key={key} id={key} className="scroll-mt-36 rounded-[36px] border border-white/80 bg-white/35 p-4 sm:p-5" style={cardShadow}>
            <Lab />
          </section>
        ))}
      </div>
    </div>
  </main>;
}
