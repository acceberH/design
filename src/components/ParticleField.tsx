"use client";

import { useEffect, useRef } from "react";
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer } from "three";

/* ---------------------------------------------------------------------------
 * A field of ~16k particles that holds a shape, drifts on a little noise, gets
 * pushed around by the cursor, and morphs between shapes (sphere → R → terrain).
 * Click to morph on demand; scrolling out of the hero scatters it.
 * Particles are simulated on the CPU (a spring to the shape's point + the
 * cursor's force) and drawn as one Points object. Units are CSS pixels.
 * ------------------------------------------------------------------------- */
const COUNT = 128 * 128;
const SPRING = 0.045;
const DAMP = 0.88;
const HOLD = 4.4; // seconds a shape is held
const MORPH = 1.9; // seconds a morph takes

type Shape = Float32Array; // COUNT × xyz, roughly within [-1, 1]

function sphereShape(): Shape {
  const out = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i += 1) {
    const y = 1 - ((i + 0.5) / COUNT) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = Math.PI * (3 - Math.sqrt(5)) * i;
    const r = 1 - Math.random() * 0.05;
    out[i * 3] = Math.cos(theta) * ring * r;
    out[i * 3 + 1] = y * r;
    out[i * 3 + 2] = Math.sin(theta) * ring * r;
  }
  return out;
}

