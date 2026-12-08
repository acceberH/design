import type { PortfolioProject } from "./ProjectCarousel";

/** The opened detail cloth is a paper card drawn into a canvas; scrolling just moves the drawing. */
export const DETAIL = { width: 1200, height: 1600 };

export type DetailAssets = { portrait: HTMLImageElement | null; photos: (HTMLImageElement | null)[]; cover: HTMLImageElement | null; covers: (HTMLImageElement | null)[] };
export type DetailLink = { x: number; y: number; w: number; h: number; href: string };

const PHOTOS = [
  "/514d680ecbc8f49f2cd0527b63cf87c5.jpg",
  "/a10cc4a8bd13c770bbc63ec8813df604.jpg",
  "/b248dfaf4b13879cfc2979583f25e86d.jpg",
  "/2b1e547573eb590e4d56b8c9733f7047.jpg",
];
export const EDUCATION: [string, string, string][] = [
  ["2024 — 2026", "University of Washington", "MS Innovation Technology"],
  ["2021 — 2024", "New York University", "BS Integrated Design & Media"],
];
const ABOUT_EXPERIENCE: [string, string, string][] = [
  ["2026 — Now", "Freelance", "Product Designer"],
  ["2025 — 2026", "Amazon Web Services", "Product Designer · Industry-sponsored Project"],
  ["2025", "AISPIRE", "UX Design Intern"],
  ["2024 — 2025", "OfferPlz", "Product Designer"],
  ["2023 — 2024", "FileGPT", "Product Designer"],
];
const BRINGS: [string, string][] = [
  ["I build, not just design", "I design and build products end to end, working across design and code to turn ideas into real, functional systems."],
  ["Clarity from messy problems", "I'm comfortable starting with ambiguity and turning real world complexity into clear, actionable product directions."],
  ["AI-native product thinking", "I design with AI as part of the system, shaping prompts, outputs, and user flows together."],
  ["End-to-end ownership", "From user research to design to build and iteration, I stay with the problem until it works."],
  ["Outcome-driven mindset", "I design for outcomes, using data to connect product decisions with user behavior, growth, and real impact."],
];

const loadImage = (url: string) => new Promise<HTMLImageElement | null>((resolve) => {
  if (!url) return resolve(null);
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = url;
});

export async function loadDetailAssets(project: PortfolioProject): Promise<DetailAssets> {
  const intro = project.kind === "intro";
  const covers = await Promise.all((project.items ?? []).map((item) => loadImage(item.image)));
  const [portrait, cover, ...photos] = await Promise.all([
    intro ? loadImage(project.portrait ?? "/me.JPG") : Promise.resolve(null),
    !intro && project.kind !== "experience" ? loadImage(project.image) : Promise.resolve(null),
    ...(intro ? PHOTOS.map(loadImage) : []),
  ]);
  return { portrait, cover, photos, covers };
}

