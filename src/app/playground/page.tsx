"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import LiquidOrganism, { type Condition } from "@/components/LiquidOrganism";
import DeepDiveLab from "@/components/playground/DeepDiveLab";
import MotionLab from "@/components/playground/MotionLab";
import ClothLab from "@/components/playground/ClothLab";

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];
type Pointer = { x: number; y: number; active: boolean };

const TABS = [
  { key: "generative", label: "Generative" },
  { key: "interaction", label: "Interaction" },
  { key: "engineering", label: "Engineering" },
  { key: "motion", label: "Motion" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function PlaygroundTabs({ active, onChange }: { active: TabKey; onChange: (key: TabKey) => void }) {
  return (
    <div role="tablist" aria-label="Playground categories" className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/80 bg-white/35 p-1">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          onClick={() => onChange(tab.key)}
          className={`relative rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active === tab.key ? "text-white" : "text-[#637f91] hover:text-[#102033]"}`}
        >
          {active === tab.key && (
            <motion.span
              layoutId="playground-tab-pill"
              className="absolute inset-0 rounded-full bg-[#102033]"
              transition={{ type: "spring", stiffness: 440, damping: 32 }}
            />
          )}
          <span className="relative z-[1]">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}

function FlowFieldStudy() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0, active: false });
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let frame = 0, visible = true, width = 0, height = 0;
    let particles: { x: number; y: number; vx: number; vy: number; phase: number }[] = [];
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) return; // not laid out yet — ResizeObserver fires again once it is
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width; height = bounds.height;
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = Array.from({ length: width < 600 ? 110 : 180 }, () => ({ x: Math.random() * width, y: Math.random() * height, vx: 0, vy: 0, phase: Math.random() * Math.PI * 2 }));
    };
    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        const angle = Math.sin(particle.y * 0.012 + particle.phase) * 1.4 + Math.cos(particle.x * 0.009 - particle.phase) * 1.1;
        particle.vx += Math.cos(angle) * 0.035; particle.vy += Math.sin(angle) * 0.035;
        if (pointer.current.active) {
          const dx = particle.x - pointer.current.x, dy = particle.y - pointer.current.y;
          const distance = Math.max(Math.hypot(dx, dy), 1);
          if (distance < 180) { const force = (1 - distance / 180) * 0.35; particle.vx += (dx / distance) * force; particle.vy += (dy / distance) * force; }
        }
        particle.vx *= 0.95; particle.vy *= 0.95;
        const fromX = particle.x, fromY = particle.y;
        particle.x += particle.vx + Math.cos(angle) * 0.45; particle.y += particle.vy + Math.sin(angle) * 0.45;
        if (particle.x < -8) particle.x = width + 8; if (particle.x > width + 8) particle.x = -8;
        if (particle.y < -8) particle.y = height + 8; if (particle.y > height + 8) particle.y = -8;
        context.beginPath(); context.moveTo(fromX, fromY); context.lineTo(particle.x, particle.y);
        context.strokeStyle = "rgba(61, 111, 142, 0.48)"; context.lineWidth = 1; context.stroke();
      }
      if (!shouldReduceMotion && visible) frame = requestAnimationFrame(draw);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !shouldReduceMotion) { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); } }, { threshold: 0.05 });
    observer.observe(canvas);
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas); resize(); draw();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect(); };
  }, [shouldReduceMotion]);

  return <article className="relative col-span-1 min-h-[370px] overflow-hidden rounded-[28px] border border-white/80 bg-[#dfecef] sm:col-span-2" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 12px 40px rgba(46,73,94,0.08)" }}>
    <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); pointer.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, active: true }; }} onPointerLeave={() => { pointer.current.active = false; }} aria-label="Interactive flow field" />
    <div className="pointer-events-none relative z-[1] flex h-full min-h-[370px] flex-col justify-between p-7">
      <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[#466b82]"><span>Flow Field</span><span className="rounded-full border border-[#466b82]/20 bg-white/45 px-2.5 py-1 normal-case tracking-normal">Move your cursor</span></div>
      <div><h2 className="max-w-md text-[clamp(2.5rem,5vw,5.4rem)] font-semibold leading-[0.86] tracking-[-0.06em] text-[#102033]">A field that responds to attention.</h2><p className="mt-4 max-w-sm text-sm leading-relaxed text-[#4c6d80]">Particles follow an ambient vector field, then bend away from your cursor.</p></div>
    </div>
  </article>;
}

