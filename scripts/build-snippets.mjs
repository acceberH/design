// Builds src/components/playground/snippets.generated.ts: the source each playground card copies.
// Snippets are cut straight out of the real components, so what people copy is what they see running.
// Run with `npm run snippets` (it also runs before `next build`).
import { readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname;
const read = (file) => readFileSync(ROOT + file, "utf8");
const GEN = "src/components/playground/GenerativeLab.tsx";
const INT = "src/components/playground/InteractionLab.tsx";
const DEEP = "src/components/playground/DeepDiveLab.tsx";
const MOTION = "src/components/playground/MotionLab.tsx";
const CLOTH = "src/components/playground/ClothLab.tsx";
const CAROUSEL = "src/components/ProjectCarousel.tsx";
const STRIP = "src/components/StripCarousel.tsx";

const DECL = /^(export\s+)?(default\s+)?(async\s+)?(function|const|let|type|interface|class)\s+([A-Za-z0-9_]+)/;
const isTop = (line) => /^[^\s})\]]/.test(line);

function parseImports(src) {
  const out = [];
  for (const m of src.matchAll(/^import\s[\s\S]*?;\n/gm)) {
    const text = m[0];
    const from = text.match(/from\s+"([^"]+)"/)?.[1] ?? text.match(/import\s+"([^"]+)"/)[1];
    const names = [];
    const braces = text.match(/\{([\s\S]*?)\}/)?.[1];
    if (braces) for (const part of braces.split(",")) { const t = part.trim().replace(/^type\s+/, ""); if (t) names.push({ raw: part.trim(), local: t.split(/\s+as\s+/).pop() }); }
    const def = text.match(/^import\s+(?:type\s+)?([A-Za-z0-9_]+)\s*(,|from)/)?.[1];
    out.push({ from, names, def, sideEffect: !/from/.test(text) });
  }
  return out;
}

function block(lines, name) {
  const start = lines.findIndex((l) => { const m = DECL.exec(l); return m && m[5] === name; });
  if (start < 0) throw new Error(`no declaration "${name}"`);
  let end = start + 1;
  while (end < lines.length && !isTop(lines[end])) end++;
  while (end > start && lines[end - 1].trim() === "") end--;
  let from = start;
  while (from > 0 && /^(\/\*|\s\*|\/\/)/.test(lines[from - 1])) from--;
  return lines.slice(from, end).join("\n");
}

function range(lines, first, last) {
  const a = lines.findIndex((l) => { const m = DECL.exec(l); return m && m[5] === first; });
  const b = lines.findIndex((l) => { const m = DECL.exec(l); return m && m[5] === last; });
  let from = a;
  while (from > 0 && /^(\/\*|\s\*|\/\/)/.test(lines[from - 1])) from--;
  let to = b;
  while (to > 0 && /^(\/\*|\s\*|\/\/)/.test(lines[to - 1])) to--;
  return lines.slice(from, to).join("\n").trimEnd();
}

function importsFor(file, body) {
  const kept = [];
  for (const imp of parseImports(read(file))) {
    if (imp.from.startsWith("@/")) continue;
    if (imp.sideEffect) { if (!imp.from.endsWith(".css")) kept.push(`import "${imp.from}";`); continue; }
    const used = imp.names.filter((n) => new RegExp(`\\b${n.local}\\b`).test(body));
    const def = imp.def && new RegExp(`\\b${imp.def}\\b`).test(body) ? imp.def : null;
    if (!used.length && !def) continue;
    const parts = [];
    if (def) parts.push(def);
    if (used.length) parts.push(`{ ${used.map((n) => n.raw).join(", ")} }`);
    kept.push(`import ${parts.join(", ")} from "${imp.from}";`);
  }
  return kept;
}

const exported = (code, main) => code.replace(new RegExp(`^(function|const)\\s+${main}\\b`, "m"), (m) => `export ${m}`);

/** Cut named top-level declarations out of one file. The last name is the component itself. */
function fromFile(file, names) {
  const lines = read(file).split("\n");
  const main = names[names.length - 1];
  let body = names.map((n) => block(lines, n)).join("\n\n");
  body = exported(body, main);
  const imports = importsFor(file, body);
  return `"use client";\n\n${imports.join("\n")}\n\n${body}\n`;
}

