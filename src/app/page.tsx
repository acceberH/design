"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { scopedHref } from "@/lib/routeScope";
import { ProjectCarousel, type PortfolioProject } from "@/components/ProjectCarousel";
import { EDUCATION } from "@/components/clothDetail";
import "./stage-hero.css";

const projects = [
  { title: "OpenPromo", type: "Product design · SaaS", description: "Turning campaign production into a clearer, faster system for growth teams.", image: "/op-previewnew.png", href: "/work/openpromo", className: "work-card--openpromo" },
  { title: "BioVision", type: "AI / ML · Wildlife research", description: "Making field data useful before it becomes overwhelming.", image: "/biov-cover.png", href: "/work/biovision", className: "work-card--biovision" },
  { title: "FileGPT", type: "UX research · AI / ML", description: "A more trustworthy way to ask questions of complex files.", image: "/fg-cover.png", href: "/work/filegpt", className: "work-card--filegpt" },
  { title: "Offerplz", type: "Product strategy · Flow optimization", description: "Removing friction from the moment an offer becomes a decision.", image: "/offerplzcover.png", href: "/work/offerplz", className: "work-card--offerplz" },
];


const experience = [
  ["2026 — now", "Freelance", "Product designer"],
  ["2025 — 2026", "Amazon Web Services", "Product designer · Industry-sponsored project"],
  ["2025", "AISPIRE", "UX design intern"],
  ["2024 — 2025", "OfferPlz", "Product designer"],
  ["2023 — 2024", "FileGPT", "Product designer"],
];

/** Every sheet on the first screen: an intro poster, the case studies, and the experience poster. */
const caseStyle: Record<string, Pick<PortfolioProject, "theme" | "year" | "role">> = {
  OpenPromo: { theme: { bg: "#f4c63d", ink: "#151515" }, year: "2026", role: "Product designer" },
  BioVision: { theme: { bg: "#234c3f", ink: "#f4b6dc" }, year: "2025 — 2026", role: "Product designer" },
  FileGPT: { theme: { bg: "#f4b6dc", ink: "#234c3f" }, year: "2023 — 2024", role: "Product designer" },
  Offerplz: { theme: { bg: "#ff7a59", ink: "#160f0d" }, year: "2024 — 2025", role: "Product designer" },
};

const heroSheets: PortfolioProject[] = [
  {
    kind: "intro",
    theme: { bg: "#b8ef6a", ink: "#0d0d0d" },
    title: "Hello",
    type: "Software engineer + product design",
    description: "Clarity is a material. I start with the messy version: the unresolved questions, the edge cases, the handoffs that quietly break. Then I turn that complexity into an experience with a point of view.",
    image: "",
    href: "",
    panel: "reb.",
    portrait: "/me.JPG",
    rows: [["Location", "Seattle, WA"], ["Focus", "Software engineering · Product design"], ["Currently", "Freelance"], ["Contact", "qiongran.huang@gmail.com"]],
    intro: {
      headline: ["Building", "at the edge", "of design", "& engineering."],
      lede: "I'm Reb, a software engineer with a background in product design. I build intelligent systems and thoughtful digital experiences.",
      location: "Seattle, WA",
    },
  },
  {
    kind: "experience",
    theme: { bg: "#f4c63d", ink: "#151515" },
    title: "Work",
    type: "Four case studies",
    description: "Product design that reaches into engineering: tools for growth teams, field research, files you can question, and offers people can act on.",
    image: "",
    href: "/work",
    direct: true,
    tag: "SELECTED WORK",
    art: "/workspace.png",
    experience: projects.map((project) => [caseStyle[project.title].year ?? "", project.title, project.type] as [string, string, string]),
    items: projects.map((project) => ({ title: project.title, type: project.type, description: project.description, image: project.image, href: project.href, year: caseStyle[project.title].year, role: caseStyle[project.title].role, theme: caseStyle[project.title].theme })),
  },
  {
    kind: "experience",
    theme: { bg: "#b7a5f2", ink: "#1b1240" },
    title: "Experience",
    type: "Freelance, AWS, AISPIRE, OfferPlz, FileGPT",
    description: "Designing across early-stage teams, research-heavy products, and the spaces between disciplines.",
    image: "",
    href: "",
    panel: "2023 → now",
    tag: "",
    art: "/experience-portrait.svg",
    artScale: 0.85,
    bare: true,
    experience: experience as [string, string, string][],
    sections: [{ label: "Education", items: EDUCATION }],
  },
  {
    kind: "experience",
    theme: { bg: "#8fd0ff", ink: "#071d33" },
    title: "Playground",
    type: "Generative, interaction, engineering, motion",
    description: "An ongoing collection of small studies: fields that respond to attention, gradients with momentum, cloth that moves like fabric. No case studies, just things to play with.",
    image: "",
    href: "/playground",
    direct: true,
    linkLabel: "Open the playground",
    tag: "PLAY — ONGOING",
    art: "/playground.png",
    listLabel: "Inside",
    rows: [["Status", "Ongoing"], ["Made with", "WebGL, canvas, motion"], ["Format", "Interactive studies"]],
    experience: [
      ["01", "Generative", "Flow fields and living forms"],
      ["02", "Interaction", "Microinteractions to play with"],
      ["03", "Engineering", "Systems, tools, deep dives"],
      ["04", "Motion", "Hero lab and motion gallery"],
    ] as [string, string, string][],
  },
  {
    kind: "experience",
    theme: { bg: "#16181d", ink: "#b8ef6a" },
    title: "Contact",
    type: "Email, LinkedIn, GitHub",
    description: "Open to freelance work and interesting problems. The fastest way to reach me is email.",
    image: "",
    href: "",
    tag: "SAY HELLO",
    art: "/contact.png",
    contacts: [
      { label: "Email", value: "qiongran.huang@gmail.com", href: "mailto:qiongran.huang@gmail.com" },
      { label: "LinkedIn", value: "rebecca-huang", href: "https://www.linkedin.com/in/rebecca-huang-a60388249/" },
      { label: "GitHub", value: "acceberH", href: "https://github.com/acceberH" },
    ],
  },
];