function LiquidGradientStudy() {
  const [cursor, setCursor] = useState({ x: 50, y: 50, velocity: 0 });
  const lastPoint = useRef({ x: 50, y: 50 });
  const shouldReduceMotion = useReducedMotion();
  return <article className="relative min-h-[370px] overflow-hidden rounded-[28px] bg-[#15283a] p-7 text-[#eff7fa]" style={{ boxShadow: "0 12px 40px rgba(17,36,54,0.16)" }} onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); const x = ((event.clientX - bounds.left) / bounds.width) * 100, y = ((event.clientY - bounds.top) / bounds.height) * 100; const velocity = Math.min(Math.hypot(x - lastPoint.current.x, y - lastPoint.current.y) * 1.6, 30); lastPoint.current = { x, y }; setCursor({ x, y, velocity }); }}>
    <motion.div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#78b9d7]/70 blur-3xl" animate={shouldReduceMotion ? {} : { x: (cursor.x - 50) * 1.4, y: (cursor.y - 50) * 1.15, scale: 1 + cursor.velocity / 55 }} transition={{ type: "spring", stiffness: 70, damping: 18 }} />
    <motion.div className="absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-[#8ba78e]/55 blur-3xl" animate={shouldReduceMotion ? {} : { x: (cursor.x - 50) * -0.9, y: (cursor.y - 50) * -1.1, scale: 1 + cursor.velocity / 70 }} transition={{ type: "spring", stiffness: 65, damping: 20 }} />
    <motion.div className="absolute left-[35%] top-[34%] h-36 w-36 rounded-full bg-[#d5e3ba]/30 blur-2xl" animate={shouldReduceMotion ? {} : { x: (cursor.x - 50) * 0.75, y: (cursor.y - 50) * 0.7, scale: 1 + cursor.velocity / 45 }} transition={{ type: "spring", stiffness: 80, damping: 18 }} />
    <div className="relative z-[1] flex h-full min-h-[314px] flex-col justify-between"><div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[#aac4d2]"><span>Liquid Gradient</span><span>Velocity reactive</span></div><div><h2 className="text-[clamp(2.7rem,5vw,4.6rem)] leading-[0.88] tracking-[-0.065em]" style={{ fontFamily: "'Instrument Serif', serif", fontStyle: "italic", color: "#bde2f4" }}>Color has momentum.</h2><p className="mt-4 max-w-xs text-sm leading-relaxed text-[#c2d2da]">The faster the cursor travels, the more the gradient stretches and shifts.</p></div></div>
  </article>;
}

