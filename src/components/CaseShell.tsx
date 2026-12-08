"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { scopedHref } from "@/lib/routeScope";
import "./case-shell.css";

/** The order the case studies are read in, with each one's colour from the landing page. */
const CASES = [
  { slug: "reframe", title: "Reframe", type: "Onboarding", bg: "#b7a5f2", ink: "#1b1240" },
  { slug: "aispire", title: "AISPIRE", type: "UX design", bg: "#8fd0ff", ink: "#071d33" },
  { slug: "openpromo", title: "OpenPromo", type: "Product design · SaaS", bg: "#f4c63d", ink: "#151515" },
  { slug: "biovision", title: "BioVision", type: "AI / ML · Wildlife research", bg: "#234c3f", ink: "#f4b6dc" },
  { slug: "filegpt", title: "FileGPT", type: "UX research · AI / ML", bg: "#f4b6dc", ink: "#234c3f" },
  { slug: "offerplz", title: "Offerplz", type: "Product strategy · Flow optimization", bg: "#ff7a59", ink: "#160f0d" },
  { slug: "cycle", title: "CycleNYC", type: "Campaign design", bg: "#b8ef6a", ink: "#0d0d0d" },
];

/** The frame around every case study: the landing page's top bar above, and a "next case" sheet below. */
export default function CaseShell({ part }: { part: "bar" | "next" }) {
  const pathname = usePathname() ?? "";
  const match = pathname.match(/^(?:\/hr)?\/work\/([^/]+)/);
  if (!match) return null;
  const index = CASES.findIndex((item) => item.slug === match[1]);
  const next = index === -1 ? null : CASES[(index + 1) % CASES.length];
  const here = index === -1 ? null : CASES[index];

  if (part === "next") {
    if (!next) return null;
    return (
      <Link href={scopedHref(pathname, `/work/${next.slug}`)} className="case-next" style={{ background: next.bg, color: next.ink }}>
        <span className="case-next__label">NEXT CASE · N°{String((index + 1) % CASES.length + 1).padStart(2, "0")}</span>
        <span className="case-next__title">{next.title}</span>
        <span className="case-next__type">{next.type} ↗</span>
      </Link>
    );
  }

  return (
    <>
      <header className="case-bar" data-slug={match[1]} suppressHydrationWarning>
        <Link href={scopedHref(pathname, "/")} className="case-bar__name">REBECCA HUANG</Link>
        <nav className="case-bar__links">
          <Link href={scopedHref(pathname, "/?open=work")}>← ALL WORK</Link>
          <Link href={scopedHref(pathname, "/playground")}>PLAYGROUND</Link>
          <a href="mailto:qiongran.huang@gmail.com">CONTACT</a>
        </nav>
        {here && <span className="case-bar__swatch" style={{ background: here.bg }} aria-hidden="true" />}
      </header>
    </>
  );
}
