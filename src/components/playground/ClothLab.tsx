"use client";

import { useEffect, useRef, useState } from "react";
import {
  AmbientLight, CanvasTexture, DirectionalLight, MathUtils, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster,
  Scene, Sphere, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { CLOTH_DEFAULTS, Cloth, clothMaterial, clothTuning } from "@/components/ProjectCarousel";

const KNOBS = [
  { key: "eddy", label: "Wind", hint: "turbulence that grows with speed", min: 0, max: 0.3, step: 0.005 },
  { key: "drag", label: "Air", hint: "resistance against the surface", min: 2, max: 30, step: 0.5 },
  { key: "starch", label: "Starch", hint: "pull back to flat", min: 8, max: 120, step: 1 },
  { key: "damping", label: "Damping", hint: "how fast motion dies", min: 0.1, max: 4, step: 0.05 },
] as const;
type KnobKey = (typeof KNOBS)[number]["key"];

function poster() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#b8ef6a";
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.fillStyle = "#0d0d0d";
  ctx.font = "600 27px ui-monospace, Menlo, monospace";
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "3px";
  ctx.fillText("STUDY — CLOTH", 80, 108);
  ctx.textAlign = "right";
  ctx.fillText("N°00", 1120, 108);
  ctx.textAlign = "left";
  ctx.font = "760 300px system-ui, -apple-system, Inter, sans-serif";
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-12px";
  ctx.fillText("Cloth", 70, 480);
  ctx.font = "400 52px system-ui, -apple-system, Inter, sans-serif";
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-1px";
  ["Drag it sideways.", "Brush it with the cursor.", "Turn the knobs."].forEach((line, i) => ctx.fillText(line, 80, 1180 + i * 74));
  return canvas;
}

/** A single sheet with the same physics as the landing strip, and the knobs exposed. */
export default function ClothLab() {
  const hostRef = useRef<HTMLDivElement>(null);
  const shake = useRef<(() => void) | null>(null);
  const [values, setValues] = useState<Record<KnobKey, number>>({ ...CLOTH_DEFAULTS });

  useEffect(() => {
    Object.assign(clothTuning, values);
  }, [values]);
  useEffect(() => () => { Object.assign(clothTuning, CLOTH_DEFAULTS); }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      host.dataset.fallback = "true";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";

    const scene = new Scene();
    scene.add(new AmbientLight(0xffffff, 1.65));
    const key = new DirectionalLight(0xffffff, 1.5);
    key.position.set(-400, 700, 900);
    scene.add(key);
    const camera = new PerspectiveCamera(40, 1, 1, 20000);
    const map = new CanvasTexture(poster());
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();

    let cloth: Cloth | null = null;
    let mesh: Mesh | null = null;
    let width = 0;
    let height = 0;
    let range = 0;
    const build = () => {
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      width = bounds.width;
      height = bounds.height;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.position.set(0, 0, height / 2 / Math.tan(MathUtils.degToRad(20)));
      camera.updateProjectionMatrix();
      if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); (mesh.material as { dispose: () => void }).dispose(); }
      const sheetH = Math.min(height * 0.82, 620);
      const sheetW = sheetH * 0.75;
      cloth = new Cloth(sheetW, sheetH, 0.35);
      const geometry = new PlaneGeometry(1, 1, cloth.fx - 1, cloth.fy - 1);
      geometry.boundingSphere = new Sphere(new Vector3(), 1e5);
      mesh = new Mesh(geometry, clothMaterial(map, sheetW, sheetH));
      mesh.frustumCulled = false;
      scene.add(mesh);
      cloth.flat(0);
      range = Math.max(0, width / 2 - sheetW * 0.7);
    };
    const observer = new ResizeObserver(build);
    observer.observe(host);
    build();

    let pin = 0;
    let goal = 0;
    let dragging = false;
    let grabX = 0;
    let startPin = 0;
    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const hit = new Vector3();
    let last = { x: 0, y: 0, set: false };
    const toNdc = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      grabX = e.clientX;
      startPin = goal;
      host.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const dx = last.set ? e.clientX - last.x : 0;
      const dy = last.set ? e.clientY - last.y : 0;
      last = { x: e.clientX, y: e.clientY, set: true };
      if (dragging) {
        goal = Math.max(-range, Math.min(range, startPin + (e.clientX - grabX)));
        return;
      }
      if (!cloth || !mesh) return;
      toNdc(e);
      raycaster.setFromCamera(pointer, camera);
      const found = raycaster.intersectObject(mesh, false)[0];
      if (found) { hit.copy(found.point); cloth.poke(hit.x, hit.y, dx, dy); }
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId);
      goal = 0; // let go and it swings home
    };
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerup", onUp);
    host.addEventListener("pointercancel", onUp);
    shake.current = () => { goal = range * (Math.random() < 0.5 ? -1 : 1); window.setTimeout(() => { goal = 0; }, 260); };

    let frame = 0;
    let lastTime = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !frame) frame = requestAnimationFrame(tick); });
    io.observe(host);
    const tick = (time: number) => {
      frame = 0;
      if (!visible) { lastTime = 0; return; }
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;
      pin += (goal - pin) * (1 - Math.exp(-(dragging ? 18 : 3.2) * dt));
      if (cloth && mesh) {
        cloth.update(pin, dt);
        const geometry = mesh.geometry;
        const position = geometry.getAttribute("position");
        (position.array as Float32Array).set(cloth.surface());
        position.needsUpdate = true;
        const normal = geometry.getAttribute("normal");
        cloth.writeNormals(normal.array as Float32Array);
        normal.needsUpdate = true;
        renderer.render(scene, camera);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      io.disconnect();
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointercancel", onUp);
      if (mesh) { mesh.geometry.dispose(); (mesh.material as { dispose: () => void }).dispose(); }
      map.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      shake.current = null;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
      <div ref={hostRef} className="relative h-[520px] cursor-grab overflow-hidden rounded-[28px] active:cursor-grabbing" style={{ background: "radial-gradient(circle at 50% 30%, #fbfcfc, #e7edf0)" }} aria-label="A cloth poster you can drag and brush" />
      <div className="flex flex-col gap-5 rounded-[28px] bg-white/60 p-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">No. 04 · Cloth</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#102033]">Cloth Lab</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#657987]">The physics behind the landing page: a spring, drag against the surface, and wind that grows with speed.</p>
        </div>
        {KNOBS.map((knob) => (
          <label key={knob.key} className="block">
            <span className="flex items-baseline justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#102033]"><span>{knob.label}</span><span className="font-mono text-[11px] text-[#637f91]">{values[knob.key]}</span></span>
            <input type="range" min={knob.min} max={knob.max} step={knob.step} value={values[knob.key]} onChange={(e) => setValues((v) => ({ ...v, [knob.key]: Number(e.target.value) }))} className="mt-2 w-full accent-[#102033]" />
            <span className="text-[11px] text-[#7d93a1]">{knob.hint}</span>
          </label>
        ))}
        <div className="mt-auto flex gap-2">
          <button type="button" onClick={() => shake.current?.()} className="flex-1 rounded-full bg-[#102033] px-4 py-2 text-sm font-semibold text-white">Shake</button>
          <button type="button" onClick={() => setValues({ ...CLOTH_DEFAULTS })} className="rounded-full border border-[#102033]/20 px-4 py-2 text-sm font-semibold text-[#102033]">Reset</button>
        </div>
      </div>
    </div>
  );
}