function TypeParticlesStudy() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0, active: false });
  const shouldReduceMotion = useReducedMotion();
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let frame = 0, visible = true, width = 0, height = 0;
    let particles: { x: number; y: number; tx: number; ty: number }[] = [];
    const resize = () => {
      const bounds = canvas.getBoundingClientRect(), ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (bounds.width === 0 || bounds.height === 0) return; // not laid out yet — ResizeObserver fires again once it is
      width = bounds.width; height = bounds.height; canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const sample = document.createElement("canvas"); sample.width = canvas.width; sample.height = canvas.height;
      const sampleContext = sample.getContext("2d"); if (!sampleContext) return;
      const fontSize = Math.min(width * 0.31, 170) * ratio;
      sampleContext.fillStyle = "#fff"; sampleContext.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif`; sampleContext.textAlign = "center"; sampleContext.textBaseline = "middle"; sampleContext.fillText("REB", sample.width / 2, sample.height / 2 + fontSize * 0.05);
      const pixels = sampleContext.getImageData(0, 0, sample.width, sample.height).data, step = Math.max(Math.round(5 * ratio), 5);
      const next: { x: number; y: number; tx: number; ty: number }[] = [];
      for (let y = 0; y < sample.height; y += step) for (let x = 0; x < sample.width; x += step) if (pixels[(y * sample.width + x) * 4 + 3] > 100) { const tx = x / ratio, ty = y / ratio; next.push({ x: tx + (Math.random() - 0.5) * 70, y: ty + (Math.random() - 0.5) * 70, tx, ty }); }
      particles = next;
    };
    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        let targetX = particle.tx, targetY = particle.ty;
        if (pointer.current.active) { const dx = particle.x - pointer.current.x, dy = particle.y - pointer.current.y, distance = Math.max(Math.hypot(dx, dy), 1); if (distance < 100) { const force = (1 - distance / 100) * 52; targetX += (dx / distance) * force; targetY += (dy / distance) * force; } }
        particle.x += (targetX - particle.x) * 0.12; particle.y += (targetY - particle.y) * 0.12;
        context.beginPath(); context.arc(particle.x, particle.y, 1.55, 0, Math.PI * 2); context.fillStyle = "rgba(213, 237, 248, 0.9)"; context.fill();
      }
      if (!shouldReduceMotion && visible) frame = requestAnimationFrame(draw);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !shouldReduceMotion) { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); } }, { threshold: 0.05 }); observer.observe(canvas);
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas); resize(); draw();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect(); };
  }, [shouldReduceMotion]);
  return <article className="relative min-h-[370px] overflow-hidden rounded-[28px] border border-[#29465b]/25 bg-[#0d1d2b] p-7" style={{ boxShadow: "0 12px 40px rgba(17,36,54,0.16)" }}>
    <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); pointer.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, active: true }; }} onPointerLeave={() => { pointer.current.active = false; }} aria-label="Interactive REB particle lettering" />
    <div className="pointer-events-none relative z-[1] flex h-full min-h-[314px] flex-col justify-between"><div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[#9bb9ca]"><span>Type Particles</span><span>Approach</span></div><p className="max-w-[230px] text-sm leading-relaxed text-[#b8cbd5]">REB breaks apart under your cursor, then finds its way back.</p></div>
  </article>;
}

const INTERACTIONS = ["Magnetic Button", "Elastic Toggle", "Drag to Confirm", "AI Thinking State", "Morphing Search", "Smart Tooltip", "File Upload", "Voice Recording"] as const;

function InteractionCard({ name, index }: { name: typeof INTERACTIONS[number]; index: number }) {
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState("");
  const isDark = name === "AI Thinking State" || name === "Voice Recording";
  const preview = name === "Elastic Toggle" ? <button type="button" aria-pressed={playing} onClick={() => setPlaying(!playing)} className="relative h-10 w-20 rounded-full" style={{ background: playing ? "#5a829b" : "#d8e3e7" }}><motion.span className="absolute top-1 h-8 w-8 rounded-full bg-white shadow-sm" animate={{ left: playing ? 44 : 4 }} transition={{ type: "spring", stiffness: 440, damping: 24 }} /></button> : name === "Drag to Confirm" ? <div className="rounded-full bg-[#dfe9ed] p-1"><motion.div drag="x" dragConstraints={{ left: 0, right: 120 }} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#587d95] text-sm text-white">→</motion.div></div> : name === "Morphing Search" ? <motion.div animate={{ width: playing ? "100%" : 48 }} className="overflow-hidden rounded-full border border-[#9ab2bd]/45 bg-white"><button type="button" onClick={() => setPlaying(!playing)} className="h-10 w-12 text-[#526f80]">⌕</button>{playing && <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="w-[calc(100%-3rem)] bg-transparent text-xs outline-none" />}</motion.div> : name === "Smart Tooltip" ? <div className="relative"><button type="button" onMouseEnter={() => setPlaying(true)} onMouseLeave={() => setPlaying(false)} onFocus={() => setPlaying(true)} onBlur={() => setPlaying(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-current text-sm">?</button><motion.span initial={false} animate={{ opacity: playing ? 1 : 0, y: playing ? -6 : 0 }} className="pointer-events-none absolute bottom-full left-0 mb-1 w-32 rounded-lg bg-[#183144] px-2 py-1.5 text-[10px] text-white">Useful, not interruptive.</motion.span></div> : name === "File Upload" ? <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#7e9aaa] px-3 text-xs text-[#5c7584]"><input type="file" className="sr-only" onChange={() => setPlaying(true)} />{playing ? "File ready" : "Choose file"}</label> : name === "Voice Recording" ? <button type="button" onClick={() => setPlaying(!playing)} className="flex h-10 items-center gap-2 rounded-full bg-white/10 px-3 text-xs text-white"><motion.span animate={playing ? { scale: [1, 1.45, 1] } : { scale: 1 }} transition={{ repeat: Infinity, duration: 0.8 }} className="h-2.5 w-2.5 rounded-full bg-[#ef6b6b]" />{playing ? "Recording" : "Record"}</button> : name === "AI Thinking State" ? <button type="button" onClick={() => setPlaying(!playing)} className="flex h-10 items-center gap-1 rounded-full bg-white/10 px-4 text-xs text-white">{playing ? [0, 1, 2].map((dot) => <motion.span key={dot} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, delay: dot * 0.13, duration: 0.55 }} className="h-1.5 w-1.5 rounded-full bg-[#b7d9e7]" />) : "Think"}</button> : <motion.button type="button" onClick={() => setPlaying(!playing)} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }} animate={playing ? { x: [0, 7, -5, 0], y: [0, -4, 3, 0] } : { x: 0, y: 0 }} className="rounded-full bg-[#183144] px-5 py-2.5 text-xs font-semibold text-white">Explore</motion.button>;
  return <article className={`min-h-[240px] rounded-[24px] border p-5 ${isDark ? "border-[#29475d] bg-[#15283a] text-white" : "border-white/80 bg-[#f7faf9] text-[#173044]"}`}><div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.15em] opacity-60"><span>Interaction {String(index + 1).padStart(3, "0")}</span><span>Play</span></div><div className="mt-7 flex h-[72px] items-center justify-center">{preview}</div><h3 className="mt-5 text-xl font-semibold tracking-[-0.04em]">{name}</h3><button type="button" onClick={() => setPlaying(!playing)} className="mt-3 text-xs font-semibold text-[#577d98] underline decoration-[#577d98]/35 underline-offset-4">Play interaction</button><p className={`mt-5 text-xs leading-relaxed ${isDark ? "text-[#b7cbd5]" : "text-[#647b88]"}`}>Exploring spring physics and responsive feedback for a more intentional interaction.</p><p className={`mt-4 text-[10px] uppercase tracking-[0.13em] ${isDark ? "text-[#8eacba]" : "text-[#8297a2]"}`}>Built with React + Framer Motion</p></article>;
}

type WeatherReading = { city: string; country: string; temperature: number; feelsLike: number; humidity: number; wind: number; pressure: number; code: number; time: string; timezone: string };

function weatherLabel(code: number) {
  if (code === 0) return "Clear";
  if (code <= 3) return "Cloudy";
  if (code <= 48) return "Fog";
  if (code <= 67) return "Drizzle";
  if (code <= 82) return "Rain";
  if (code <= 86) return "Snow";
  return "Storm";
}

type CreatureArchetype = "flow" | "radiant" | "crystal";

function creatureArchetype(code: number): CreatureArchetype {
  if (code === 0) return "radiant";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "crystal";
  return "flow";
}

function creatureTraits(weather: WeatherReading): string[] {
  const archetype = creatureArchetype(weather.code);
  const traits = [
    weather.temperature < 8 ? "Calm" : weather.temperature < 20 ? "Balanced" : weather.temperature < 30 ? "Vibrant" : "Electric",
    weather.humidity > 75 ? "Fluid" : weather.humidity > 45 ? "Adaptive" : "Airy",
    weather.wind > 28 ? "Restless" : weather.wind > 14 ? "Alert" : "Still",
    archetype === "flow" ? "Melancholic" : archetype === "radiant" ? "Radiant" : "Fragile",
    weather.humidity > 60 && weather.temperature < 15 ? "Soft" : weather.wind > 20 ? "Sharp" : "Gentle",
  ];
  return Array.from(new Set(traits)).slice(0, 5);
}

function creatureDescription(weather: WeatherReading) {
  const pace = weather.wind > 20 ? "restlessly" : weather.temperature < 10 ? "slowly" : "gently";
  const texture = weather.humidity > 70 ? "heavy with moisture" : weather.humidity > 40 ? "softly humid" : "light and dry";
  return `A living organism, ${texture}, shaped by ${weather.city}'s ${weatherLabel(weather.code).toLowerCase()} conditions. It moves ${pace}.`;
}

