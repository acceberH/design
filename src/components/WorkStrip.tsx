"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { StripCarousel, type StripItem } from "@/components/StripCarousel";
import { scopedHref } from "@/lib/routeScope";

const ITEMS: StripItem[] = [
  { title: "OpenPromo", type: "Product design · SaaS", image: "/op-previewnew.png", href: "/work/openpromo" },
  { title: "BioVision", type: "AI / ML · Wildlife research", image: "/biov-cover.png", href: "/work/biovision" },
  { title: "FileGPT", type: "UX research · AI / ML", image: "/fg-cover.png", href: "/work/filegpt" },
  { title: "Offerplz", type: "Product strategy · Flow optimization", image: "/offerplzcover.png", href: "/work/offerplz" },
];

/** The case studies as a full-screen strip. Links follow the /hr scope when viewed from there. */
export default function WorkStrip() {
  const pathname = usePathname();
  const router = useRouter();
  // Esc goes back to the home page.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") router.push(scopedHref(pathname, "/")); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, router]);
  return <StripCarousel items={ITEMS.map((item) => ({ ...item, href: scopedHref(pathname, item.href ?? "/work") }))} />;
}