/** Points sampled from the filled pixels of a letter. */
function glyphShape(letter: string): Shape {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const out = new Float32Array(COUNT * 3);
  if (!ctx) return out;
  ctx.fillStyle = "#000";
  ctx.font = '700 420px "SF Pro Display", Inter, "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, size / 2, size / 2 + 12);
  const data = ctx.getImageData(0, 0, size, size).data;
  const filled: number[] = [];
  let minX = size, maxX = 0, minY = size, maxY = 0;
  for (let p = 0; p < size * size; p += 1) {
    if (data[p * 4 + 3] > 128) {
      filled.push(p);
      const x = p % size, y = (p / size) | 0;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const half = Math.max(maxX - minX, maxY - minY) / 2 || 1;
  for (let i = 0; i < COUNT; i += 1) {
    const p = filled[(Math.random() * filled.length) | 0] ?? 0;
    out[i * 3] = ((p % size) + Math.random() - cx) / half;
    out[i * 3 + 1] = -((((p / size) | 0) + Math.random() - cy) / half);
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
  }
  return out;
}

/** A rippled sheet, tipped back so it reads as terrain. */
function terrainShape(): Shape {
  const out = new Float32Array(COUNT * 3);
  const n = 128;
  const tilt = -0.95;
  const c = Math.cos(tilt), s = Math.sin(tilt);
  for (let i = 0; i < COUNT; i += 1) {
    const gx = ((i % n) / (n - 1)) * 2 - 1;
    const gz = (((i / n) | 0) / (n - 1)) * 2 - 1;
    const y = 0.16 * Math.sin(gx * 5.2 + gz * 1.6) * Math.cos(gz * 4.4) + 0.06 * Math.sin(gx * 13);
    const x = gx * 1.18;
    out[i * 3] = x;
    out[i * 3 + 1] = y * c - gz * 1.18 * s;
    out[i * 3 + 2] = y * s + gz * 1.18 * c;
  }
  return out;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function ParticleField() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.domElement.setAttribute("aria-hidden", "true");
    wrap.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, -4000, 4000);
    const shapes: Shape[] = [sphereShape(), glyphShape("R"), terrainShape()];

    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    const stagger = new Float32Array(COUNT);
    const phase = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i += 1) {
      seed[i] = Math.random();
      stagger[i] = Math.random();
      phase[i] = Math.random() * Math.PI * 2;
    }

    const geometry = new BufferGeometry();
    const position = new BufferAttribute(pos, 3);
    position.setUsage(DynamicDrawUsage);
    geometry.setAttribute("position", position);
    geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
    const material = new ShaderMaterial({
      uniforms: { uPx: { value: dpr }, uScale: { value: 300 }, uAlpha: { value: 1 } },
      vertexShader: `
        attribute float aSeed; uniform float uPx; uniform float uScale;
        varying float vTone; varying float vDepth;
        void main() {
          vTone = aSeed;
          vDepth = clamp(position.z / uScale * 0.5 + 0.5, 0.0, 1.0);
          gl_PointSize = uPx * (1.15 + aSeed * 1.3) * (0.75 + 0.6 * vDepth);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uAlpha; varying float vTone; varying float vDepth;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.18, d);
          vec3 ink = vec3(0.05, 0.07, 0.11);
          vec3 blue = vec3(0.22, 0.365, 0.965);
          gl_FragColor = vec4(mix(ink, blue, step(0.8, vTone)), a * (0.1 + 0.9 * pow(vDepth, 1.3)) * uAlpha);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    let width = 1, height = 1, radius = 300;
    let from = 0, to = 0, morph = 0, clock = 0, morphing = false;
    let mx = 1e5, my = 1e5, speed = 0;
    let scatter = 0;
    let running = false, visible = true, frameId = 0, last = 0, time = 0;

    const snapToShape = () => {
      const shape = shapes[from];
      for (let i = 0; i < COUNT * 3; i += 3) {
        pos[i] = shape[i] * radius;
        pos[i + 1] = shape[i + 1] * radius;
        pos[i + 2] = shape[i + 2] * radius;
      }
      vel.fill(0);
      position.needsUpdate = true;
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      radius = Math.min(width, height) * 0.4;
      renderer.setSize(width, height);
      camera.left = -width / 2; camera.right = width / 2; camera.top = height / 2; camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
      material.uniforms.uScale.value = radius;
      if (reduceMotion) { snapToShape(); renderer.render(scene, camera); }
    };

    const step = (now: number) => {
      frameId = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const s = dt * 60;
      time += dt;

      // morph schedule
      clock += dt;
      if (!morphing && clock > HOLD) { morphing = true; clock = 0; to = (from + 1) % shapes.length; }
      if (morphing) {
        morph = Math.min(clock / MORPH, 1);
        if (morph >= 1) { from = to; morphing = false; morph = 0; clock = 0; }
      }

      const hero = document.getElementById("hero-section");
      const heroHeight = hero ? hero.offsetHeight : window.innerHeight;
      const wantScatter = Math.min(Math.max(window.scrollY / (heroHeight * 0.7), 0), 1);
      scatter += (wantScatter - scatter) * Math.min(1, dt * 6);
      material.uniforms.uAlpha.value = 1 - scatter * 0.85;

      const A = shapes[from], B = shapes[to];
      const sway = Math.sin(time * 0.35) * 0.32;
      const cs = Math.cos(sway), sn = Math.sin(sway);
      const reach = radius * 0.3;
      const push = 1.5 + Math.min(speed, 40) * 0.12;
      speed *= 0.9;
      const damp = Math.pow(DAMP, s);
      const drift = 0.028 * s;
      for (let i = 0; i < COUNT; i += 1) {
        const o = i * 3;
        const m = morphing ? smooth(Math.min(Math.max(morph * 1.55 - stagger[i] * 0.55, 0), 1)) : 0;
        const ax = A[o], ay = A[o + 1], az = A[o + 2];
        const tx = morphing ? ax + (B[o] - ax) * m : ax;
        const ty = morphing ? ay + (B[o + 1] - ay) * m : ay;
        const tz = morphing ? az + (B[o + 2] - az) * m : az;
        const spread = scatter * radius * 1.6;
        const px = (tx * cs + tz * sn) * radius + Math.cos(phase[i] * 3) * spread * stagger[i];
        const py = ty * radius + Math.sin(phase[i] * 5) * spread * stagger[i];
        const pz = (-tx * sn + tz * cs) * radius;

        let vx = vel[o] + (px - pos[o]) * SPRING * s;
        let vy = vel[o + 1] + (py - pos[o + 1]) * SPRING * s;
        let vz = vel[o + 2] + (pz - pos[o + 2]) * SPRING * s;
        vx += Math.sin(time * 0.9 + phase[i]) * drift;
        vy += Math.cos(time * 0.8 + phase[i] * 1.7) * drift;
        vz += Math.sin(time * 0.7 + phase[i] * 2.3) * drift;

        const dx = pos[o] - mx, dy = pos[o + 1] - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / reach) ** 2 * push * s;
          vx += (dx / d) * f - (dy / d) * f * 0.35;
          vy += (dy / d) * f + (dx / d) * f * 0.35;
          vz += f * 0.6 * (seed[i] - 0.5);
        }
        vx *= damp; vy *= damp; vz *= damp;
        vel[o] = vx; vel[o + 1] = vy; vel[o + 2] = vz;
        pos[o] += vx * s; pos[o + 1] += vy * s; pos[o + 2] += vz * s;
      }
      position.needsUpdate = true;
      renderer.render(scene, camera);
      if (running && visible) frameId = requestAnimationFrame(step);
    };

    const start = () => {
      if (reduceMotion || running && frameId) return;
      running = true;
      last = 0;
      frameId = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = wrap.getBoundingClientRect();
      const nx = event.clientX - rect.left - width / 2;
      const ny = -(event.clientY - rect.top - height / 2);
      speed = Math.max(speed, Math.hypot(nx - (mx > 1e4 ? nx : mx), ny - (my > 1e4 ? ny : my)));
      mx = nx; my = ny;
    };
    const onLeave = () => { mx = my = 1e5; };
    const onClick = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (inside && !morphing) { morphing = true; clock = 0; to = (from + 1) % shapes.length; }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else stop();
    });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(wrap);
    observer.observe(wrap);
    resize();
    snapToShape();
    if (!reduceMotion) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onClick);
      document.documentElement.addEventListener("pointerleave", onLeave);
      start();
    } else {
      renderer.render(scene, camera);
    }

    return () => {
      stop();
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onClick);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={wrapRef} className="particle-field" role="img" aria-label="A field of particles that drifts, follows the cursor and morphs between a sphere, the letter R and a rippled surface" />;
}
