"use client";

import { useEffect, useRef, useState } from "react";
import { SNIPPETS } from "@/components/playground/snippets.generated";

/** A small "Copy code" button. It copies the source of the experiment it sits on, ready to paste into a React + Tailwind project. */
export function CopyCode({ snippet, dark }: { snippet: string; dark?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const entry = SNIPPETS[snippet];
  if (!entry) return null;

  const copy = async () => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(entry.code);
    } catch {
      // Clipboard API is unavailable on insecure origins; fall back to a hidden textarea.
      const area = document.createElement("textarea");
      area.value = entry.code;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      ok = document.execCommand("copy");
      area.remove();
    }
    setState(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy the code for ${entry.title}`}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold normal-case tracking-[0.04em] transition-colors ${
        dark ? "border-white/20 text-[#b7cbd5] hover:bg-white/10 hover:text-white" : "border-[#8297a2]/35 text-[#587d95] hover:bg-[#102033] hover:text-white"
      }`}
    >
      <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {state === "copied" ? <path d="M3 8.5l3.2 3.2L13 5" /> : <><path d="M5.5 4.5L2 8l3.5 3.5" /><path d="M10.5 4.5L14 8l-3.5 3.5" /></>}
      </svg>
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Press ⌘C" : "Copy code"}</span>
    </button>
  );
}