const ROLES = ["Product designer", "Design engineer", "Product engineer"];

/** The headline types itself out once, with a caret that blinks for a moment at the end. */
function TypedLines({ lines }: { lines: string[] }) {
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCount(total); setDone(true); return; }
    let n = 0;
    let timer = 0;
    const step = () => {
      n += 1;
      setCount(n);
      if (n >= total) { timer = window.setTimeout(() => setDone(true), 2200); return; }
      timer = window.setTimeout(step, 38 + Math.random() * 46);
    };
    timer = window.setTimeout(step, 700);
    return () => window.clearTimeout(timer);
  }, [total]);
  let before = 0;
  return (
    <>
      {lines.map((line, row) => {
        const typed = Math.max(0, Math.min(line.length, count - before));
        const active = !done && count >= before && count <= before + line.length && !(count === before + line.length && row < lines.length - 1);
        before += line.length;
        return (
          <span key={line} className="stage-hero__line" aria-hidden="true">
            {line.slice(0, typed)}
            {active && <span className="type-caret" />}
            <span className="stage-hero__rest">{line.slice(typed)}</span>
          </span>
        );
      })}
    </>
  );
}

export default function Home() {
  const pathname = usePathname();
  const [autoOpen, setAutoOpen] = useState<string | undefined>();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const open = params.get("open");
    if (!open) return;
    setAutoOpen(open);
    // one-shot: drop it from the address so a refresh lands on the plain home page
    params.delete("open");
    const query = params.toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (query ? `?${query}` : "") + window.location.hash);
  }, []);

  return (
    <main className="landing-v2">
      <div className="landing-v2__noise" aria-hidden="true" />
      <header className="stage-nav">
        <Link href={scopedHref(pathname, "/")} className="stage-nav__name" aria-label="Rebecca Huang">
          {["r", "e", "b", "."].map((char, i) => (
            <span key={i} className={`logo-char${char === "." ? " logo-char--dot" : ""}`} style={{ "--i": i } as React.CSSProperties} aria-hidden="true">
              <span className="logo-char__roll"><i>{char}</i><i>{char}</i></span>
            </span>
          ))}
        </Link>
        <span className="stage-nav__role" aria-label="Product designer, design engineer, product engineer">
          {ROLES.map((role, i) => <span key={role} aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{role}</span>)}
        </span>
        <nav className="stage-nav__links" aria-label="Primary navigation">
          <Link href={scopedHref(pathname, "/playground")}>PLAYGROUND</Link>
          <a href="mailto:qiongran.huang@gmail.com">CONTACT</a>
        </nav>
      </header>

      <section id="work" className="stage-hero">
        <h1 className="stage-hero__title" aria-label="Building at the edge of design and engineering.">
          <TypedLines lines={["Building at the edge", "of design & engineering."]} />
        </h1>
        <ProjectCarousel variant="hero" autoOpen={autoOpen} projects={heroSheets.map((project) => ({ ...project, href: project.href ? scopedHref(pathname, project.href) : "", items: project.items?.map((item) => ({ ...item, href: scopedHref(pathname, item.href) })) }))} />
      </section>

    </main>
  );
}
