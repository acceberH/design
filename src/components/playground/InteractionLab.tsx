"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { LabCard, LabSection } from "@/components/playground/lab";

/** Each microinteraction is one idea; the line under the name says which. */
const INTERACTIONS = [
  { name: "Magnetic Button", kind: "Spring", note: "Swells on hover, squashes on press, and jolts when clicked." },
  { name: "Elastic Toggle", kind: "Spring", note: "A thumb that overshoots on its way across and settles back." },
  { name: "Drag to Confirm", kind: "Gesture", note: "A handle bound to a track: the gesture behind slide-to-confirm." },
  { name: "AI Thinking State", kind: "Loading", note: "Three dots that ripple while the model works.", dark: true },
  { name: "Morphing Search", kind: "Layout", note: "A search icon that stretches into a full field." },
  { name: "Smart Tooltip", kind: "Feedback", note: "Appears on hover and keyboard focus alike: useful, not interruptive." },
  { name: "File Upload", kind: "Input", note: "A dashed target that confirms once a file is chosen." },
  { name: "Voice Recording", kind: "Status", note: "A pulsing light that shows you are live.", dark: true },
] as const;

export const INTERACTION_COUNT = INTERACTIONS.length;

type Interaction = (typeof INTERACTIONS)[number];

function MagneticButton() {
  const [jolt, setJolt] = useState(false);
  return (
    <motion.button
      type="button"
      onClick={() => setJolt(!jolt)}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      animate={jolt ? { x: [0, 7, -5, 0], y: [0, -4, 3, 0] } : { x: 0, y: 0 }}
      className="rounded-full bg-[#183144] px-5 py-2.5 text-xs font-semibold text-white"
    >
      Explore
    </motion.button>
  );
}

function ElasticToggle() {
  const [on, setOn] = useState(false);
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn(!on)} className="relative h-10 w-20 rounded-full" style={{ background: on ? "#5a829b" : "#d8e3e7" }}>
      <motion.span className="absolute top-1 h-8 w-8 rounded-full bg-white shadow-sm" animate={{ left: on ? 44 : 4 }} transition={{ type: "spring", stiffness: 440, damping: 24 }} />
    </button>
  );
}

function DragToConfirm() {
  return (
    <div className="rounded-full bg-[#dfe9ed] p-1">
      <motion.div drag="x" dragConstraints={{ left: 0, right: 120 }} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#587d95] text-sm text-white">→</motion.div>
    </div>
  );
}

function ThinkingDots() {
  const [thinking, setThinking] = useState(false);
  return (
    <button type="button" onClick={() => setThinking(!thinking)} className="flex h-10 items-center gap-1 rounded-full bg-white/10 px-4 text-xs text-white">
      {thinking
        ? [0, 1, 2].map((dot) => <motion.span key={dot} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, delay: dot * 0.13, duration: 0.55 }} className="h-1.5 w-1.5 rounded-full bg-[#b7d9e7]" />)
        : "Think"}
    </button>
  );
}

function MorphingSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <motion.div animate={{ width: open ? "100%" : 48 }} className="overflow-hidden rounded-full border border-[#9ab2bd]/45 bg-white">
      <button type="button" onClick={() => setOpen(!open)} className="h-10 w-12 text-[#526f80]">⌕</button>
      {open && <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="w-[calc(100%-3rem)] bg-transparent text-xs outline-none" />}
    </motion.div>
  );
}

function SmartTooltip() {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <button type="button" onMouseEnter={() => setShown(true)} onMouseLeave={() => setShown(false)} onFocus={() => setShown(true)} onBlur={() => setShown(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-current text-sm">?</button>
      <motion.span initial={false} animate={{ opacity: shown ? 1 : 0, y: shown ? -6 : 0 }} className="pointer-events-none absolute bottom-full left-0 mb-1 w-32 rounded-lg bg-[#183144] px-2 py-1.5 text-[10px] text-white">Useful, not interruptive.</motion.span>
    </div>
  );
}

function FileUpload() {
  const [ready, setReady] = useState(false);
  return (
    <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#7e9aaa] px-3 text-xs text-[#5c7584]">
      <input type="file" className="sr-only" onChange={() => setReady(true)} />
      {ready ? "File ready" : "Choose file"}
    </label>
  );
}

function VoiceRecording() {
  const [live, setLive] = useState(false);
  return (
    <button type="button" onClick={() => setLive(!live)} className="flex h-10 items-center gap-2 rounded-full bg-white/10 px-3 text-xs text-white">
      <motion.span animate={live ? { scale: [1, 1.45, 1] } : { scale: 1 }} transition={{ repeat: Infinity, duration: 0.8 }} className="h-2.5 w-2.5 rounded-full bg-[#ef6b6b]" />
      {live ? "Recording" : "Record"}
    </button>
  );
}

const PREVIEWS: Record<Interaction["name"], () => React.JSX.Element> = {
  "Magnetic Button": MagneticButton,
  "Elastic Toggle": ElasticToggle,
  "Drag to Confirm": DragToConfirm,
  "AI Thinking State": ThinkingDots,
  "Morphing Search": MorphingSearch,
  "Smart Tooltip": SmartTooltip,
  "File Upload": FileUpload,
  "Voice Recording": VoiceRecording,
};

/** Which source each card copies. */
const SNIPPETS: Record<Interaction["name"], string> = {
  "Magnetic Button": "magnetic-button",
  "Elastic Toggle": "elastic-toggle",
  "Drag to Confirm": "drag-to-confirm",
  "AI Thinking State": "thinking-dots",
  "Morphing Search": "morphing-search",
  "Smart Tooltip": "smart-tooltip",
  "File Upload": "file-upload",
  "Voice Recording": "voice-recording",
};

function InteractionCard({ item, index }: { item: Interaction; index: number }) {
  const isDark = "dark" in item;
  const Preview = PREVIEWS[item.name];
  return (
    <LabCard index={index + 1} eyebrow={item.kind} dark={isDark} compact snippet={SNIPPETS[item.name]}>
      <div className="mt-7 flex h-[72px] items-center justify-center"><Preview /></div>
      <h3 className="mt-5 text-xl font-semibold tracking-[-0.04em]">{item.name}</h3>
      <p className={`mt-3 text-xs leading-relaxed ${isDark ? "text-[#b7cbd5]" : "text-[#647b88]"}`}>{item.note}</p>
    </LabCard>
  );
}

export default function InteractionLab() {
  return (
    <LabSection
      eyebrow="Interaction"
      title="Small things that feel right."
      blurb="Eight microinteractions, one idea each. No case studies, just things to play with. Built with React and Framer Motion."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {INTERACTIONS.map((item, index) => <InteractionCard key={item.name} item={item} index={index} />)}
      </div>
    </LabSection>
  );
}