const SNIPPETS = {
  "flow-field": ["Flow field", () => fromFile(GEN, ["Pointer", "FlowFieldStudy"])],
  "liquid-gradient": ["Liquid gradient", () => fromFile(GEN, ["LiquidGradientStudy"])],
  "type-particles": ["Type particles", () => fromFile(GEN, ["Pointer", "TypeParticlesStudy"])],
  "magnetic-button": ["Magnetic button", () => fromFile(INT, ["MagneticButton"])],
  "elastic-toggle": ["Elastic toggle", () => fromFile(INT, ["ElasticToggle"])],
  "drag-to-confirm": ["Drag to confirm", () => fromFile(INT, ["DragToConfirm"])],
  "thinking-dots": ["AI thinking state", () => fromFile(INT, ["ThinkingDots"])],
  "morphing-search": ["Morphing search", () => fromFile(INT, ["MorphingSearch"])],
  "smart-tooltip": ["Smart tooltip", () => fromFile(INT, ["SmartTooltip"])],
  "file-upload": ["File upload", () => fromFile(INT, ["FileUpload"])],
  "voice-recording": ["Voice recording", () => fromFile(INT, ["VoiceRecording"])],
  combobox: ["Multi-select combobox", () => fromFile(DEEP, ["A11Y_PATTERNS", "MultiCombobox"])],
  "command-palette": ["Command palette", () => fromFile(DEEP, ["CommandAction", "useCommands", "CommandPalette"])],
  reorder: ["Drag to reorder", () => fromFile(DEEP, ["DEFAULT_LAYERS", "ReorderRow", "ReorderList"])],
  "date-range": ["Range date picker", () => fromFile(DEEP, ["WEEKDAYS", "startOfMonth", "daysInMonth", "addDays", "isSameDay", "dateKey", "RangeDatePicker"])],
  "virtual-table": ["Virtualized table", () => fromFile(DEEP, ["ADJECTIVES", "NOUNS", "STATUSES", "ROW_COUNT", "ROW_HEIGHT", "VIEWPORT_HEIGHT", "OVERSCAN", "rowAt", "VirtualTable"])],
  "flip-list": ["FLIP list", () => fromFile(MOTION, ["FlipItem", "SEED_LABELS", "LABEL_POOL", "FlipListDemo"])],
  "physics-gesture": ["Physics gesture", () => fromFile(MOTION, ["springSettleCurve", "curveToSvgPath", "SNAP_LABELS", "TRACK_HALF_WIDTH", "snapPixel", "nearestSnapIndex", "PhysicsGestureDemo"])],
  "looping-strip": ["Looping strip", () => {
    const css = read("src/components/StripCarousel.css").trim();
    return `// StripCarousel.tsx\n${read(STRIP).replace(/\n$/, "")}\n\n/* StripCarousel.css */\n${css}\n`;
  }],
  cloth: ["Cloth", () => {
    const lines = read(CAROUSEL).split("\n");
    const physics = range(lines, "YAW", "wrap");
    const cloth = read(CLOTH);
    const clothBody = cloth.slice(cloth.indexOf("\nconst KNOBS")).trimStart();
    const body = `${physics}\n\n${clothBody}`.replace(/export default function ClothLab/, "export default function ClothLab");
    // Both files import from the same packages; merge them into one line per package.
    const modules = new Map();
    for (const file of [CAROUSEL, CLOTH]) for (const line of importsFor(file, body)) {
      const [, spec, from] = line.match(/^import (.*) from "(.*)";$/);
      const set = modules.get(from) ?? new Set();
      for (const name of spec.replace(/[{}]/g, "").split(",")) set.add(name.trim());
      modules.set(from, set);
    }
    const imports = [...modules].map(([from, names]) => `import { ${[...names].sort().join(", ")} } from "${from}";`);
    return `"use client";\n\n${imports.join("\n")}\n\n${body.replace(/\n$/, "")}\n`;
  }],
};

const out = {};
for (const [id, [title, make]] of Object.entries(SNIPPETS)) {
  const code = make();
  const local = code.match(/from "@\/[^"]+"/g);
  if (local) console.warn(`! ${id} still imports ${local.join(", ")}`);
  out[id] = { title, code };
}
writeFileSync(
  ROOT + "src/components/playground/snippets.generated.ts",
  `// Generated by scripts/build-snippets.mjs. Do not edit by hand.\nexport const SNIPPETS: Record<string, { title: string; code: string }> = ${JSON.stringify(out, null, 2)};\n`,
);
console.log(`wrote ${Object.keys(out).length} snippets`);