/** Draws the card scrolled by `scrollY` (canvas px). Returns how far it can scroll and where its links are. */
export function drawDetail(canvas: HTMLCanvasElement, project: PortfolioProject, index: number, assets: DetailAssets, scrollY: number) {
  const { width: W, height: H } = DETAIL;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const links: DetailLink[] = [];
  if (!ctx) return { maxScroll: 0, links };
  const sans = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  const track = (value: string) => { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value; };
  const m = 72;
  const cw = W - m * 2;
  const paper = "#f5f4ef";
  const ink = "#111211";
  const soft = "#55574f";
  const faint = "#6c6d67";
  const kind = project.kind ?? "case";
  const HEADER = 130;

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  let y = HEADER + 40 - scrollY;
  const lines = (text: string, maxW: number) => {
    const out: string[] = [];
    let row = "";
    for (const word of text.split(" ")) {
      const next = row ? `${row} ${word}` : word;
      if (ctx.measureText(next).width > maxW && row) { out.push(row); row = word; } else row = next;
    }
    if (row) out.push(row);
    return out;
  };
  const text = (value: string, size: number, weight: number, color: string, lh: number, spacing = "0px", x = m, maxW = cw) => {
    ctx.font = `${weight} ${size}px ${sans}`;
    track(spacing);
    ctx.fillStyle = color;
    for (const row of lines(value, maxW)) { y += lh; ctx.fillText(row, x, y - (lh - size) * 0.35); }
  };
  const label = (value: string) => {
    y += 70;
    ctx.fillStyle = "#cfcfc8";
    ctx.fillRect(m, y, cw, 2);
    ctx.font = `500 22px ${mono}`;
    track("3px");
    ctx.fillStyle = faint;
    y += 48;
    ctx.fillText(value.toUpperCase(), m, y);
    y += 10;
  };
  const timeline = (items: [string, string, string][]) => {
    for (const [period, title, sub] of items) {
      y += 26;
      ctx.font = `500 21px ${mono}`;
      track("1px");
      ctx.fillStyle = faint;
      ctx.fillText(period.toUpperCase(), m, y + 30);
      const x = m + 250;
      const top = y;
      text(title, 36, 700, ink, 44, "-0.5px", x, cw - 250);
      text(sub, 28, 400, faint, 38, "0px", x, cw - 250);
      y = Math.max(y, top + 60);
    }
  };
  const rows = (items: [string, string][]) => {
    y += 40;
    for (const [name, value] of items) {
      ctx.fillStyle = "#cfcfc8";
      ctx.fillRect(m, y, cw, 2);
      ctx.font = `500 22px ${mono}`;
      track("3px");
      ctx.fillStyle = faint;
      ctx.fillText(name.toUpperCase(), m, y + 54);
      ctx.fillStyle = ink;
      ctx.textAlign = "right";
      ctx.fillText(value.toUpperCase(), m + cw, y + 54);
      ctx.textAlign = "left";
      y += 84;
    }
  };
  const photo = (image: HTMLImageElement | null, x: number, top: number, w: number, h: number) => {
    ctx.fillStyle = "#e3e1d9";
    ctx.fillRect(x, top, w, h);
    if (!image) return;
    const scale = Math.max(w / image.width, h / image.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(image, (image.width - sw) / 2, 0, sw, sh, x, top, w, h);
  };
  const link = (value: string, href: string, x: number, color: string) => {
    ctx.font = `600 26px ${mono}`;
    track("2.5px");
    ctx.fillStyle = color;
    const w = ctx.measureText(value).width;
    ctx.fillText(value, x, y);
    links.push({ x, y: y - 34, w, h: 50, href });
    return w;
  };

  if (kind === "intro") {
    text("Product designer with 3+ years of experience, focused on AI products that drive real impact.", 66, 650, ink, 76, "-2px");
    y += 10;
    text("Hi, I'm Qiongran, pronounced chee-yong-rahn. If you find it challenging, I go by Rebecca too 👋", 34, 400, soft, 54);
    y += 30;
    const pw = (cw - 20) / 2;
    const ph = pw * 1.25;
    photo(assets.photos[0] ?? null, m, y, pw, ph);
    photo(assets.photos[1] ?? null, m + pw + 20, y, pw, ph);
    photo(assets.photos[2] ?? null, m, y + ph + 20, pw, ph);
    photo(assets.photos[3] ?? null, m + pw + 20, y + ph + 20, pw, ph);
    y += ph * 2 + 20;
    label("My Background");
    text("Grew up in Shanghai and made in Brooklyn. My path into design wasn't linear, I studied Integrated Design & Media at NYU, and almost chose data science instead. That decision never really left. It became the foundation of how I think.", 31, 400, soft, 52);
    y += 22;
    text("I approach design like an experiment. Every interaction is a hypothesis, every iteration is a test. I care less about how something looks in isolation, and more about what it actually does, how it influences behavior, drives engagement, and changes outcomes.", 31, 400, soft, 52);
    label("What I Bring");
    for (const [title, desc] of BRINGS) {
      y += 24;
      text(title, 36, 700, ink, 48, "-0.5px");
      text(desc, 30, 400, soft, 48);
    }
    label("Experience");
    timeline(ABOUT_EXPERIENCE);
    label("Education");
    timeline(EDUCATION);
    label("Elsewhere");
    y += 56;
    let x = m;
    x += link("EMAIL ↗", "mailto:qiongran.huang@gmail.com", x, "#3b4be0") + 56;
    x += link("LINKEDIN ↗", "https://www.linkedin.com/in/rebecca-huang-a60388249/", x, "#3b4be0") + 56;
    link("GITHUB ↗", "https://github.com/acceberH", x, "#3b4be0");
  } else if (project.contacts) {
    let size = 170;
    for (; size > 60; size -= 6) {
      ctx.font = `560 ${size}px ${sans}`;
      track(`${-size * 0.05}px`);
      if (ctx.measureText(project.title).width <= cw) break;
    }
    y += size * 0.9;
    ctx.font = `560 ${size}px ${sans}`;
    track(`${-size * 0.05}px`);
    ctx.fillStyle = ink;
    ctx.fillText(project.title, m - 6, y);
    y += 20;
    if (project.description) text(project.description, 34, 400, soft, 54);
    y += 30;
    for (const contact of project.contacts) {
      ctx.fillStyle = "#cfcfc8";
      ctx.fillRect(m, y, cw, 2);
      const top = y;
      ctx.font = `500 22px ${mono}`;
      track("3px");
      ctx.fillStyle = faint;
      ctx.fillText(contact.label.toUpperCase(), m, y + 60);
      let t = 64;
      for (; t > 30; t -= 2) {
        ctx.font = `640 ${t}px ${sans}`;
        track(`${-t * 0.03}px`);
        if (ctx.measureText(contact.value).width <= cw - 60) break;
      }
      ctx.fillStyle = ink;
      ctx.fillText(contact.value, m, y + 60 + 20 + t);
      ctx.fillStyle = "#3b4be0";
      ctx.font = `600 44px ${mono}`;
      track("0px");
      ctx.textAlign = "right";
      ctx.fillText("↗", m + cw, y + 60 + 20 + t);
      ctx.textAlign = "left";
      y += 60 + 20 + t + 50;
      links.push({ x: m, y: top, w: cw, h: y - top, href: contact.href });
    }
  } else if (project.items) {
    // a gathered sheet: every case study gets its own block
    let size = 150;
    for (; size > 60; size -= 6) {
      ctx.font = `560 ${size}px ${sans}`;
      track(`${-size * 0.05}px`);
      if (ctx.measureText(project.title).width <= cw) break;
    }
    y += size * 0.9;
    ctx.font = `560 ${size}px ${sans}`;
    track(`${-size * 0.05}px`);
    ctx.fillStyle = ink;
    ctx.fillText(project.title, m - 6, y);
    y += 20;
    if (project.description) text(project.description, 34, 400, soft, 54);
    project.items.forEach((item, i) => {
      y += 70;
      ctx.fillStyle = "#cfcfc8";
      ctx.fillRect(m, y, cw, 2);
      ctx.font = `500 22px ${mono}`;
      track("3px");
      ctx.fillStyle = faint;
      y += 50;
      ctx.fillText(`${String(i + 1).padStart(2, "0")}${item.year ? ` — ${item.year}` : ""}`, m, y);
      ctx.textAlign = "right";
      ctx.fillText(item.type.toUpperCase(), m + cw, y);
      ctx.textAlign = "left";
      y += 36;
      let t = 104;
      for (; t > 50; t -= 4) {
        ctx.font = `600 ${t}px ${sans}`;
        track(`${-t * 0.045}px`);
        if (ctx.measureText(item.title).width <= cw) break;
      }
      y += t * 0.95;
      ctx.fillStyle = ink;
      ctx.fillText(item.title, m - 4, y);
      y += 6;
      text(item.description, 31, 400, soft, 50);
      const image = assets.covers[i];
      y += 30;
      if (image && image.width) {
        const h = (image.height / image.width) * cw;
        ctx.drawImage(image, m, y, cw, h);
        y += h;
      } else {
        ctx.fillStyle = "#e3e1d9";
        ctx.fillRect(m, y, cw, cw * 0.62);
        y += cw * 0.62;
      }
      y += 54;
      link("VIEW CASE STUDY ↗", item.href, m, "#3b4be0");
      y += 10;
    });
  } else {
    // title, standfirst, facts, then the cover
    if (!project.bare) {
      let size = 170;
      for (; size > 60; size -= 6) {
        ctx.font = `560 ${size}px ${sans}`;
        track(`${-size * 0.05}px`);
        if (ctx.measureText(project.title).width <= cw) break;
      }
      y += size * 0.9;
      ctx.font = `560 ${size}px ${sans}`;
      track(`${-size * 0.05}px`);
      ctx.fillStyle = ink;
      ctx.fillText(project.title, m - 6, y);
      y += 20;
      if (project.description) text(project.description, 34, 400, soft, 54);
    } else {
      y -= 40; // the header above already ends in a rule
    }
    rows(project.rows ?? []);
    if (kind === "experience" && project.experience) {
      label(project.listLabel ?? "Timeline");
      timeline(project.experience);
    }
    for (const section of project.sections ?? []) {
      label(section.label);
      timeline(section.items);
    }
    const cover = assets.cover;
    if (cover && cover.width) {
      y += 40;
      const h = (cover.height / cover.width) * cw;
      ctx.drawImage(cover, m, y, cw, h);
      y += h;
    }
    if (project.href) {
      y += 70;
      const bw = cw;
      ctx.fillStyle = project.theme?.bg ?? ink;
      ctx.fillRect(m, y, bw, 120);
      ctx.fillStyle = project.theme?.ink ?? "#fff";
      ctx.font = `700 30px ${mono}`;
      track("3px");
      ctx.textAlign = "center";
      ctx.fillText(`${(project.linkLabel ?? "View case study").toUpperCase()} ↗`, m + bw / 2, y + 72);
      ctx.textAlign = "left";
      links.push({ x: m, y, w: bw, h: 120, href: project.href });
      y += 120;
    }
  }
  const end = y + scrollY; // content height in unscrolled coordinates
  const maxScroll = Math.max(0, end + 90 - H);

  // fixed header sits over the scrolled content
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, HEADER);
  ctx.fillStyle = "#cfcfc8";
  ctx.fillRect(m, HEADER - 2, cw, 2);
  ctx.font = `500 22px ${mono}`;
  track("3px");
  ctx.fillStyle = faint;
  ctx.fillText(`NO. ${String(index + 1).padStart(2, "0")}`, m, 74);
  ctx.textAlign = "right";
  ctx.fillText(project.tag || (kind === "intro" ? "ABOUT" : kind === "experience" ? "EXPERIENCE" : "CASE STUDY"), W - m, 74);
  ctx.textAlign = "left";
  // a thin scroll indicator on the right edge
  if (maxScroll > 0) {
    const track0 = HEADER + 20;
    const trackH = H - track0 - 30;
    const thumb = Math.max(60, (trackH * H) / (maxScroll + H));
    ctx.fillStyle = "rgba(17,18,17,0.22)";
    ctx.fillRect(W - 14, track0 + ((trackH - thumb) * scrollY) / maxScroll, 5, thumb);
  }
  return { maxScroll, links: links.filter((l) => l.y + l.h > HEADER && l.y < H) };
}
