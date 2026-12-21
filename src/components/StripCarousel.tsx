"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import "./StripCarousel.css";

export type StripItem = {
  title: string;
  type: string;
  image: string;
  /** Where a click goes. Leave it out for a strip that is only for looking at. */
  href?: string;
  /** Natural image size, only used for the aspect ratio. Read from the image itself when left out. */
  width?: number;
  height?: number;
};

// Feel
const LERP = 0.1; // how quickly the strip catches up with where the input wants it
const VEL_NORM = 0.16; // viewport widths of lag that count as "full speed"
const REST = 0.13; // depth of the curve at rest, in viewport widths
const GAIN = 0.12; // extra depth at full speed
const TAIL = 1.2; // how fast the wave flattens off screen
const PAD = 0.5; // viewport widths either side that cards stay live
const PERSPECTIVE = 1100; // px, same as the floor
const COL = 2; // px: every card is drawn as columns this wide, each with its own depth
const RADIUS = 20; // px corner radius of a card
const GAP = 10; // px between cards

const wrap = (v: number, min: number, max: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

/** Depth profile of the strip across the screen, q in [-1, 1]: near on the left, far on the right. */
const shape = (q: number) => Math.sin(Math.PI * q) * Math.exp(-TAIL * q * q);

type Card = {
  item: StripItem;
  copy: boolean;
  left: number;
  w: number;
  h: number;
  x: number; // current on-screen x of the flat card
  z: number; // depth at the card's centre, used to paint far cards first
  tex: HTMLCanvasElement | null; // the cover, pre-scaled to a little more than the card's size
  texScale: number; // texture pixels per CSS pixel of the card
};

/**
 * A looping, inertial strip of cards, drawn on a single canvas. Nothing scrolls: input moves a target,
 * the position chases it, every card is re-wrapped around the loop each frame, and each card is painted
 * as thin columns whose height and position come from a perspective projection of the strip's curve.
 * The lag between target and position (the velocity) deepens the curve.
 *
 * It used to be DOM slices, but a few hundred composited layers with huge backgrounds dropped tiles on
 * high-resolution screens. One canvas has no layers to drop.
 */
/** The floor grid for a strip inside a card, drawn on the canvas. The full-screen strip uses a CSS plane for this, but a plane that size is too heavy to keep next to a page full of other canvases. */
function drawFloor(ctx: CanvasRenderingContext2D, ww: number, hh: number) {
  const top = hh * 0.72;
  const vanishY = hh * 0.2;
  const fade = ctx.createLinearGradient(0, top, 0, hh);
  fade.addColorStop(0, "rgba(17,17,17,0.2)");
  fade.addColorStop(0.55, "rgba(17,17,17,0.11)");
  fade.addColorStop(1, "rgba(17,17,17,0)");
  ctx.strokeStyle = fade;
  ctx.lineWidth = 1;
  ctx.beginPath();
  // Rows get further apart toward the viewer.
  for (let i = 0; i < 6; i++) {
    const y = top + (hh - top) * (i / 6) ** 1.8;
    ctx.moveTo(0, y);
    ctx.lineTo(ww, y);
  }
  // Columns fan out from a vanishing point above the strip.
  const cx = ww / 2;
  const reach = (hh - vanishY) / (top - vanishY);
  for (let k = -14; k <= 14; k++) {
    const x0 = cx + k * 110;
    ctx.moveTo(cx + (x0 - cx) / reach, top);
    ctx.lineTo(x0, hh);
  }
  ctx.stroke();
}

/** `embedded` is for a card inside a scrolling page: vertical wheel and arrow keys are left to the page, so only sideways swipes, drags and keys while hovered move the strip. */
export function StripCarousel({ items, embedded = false }: { items: StripItem[]; embedded?: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  // Doubled so the loop always outruns the viewport, even for a handful of cases.
  const loop = useMemo(() => [...items, ...items].map((item, i) => ({ item, copy: i >= items.length })), [items]);

  useEffect(() => {
    const host = stage.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!host || !cv || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cards: Card[] = loop.map(({ item, copy }) => ({ item, copy, left: 0, w: 0, h: 0, x: 0, z: 0, tex: null, texScale: 1 }));
    const images = new Map<string, HTMLImageElement>();
    let ww = 0;
    let hh = 0;
    let dpr = 1;
    let period = 1;
    let measured = false;
    const s = { t: 0, a: 0 };
    let depth = 0;
    let frame = 0;
    let last = 0;
    let dragging = false;
    let moved = 0;
    let visible: Card[] = [];

    // Covers are huge screenshots (up to 4600px wide). The columns are then cut from the bitmap at fractional
    // positions and scaled again, so a bitmap exactly the size of the card comes out soft. Bake it larger
    // than the card and halve the cover down to it in steps, so the final resample has detail to keep.
    const OVERSAMPLE = 1.6;
    const baked = new Map<string, HTMLCanvasElement>();
    const bake = (card: Card) => {
      const img = images.get(card.item.image);
      if (!img || !img.complete || !img.naturalWidth || !card.w) return;
      const scale = Math.min(dpr * OVERSAMPLE, img.naturalWidth / card.w);
      const width = Math.ceil(card.w * scale);
      const height = Math.ceil(card.h * scale);
      const key = `${card.item.image}@${width}x${height}`;
      const hit = baked.get(key);
      if (hit) { card.tex = hit; card.texScale = scale; return; }
      let src: CanvasImageSource = img;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      // Halve until the next step would drop below the target, then do the last (< 2x) step.
      while (sw / 2 > width) {
        const half = document.createElement("canvas");
        half.width = Math.ceil(sw / 2);
        half.height = Math.ceil(sh / 2);
        const hctx = half.getContext("2d");
        if (!hctx) return;
        hctx.imageSmoothingQuality = "high";
        hctx.drawImage(src, 0, 0, half.width, half.height);
        src = half; sw = half.width; sh = half.height;
      }
      const tex = document.createElement("canvas");
      tex.width = width;
      tex.height = height;
      const tctx = tex.getContext("2d");
      if (!tctx) return;
      tctx.imageSmoothingQuality = "high";
      tctx.drawImage(src, 0, 0, width, height);
      baked.set(key, tex);
      card.tex = tex;
      card.texScale = scale;
    };

    const layout = () => {
      baked.clear();
      ww = host.clientWidth;
      hh = host.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(ww * dpr);
      cv.height = Math.round(hh * dpr);
      cv.style.width = `${ww}px`;
      cv.style.height = `${hh}px`;
      const h = ww <= 640 ? hh * 0.46 : Math.min(hh * 0.435, 880);
      let cursor = 0;
      for (const card of cards) {
        card.h = h;
        const img = images.get(card.item.image);
        const ratio = card.item.width && card.item.height ? card.item.width / card.item.height : img?.naturalWidth ? img.naturalWidth / img.naturalHeight : 16 / 9;
        card.w = h * ratio;
        card.left = cursor;
        cursor += card.w + GAP;
        card.tex = null;
        bake(card);
      }
      period = cursor;
      if (!measured && cards.length) {
        // Open with the first case centred.
        s.t = s.a = cards[0].left + cards[0].w / 2 - ww / 2;
        measured = true;
      }
      render();
    };

    /** Where column i of a card lands on screen. */
    const column = (card: Card, i: number) => {
      const xl = i * COL;
      const cw = Math.min(COL, card.w - xl);
      const xc = card.x + xl + cw / 2;
      const half = ww / 2;
      const q = (xc - half) / half;
      const z = -depth * shape(q);
      const sc = PERSPECTIVE / Math.max(PERSPECTIVE - z, 200);
      const d = Math.min(xl + cw / 2, card.w - (xl + cw / 2));
      const inset = d < RADIUS ? RADIUS - Math.sqrt(RADIUS * RADIUS - (RADIUS - d) * (RADIUS - d)) : 0;
      return { xl, cw, sx: half + (xc - half) * sc, dw: cw * sc, dh: card.h * sc, sc, inset: inset * sc };
    };

    /** Projected position and scale of a point `local` px into a card, for pinning text to the surface. */
    const pose = (card: Card, local: number) => {
      const half = ww / 2;
      const xc = card.x + local;
      const z = -depth * shape((xc - half) / half);
      const sc = PERSPECTIVE / Math.max(PERSPECTIVE - z, 200);
      return { sx: half + (xc - half) * sc, sc };
    };

    /** The card's silhouette as a smooth polygon. Corners are sampled every half pixel so they stay round. */
    const outline = (card: Card) => {
      const xs: number[] = [];
      for (let l = 0; l < RADIUS; l += 0.5) xs.push(l);
      for (let l = RADIUS; l < card.w - RADIUS; l += 4) xs.push(l);
      for (let l = card.w - RADIUS; l < card.w; l += 0.5) xs.push(l);
      xs.push(card.w);
      const half = ww / 2;
      const top: [number, number][] = [];
      const bottom: [number, number][] = [];
      for (const l of xs) {
        const xc = card.x + l;
        const z = -depth * shape((xc - half) / half);
        const sc = PERSPECTIVE / Math.max(PERSPECTIVE - z, 200);
        const d = Math.min(l, card.w - l);
        const inset = d < RADIUS ? RADIUS - Math.sqrt(Math.max(0, RADIUS * RADIUS - (RADIUS - d) * (RADIUS - d))) : 0;
        const sx = half + (xc - half) * sc;
        top.push([sx, hh / 2 - (card.h / 2 - inset) * sc]);
        bottom.push([sx, hh / 2 + (card.h / 2 - inset) * sc]);
      }
      const path = new Path2D();
      top.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      for (let i = bottom.length - 1; i >= 0; i--) path.lineTo(bottom[i][0], bottom[i][1]);
      path.closePath();
      return path;
    };

    const render = () => {
      if (!ww) return;
      const lag = s.t - s.a;
      const n = Math.tanh(lag / (ww * VEL_NORM));
      const v = reduce ? 0 : Math.min(1, Math.abs(n * Math.abs(n)));
      depth = ww * (REST + GAIN * v);
      const pad = ww * PAD;
      const half = ww / 2;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, ww, hh);
      if (embedded) drawFloor(ctx, ww, hh);

      visible = [];
      for (const card of cards) {
        card.x = wrap(card.left - s.a, -pad - card.w, period - pad - card.w);
        if (card.x > ww * 1.1 || card.x + card.w < -ww * 0.1) continue; // off screen
        card.z = -depth * shape((card.x + card.w / 2 - half) / half);
        visible.push(card);
      }
      visible.sort((p, q) => p.z - q.z); // far cards first, so near ones overlap them

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      for (const card of visible) {
        const cols = Math.ceil(card.w / COL);
        ctx.save();
        ctx.clip(outline(card)); // the clip does the antialiasing; the columns only have to cover it
        ctx.fillStyle = "#e4e4e0";
        for (let i = 0; i < cols; i++) {
          const c = column(card, i);
          if (c.sx + c.dw < 0 || c.sx - c.dw > ww) continue;
          const top = hh / 2 - c.dh / 2 - 1;
          const height = c.dh + 2;
          if (card.tex) ctx.drawImage(card.tex, c.xl * card.texScale, 0, c.cw * card.texScale, card.tex.height, c.sx - c.dw / 2, top, c.dw + 0.8, height);
          else ctx.fillRect(c.sx - c.dw / 2, top, c.dw + 0.8, height);
        }
        ctx.restore();

        // Title bottom-left, type bottom-right, both pinned to the bent surface.
        ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillStyle = "#fff";
        ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
        ctx.shadowBlur = 10;
        ctx.textBaseline = "alphabetic";
        const baseline = (sc: number) => hh / 2 + (card.h / 2 - 16) * sc;
        const left = pose(card, 20);
        ctx.save();
        ctx.translate(left.sx, baseline(left.sc));
        ctx.scale(left.sc, left.sc);
        ctx.textAlign = "left";
        ctx.fillText(card.item.title.toUpperCase(), 0, 0);
        ctx.restore();
        if (ww > 640) {
          const right = pose(card, card.w - 20);
          ctx.save();
          ctx.translate(right.sx, baseline(right.sc));
          ctx.scale(right.sc, right.sc);
          ctx.textAlign = "right";
          ctx.fillText(card.item.type.toUpperCase(), 0, 0);
          ctx.restore();
        }
        ctx.shadowBlur = 0;
      }
    };

    /** Which card is under a point, nearest first. */
    const hit = (px: number, py: number) => {
      for (let k = visible.length - 1; k >= 0; k--) {
        const card = visible[k];
        const cols = Math.ceil(card.w / COL);
        for (let i = 0; i < cols; i++) {
          const c = column(card, i);
          if (px >= c.sx - c.dw / 2 && px <= c.sx + c.dw / 2 && Math.abs(py - hh / 2) <= c.dh / 2 - c.inset) return card;
        }
      }
      return null;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 16.667, 2.5);
      last = now;
      // Frame-rate independent version of a += (t - a) * LERP.
      const k = 1 - Math.pow(1 - LERP, dt);
      s.a += (s.t - s.a) * k;
      if (Math.abs(s.t - s.a) < 0.02) s.a = s.t;
      render();
      if (dragging || s.a !== s.t) frame = requestAnimationFrame(tick);
      else { frame = 0; last = 0; }
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

    // A tanh soft limit: however hard you flick, the target never gets more than ~a screen ahead.
    const push = (delta: number) => {
      s.t += delta;
      const l = s.t - s.a;
      s.t = s.a + Math.tanh(l / ww) * ww;
      wake();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      if (embedded && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      push(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
    };

    let px = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true; moved = 0; px = e.clientX;
      host.classList.add("is-dragging");
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      wake();
    };
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - px; px = e.clientX; moved += Math.abs(dx);
      push(-dx);
    };
    const stopDrag = () => {
      dragging = false;
      host.classList.remove("is-dragging");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
    const onCancel = () => stopDrag();
    const onUp = (e: PointerEvent) => {
      stopDrag();
      if (moved > 6) return; // that was a drag, not a click
      const rect = host.getBoundingClientRect();
      const card = hit(e.clientX - rect.left, e.clientY - rect.top);
      if (card?.item.href) router.push(card.item.href);
    };

    // Show a pointing hand over a card.
    const onHover = (e: PointerEvent) => {
      if (dragging) return;
      const rect = host.getBoundingClientRect();
      host.style.cursor = hit(e.clientX - rect.left, e.clientY - rect.top) ? "pointer" : "grab";
    };

    let hovered = false;
    const onEnter = () => { hovered = true; };
    const onLeave = () => { hovered = false; };
    const onKey = (e: KeyboardEvent) => {
      if (embedded && !hovered) return;
      if (e.key === "ArrowRight") push(ww * 0.45);
      else if (e.key === "ArrowLeft") push(-ww * 0.45);
    };

    for (const card of cards) {
      if (images.has(card.item.image)) continue;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => layout(); // sizes (when not given) and textures both depend on the image

      img.src = card.item.image;
      images.set(card.item.image, img);
    }

    const ro = new ResizeObserver(layout);
    ro.observe(host);
    layout();
    host.addEventListener("wheel", onWheel, { passive: false });
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointermove", onHover);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      host.removeEventListener("wheel", onWheel);
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onHover);
      window.removeEventListener("keydown", onKey);
      stopDrag();
    };
  }, [loop, router, embedded]);

  return (
    <div ref={stage} className={`strip${embedded ? " strip--embedded" : ""}`} role="region" aria-roledescription="carousel" aria-label="Case studies">
      <div className="strip__scene" aria-hidden="true"><div className="strip__floor" /></div>
      <canvas ref={canvas} className="strip__canvas" aria-hidden="true" />
      <ul className="strip__links">
        {items.map((item) => (
          <li key={item.title}>{item.href ? <Link href={item.href}>{item.title} — {item.type}</Link> : <span>{item.title} — {item.type}</span>}</li>
        ))}
      </ul>
    </div>
  );
}
