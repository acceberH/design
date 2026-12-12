import type { ReactNode } from "react";
import { CopyCode } from "@/components/playground/CopyCode";

/** The heading every playground tab opens with: category, one line about it, and a short note. */
export function LabSection({ eyebrow, title, blurb, children }: { eyebrow: string; title?: string; blurb: string; children: ReactNode }) {
  // Without a title the category label and the note share one row.
  if (!title) {
    return (
      <div>
        <div className="mb-6 flex flex-col justify-between gap-2 px-2 sm:flex-row sm:items-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">{eyebrow}</p>
          <p className="max-w-sm text-sm leading-relaxed text-[#657987]">{blurb}</p>
        </div>
        {children}
      </div>
    );
  }
  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-3 px-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">{eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.045em] text-[#102033]">{title}</h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#657987]">{blurb}</p>
      </div>
      {children}
    </div>
  );
}

/** One experiment. Every card on the page numbers itself the same way: "No. 01" on the left, its kind on the right, and a Copy code button. */
export function LabCard({
  index,
  eyebrow,
  dark,
  full,
  compact,
  snippet,
  children,
}: {
  index: number;
  eyebrow: string;
  dark?: boolean;
  full?: boolean;
  /** Smaller padding and radius, for the dense grid of microinteractions. */
  compact?: boolean;
  /** Id of the source this card copies (see scripts/build-snippets.mjs). */
  snippet?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={`${full ? "lg:col-span-2" : ""} ${compact ? "min-h-[240px] rounded-[24px] p-5" : "rounded-[28px] p-6"} border ${
        dark ? "border-[#29475d] bg-[#15283a] text-white" : "border-white/80 bg-[#f7faf9] text-[#173044]"
      }`}
      style={{
        boxShadow: dark ? "0 12px 40px rgba(17,36,54,0.16)" : "inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 30px rgba(46,73,94,0.06)",
      }}
    >
      <div className={`${compact ? "" : "mb-5"} flex items-center justify-between gap-3 text-[11px] font-semibold uppercase ${compact ? "tracking-[0.08em]" : "tracking-[0.15em]"} ${dark ? "text-[#7d95a2]" : "text-[#8297a2]"}`}>
        {/* The compact cards are narrow, so the kind sits next to the number and the button gets the right-hand side. */}
        <span className="whitespace-nowrap">No. {String(index).padStart(2, "0")}{compact ? ` · ${eyebrow}` : ""}</span>
        <span className="flex items-center gap-3">
          {!compact && eyebrow}
          {snippet && <CopyCode snippet={snippet} dark={dark} />}
        </span>
      </div>
      {children}
    </article>
  );
}
