"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GALLERY_ITEMS, gallerySvgDataUri } from "./data";
import { navigateWithViewTransition } from "@/lib/viewTransitionNav";

export default function GalleryIndexPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen px-4 pb-32 pt-28 sm:px-6 lg:px-8" style={{ background: "#f4f7f8" }}>
      <div className="mx-auto max-w-4xl">
        <Link href="/playground" className="text-xs font-semibold uppercase tracking-[0.16em] text-[#577d98] hover:text-[#102033]">
          ← Back to Playground
        </Link>

        <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Shared Element Transition</p>
        <h1 className="mt-3 text-[clamp(2.4rem,5vw,3.6rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-[#102033]">
          A card that grows into its own page.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#657987]">
          Real cross-route navigation with{" "}
          <code className="rounded bg-[#e7eef0] px-1.5 py-0.5 text-[13px]">document.startViewTransition()</code> — no
          library. Only the artwork continues; everything else fades. Click a piece.
        </p>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {GALLERY_ITEMS.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigateWithViewTransition(router, `/playground/motion/gallery/${item.slug}`)}
              className="group text-left"
            >
              <div
                style={{ background: item.gradient }}
                className="aspect-square w-full overflow-hidden rounded-[20px] transition-transform duration-300 group-hover:scale-[1.02]"
              >
                <img
                  src={gallerySvgDataUri(item)}
                  alt=""
                  style={{ viewTransitionName: `gallery-art-${item.slug}` }}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#173044]">{item.title}</p>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
