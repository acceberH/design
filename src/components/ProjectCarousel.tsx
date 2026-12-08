"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DETAIL, drawDetail, loadDetailAssets, type DetailAssets, type DetailLink } from "./clothDetail";
import { virtual } from "@alpacka/scroll";
import "./ProjectCarousel.css";
import {
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Sphere,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

export type PortfolioProject = {
  title: string;
  type: string;
  description: string;
  image: string;
  href: string;
  className?: string;
  /** With a theme the sheet is a printed poster drawn in code; without one it shows the cover image as is. */
  kind?: "intro" | "experience" | "case";
  theme?: { bg: string; ink: string };
  year?: string;
  role?: string;
  intro?: { headline: string[]; lede: string; location: string };
  experience?: [string, string, string][];
  /** Clicking the sheet goes straight to its href instead of opening the detail cloths. */
  direct?: boolean;
  /** Detail view without the big title and standfirst (the header already names the sheet). */
  bare?: boolean;
  /** Extra labelled timelines under the list in the detail view. */
  sections?: { label: string; items: [string, string, string][] }[];
  /** An illustration drawn on the poster in place of the list of rows. */
  art?: string;
  /** Scales the illustration within its space (default 1). */
  artScale?: number;
  /** The detail view: label/value rows, a link, and (without a cover image) a colour panel with a word on it. */
  rows?: [string, string][];
  linkLabel?: string;
  panel?: string;
  /** Portrait shown beside the panel word in the detail view. */
  portrait?: string;
  /** Overrides the poster's and card's corner label, and the heading over a list. */
  tag?: string;
  listLabel?: string;
  /** Contact ways: each becomes a big clickable row in the detail card. */
  contacts?: { label: string; value: string; href: string }[];
  /** A sheet that gathers several case studies: each gets its own block (cover, text, link) in the detail card. */
  items?: { title: string; type: string; description: string; image: string; href: string; year?: string; role?: string; theme?: { bg: string; ink: string } }[];
};

const POSTER = { width: 1200, height: 1600 };

/** Draws a project's poster: a printed sheet, 3:4, that becomes the cloth's texture. */
function drawPoster(project: PortfolioProject, index: number, cover: HTMLImageElement | null, avatar: HTMLImageElement | null = null, reveal = 1, about = false, active = -1) {
  const { width: W, height: H } = POSTER;
  const m = 80;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const theme = project.theme;
  if (!ctx || !theme) return canvas;
  const sans = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  const track = (value: string) => { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value; };
  const pad = (n: number) => String(n).padStart(2, "0");
  const kind = project.kind ?? "case";

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = theme.ink;
  ctx.textBaseline = "alphabetic";

  // top row
  ctx.font = `600 27px ${mono}`;
  track("3px");
  ctx.textAlign = "left";
  ctx.fillText(`N°${pad(index + 1)}`, m, m + 28);
  ctx.textAlign = "right";
  ctx.fillText(project.tag ?? (kind === "intro" ? (about ? "ABOUT" : "PORTFOLIO — 2026") : kind === "experience" ? "THE SHORT VERSION" : `CASE STUDY${project.year ? ` — ${project.year}` : ""}`.toUpperCase()), W - m, m + 28);
  ctx.textAlign = "left";

  /** Largest bold size, up to `max`, at which `text` fits the poster's width. */
  const fit = (text: string, max: number, weight = 760) => {
    let size = max;
    for (; size > 40; size -= 4) {
      ctx.font = `${weight} ${size}px ${sans}`;
      track(`${-size * 0.04}px`);
      if (ctx.measureText(text).width <= W - m * 2) break;
    }
    return size;
  };

  if (kind === "intro" && project.intro) {
    const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    const wrap = (text: string, x: number, top: number, lineHeight: number) => {
      let row = "";
      let y = top;
      for (const word of text.split(" ")) {
        const next = row ? `${row} ${word}` : word;
        if (ctx.measureText(next).width > W - m * 2 && row) { ctx.fillText(row, x, y); row = word; y += lineHeight; } else row = next;
      }
      if (row) ctx.fillText(row, x, y);
      return y;
    };
    const portrait = (d: number, cx: number, cy: number, t: number) => {
      if (!avatar) return;
      const r = (d / 2) * (0.4 + 0.6 * t);
      ctx.save();
      ctx.globalAlpha = t;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
    };
    if (about) {
      // opened: the cloth itself carries the about-me text
      fit("Hello", 330);
      ctx.fillText("Hello", m - 8, 400);
      ctx.font = `400 46px ${sans}`;
      track("-1px");
      wrap(project.description, m, 560, 66);
      portrait(300, m + 150, H - m - 190, 1);
    } else {
      // on the strip: just the head, large, with a name under it
      portrait(980, W / 2, 720, ease(reveal * 1.6));
      ctx.save();
      ctx.globalAlpha = ease(reveal * 2 - 0.9);
      ctx.font = `760 96px ${sans}`;
      track("-3px");
      ctx.textAlign = "center";
      ctx.fillText("Rebecca Huang", W / 2, 1330);
      ctx.restore();
    }
    ctx.font = `600 27px ${mono}`;
    track("3px");
    ctx.textAlign = "left";
    ctx.fillText(project.intro.location.toUpperCase(), m, H - m);
    ctx.textAlign = "right";
    ctx.fillText("DRAG, SCROLL, CLICK  →", W - m, H - m);
  } else if (kind === "experience" && project.art && cover && cover.width) {
    fit(project.title, 190);
    ctx.fillText(project.title, m - 4, 330);
    // the line art has wide empty margins: crop to the drawing, then centre it in the space under the title
    // line art: make it ink on transparent (a white-background drawing becomes alpha by darkness), recolour it to the
    // poster's ink so it reads on any background, then crop to the drawing and fit it under the title
    const tint = document.createElement("canvas");
    tint.width = cover.width;
    tint.height = cover.height;
    const t = tint.getContext("2d", { willReadFrequently: true })!;
    t.drawImage(cover, 0, 0);
    const px = t.getImageData(0, 0, tint.width, tint.height);
    const d = px.data;
    const opaque = d[3] === 255;
    let x0 = tint.width, y0 = tint.height, x1 = 0, y1 = 0;
    for (let i = 0, n = 0; i < d.length; i += 4, n++) {
      if (opaque) d[i + 3] = 255 - (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
      if (d[i + 3] > 40) {
        const x = n % tint.width, y = (n / tint.width) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    t.putImageData(px, 0, 0);
    t.globalCompositeOperation = "source-in";
    t.fillStyle = project.theme!.ink;
    t.fillRect(0, 0, tint.width, tint.height);
    const sx = x0, sy = y0, sw = Math.max(1, x1 - x0), sh = Math.max(1, y1 - y0);
    const top = 470;
    const box = { w: W - m * 2, h: H - m - top };
    const fitScale = Math.min(box.w / sw, box.h / sh) * (project.artScale ?? 1);
    const w = sw * fitScale;
    const h = sh * fitScale;
    ctx.drawImage(tint, sx, sy, sw, sh, m + (box.w - w) / 2, top + (box.h - h) / 2, w, h);
  } else if (kind === "experience" && project.experience) {
    fit(project.title, 190);
    ctx.fillText(project.title, m - 4, 330);
    const rows = project.experience;
    const top = 470;
    const step = Math.min(210, (H - m - top) / rows.length);
    rows.forEach(([period, company, role], i) => {
      if (i === active) {
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillRect(m - 24, top + i * step + 6, W - m * 2 + 48, step - 6);
        ctx.restore();
      }
      const y = top + i * step;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(m, y, W - m * 2, 3);
      ctx.globalAlpha = 1;
      ctx.font = `600 24px ${mono}`;
      track("3px");
      ctx.fillText(period.toUpperCase(), m, y + 52);
      ctx.font = `740 ${Math.min(64, step * 0.32)}px ${sans}`;
      track("-2px");
      ctx.fillText(company, m, y + 52 + step * 0.34);
      ctx.font = `400 ${Math.min(34, step * 0.17)}px ${sans}`;
      track("-0.5px");
      ctx.globalAlpha = 0.8;
      ctx.fillText(role, m, y + 52 + step * 0.34 + step * 0.22);
      ctx.globalAlpha = 1;
    });
  } else {
    fit(project.title, 200);
    ctx.fillText(project.title, m - 4, 340);
    ctx.font = `600 27px ${mono}`;
    track("3px");
    ctx.fillText(project.type.toUpperCase(), m, 410);
    if (cover && cover.width && cover.height) {
      const box = { w: W - m * 2, h: 880 };
      const scale = Math.min(box.w / cover.width, box.h / cover.height);
      const w = cover.width * scale;
      const h = cover.height * scale;
      ctx.drawImage(cover, m + (box.w - w) / 2, H - m - h, w, h);
    }
  }
  return canvas;
}

/* ---------------------------------------------------------------------------
 * Cloth posters, after the approach in "Cloth Posters with WebGPU" (Codrops,
 * twotwentytwo studio): each cover is its own sheet, sized to the cover's own
 * aspect ratio, pinned at its centre and turned slightly across the strip so
 * moving the carousel pulls it face first through the air.
 * No gravity — only air pushback along the surface normal and a weak spring
 * back to the flat rest shape. The pull a sheet feels is capped (CARRY/JOLT);
 * anything above the cap moves the sheet rigidly. Units are CSS pixels.
 * ------------------------------------------------------------------------- */
const YAW = 0.42; // how far each cover is turned across the strip (rad)
const HERO_YAW = 0.5; // the hero's sheets turn further, as in the reference rig
// Cloth dynamics, the force model of the Codrops/twotwentytwo demo: a weak spring to the flat shape,
// the sheet's velocity carried into the cloth, drag against the surface normal, light damping,
// turbulence that grows with speed, and soft shear/bend constraints so it can fold.
const STARCH = 42; // spring to the flat shape, 1/s²
const HOLD = 8; // pull of the cloth's velocity toward the pin's, 1/s
const DRAG = 11; // air resistance against the surface normal, 1/s
const DAMPING = 0.8; // plain velocity damping, 1/s
const EDDY = 0.09; // turbulence per px/s of pin speed
const GALE = 1400; // pin speed at which turbulence tops out, px/s
const FASTEST = 5000; // top speed of a particle relative to the pin, px/s
const REACHED = 110; // beyond this stretch from the flat shape the spring weakens
const BEYOND = 0.12;
const SHEAR_SOFT = 5e-7; // constraint compliance: stretch is rigid, shear nearly, bending soft
const BEND_SOFT = 2.5e-5;
const BRUSH = 22; // how firmly the cursor takes hold of the cloth, 1/s
const PRESS = 0.6; // how hard a moving cursor presses the cloth away
const CARRY = 2200; // max pull speed, px/s
const JOLT = 16000; // max change of that pull speed, px/s²
const STEP_RATE = 360; // physics substeps per second, whatever the display refresh rate
const SEGMENTS = 24; // grid cells along a sheet's long side
/** The four feel knobs, live: the playground's cloth lab turns them. */
export const CLOTH_DEFAULTS = { starch: STARCH, drag: DRAG, damping: DAMPING, eddy: EDDY };
export const clothTuning = { ...CLOTH_DEFAULTS };
const STRIP_TILT = { x: -0.2, y: 0, z: 0.05 };
// The hero strip is rolled across the screen (wide 0.56 rad, tall 0.34) and seen with a wide lens.
const HERO_ROLL = { wide: 0.26, tall: 0.16 };
const HERO_FOV = 60;
const FOV = 30;
const FALLBACK_ASPECT = 16 / 9;
const SUBDIV = 3; // drawn quads per physics cell, per side (the surface is a smooth B-spline)

/** Per-cell weights of a uniform cubic B-spline at parameter t. */
function splineWeights(t: number, out: number[]) {
  const t2 = t * t;
  const t3 = t2 * t;
  out[0] = (1 - 3 * t + 3 * t2 - t3) / 6;
  out[1] = (4 - 6 * t2 + 3 * t3) / 6;
  out[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6;
  out[3] = t3 / 6;
}

/** Normals of a grid of points (central differences). */
function gridNormals(p: Float32Array, n: Float32Array, nx: number, ny: number) {
  for (let y = 0; y < ny; y += 1) {
    for (let x = 0; x < nx; x += 1) {
      const a = (y * nx + Math.max(x - 1, 0)) * 3;
      const b = (y * nx + Math.min(x + 1, nx - 1)) * 3;
      const c = (Math.max(y - 1, 0) * nx + x) * 3;
      const d = (Math.min(y + 1, ny - 1) * nx + x) * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2];
      const qx = uy * vz - uz * vy, qy = uz * vx - ux * vz, qz = ux * vy - uy * vx;
      const len = Math.hypot(qx, qy, qz) || 1;
      const o = (y * nx + x) * 3;
      n[o] = qx / len;
      n[o + 1] = qy / len;
      n[o + 2] = qz / len;
    }
  }
}

export class Cloth {
  readonly nx: number;
  readonly ny: number;
  readonly rest: Float32Array;
  readonly pos: Float32Array;
  readonly prev: Float32Array;
  private readonly vel: Float32Array;
  private readonly gust: Float32Array;
  private readonly free: Float32Array; // 1 for a loose particle, 0 for the pinned crown
  private readonly tether: Float32Array; // squared rest distance from the pin
  private brush: { x: number; y: number; vx: number; vy: number; reach: number; until: number } | null = null;
  private calm = 0;
  private age = 0; // seconds simulated
  readonly normal: Float32Array;
  readonly constraints: Float32Array;
  readonly fx: number; // drawn grid size
  readonly fy: number;
  private readonly fine: Float32Array;
  private readonly fineNormal: Float32Array;
  private readonly rows: Float32Array;
  readonly pins: number[];
  pin = 0;
  felt = 0;
  private clock = 0;
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number, yaw: number) {
    this.width = width;
    this.height = height;
    const long = Math.max(width, height);
    const cells = (side: number) => Math.max(8, Math.round((SEGMENTS * side) / long / 2) * 2);
    const nx = (this.nx = cells(width) + 1);
    const ny = (this.ny = cells(height) + 1);
    const count = nx * ny;
    this.rest = new Float32Array(count * 3);
    this.pos = new Float32Array(count * 3);
    this.prev = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.gust = new Float32Array(count);
    this.free = new Float32Array(count).fill(1);
    this.tether = new Float32Array(count);
    this.normal = new Float32Array(count * 3);
    this.fx = (nx - 1) * SUBDIV + 1;
    this.fy = (ny - 1) * SUBDIV + 1;
    this.fine = new Float32Array(this.fx * this.fy * 3);
    this.fineNormal = new Float32Array(this.fx * this.fy * 3);
    this.rows = new Float32Array(ny * this.fx * 3);

    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const id = (x: number, y: number) => y * nx + x;
    for (let y = 0; y < ny; y += 1) {
      for (let x = 0; x < nx; x += 1) {
        const o = id(x, y) * 3;
        const u = (x / (nx - 1) - 0.5) * width;
        this.rest[o] = u * cos;
        this.rest[o + 1] = (0.5 - y / (ny - 1)) * height;
        this.rest[o + 2] = -u * sin;
      }
    }
    this.pos.set(this.rest);
    this.prev.set(this.rest);

    const r = this.rest;
    const cxm = (nx - 1) / 2;
    const cym = (ny - 1) / 2;
    const ring = (i: number) => Math.hypot((i % nx) - cxm, Math.floor(i / nx) - cym);
    const made: { a: number; b: number; length: number; soft: number }[] = [];
    const add = (a: number, b: number, soft: number) =>
      made.push({ a, b, soft, length: Math.hypot(r[a * 3] - r[b * 3], r[a * 3 + 1] - r[b * 3 + 1], r[a * 3 + 2] - r[b * 3 + 2]) });
    for (let y = 0; y < ny; y += 1) {
      for (let x = 0; x < nx; x += 1) {
        if (x < nx - 1) add(id(x, y), id(x + 1, y), 0);
        if (y < ny - 1) add(id(x, y), id(x, y + 1), 0);
        if (x < nx - 1 && y < ny - 1) {
          add(id(x, y), id(x + 1, y + 1), SHEAR_SOFT);
          add(id(x + 1, y), id(x, y + 1), SHEAR_SOFT);
        }
        if (x < nx - 2) add(id(x, y), id(x + 2, y), BEND_SOFT);
        if (y < ny - 2) add(id(x, y), id(x, y + 2), BEND_SOFT);
      }
    }
    // solve from the pin outward so the pull travels through the cloth
    made.sort((p, q) => Math.min(ring(p.a), ring(p.b)) - Math.min(ring(q.a), ring(q.b)));
    const list: number[] = [];
    for (const c of made) list.push(c.a, c.b, c.length, c.soft);
    this.constraints = new Float32Array(list);
    const cx = (nx - 1) / 2;
    const cy = (ny - 1) / 2;
    // a small crown around the centre follows the pin rigidly
    this.pins = [];
    for (let y = 0; y < ny; y += 1) {
      for (let x = 0; x < nx; x += 1) if (Math.hypot(x - cx, y - cy) <= 1.5) this.pins.push(id(x, y));
    }
    for (const pin of this.pins) this.free[pin] = 0;
    for (let i = 0; i < count; i += 1) this.tether[i] = this.rest[i * 3] ** 2 + this.rest[i * 3 + 1] ** 2 + this.rest[i * 3 + 2] ** 2;
  }

  private shift(dx: number) {
    for (let o = 0; o < this.pos.length; o += 3) {
      this.pos[o] += dx;
      this.prev[o] += dx;
    }
  }

  /**
   * The cursor brushes the sheet at (lx, ly), in strip space: for a moment it takes hold of the
   * cloth under it, moving it with the cursor and pressing it away from the viewer.
   */
  poke(lx: number, ly: number, dx: number, dy: number) {
    this.brush = { x: lx, y: ly, vx: dx * 60, vy: -dy * 60, reach: this.width * 0.22, until: this.age + 0.12 };
  }

  /** Jump straight to x with no motion (wrap-around, first frame). */
  teleport(x: number) {
    this.shift(x - this.pin);
    this.pin = x;
  }

  flat(x: number) {
    for (let o = 0; o < this.pos.length; o += 3) {
      this.pos[o] = this.prev[o] = this.rest[o] + x;
      this.pos[o + 1] = this.prev[o + 1] = this.rest[o + 1];
      this.pos[o + 2] = this.prev[o + 2] = this.rest[o + 2];
    }
    this.vel.fill(0);
    this.pin = x;
    this.felt = 0;
    this.calm = 0;
    this.brush = null;
  }

  /** Move the pin to x; returns how far the sheet is from flat (px). */
  update(x: number, dt: number) {
    const want = x - this.pin;
    const carry = CARRY * dt;
    const jolt = JOLT * dt * dt;
    const capped = Math.max(-carry, Math.min(carry, want));
    const felt = Math.max(this.felt - jolt, Math.min(this.felt + jolt, capped));
    this.felt = felt;
    const rigid = want - felt;
    if (rigid) this.shift(rigid);
    const from = x - felt;
    this.pin = x;
    // fixed-rate substeps: the same physics at 60, 120 or 144 Hz
    this.clock += dt;
    this.age += dt;
    const steps = Math.max(1, Math.min(12, Math.floor(this.clock * STEP_RATE)));
    const h = 1 / STEP_RATE;
    const pinSpeed = felt / (steps * h);
    const eddy = Math.min(Math.abs(felt) / Math.max(dt, 1e-4), GALE) * clothTuning.eddy;
    const time = performance.now() / 1000;
    this.computeNormals();
    const { pos: p, gust } = this;
    for (let i = 0, o = 0; i < gust.length; i += 1, o += 3) {
      gust[i] = eddy * (Math.sin(p[o] * 0.011 + time * 2.3) + Math.sin(p[o + 1] * 0.016 - time * 1.7 + p[o] * 0.004));
    }
    for (let s = 1; s <= steps; s += 1) this.step(from + (felt * s) / steps, pinSpeed, h);
    this.clock = Math.max(0, this.clock - steps * h);

    let energy = Math.abs(felt);
    for (let o = 0; o < this.pos.length; o += 3) {
      energy = Math.max(energy, Math.abs(this.pos[o] - x - this.rest[o]), Math.abs(this.pos[o + 2] - this.rest[o + 2]), Math.abs(this.pos[o + 1] - this.rest[o + 1]));
    }
    this.calm = energy < 0.25 ? this.calm + 1 : 0;
    if (this.calm > 20) {
      this.flat(x);
      return 0;
    }
    return energy;
  }

  /**
   * The drawn surface: a cubic B-spline through the particle grid, sampled
   * SUBDIV times finer. Ghost controls beyond the edges are extrapolated so
   * the sheet keeps its outline. Returns the drawn positions.
   */
  surface() {
    const { pos: p, nx, ny, fx, fy, rows, fine } = this;
    const w = [0, 0, 0, 0];
    const control = (x: number, y: number, k: number) => {
      if (x < 0) return 2 * p[(y * nx) * 3 + k] - p[(y * nx + 1) * 3 + k];
      if (x >= nx) return 2 * p[(y * nx + nx - 1) * 3 + k] - p[(y * nx + nx - 2) * 3 + k];
      return p[(y * nx + x) * 3 + k];
    };
    // along x, for every particle row
    for (let j = 0; j < fx; j += 1) {
      const cell = Math.min(Math.floor(j / SUBDIV), nx - 2);
      splineWeights(j / SUBDIV - cell, w);
      for (let y = 0; y < ny; y += 1) {
        const o = (y * fx + j) * 3;
        for (let k = 0; k < 3; k += 1) {
          rows[o + k] = w[0] * control(cell - 1, y, k) + w[1] * control(cell, y, k) + w[2] * control(cell + 1, y, k) + w[3] * control(cell + 2, y, k);
        }
      }
    }
    // then along y
    const row = (y: number, j: number, k: number) => {
      if (y < 0) return 2 * rows[j * 3 + k] - rows[(fx + j) * 3 + k];
      if (y >= ny) return 2 * rows[((ny - 1) * fx + j) * 3 + k] - rows[((ny - 2) * fx + j) * 3 + k];
      return rows[(y * fx + j) * 3 + k];
    };
    for (let i = 0; i < fy; i += 1) {
      const cell = Math.min(Math.floor(i / SUBDIV), ny - 2);
      splineWeights(i / SUBDIV - cell, w);
      for (let j = 0; j < fx; j += 1) {
        const o = (i * fx + j) * 3;
        for (let k = 0; k < 3; k += 1) {
          fine[o + k] = w[0] * row(cell - 1, j, k) + w[1] * row(cell, j, k) + w[2] * row(cell + 1, j, k) + w[3] * row(cell + 2, j, k);
        }
      }
    }
    return fine;
  }

  /** Normals of the drawn surface, flipped to match PlaneGeometry's winding. Call after surface(). */
  writeNormals(out: Float32Array) {
    gridNormals(this.fine, this.fineNormal, this.fx, this.fy);
    for (let i = 0; i < out.length; i += 1) out[i] = -this.fineNormal[i];
  }

  private computeNormals() {
    gridNormals(this.pos, this.normal, this.nx, this.ny);
  }

  private step(ox: number, pvx: number, h: number) {
    const { pos: p, prev: q, vel: v, rest: r, normal: n, constraints: c, gust, free, tether } = this;
    const hh = h * h;
    const brush = this.brush && this.brush.until > this.age ? this.brush : null;
    const brushSpeed = brush ? Math.hypot(brush.vx, brush.vy) : 0;
    for (let i = 0; i < free.length; i += 1) {
      const o = i * 3;
      q[o] = p[o];
      q[o + 1] = p[o + 1];
      q[o + 2] = p[o + 2];
      const hx = ox + r[o], hy = r[o + 1], hz = r[o + 2];
      if (!free[i]) {
        p[o] = hx; p[o + 1] = hy; p[o + 2] = hz;
        continue;
      }
      let vx = v[o], vy = v[o + 1], vz = v[o + 2];
      const into = vx * n[o] + vy * n[o + 1] + (vz - gust[i]) * n[o + 2];
      const fx = p[o] - hx, fy = p[o + 1] - hy, fz = p[o + 2] - hz;
      const off = Math.sqrt(fx * fx + fy * fy + fz * fz);
      const pull = clothTuning.starch * (off > REACHED ? (REACHED + (off - REACHED) * BEYOND) / off : 1);
      vx += (-pull * fx - HOLD * (vx - pvx) - clothTuning.drag * into * n[o] - clothTuning.damping * vx) * h;
      vy += (-pull * fy - HOLD * vy - clothTuning.drag * into * n[o + 1] - clothTuning.damping * vy) * h;
      vz += (-pull * fz - HOLD * vz - clothTuning.drag * into * n[o + 2] - clothTuning.damping * vz) * h;
      if (brush) {
        const bx = p[o] - brush.x, by = p[o + 1] - brush.y;
        const under = Math.exp(-(bx * bx + by * by) / (brush.reach * brush.reach));
        if (under > 0.01) {
          const hold = BRUSH * under * h;
          vx += (brush.vx - (vx - pvx)) * hold;
          vy += (brush.vy - vy) * hold;
          vz += (-PRESS * brushSpeed - vz) * hold;
        }
      }
      v[o] = vx; v[o + 1] = vy; v[o + 2] = vz;
      p[o] += vx * h;
      p[o + 1] += vy * h;
      p[o + 2] += vz * h;
    }
    for (let m = 0; m < c.length; m += 4) {
      const i0 = c[m], i1 = c[m + 1];
      const w0 = free[i0], w1 = free[i1];
      const w = w0 + w1;
      if (!w) continue;
      const a = i0 * 3, b = i1 * 3;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 1e-6) continue;
      const push = (len - c[m + 2]) / (w + c[m + 3] / hh) / len;
      p[a] += dx * push * w0; p[a + 1] += dy * push * w0; p[a + 2] += dz * push * w0;
      p[b] -= dx * push * w1; p[b + 1] -= dy * push * w1; p[b + 2] -= dz * push * w1;
    }
    const top = FASTEST * FASTEST;
    for (let i = 0; i < free.length; i += 1) {
      if (!free[i]) continue;
      const o = i * 3;
      // a particle can never be further from the pin than the flat sheet puts it
      const tx = p[o] - ox, ty = p[o + 1], tz = p[o + 2];
      const out = tx * tx + ty * ty + tz * tz;
      if (out > tether[i]) {
        const k = Math.sqrt(tether[i] / out);
        p[o] = ox + tx * k; p[o + 1] = ty * k; p[o + 2] = tz * k;
      }
      let vx = (p[o] - q[o]) / h, vy = (p[o + 1] - q[o + 1]) / h, vz = (p[o + 2] - q[o + 2]) / h;
      const fast = (vx - pvx) * (vx - pvx) + vy * vy + vz * vz;
      if (fast > top) {
        const keep = Math.sqrt(top / fast);
        vx = pvx + (vx - pvx) * keep; vy *= keep; vz *= keep;
      }
      v[o] = vx; v[o + 1] = vy; v[o + 2] = vz;
    }
  }
}

const SHADOW_SCALE = 4; // the shadow is blurred at 1/4 resolution
const SHADOW_SPREADS = [1, 2, 3.5]; // blur widths, in shadow texels
const SHADOW_OPACITY = 0.18;
const SHADOW_THROW = new Vector3(18, -30, -90); // where the shadow falls, in strip space
const FULLSCREEN_VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const THREAD = 3.2; // px between woven threads
const WEAVE = 0.08; // how much the weave modulates the cover
const SHEEN = 0.3; // edge glow where the cloth turns away from the viewer

/**
 * The cover on a woven sheet: a faint thread pattern that fades out before it
 * would shimmer, and a soft sheen where the surface turns edge-on (back faces
 * get less). Built on the standard material so lighting and shadows stay as is.
 */
export function clothMaterial(map: Texture | null, width: number, height: number) {
  const material = new MeshStandardMaterial({ map, color: map ? 0xffffff : 0xdfe5e8, roughness: 0.82, metalness: 0, side: DoubleSide });
  if (map) {
    // lift the cover a little so a white page stays white under the scene lighting
    material.emissive = new Color(0xffffff);
    material.emissiveMap = map;
    material.emissiveIntensity = 0.2;
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSheet = { value: new Vector2(width, height) };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
uniform vec2 uSheet;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
#ifdef USE_MAP
  {
    vec2 phase = vMapUv * uSheet / ${THREAD.toFixed(2)} * 6.2831853;
    float grain = cos(phase.x) * cos(phase.y);
    vec2 step = fwidth(phase);
    float fade = 1.0 - smoothstep(1.5, 2.8, max(step.x, step.y));
    diffuseColor.rgb *= 1.0 + ${WEAVE.toFixed(2)} * grain * fade;
  }
#endif`)
      .replace("#include <opaque_fragment>", `{
  float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
  float sheen = max(edge - 0.02, 0.0) * ${SHEEN.toFixed(2)} * (gl_FrontFacing ? 1.0 : 0.4);
  outgoingLight += vec3(0.92, 0.96, 1.0) * sheen;
}
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "cloth-weave";
  return material;
}

/** Wrap a distance into [-loop/2, loop/2). */
function wrap(value: number, loop: number) {
  return ((((value + loop / 2) % loop) + loop) % loop) - loop / 2;
}

/**
 * Sheet sizes in px. Every cover gets roughly the same area, so a wide 16:9
 * cover and a tall phone screen read as equally important.
 */
function sizeSheets(aspects: number[], viewportWidth: number, hero: boolean, hostHeight: number, yaw: number) {
  const narrow = viewportWidth < 700;
  const gap = hero ? (narrow ? 14 : 24) : narrow ? 36 : Math.min(120, viewportWidth * 0.06);
  // in the hero every poster stands the same height; elsewhere sheets share an area
  const heroHeight = Math.min(hostHeight * (narrow ? 0.5 : 0.54), narrow ? 420 : 600);
  const wideWidth = Math.min(viewportWidth * (narrow ? 0.74 : 0.4), narrow ? 380 : 640);
  const area = wideWidth * (wideWidth / (16 / 9));
  let cursor = 0;
  const sheets = aspects.map((aspect) => {
    const width = hero ? heroHeight * aspect : Math.sqrt(area * aspect);
    const height = hero ? heroHeight : width / aspect;
    const span = width * Math.cos(yaw);
    const center = cursor + span / 2;
    cursor += span + gap;
    return { width, height, center };
  });
  return { sheets, loop: cursor };
}

/** A project's frame: its cover set in a thin border of the project's colour, landscape. */
function drawFrame(theme: { bg: string; ink: string }, cover: HTMLImageElement | null) {
  const W = 1600;
  const H = 1000;
  const m = 56;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(m, m, W - m * 2, H - m * 2);
  if (cover && cover.width && cover.height) {
    const scale = Math.min((W - m * 2) / cover.width, (H - m * 2) / cover.height);
    const w = cover.width * scale;
    const h = cover.height * scale;
    ctx.drawImage(cover, (W - w) / 2, (H - h) / 2, w, h);
  }
  return canvas;
}

/** A gathered sheet shows one of its case studies at a time; this is the card for case `index`. */
function detailProject(project: PortfolioProject, index: number): PortfolioProject {
  const item = project.items?.[index];
  if (!item) return project;
  return {
    kind: "case",
    theme: project.theme,
    title: item.title,
    type: item.type,
    description: item.description,
    image: item.image,
    href: item.href,
    year: item.year,
    role: item.role,
    rows: [["Year", item.year ?? ""], ["Role", item.role ?? ""], ["Focus", item.type]],
    tag: `CASE ${index + 1} / ${project.items?.length ?? 1}`,
  };
}

/** A sheet opens its detail view when it is a case study; plain covers link straight through. */
function opensDetail(project: PortfolioProject | undefined) {
  if (!project) return false;
  return project.theme ? true : Boolean(project.href);
}

export function ProjectCarousel({ projects, variant = "section", autoOpen }: { projects: PortfolioProject[]; variant?: "section" | "hero"; autoOpen?: string }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const position = useRef(0); // px along the strip
  const target = useRef(0);
  const dragging = useRef(false);
  const layoutRef = useRef<{ centers: number[]; loop: number }>({ centers: [], loop: 1 });
  const invalidate = useRef<(() => void) | null>(null);
  const pick = useRef<((clientX: number, clientY: number) => number) | null>(null);
  const posters = useRef<HTMLCanvasElement[]>([]);
  const virtualRef = useRef<ReturnType<typeof virtual> | null>(null);
  const hover = useRef<((clientX: number, clientY: number, dx: number, dy: number) => number) | null>(null);
  const pointerAt = useRef({ x: 0, y: 0 });
  const drag = useRef({ startX: 0, startY: 0, origin: 0, moved: false, lastT: 0, lastX: 0, velocity: 0 });
  const activeRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const projectCount = projects.length;
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // arriving with ?open=<title> opens that sheet once the strip has settled
  useEffect(() => {
    if (!autoOpen) return;
    const index = projects.findIndex((project) => project.title.toLowerCase() === autoOpen.toLowerCase());
    if (index === -1 || !opensDetail(projects[index]) || projects[index].direct) return;
    const timer = window.setTimeout(() => setOpenIndex(index), 1400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen]);
  const [openCase, setOpenCase] = useState(0);
  const openRef = useRef<number | null>(null);
  openRef.current = openIndex;
  const openApi = useRef<((index: number | null) => void) | null>(null);
  const openScroll = useRef<((dy: number) => void) | null>(null);
  const openCar = useRef<{ get: () => number; set: (v: number) => void; gathered: () => boolean } | null>(null);
  const openDrag = useRef({ down: false, startX: 0, origin: 0, moved: false });
  const openHover = useRef<((clientX: number, clientY: number, dx: number, dy: number) => boolean) | null>(null);
  const openClick = useRef<((clientX: number, clientY: number) => "close" | { href: string } | null) | null>(null);
  const activeProject = projects[activeIndex] ?? projects[0];

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || !projects.length) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      host.dataset.fallback = "true";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    scene.add(new AmbientLight(0xffffff, 1.65));
    const key = new DirectionalLight(0xffffff, 1.5);
    key.position.set(-400, 700, 900);
    scene.add(key);
    const rim = new DirectionalLight(0xe8f1ff, 0.45);
    rim.position.set(500, -200, 300);
    scene.add(rim);

    const yaw = variant === "hero" ? HERO_YAW : YAW;
    const fov = variant === "hero" ? HERO_FOV : FOV;
    const camera = new PerspectiveCamera(fov, 1, 1, 20000);
    const strip = new Group();
    strip.rotation.set(STRIP_TILT.x, STRIP_TILT.y, STRIP_TILT.z);
    scene.add(strip);
    // Soft shadow: every sheet's silhouette is drawn white into a small target,
    // blurred in a few widths, and laid under the sheets as one fullscreen layer.
    const shadowScene = new Scene();
    const shadowStrip = new Group();
    shadowStrip.rotation.copy(strip.rotation);
    shadowScene.add(shadowStrip);
    const silhouette = new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide });
    const flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const shadowA = new WebGLRenderTarget(2, 2, { depthBuffer: false });
    const shadowB = new WebGLRenderTarget(2, 2, { depthBuffer: false });
    const blurMaterial = new ShaderMaterial({
      uniforms: { tMap: { value: null }, uStep: { value: new Vector2() } },
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: `uniform sampler2D tMap; uniform vec2 uStep; varying vec2 vUv;
        void main() {
          float c = texture2D(tMap, vUv).r * 0.2270270;
          c += (texture2D(tMap, vUv + uStep * 1.3846154).r + texture2D(tMap, vUv - uStep * 1.3846154).r) * 0.3162162;
          c += (texture2D(tMap, vUv + uStep * 3.2307692).r + texture2D(tMap, vUv - uStep * 3.2307692).r) * 0.0702703;
          gl_FragColor = vec4(c, c, c, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    const blurScene = new Scene();
    const blurQuad = new Mesh(new PlaneGeometry(2, 2), blurMaterial);
    blurQuad.frustumCulled = false;
    blurScene.add(blurQuad);
    const shadowLayerMaterial = new ShaderMaterial({
      uniforms: { tMap: { value: shadowA.texture } },
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: `uniform sampler2D tMap; varying vec2 vUv;
        void main() { gl_FragColor = vec4(0.055, 0.09, 0.13, texture2D(tMap, vUv).r * ${SHADOW_OPACITY.toFixed(2)}); }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const shadowLayer = new Mesh(new PlaneGeometry(2, 2), shadowLayerMaterial);
    shadowLayer.frustumCulled = false;
    shadowLayer.renderOrder = -10;
    const layerScene = new Scene(); // drawn first, so the shadow lies under the sheets, never over them
    layerScene.add(shadowLayer);

    const blurPass = (from: WebGLRenderTarget, to: WebGLRenderTarget, dx: number, dy: number) => {
      blurMaterial.uniforms.tMap.value = from.texture;
      blurMaterial.uniforms.uStep.value.set(dx / from.width, dy / from.height);
      renderer.setRenderTarget(to);
      renderer.render(blurScene, flatCamera);
    };
    const renderShadow = () => {
      renderer.setRenderTarget(shadowA);
      renderer.clear();
      renderer.render(shadowScene, camera);
      for (const spread of SHADOW_SPREADS) {
        blurPass(shadowA, shadowB, spread, 0);
        blurPass(shadowB, shadowA, 0, spread);
      }
      renderer.setRenderTarget(null);
    };

    type Item = { geometry: PlaneGeometry; material: MeshStandardMaterial; texture: Texture | null; mesh: Mesh; shadow: Mesh; cloth: Cloth; last: number | null };
    let items: Item[] = [];
    let aspects: number[] = projects.map(() => FALLBACK_ASPECT);
    let textures: (Texture | null)[] = projects.map(() => null);
    let sheets: { width: number; height: number; center: number }[] = [];
    let loop = 1;
    let frameId = 0;
    let lastTime = 0;
    let awakeUntil = 0;
    let destroyed = false;

    const requestFrame = () => {
      if (!frameId && !destroyed) frameId = window.requestAnimationFrame(frame);
    };

    /** (Re)build one sheet per cover, sized to the cover's own aspect ratio. */
    const build = () => {
      items.forEach((item) => {
        strip.remove(item.mesh);
        shadowStrip.remove(item.shadow);
        item.geometry.dispose();
        item.material.dispose();
      });
      const sized = sizeSheets(aspects, host.clientWidth || 1200, variant === "hero", host.clientHeight || 800, yaw);
      sheets = sized.sheets;
      loop = sized.loop;
      layoutRef.current = { centers: sheets.map((sheet) => sheet.center), loop };
      items = sheets.map((sheet, index) => {
        const cloth = new Cloth(sheet.width, sheet.height, yaw);
        const geometry = new PlaneGeometry(1, 1, cloth.fx - 1, cloth.fy - 1);
        const material = clothMaterial(textures[index], sheet.width, sheet.height);
        const mesh = new Mesh(geometry, material);
        geometry.boundingSphere = new Sphere(new Vector3(), 1e5);
        mesh.frustumCulled = false;
        const shadow = new Mesh(geometry, silhouette);
        shadow.frustumCulled = false;
        shadow.position.copy(SHADOW_THROW);
        shadowStrip.add(shadow);
        strip.add(mesh);
        return { geometry, material, texture: textures[index], mesh, shadow, cloth, last: null };
      });
      requestFrame();
    };

    const layout = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height);
      const buffer = renderer.getDrawingBufferSize(new Vector2());
      const small = [Math.max(2, Math.round(buffer.x / SHADOW_SCALE)), Math.max(2, Math.round(buffer.y / SHADOW_SCALE))] as const;
      shadowA.setSize(...small);
      shadowB.setSize(...small);
      camera.aspect = width / height;
      camera.fov = fov;
      camera.position.set(0, 0, height / 2 / Math.tan(MathUtils.degToRad(fov / 2)));
      if (variant === "hero") strip.rotation.set(0, 0, width / height < 0.9 ? HERO_ROLL.tall : HERO_ROLL.wide);
      shadowStrip.rotation.copy(strip.rotation);
      camera.updateProjectionMatrix();
      // keep the same cover in front when the layout changes
      const centered = activeRef.current;
      build();
      position.current = target.current = sheets[centered]?.center ?? 0;
    };

    const frame = (time: number) => {
      frameId = 0;
      // frame-rate independent easing: same feel at 60 and 120 Hz
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;
      const gap = target.current - position.current;
      const rate = dragging.current ? 18 : reduceMotion ? 21 : 6;
      position.current += gap * (1 - Math.exp(-rate * dt));
      if (Math.abs(gap) < 0.05 && !dragging.current) position.current = target.current;

      const reach = host.clientWidth / 2;
      let moving = false;
      let nearest = 0;
      let best = Number.POSITIVE_INFINITY;
      items.forEach((item, index) => {
        const x = wrap(sheets[index].center - position.current, loop);
        const visible = Math.abs(x) < reach + sheets[index].width;
        item.mesh.visible = item.shadow.visible = visible;
        if (Math.abs(x) < best) { best = Math.abs(x); nearest = index; }
        if (!visible) {
          // off screen: follow along without simulating
          item.cloth.teleport(x);
          item.last = x;
          return;
        }
        if (reduceMotion) {
          item.cloth.flat(x);
        } else {
          if (item.last === null || Math.abs(x - item.last) > loop / 2) item.cloth.teleport(x);
          if (item.cloth.update(x, dt) > 0.4) moving = true;
        }
        item.last = x;
        const attribute = item.geometry.getAttribute("position");
        (attribute.array as Float32Array).set(item.cloth.surface());
        attribute.needsUpdate = true;
        const normals = item.geometry.getAttribute("normal");
        item.cloth.writeNormals(normals.array as Float32Array);
        normals.needsUpdate = true;
      });

      if (activeRef.current !== nearest) {
        activeRef.current = nearest;
        setActiveIndex(nearest);
      }
      if (open) {
        const state = open;
        state.t = Math.max(0, Math.min(1, state.t + (state.dir * dt) / 0.45));
        const e = 1 - Math.pow(1 - state.t, 3);
        // pop up in place: the two cloths swell and fade in while the strip fades out behind them
        const pop = 0.88 + 0.12 * e;
        openGroup.scale.setScalar(pop);
        openShadow.scale.setScalar(pop);
        openGroup.position.y = openShadow.position.y = state.gathered ? (host.clientHeight || 800) * 0.07 : 0;
        // one after the other, never both at once: the strip clears first, then the cloths come in
        const out = 1 - Math.min(1, e / 0.35);
        const into = Math.max(0, Math.min(1, (e - 0.3) / 0.7));
        strip.visible = shadowStrip.visible = out > 0.001;
        silhouette.color.setScalar(out);
        openSilhouette.color.setScalar(into);
        for (const item of items) { item.material.transparent = true; item.material.opacity = out; }
        for (const c of state.cloths) { c.item.material.transparent = true; c.item.material.opacity = into; }
        const before = state.scrollY;
        state.scrollY += (state.scrollTarget - state.scrollY) * (1 - Math.exp(-12 * dt));
        if (Math.abs(state.scrollTarget - state.scrollY) < 0.5) state.scrollY = state.scrollTarget;
        const detailCloth = state.cloths.find((c) => c.kind === "detail");
        if (state.detail && detailCloth && (state.scrollY !== state.drawn || state.dirty)) {
          const result = drawDetail(state.detail, projects[state.index], state.index, state.assets, state.scrollY);
          state.maxScroll = result.maxScroll;
          state.links = result.links;
          state.drawn = state.scrollY;
          state.dirty = false;
          detailCloth.tex.needsUpdate = true;
          const change = state.scrollY - before;
          if (!reduceMotion && Math.abs(change) > 0.5) detailCloth.item.cloth.poke(detailCloth.item.cloth.pin, 0, 0, Math.max(-30, Math.min(30, change * 0.35)));
        }
        if (state.gathered) state.car += (state.carTarget - state.car) * (1 - Math.exp(-8 * dt));
        const reachOpen = (host.clientWidth || 1200) / 2;
        if (state.gathered) {
          let nearestCase = 0;
          let bestCase = Number.POSITIVE_INFINITY;
          for (const c of state.cloths) {
            const d = Math.abs(wrap(c.x - state.car, state.loop));
            if (d < bestCase) { bestCase = d; nearestCase = c.caseIndex ?? 0; }
          }
          setOpenCase(nearestCase);
        }
        state.cloths.forEach((c) => {
          let x = c.x + (c.x < 0 ? -1 : 1) * (1 - e) * 40;
          if (state.gathered) {
            x = wrap(c.x - state.car, state.loop) + (1 - e) * 40;
            const visible = Math.abs(x) < reachOpen + state.span;
            c.item.mesh.visible = c.item.shadow.visible = visible;
            if (!visible) { c.item.cloth.teleport(x); c.item.last = x; return; }
            if (c.item.last === null || Math.abs(x - c.item.last) > state.loop / 2) c.item.cloth.teleport(x);
            c.item.last = x;
          }
          if (reduceMotion) c.item.cloth.flat(x);
          else if (c.item.cloth.update(x, dt) > 0.4) moving = true;
          writeItem(c.item);
        });
        if (state.t > 0 && state.t < 1) moving = true;
        if (state.scrollY !== state.scrollTarget) moving = true;
        if (state.gathered && Math.abs(state.carTarget - state.car) > 0.05) moving = true;
        if (state.dir < 0 && state.t <= 0) removeOpen();
      }
      renderShadow();
      renderer.autoClear = false;
      renderer.clear();
      renderer.render(layerScene, flatCamera);
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;
      if (time < awakeUntil) moving = true;
      if (moving || dragging.current || Math.abs(target.current - position.current) > 0.05) requestFrame();
      else lastTime = 0;
    };

    const raycaster = new Raycaster();
    const pointer = new Vector2();
    pick.current = (clientX, clientY) => {
      const rect = host.getBoundingClientRect();
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const meshes = items.map((item) => item.mesh);
      const hit = raycaster.intersectObjects(meshes.filter((mesh) => mesh.visible), false)[0];
      return hit ? meshes.findIndex((mesh) => mesh === hit.object) : -1;
    };

    const local = new Vector3();
    hover.current = (clientX, clientY, dx, dy) => {
      const index = pick.current?.(clientX, clientY) ?? -1;
      if (index === -1 || reduceMotion) return index;
      const hit = raycaster.intersectObject(items[index].mesh, false)[0];
      if (hit) {
        strip.worldToLocal(local.copy(hit.point));
        items[index].cloth.poke(local.x, local.y, dx, dy);
        awakeUntil = performance.now() + 900;
        requestFrame();
      }
      return index;
    };


    // ---- the opened detail: physical cloths popped up in place ----
    // a normal sheet opens as two (its poster, and a scrolling card); a gathered sheet opens as one cloth per case study
    type OpenCloth = { item: Item; x: number; tex: CanvasTexture; kind: "poster" | "detail" | "case"; canvas: HTMLCanvasElement; href?: string; caseIndex?: number };
    type OpenState = {
      index: number; dir: number; t: number;
      cloths: OpenCloth[];
      gathered: boolean; span: number; loop: number; car: number; carTarget: number; // a gathered sheet's cloths are a carousel
      assets: DetailAssets; detail: HTMLCanvasElement | null;
      scrollY: number; scrollTarget: number; maxScroll: number; links: DetailLink[]; drawn: number; dirty: boolean;
    };
    let open: OpenState | null = null;
    const openGroup = new Group();
    const openShadow = new Group();
    scene.add(openGroup);
    shadowScene.add(openShadow);
    const openSilhouette = new MeshBasicMaterial({ color: 0x000000, side: DoubleSide }); // its grey level is the shadow's strength
    const emptyAssets: DetailAssets = { portrait: null, photos: [], cover: null, covers: [] };
    const makeItem = (width: number, height: number, texture: Texture | null, group: Group, shadowGroup: Group, offsetY = 0, yaw = 0): Item => {
      const cloth = new Cloth(width, height, yaw);
      const geometry = new PlaneGeometry(1, 1, cloth.fx - 1, cloth.fy - 1);
      const material = clothMaterial(texture, width, height);
      const mesh = new Mesh(geometry, material);
      geometry.boundingSphere = new Sphere(new Vector3(), 1e5);
      mesh.frustumCulled = false;
      const shadow = new Mesh(geometry, shadowGroup === openShadow ? openSilhouette : silhouette);
      shadow.frustumCulled = false;
      shadow.position.copy(SHADOW_THROW);
      shadow.position.y += offsetY;
      mesh.position.y = offsetY;
      shadowGroup.add(shadow);
      group.add(mesh);
      return { geometry, material, texture, mesh, shadow, cloth, last: null };
    };
    const writeItem = (item: Item) => {
      const attribute = item.geometry.getAttribute("position");
      (attribute.array as Float32Array).set(item.cloth.surface());
      attribute.needsUpdate = true;
      const normals = item.geometry.getAttribute("normal");
      item.cloth.writeNormals(normals.array as Float32Array);
      normals.needsUpdate = true;
    };
    const removeOpen = () => {
      if (!open) return;
      for (const c of open.cloths) {
        openGroup.remove(c.item.mesh);
        openShadow.remove(c.item.shadow);
        c.item.geometry.dispose();
        c.item.material.dispose();
        c.tex.dispose();
      }
      open = null;
      openGroup.rotation.z = openShadow.rotation.z = 0;
      openGroup.position.y = openShadow.position.y = 0;
      silhouette.color.setScalar(1);
      strip.visible = shadowStrip.visible = true;
      for (const item of items) { item.material.opacity = 1; item.material.transparent = false; }
    };
    /** (Re)draw the artwork of every poster-like cloth in the open state. */
    const paintOpen = (state: OpenState) => {
      const project = projects[state.index];
      for (const c of state.cloths) {
        let art: HTMLCanvasElement | null = null;
        if (c.kind === "case" && project.items && c.caseIndex !== undefined) {
          const item = project.items[c.caseIndex];
          art = drawFrame((item.theme ?? project.theme) as { bg: string; ink: string }, state.assets.covers[c.caseIndex] ?? null);
        } else if (c.kind === "poster" && project.kind === "intro") {
          art = drawPoster(project, state.index, null, state.assets.portrait, 1, true);
        } else if (c.kind === "poster" && posters.current[state.index]) {
          art = posters.current[state.index];
        }
        if (!art) continue;
        c.canvas.width = art.width;
        c.canvas.height = art.height;
        c.canvas.getContext("2d")?.drawImage(art, 0, 0);
        c.tex.needsUpdate = true;
      }
    };
    openApi.current = (index) => {
      if (index === null) {
        if (open) { open.dir = -1; requestFrame(); }
        return;
      }
      removeOpen();
      const project = projects[index];
      const W = host.clientWidth || 1200;
      const Hh = host.clientHeight || 800;
      const viewportH = variant === "hero" ? Hh / 1.12 : Hh;
      const gap = 20;
      const gathered = Boolean(project.items);
      const count = project.items ? project.items.length : 2;
      const cols = gathered ? 1 : count;
      const aspect = gathered ? 1.6 : 0.75; // gathered case frames are landscape
      let sh = gathered ? Math.min(viewportH * 0.46, 400) : Math.min(viewportH * 0.8, 860);
      let sw = sh * aspect;
      if (gathered && sw > W * 0.5) { sw = W * 0.5; sh = sw / aspect; }
      if (!gathered && sw * cols + gap * (cols - 1) > W * 0.94) { sw = (W * 0.94 - gap * (cols - 1)) / cols; sh = sw / aspect; }
      const sRGB = (texture: CanvasTexture) => { texture.colorSpace = SRGBColorSpace; texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); return texture; };
      const total = sw * cols + gap * (cols - 1);
      const tilt = gathered ? (W / Hh < 0.9 ? HERO_ROLL.tall : HERO_ROLL.wide) : 0;
      const sheetYaw = gathered ? 0.35 : 0;
      const span = gathered ? sw * Math.cos(sheetYaw) + gap : sw + gap;
      openGroup.rotation.z = openShadow.rotation.z = tilt; // the gathered carousel leans like the landing strip
      openGroup.position.x = openShadow.position.x = 0;
      const cloths: OpenCloth[] = [];
      const add = (kind: OpenCloth["kind"], k: number, extra: Partial<OpenCloth> = {}) => {
        const canvas = document.createElement("canvas");
        const tex = sRGB(new CanvasTexture(canvas));
        const item = makeItem(sw, sh, tex, openGroup, openShadow, 0, sheetYaw);
        const x = gathered ? k * span : -total / 2 + sw / 2 + k * (sw + gap);
        item.cloth.flat(x + (x < 0 ? -40 : 40));
        cloths.push({ item, x, tex, kind, canvas, ...extra });
      };
      let detail: HTMLCanvasElement | null = null;
      let first = { maxScroll: 0, links: [] as DetailLink[] };
      if (project.items) {
        project.items.forEach((item, i) => add("case", i, { href: item.href, caseIndex: i }));
      } else {
        add("poster", 0);
        add("detail", 1);
        detail = cloths[1].canvas;
        first = drawDetail(detail, project, index, emptyAssets, 0);
        cloths[1].tex.needsUpdate = true;
      }
      const state: OpenState = { index, dir: 1, t: 0, cloths, gathered, span, loop: count * span, car: 0, carTarget: 0, assets: emptyAssets, detail, scrollY: 0, scrollTarget: 0, maxScroll: first.maxScroll, links: first.links, drawn: 0, dirty: false };
      open = state;
      paintOpen(state);
      requestFrame();
      document.fonts.ready.then(() => loadDetailAssets(project)).then((assets) => {
        if (open !== state) return;
        state.assets = assets;
        paintOpen(state);
        state.dirty = true;
        requestFrame();
      });
    };
    openScroll.current = (dy) => {
      if (!open) return;
      if (open.gathered) { open.carTarget += dy; requestFrame(); return; }
      open.scrollTarget = Math.max(0, Math.min(open.maxScroll, open.scrollTarget + dy * 2));
      requestFrame();
    };
    openCar.current = { get: () => open?.carTarget ?? 0, set: (v) => { if (open) { open.carTarget = v; requestFrame(); } }, gathered: () => Boolean(open?.gathered) };
    const castOpen = (clientX: number, clientY: number) => {
      if (!open) return null;
      const rect = host.getBoundingClientRect();
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(open.cloths.map((c) => c.item.mesh).filter((mesh) => mesh.visible), false)[0];
      return hit ? { hit, cloth: open.cloths.find((c) => c.item.mesh === hit.object) as OpenCloth } : null;
    };
    const linkAt = (uv: { x: number; y: number }) => {
      if (!open) return null;
      const px = uv.x * DETAIL.width;
      const py = (1 - uv.y) * DETAIL.height;
      return open.links.find((l) => px >= l.x - 8 && px <= l.x + l.w + 8 && py >= l.y && py <= l.y + l.h) ?? null;
    };
    openHover.current = (clientX, clientY, dx, dy) => {
      const found = castOpen(clientX, clientY);
      if (!found || !open) return false;
      const { hit, cloth } = found;
      if (!reduceMotion) {
        openGroup.worldToLocal(local.copy(hit.point));
        cloth.item.cloth.poke(local.x, local.y - cloth.item.mesh.position.y, dx, dy);
        awakeUntil = performance.now() + 900;
        requestFrame();
      }
      if (cloth.kind === "case") return true;
      return cloth.kind === "detail" && hit.uv ? Boolean(linkAt(hit.uv)) : false;
    };
    openClick.current = (clientX, clientY) => {
      const found = castOpen(clientX, clientY);
      if (!found) return "close";
      if (found.cloth.kind === "case" && found.cloth.href) return { href: found.cloth.href };
      if (found.cloth.kind === "detail" && found.hit.uv) {
        const link = linkAt(found.hit.uv);
        if (link) return { href: link.href };
      }
      return null;
    };

    invalidate.current = requestFrame;
    const observer = new ResizeObserver(layout);
    observer.observe(host);
    layout();

    // Load every cover, then rebuild the sheets at their real aspect ratios.
    const loader = new TextureLoader();
    const loadImage = (url: string) => new Promise<HTMLImageElement | null>((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = url;
    });
    Promise.all(projects.map(async (project, index) => {
      if (project.theme) {
        // printed poster: draw it with the page's own fonts and the cover inset
        await document.fonts.ready;
        const cover = project.art ? await loadImage(project.art) : project.kind === "intro" || project.kind === "experience" || !project.image ? null : await loadImage(project.image);
        if (project.kind === "intro" && variant === "hero") {
          // the first cloth introduces itself: the headline rises line by line and the head pops in
          const avatar = await loadImage("/me.JPG");
          const canvas = drawPoster(project, index, cover, avatar, 0);
          posters.current[index] = canvas;
          const texture = new CanvasTexture(canvas);
          const start = performance.now() + 700;
          const tick = (now: number) => {
            if (destroyed) return;
            const t = Math.min(1, Math.max(0, (now - start) / 2200));
            const next = drawPoster(project, index, cover, avatar, t);
            canvas.getContext("2d")?.drawImage(next, 0, 0);
            texture.needsUpdate = true;
            invalidate.current?.();
            if (t < 1) window.requestAnimationFrame(tick);
          };
          window.requestAnimationFrame(tick);
          return texture;
        }
        const canvas = drawPoster(project, index, cover);
        posters.current[index] = canvas;
        return new CanvasTexture(canvas);
      }
      return loader.loadAsync(project.image).catch(() => null);
    })).then((loaded) => {
      if (destroyed) {
        loaded.forEach((texture) => texture?.dispose());
        return;
      }
      textures = loaded.map((texture) => {
        if (!texture) return null;
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return texture;
      });
      aspects = loaded.map((texture) => {
        const image = texture?.image as { width?: number; height?: number } | undefined;
        return image?.width && image.height ? image.width / image.height : FALLBACK_ASPECT;
      });
      layout();
    });

    return () => {
      destroyed = true;
      if (frameId) window.cancelAnimationFrame(frameId);
      observer.disconnect();
      invalidate.current = null;
      pick.current = null;
      hover.current = null;
      items.forEach((item) => {
        item.geometry.dispose();
        item.material.dispose();
      });
      textures.forEach((texture) => texture?.dispose());
      silhouette.dispose();
      openSilhouette.dispose();
      blurMaterial.dispose();
      blurQuad.geometry.dispose();
      shadowLayerMaterial.dispose();
      shadowLayer.geometry.dispose();
      shadowA.dispose();
      shadowB.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [projects, variant]);

  /** Move the target so cover `index` lands in front, the short way round. */
  const goTo = (index: number) => {
    const { centers, loop } = layoutRef.current;
    if (!centers.length) return;
    const i = ((index % centers.length) + centers.length) % centers.length;
    target.current += wrap(centers[i] - target.current, loop);
    invalidate.current?.();
  };

  const nearestToTarget = () => {
    const { centers, loop } = layoutRef.current;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    centers.forEach((center, index) => {
      const distance = Math.abs(wrap(center - target.current, loop));
      if (distance < best) { best = distance; nearest = index; }
    });
    return nearest;
  };

  const move = (direction: number) => goTo(nearestToTarget() + direction);
  const moveRef = useRef(move);
  moveRef.current = move;

  // Hero: the page is a stage, not a document. @alpacka/scroll switches native scrolling off and
  // turns wheel, touch and keys into deltas, and every delta moves the strip.
  useEffect(() => {
    if (variant !== "hero") return;
    const scroll = virtual();
    virtualRef.current = scroll;
    const off = scroll.on("input", ({ x, y, e }: { x: number; y: number; e: Event | null }) => {
      if (openRef.current !== null) {
        openScroll.current?.(Math.abs(x) > Math.abs(y) ? x : y); // an open card scrolls, an open carousel moves
        return;
      }
      if (e instanceof KeyboardEvent && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        moveRef.current(e.key === "ArrowRight" ? 1 : -1); // a key press jumps a whole sheet
        return;
      }
      target.current += Math.abs(x) > Math.abs(y) ? x : y;
      invalidate.current?.();
    });
    return () => {
      off();
      scroll.destroy();
      virtualRef.current = null;
    };
  }, [variant]);

  // Horizontal trackpad swipes move the strip; vertical scrolling stays with the page.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || variant === "hero") return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      target.current += event.deltaX;
      invalidate.current?.();
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
    };
  });

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("a, button")) return;
    if (openRef.current !== null) {
      openDrag.current = { down: true, startX: event.clientX, origin: openCar.current?.get() ?? 0, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    dragging.current = true;
    drag.current = { startX: event.clientX, startY: event.clientY, origin: target.current, moved: false, lastT: event.timeStamp, lastX: event.clientX, velocity: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    invalidate.current?.();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    if (openRef.current !== null) {
      if (openDrag.current.down) {
        const moved = event.clientX - openDrag.current.startX;
        if (Math.abs(moved) > 6) openDrag.current.moved = true;
        if (openCar.current?.gathered()) openCar.current.set(openDrag.current.origin - moved * 1.3);
        return;
      }
      const last = pointerAt.current;
      const dx = last.x ? event.clientX - last.x : 0;
      const dy = last.x ? event.clientY - last.y : 0;
      pointerAt.current = { x: event.clientX, y: event.clientY };
      stage.style.cursor = openHover.current?.(event.clientX, event.clientY, dx, dy) ? "pointer" : "";
      return;
    }
    if (!dragging.current) {
      const last = pointerAt.current;
      const dx = last.x ? event.clientX - last.x : 0;
      const dy = last.x ? event.clientY - last.y : 0;
      pointerAt.current = { x: event.clientX, y: event.clientY };
      const over = hover.current?.(event.clientX, event.clientY, dx, dy) ?? -1;
      stage.style.cursor = over !== -1 && opensDetail(projects[over]) ? "pointer" : "";
      return;
    }
    const dx = event.clientX - drag.current.startX;
    if (Math.abs(dx) > 6 || Math.abs(event.clientY - drag.current.startY) > 6) drag.current.moved = true;
    target.current = drag.current.origin - dx * 1.3;
    const elapsed = event.timeStamp - drag.current.lastT;
    if (elapsed > 0) {
      const instant = (-(event.clientX - drag.current.lastX) * 1.3 * 1000) / elapsed; // px/s
      drag.current.velocity = drag.current.velocity * 0.6 + instant * 0.4;
      drag.current.lastT = event.timeStamp;
      drag.current.lastX = event.clientX;
    }
    invalidate.current?.();
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (openRef.current !== null) {
      const wasDrag = openDrag.current.moved && openCar.current?.gathered();
      if (openDrag.current.down && event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      openDrag.current.down = false;
      if (event.type !== "pointerup" || wasDrag) return;
      const result = openClick.current?.(event.clientX, event.clientY);
      if (result === "close") setOpenIndex(null);
      else if (result) {
        if (/^(https?:|mailto:)/.test(result.href)) window.location.href = result.href;
        else router.push(result.href);
      }
      return;
    }
    if (!dragging.current) return;
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    pointerAt.current = { x: 0, y: 0 };
    if (!drag.current.moved && event.type === "pointerup") {
      const index = pick.current?.(event.clientX, event.clientY) ?? -1;
      if (index !== -1 && opensDetail(projects[index])) {
        if (projects[index].theme && !projects[index].direct) setOpenIndex(index);
        else router.push(projects[index].href);
        return;
      }
    }
    // a flick carries on a little before settling on the nearest cover
    if (event.timeStamp - drag.current.lastT < 80) target.current += Math.max(-900, Math.min(900, drag.current.velocity * 0.2));
  };

  // detail view: the strip's cloths lift away, two new ones rise in. Esc closes it.
  useEffect(() => {
    openApi.current?.(openIndex);
    if (openIndex === null) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenIndex(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex]);

  if (!projects.length) return null;
  const opened = openIndex === null ? null : projects[openIndex];

  return (
    <div className={`${variant === "hero" ? "project-carousel project-carousel--hero" : "project-carousel"}${openIndex !== null ? " is-open" : ""}`}>
      <div
        ref={stageRef}
        className="project-carousel__stage"
        tabIndex={0}
        role="region"
        aria-label="Selected projects carousel. Drag, swipe or use arrow keys to move between projects."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
          if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
          if (event.key === "Enter" && opensDetail(activeProject)) { if (activeProject.theme && !activeProject.direct) setOpenIndex(activeIndex); else router.push(activeProject.href); }
        }}
      >
        {variant === "hero" ? <div key={activeIndex} className="project-carousel__ghost" aria-hidden="true">{activeProject.title}</div> : null}
        <div ref={canvasHostRef} className="project-carousel__canvas" aria-hidden="true" />
        <p className="project-carousel__hint">{variant === "hero" ? "SCROLL, DRAG, CLICK" : "SWIPE LEFT / RIGHT"}</p>
        <div className="project-carousel__controls">
          <span>{String(activeIndex + 1).padStart(2, "0")} / {String(projectCount).padStart(2, "0")}</span>
        </div>
      </div>
      <div className="project-carousel__details" aria-live="polite">
        <div>
          <p className="landing-v2__eyebrow"><span className="landing-v2__status-dot" /> {activeProject.type}</p>
          <h3>{activeProject.title}</h3>
        </div>
        <p>{activeProject.description}</p>
        {activeProject.href ? <Link href={activeProject.href} className="project-carousel__open">View project <span>↗</span></Link> : <span className="project-carousel__open project-carousel__open--hint">Drag sideways <span>→</span></span>}
      </div>
      {opened?.items ? createPortal(
        (() => {
          const item = opened.items[Math.min(openCase, opened.items.length - 1)];
          return (
            <div className="cloth-caption" key={item.title}>
              <span className="cloth-caption__meta">{String(openCase + 1).padStart(2, "0")} / {String(opened.items.length).padStart(2, "0")}{item.year ? ` — ${item.year}` : ""} · {item.type}</span>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <Link href={item.href} className="cloth-caption__link">View case study ↗</Link>
            </div>
          );
        })(),
        document.body,
      ) : null}
      {opened ? createPortal(
        <button type="button" className="cloth-close" onClick={() => setOpenIndex(null)} autoFocus aria-label={`Close ${opened.title}`}>Close ×</button>,
        document.body,
      ) : null}
      <ul className="project-carousel__sr-list" aria-label="Selected projects">
        {projects.filter((project) => project.href).map((project) => <li key={project.title}><Link href={project.href}>{project.title}: {project.description}</Link></li>)}
      </ul>
    </div>
  );
}
