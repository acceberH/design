"use client";

import { useRouter } from "next/navigation";
import { gallerySvgDataUri, type GalleryItem } from "../data";
import { navigateWithViewTransition } from "@/lib/viewTransitionNav";

export default function GalleryDetailClient({ item }: { item: GalleryItem }) {
  const router = useRouter();

  return (
    <main className="min-h-screen px-4 pb-32 pt-28 sm:px-6 lg:px-8" style={{ background: "#f4f7f8" }}>
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigateWithViewTransition(router, "/playground/motion/gallery")}
          className="text-xs font-semibold uppercase tracking-[0.16em] text-[#577d98] hover:text-[#102033]"
        >
          ← Back to gallery
        </button>

        <div style={{ background: item.gradient }} className="relative mt-8 aspect-[21/9] w-full overflow-hidden rounded-[28px]">
          <img
            src={gallerySvgDataUri(item)}
            alt=""
            style={{ viewTransitionName: `gallery-art-${item.slug}` }}
            className="h-full w-full object-cover"
          />
        </div>

        <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Study</p>
        <h1 className="mt-3 text-[clamp(2.2rem,4.5vw,3.4rem)] font-semibold tracking-[-0.05em] text-[#102033]">{item.title}</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[#657987]">{item.note}</p>

        <div className="mt-10 rounded-2xl border border-white/80 bg-white/50 p-5 text-sm leading-relaxed text-[#657987]">
          <p className="font-semibold text-[#173044]">What continued vs. what faded</p>
          <p className="mt-2">
            Only the artwork kept a <code className="rounded bg-[#e7eef0] px-1.5 py-0.5 text-[13px]">view-transition-name</code> —
            it morphed from a square thumbnail into this wide hero, cropping itself via <code className="rounded bg-[#e7eef0] px-1.5 py-0.5 text-[13px]">object-fit</code> rather
            than stretching. The title and this paragraph are new elements; text can&apos;t morph, so they simply cross-fade in.
          </p>
        </div>
      </div>
    </main>
  );
}