function rainFactorFromCode(code: number): number {
  if (code === 0) return 0.02;
  if (code <= 3) return 0.08;
  if (code <= 48) return 0.2;
  if (code <= 57) return 0.45;
  if (code <= 67) return 0.7;
  if (code <= 77) return 0.5;
  if (code <= 82) return 0.85;
  if (code <= 86) return 0.55;
  return 0.95;
}

function conditionFromCode(code: number): Condition {
  if (code === 0) return "clear";
  if (code <= 48) return "cloudy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
}

function ConditionIcon({ code, className }: { code: number; className?: string }) {
  const stroke = { stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  if (code === 0) return (
    <svg viewBox="0 0 24 24" className={className}>
      <circle cx={12} cy={12} r={4.6} {...stroke} />
      <g {...stroke}>{[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => { const rad = (deg * Math.PI) / 180; return <line key={deg} x1={12 + Math.cos(rad) * 7.4} y1={12 + Math.sin(rad) * 7.4} x2={12 + Math.cos(rad) * 9.8} y2={12 + Math.sin(rad) * 9.8} />; })}</g>
    </svg>
  );
  if (code <= 3) return <svg viewBox="0 0 24 24" className={className}><path d="M7 16.5a4 4 0 0 1 .3-8 5 5 0 0 1 9.6 1.6A3.6 3.6 0 0 1 17 16.5H7Z" {...stroke} /></svg>;
  if (code <= 48) return <svg viewBox="0 0 24 24" className={className}><g {...stroke}><line x1={4} y1={10} x2={20} y2={10} /><line x1={3} y1={14} x2={21} y2={14} /><line x1={5} y1={18} x2={19} y2={18} /></g></svg>;
  if (code <= 82) return (
    <svg viewBox="0 0 24 24" className={className}>
      <path d="M7 13.5a4 4 0 0 1 .3-8 5 5 0 0 1 9.6 1.6A3.6 3.6 0 0 1 17 13.5H7Z" {...stroke} />
      <g {...stroke}><line x1={9} y1={16} x2={8} y2={19.5} /><line x1={12.5} y1={16} x2={11.5} y2={19.5} /><line x1={16} y1={16} x2={15} y2={19.5} /></g>
    </svg>
  );
  if (code <= 86) return <svg viewBox="0 0 24 24" className={className}><g {...stroke}>{[0, 60, 120].map((deg) => { const rad = (deg * Math.PI) / 180; return <line key={deg} x1={12 - Math.cos(rad) * 7} y1={12 - Math.sin(rad) * 7} x2={12 + Math.cos(rad) * 7} y2={12 + Math.sin(rad) * 7} />; })}</g></svg>;
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path d="M7 13.5a4 4 0 0 1 .3-8 5 5 0 0 1 9.6 1.6A3.6 3.6 0 0 1 17 13.5H7Z" {...stroke} />
      <path d="M13 15l-2.4 4h2.8L11 23" {...stroke} />
    </svg>
  );
}

