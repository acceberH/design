"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import ClothLab from "@/components/playground/ClothLab";
import { StripCarousel, type StripItem } from "@/components/StripCarousel";
import { LabCard, LabSection } from "@/components/playground/lab";
import { CopyCode } from "@/components/playground/CopyCode";

export const GENERATIVE_COUNT = 5;

type Pointer = { x: number; y: number; active: boolean };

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
      <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[#466b82]"><span>No. 01 · Flow Field</span><span className="pointer-events-auto flex items-center gap-3"><span className="rounded-full border border-[#466b82]/20 bg-white/45 px-2.5 py-1 normal-case tracking-normal">Move your cursor</span><CopyCode snippet="flow-field" /></span></div>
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
    <div className="relative z-[1] flex h-full min-h-[314px] flex-col justify-between"><div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[#aac4d2]"><span>No. 02 · Liquid Gradient</span><span className="flex items-center gap-3">Velocity reactive<CopyCode snippet="liquid-gradient" dark /></span></div><div><h2 className="text-[clamp(2.7rem,5vw,4.6rem)] leading-[0.88] tracking-[-0.065em]" style={{ fontFamily: "'Instrument Serif', serif", fontStyle: "italic", color: "#bde2f4" }}>Color has momentum.</h2><p className="mt-4 max-w-xs text-sm leading-relaxed text-[#c2d2da]">The faster the cursor travels, the more the gradient stretches and shifts.</p></div></div>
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
    <div className="pointer-events-none relative z-[1] flex h-full min-h-[314px] flex-col justify-between"><div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[#9bb9ca]"><span>No. 03 · Type Particles</span><span className="pointer-events-auto flex items-center gap-3">Approach<CopyCode snippet="type-particles" dark /></span></div><p className="max-w-[230px] text-sm leading-relaxed text-[#b8cbd5]">REB breaks apart under your cursor, then finds its way back.</p></div>
  </article>;
}

const STRIP_ITEMS: StripItem[] = [
  { title: "Aurora", type: "Colour study", image: "/strip-demo/1.jpg" },
  { title: "Tidal", type: "Colour study", image: "/strip-demo/2.jpg" },
  { title: "Moss", type: "Colour study", image: "/strip-demo/3.jpg" },
  { title: "Lilac", type: "Colour study", image: "/strip-demo/4.jpg" },
  { title: "Ember", type: "Colour study", image: "/strip-demo/5.jpg" },
  { title: "Lagoon", type: "Colour study", image: "/strip-demo/6.jpg" },
];

export default function GenerativeLab() {
  return (
    <LabSection
      eyebrow="Generative"
      blurb="Canvas, gradients and WebGL. Each one reacts to the cursor, the speed of your hand, or the wind."
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FlowFieldStudy />
        <LiquidGradientStudy />
        <TypeParticlesStudy />
        <div className="relative rounded-[28px] border border-white/80 bg-[#f7faf9] p-4 lg:col-span-2" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 30px rgba(46,73,94,0.06)" }}>
          <div className="absolute right-4 top-4 z-10"><CopyCode snippet="cloth" /></div>
          <ClothLab />
        </div>
        <div className="lg:col-span-2">
          <LabCard index={5} eyebrow="Looping strip" dark snippet="looping-strip">
            <p className="mb-4 max-w-md text-sm leading-relaxed text-[#9db2bd]">The Work page as a toy: a looping strip that bends with the speed of your hand. Drag or swipe sideways; swap in your own images and links.</p>
            <div className="relative h-[460px] overflow-hidden rounded-[20px] bg-[#f5f4ef]">
              <StripCarousel items={STRIP_ITEMS} embedded />
            </div>
          </LabCard>
        </div>
      </div>
    </LabSection>
  );
}
