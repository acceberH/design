"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { LabCard as MotionCard, LabSection } from "@/components/playground/lab";

export const MOTION_COUNT = 2;

/* -------------------------------------------------------
   1. FLIP (add / remove / reorder)

   First-Last-Invert-Play via the Web Animations API. Delete
   is a genuine three-phase sequence — exit in place, THEN
   collapse the gap, THEN let anything new enter — because
   collapsing the gap while the item is still visible would
   teleport its neighbors. Interruption works because
   getBoundingClientRect() reads the current *rendered*
   position (including any in-flight transform), so a second
   FLIP mid-animation measures from wherever the element
   actually is, not from its pre-animation resting place.
------------------------------------------------------- */

type FlipItem = { id: string; label: string };

const SEED_LABELS = ["Northbound", "Undertow", "Halflight", "Verglas", "Meridian"];
const LABEL_POOL = ["Driftglass", "Coldwave", "Afterimage", "Slipstream", "Greywater", "Tessellate", "Backscatter", "Overcast"];

function FlipListDemo() {
  const [items, setItems] = useState<FlipItem[]>(() => SEED_LABELS.map((label, i) => ({ id: `seed-${i}`, label })));
  const [staggerMs, setStaggerMs] = useState(28);
  const [flipEnabled, setFlipEnabled] = useState(true);
  const nodeRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const firstRects = useRef<Map<string, DOMRect>>(new Map());
  const runningAnimations = useRef<Map<string, Animation>>(new Map());

  const captureFirst = () => {
    const map = new Map<string, DOMRect>();
    nodeRefs.current.forEach((el, id) => map.set(id, el.getBoundingClientRect()));
    firstRects.current = map;
    // Cancel AFTER capturing — getBoundingClientRect() above already read
    // each element's live (possibly mid-flight) rendered position.
    runningAnimations.current.forEach((animation) => animation.cancel());
    runningAnimations.current.clear();
  };

  useLayoutEffect(() => {
    const first = firstRects.current;
    if (first.size === 0) return;

    let delayIndex = 0;
    nodeRefs.current.forEach((el, id) => {
      const firstRect = first.get(id);

      if (!firstRect) {
        const enterAnimation = el.animate(
          [{ opacity: 0, transform: "scale(0.92) translateY(4px)" }, { opacity: 1, transform: "none" }],
          { duration: 260, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "both" }
        );
        runningAnimations.current.set(id, enterAnimation);
        enterAnimation.finished.then(() => runningAnimations.current.delete(id)).catch(() => {});
        return;
      }

      const lastRect = el.getBoundingClientRect();
      const dx = firstRect.left - lastRect.left;
      const dy = firstRect.top - lastRect.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      const delay = Math.min(delayIndex, 10) * staggerMs;
      delayIndex += 1;

      const animation = el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: 380, delay, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "both" }
      );
      runningAnimations.current.set(id, animation);
      animation.finished.then(() => runningAnimations.current.delete(id)).catch(() => {});
    });

    firstRects.current = new Map();
  }, [items, staggerMs]);

  const shuffle = () => {
    if (flipEnabled) captureFirst();
    setItems((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const addItem = () => {
    if (flipEnabled) captureFirst();
    const label = LABEL_POOL[Math.floor(Math.random() * LABEL_POOL.length)];
    setItems((prev) => {
      const index = Math.floor(Math.random() * (prev.length + 1));
      const next = [...prev];
      next.splice(index, 0, { id: `${label}-${Date.now()}`, label });
      return next;
    });
  };

  const removeItem = (id: string) => {
    if (!flipEnabled) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      return;
    }

    const el = nodeRefs.current.get(id);
    if (!el) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      return;
    }

    runningAnimations.current.get(id)?.cancel();
    const exitAnimation = el.animate(
      [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.9)" }],
      { duration: 180, easing: "ease-in", fill: "forwards" }
    );
    runningAnimations.current.set(id, exitAnimation);

    exitAnimation.finished
      .then(() => {
        runningAnimations.current.delete(id);
        captureFirst(); // measure everyone else while the exiting item still occupies its slot
        setItems((prev) => prev.filter((item) => item.id !== id));
      })
      .catch(() => {});
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#637f91]">FLIP List</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#657987]">
            Add, remove, shuffle — neighbors slide into place instead of teleporting. Spam a button; the second
            animation takes over mid-flight rather than resetting.
          </p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs text-[#7d95a2]">
          <input type="checkbox" checked={flipEnabled} onChange={(event) => setFlipEnabled(event.target.checked)} />
          FLIP
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={shuffle} className="rounded-full bg-[#173044] px-4 py-2 text-xs font-semibold text-white">
          Shuffle
        </button>
        <button type="button" onClick={addItem} className="rounded-full border border-[#c7d4d9] px-4 py-2 text-xs font-semibold text-[#264357]">
          Add item
        </button>
        <label className="ml-auto flex items-center gap-2 text-xs text-[#7d95a2]">
          Stagger {staggerMs}ms
          <input
            type="range"
            min={0}
            max={80}
            step={4}
            value={staggerMs}
            onChange={(event) => setStaggerMs(Number(event.target.value))}
          />
        </label>
      </div>

      <ul className="mt-5 flex flex-col gap-2">
        {items.map((item) => (
          <li
            key={item.id}
            ref={(el) => {
              if (el) nodeRefs.current.set(item.id, el);
              else nodeRefs.current.delete(item.id);
            }}
            className="flex items-center justify-between rounded-2xl border border-[#dde6e9] bg-white px-4 py-3 text-sm text-[#173044]"
          >
            <span>{item.label}</span>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              aria-label={`Remove ${item.label}`}
              className="text-[#9ab2bd] hover:text-[#b25b52]"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------
   2. PHYSICS GESTURE

   Velocity handoff: the spring animation that runs after
   release is seeded with the drag's release velocity, so
   there's no "catch-up" stutter. Projection: the snap target
   is chosen from where the velocity would carry the knob
   (current position + velocity * a short coast window), not
   from wherever it happened to be when released. Rubber
   banding comes for free from dragElastic. The curve is the
   actual closed-form damped-harmonic-oscillator solution for
   the live stiffness/damping/mass — the same math a spring
   library evaluates numerically, just plotted analytically.
------------------------------------------------------- */

function springSettleCurve(stiffness: number, damping: number, mass: number, samples = 90, duration = 1.4) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const points: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * duration;
    let x: number;

    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      x = 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    } else if (zeta === 1) {
      x = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    } else {
      const r1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
      const r2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
      const a2 = -r1 / (r2 - r1);
      const a1 = 1 - a2;
      x = 1 - (a1 * Math.exp(r1 * t) + a2 * Math.exp(r2 * t));
    }

    points.push(x);
  }

  return points;
}

function curveToSvgPath(points: number[], width: number, height: number) {
  const min = -0.15;
  const max = 1.5;
  const range = max - min;
  return points
    .map((y, i) => {
      const px = (i / (points.length - 1)) * width;
      const py = height - ((y - min) / range) * height;
      return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join(" ");
}

const SNAP_LABELS = ["Left", "Center", "Right"];
const TRACK_HALF_WIDTH = 96;

function snapPixel(index: number) {
  return (index - 1) * TRACK_HALF_WIDTH;
}

function nearestSnapIndex(position: number) {
  let closest = 1;
  for (let i = 0; i < SNAP_LABELS.length; i++) {
    if (Math.abs(snapPixel(i) - position) < Math.abs(snapPixel(closest) - position)) closest = i;
  }
  return closest;
}

function PhysicsGestureDemo() {
  const x = useMotionValue(0);
  const [stiffness, setStiffness] = useState(260);
  const [damping, setDamping] = useState(22);
  const [mass, setMass] = useState(1);
  const [physicsOn, setPhysicsOn] = useState(true);
  const [snapIndex, setSnapIndex] = useState(1);

  const handleDragEnd = (_: unknown, info: { velocity: { x: number } }) => {
    const current = x.get();

    const targetIndex = physicsOn
      ? nearestSnapIndex(current + info.velocity.x * 0.18) // projection: coast ~180ms of current velocity first
      : nearestSnapIndex(current); // no physics: just the raw drop position

    setSnapIndex(targetIndex);
    const target = snapPixel(targetIndex);

    if (physicsOn) {
      animate(x, target, { type: "spring", stiffness, damping, mass, velocity: info.velocity.x });
    } else {
      animate(x, target, { duration: 0.3, ease: "easeOut" });
    }
  };

  const curvePath = useMemo(() => curveToSvgPath(springSettleCurve(stiffness, damping, mass), 220, 90), [stiffness, damping, mass]);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#637f91]">Physics Gesture</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#657987]">
            Drag and release fast near an edge — it keeps coasting, then snaps based on where your speed was
            carrying it, not where you let go.
          </p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs text-[#7d95a2]">
          <input type="checkbox" checked={physicsOn} onChange={(event) => setPhysicsOn(event.target.checked)} />
          Physics
        </label>
      </div>

      <div className="relative mt-6 flex h-16 items-center rounded-full bg-[#eef2f3] px-8">
        <div className="pointer-events-none absolute inset-x-8 flex justify-between">
          {SNAP_LABELS.map((label) => (
            <span key={label} className="h-2 w-2 rounded-full bg-[#c7d4d9]" />
          ))}
        </div>
        <motion.div
          drag="x"
          dragConstraints={{ left: -TRACK_HALF_WIDTH - 24, right: TRACK_HALF_WIDTH + 24 }}
          dragElastic={0.15}
          dragMomentum={false}
          onDragEnd={handleDragEnd}
          style={{ x }}
          className="relative z-[1] h-12 w-12 cursor-grab rounded-full bg-[#173044] shadow-[0_8px_20px_rgba(23,48,68,0.35)] active:cursor-grabbing"
        />
      </div>
      <p className="mt-2 text-center text-xs text-[#8297a2]">{SNAP_LABELS[snapIndex]}</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto]">
        <div className="flex flex-col justify-center gap-3">
          <label className="flex items-center justify-between gap-3 text-xs text-[#7d95a2]">
            <span className="whitespace-nowrap">Stiffness {stiffness}</span>
            <input
              type="range"
              min={50}
              max={400}
              value={stiffness}
              onChange={(event) => setStiffness(Number(event.target.value))}
              className="w-full"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-[#7d95a2]">
            <span className="whitespace-nowrap">Damping {damping}</span>
            <input
              type="range"
              min={8}
              max={60}
              value={damping}
              onChange={(event) => setDamping(Number(event.target.value))}
              className="w-full"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-[#7d95a2]">
            <span className="whitespace-nowrap">Mass {mass.toFixed(1)}</span>
            <input
              type="range"
              min={0.3}
              max={2}
              step={0.1}
              value={mass}
              onChange={(event) => setMass(Number(event.target.value))}
              className="w-full"
            />
          </label>
        </div>

        <svg width={220} height={90} className="rounded-xl bg-white" aria-label="Spring settle curve for the current parameters">
          <line x1={0} y1={90 * (1 - (1 + 0.15) / 1.65)} x2={220} y2={90 * (1 - (1 + 0.15) / 1.65)} stroke="#e7eef0" strokeDasharray="3 3" />
          <path d={curvePath} fill="none" stroke="#577d98" strokeWidth={2} />
        </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   PUBLIC LAB
------------------------------------------------------- */

export default function MotionLab() {
  return (
    <LabSection
      eyebrow="Motion"
      title="The part most engineers do by feel."
      blurb="FLIP and spring physics, tuned by hand, not copied from a library's defaults."
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MotionCard index={1} eyebrow="FLIP" full snippet="flip-list">
          <FlipListDemo />
        </MotionCard>
        <MotionCard index={2} eyebrow="Physics Gesture" full snippet="physics-gesture">
          <PhysicsGestureDemo />
        </MotionCard>
      </div>
    </LabSection>
  );
}