function WeatherOrganismLab() {
  const [query, setQuery] = useState("Seattle"), [weather, setWeather] = useState<WeatherReading | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const loadWeather = async (city: string) => { setLoading(true); setError(""); try { const place = (await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`)).json()).results?.[0]; if (!place) throw new Error("City not found"); const data = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure,apparent_temperature&timezone=auto`)).json(); if (!data.current) throw new Error("Weather unavailable"); setWeather({ city: place.name, country: place.country, temperature: Math.round(data.current.temperature_2m), feelsLike: Math.round(data.current.apparent_temperature), humidity: Math.round(data.current.relative_humidity_2m), wind: Math.round(data.current.wind_speed_10m), pressure: Math.round(data.current.surface_pressure), code: data.current.weather_code, time: data.current.time, timezone: data.timezone_abbreviation || data.timezone || "Local" }); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load weather"); } finally { setLoading(false); } };
  useEffect(() => { void loadWeather("Seattle"); }, []);
  const traits = weather ? creatureTraits(weather) : [];
  return (
    <section id="weather-organism" className="relative overflow-hidden rounded-[32px] border border-white/[0.06] bg-[#05070a] p-5 text-[#eef3f5] sm:p-8" style={{ boxShadow: "0 24px 70px rgba(0,0,0,0.45)" }}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.03)_0%,transparent_60%)]" />
      <div className="relative z-[1] flex flex-col gap-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7d95a2]">Study 03 — Weather as a Living Organism</p>
            <h2 className="mt-3 max-w-xl text-[clamp(2.4rem,4.6vw,4.6rem)] font-semibold leading-[0.92] tracking-[-0.055em]">Weather has a body.</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#8ea0aa]">Each creature is generated live from real weather data — its form, color, and motion shift with temperature, humidity, and wind.</p>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); void loadWeather(query); }} className="flex w-full max-w-xs shrink-0 rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md">
            <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="City" className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-[#6b7d87]" placeholder="Try Tokyo, Reykjavik…" />
            <button type="submit" className="rounded-full bg-[#eef3f5] px-4 py-2 text-xs font-semibold text-[#0a1218]">Generate</button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_260px]">
          <div className="relative min-h-[360px] overflow-hidden rounded-[24px] border border-white/[0.05] bg-[#080b0f] sm:min-h-[440px]">
            {weather && (
              <div className="absolute inset-0">
                <LiquidOrganism
                  weather={{
                    temperature: weather.temperature,
                    humidity: weather.humidity,
                    wind: weather.wind,
                    rain: rainFactorFromCode(weather.code),
                    pressure: weather.pressure,
                    condition: conditionFromCode(weather.code),
                  }}
                />
              </div>
            )}
            {loading && !weather && <p className="absolute inset-0 flex items-center justify-center text-sm text-[#8ea0aa]">Sensing the atmosphere…</p>}
            {error && <p className="absolute inset-x-0 bottom-5 text-center text-sm text-[#f0b9ad]">{error}</p>}
          </div>

          {weather && (
            <div className="flex flex-col gap-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d95a2]">{weather.city}, {weather.country}</p>
                <div className="mt-2 flex items-center gap-3">
                  <ConditionIcon code={weather.code} className="h-8 w-8 text-[#cfe0e7]" />
                  <div><p className="text-3xl font-semibold leading-none">{weather.temperature}°C</p><p className="mt-1 text-xs text-[#8ea0aa]">{weatherLabel(weather.code)}</p></div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 border-t border-white/[0.07] pt-5 text-sm">
                <div className="flex justify-between"><span className="text-[#7d95a2]">Humidity</span><span>{weather.humidity}%</span></div>
                <div className="flex justify-between"><span className="text-[#7d95a2]">Wind</span><span>{weather.wind} km/h</span></div>
                <div className="flex justify-between"><span className="text-[#7d95a2]">Pressure</span><span>{weather.pressure} hPa</span></div>
                <div className="flex justify-between"><span className="text-[#7d95a2]">Feels like</span><span>{weather.feelsLike}°C</span></div>
              </div>

              <div className="border-t border-white/[0.07] pt-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7d95a2]">Creature traits</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {traits.map((trait) => <span key={trait} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[#cfe0e7]">{trait}</span>)}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-[#8ea0aa]">{creatureDescription(weather)}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const cardShadow = { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.86), 0 18px 60px rgba(46,73,94,0.06)" };

export default function PlaygroundPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("generative");

  return <main className="min-h-screen overflow-hidden px-4 pb-36 pt-28 sm:px-6 lg:px-8" style={{ background: "#f4f7f8" }}>
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true"><div className="absolute -left-24 -top-40 h-[560px] w-[560px] rounded-full" style={{ background: "radial-gradient(circle, rgba(99,142,168,0.22), transparent 68%)" }} /><div className="absolute -right-32 bottom-0 h-[540px] w-[540px] rounded-full" style={{ background: "radial-gradient(circle, rgba(126,158,141,0.16), transparent 70%)" }} /></div>
    <div className="relative mx-auto max-w-[75vw]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease }} className="mb-10 max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Playground</p>
        <h1 className="mt-4 text-[clamp(3.8rem,10vw,9rem)] font-semibold leading-[0.82] tracking-[-0.075em] text-[#102033]">Play<br /><span style={{ fontFamily: "'Instrument Serif', serif", fontStyle: "italic", fontWeight: 400, color: "#577d98" }}>with motion.</span></h1>
        <p className="mt-8 max-w-lg text-base leading-relaxed text-[#657987]">A living collection of interaction and visual studies — tests, fragments, and things worth playing with.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1, ease }} className="mb-8">
        <PlaygroundTabs active={activeTab} onChange={setActiveTab} />
      </motion.div>

      <AnimatePresence mode="wait">
        {activeTab === "generative" && (
          <motion.div key="generative" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4, ease }}>
            <section className="rounded-[36px] border border-white/80 bg-white/35 p-4 sm:p-5" style={cardShadow}>
              <div className="mb-7 flex flex-col justify-between gap-4 px-2 pt-2 sm:flex-row sm:items-end"><div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Study 01</p><h2 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#102033]">Generative Hero Lab</h2></div><p className="max-w-sm text-sm leading-relaxed text-[#657987]">Three interactive directions for an expressive hero background.</p></div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><FlowFieldStudy /><LiquidGradientStudy /><TypeParticlesStudy /></div>
            </section>
            <div className="mt-5"><WeatherOrganismLab /></div>
          </motion.div>
        )}

        {activeTab === "interaction" && (
          <motion.div key="interaction" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4, ease }}>
            <section className="rounded-[36px] border border-white/80 bg-white/35 p-4 sm:p-5" style={cardShadow}>
              <div className="mb-7 flex flex-col justify-between gap-4 px-2 pt-2 sm:flex-row sm:items-end"><div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Ongoing collection</p><h2 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#102033]">Microinteraction Lab</h2></div><p className="max-w-sm text-sm leading-relaxed text-[#657987]">Small, focused interaction studies. No case studies, just things to play with.</p></div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{INTERACTIONS.map((name, index) => <InteractionCard key={name} name={name} index={index} />)}</div>
            </section>
            <section className="mt-5 rounded-[36px] border border-white/80 bg-white/35 p-4 sm:p-5" style={cardShadow}>
              <ClothLab />
            </section>
          </motion.div>
        )}

        {activeTab === "engineering" && (
          <motion.div key="engineering" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4, ease }}>
            <section className="rounded-[36px] border border-white/80 bg-white/35 p-4 sm:p-5" style={cardShadow}>
              <DeepDiveLab />
            </section>
          </motion.div>
        )}

        {activeTab === "motion" && (
          <motion.div key="motion" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4, ease }}>
            <section className="rounded-[36px] border border-white/80 bg-white/35 p-4 sm:p-5" style={cardShadow}>
              <MotionLab />
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  </main>;
}
