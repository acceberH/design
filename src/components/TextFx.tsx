"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import "./TextFx.css";

/* ---------------------------------------------------------------------------
 * Character-level text effects for the landing page, after the ideas in
 * Codrops' "TextCharacterAnimations" (GSAP SplitText). Elements opt in with
 * data-fx:
 *   data-fx="rise"      each line rises out of its own mask (quiet, for headings)
 *   data-fx="glyphs"    a word starts as code glyphs and resolves into itself
 *   data-fx="type"      a cursor types the text, with a few random guesses
 *                       running ahead of it
 *   data-fx-delay="0.4" seconds to wait once the element is in view
 *   data-fx-hero        hidden by CSS until its effect starts (above the fold)
 * Each effect plays once when the element scrolls into view, then reverts the
 * split so the DOM is back to plain text (responsive, selectable, accessible).
 * Reduced motion: nothing runs and the text is simply shown.
 * ------------------------------------------------------------------------- */
gsap.registerPlugin(SplitText);

const GLYPHS = "01/\\|<>[]{}+*#=_";
const GUESSES = 3; // random glyphs running ahead of the cursor
const FADE = 4; // characters a letter takes to brighten behind the cursor

type Fx = { play: () => void; cancel: () => void };

/** Quiet entrance: each line rises out of its own mask. */
function rise(el: HTMLElement): Fx {
  const split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "fx-line" });
  // the masks clip at the line box; give descenders and ascenders room without moving the layout
  (split.masks as HTMLElement[]).forEach((mask) => { mask.style.paddingBlock = "0.14em"; mask.style.marginBlock = "-0.14em"; });
  gsap.set(split.lines, { yPercent: 115 });
  el.setAttribute("data-fx-ready", "");
  const tl = gsap.timeline({ paused: true, onComplete: () => split.revert() });
  tl.to(split.lines, { yPercent: 0, duration: 0.95, ease: "expo.out", stagger: 0.1 });
  return { play: () => { tl.play(); }, cancel: () => { tl.kill(); split.revert(); } };
}

/** A word that starts as code glyphs and resolves into itself, left to right. */
function glyphs(el: HTMLElement): Fx {
  const split = SplitText.create(el, { type: "chars", charsClass: "fx-char" });
  const chars = split.chars as HTMLElement[];
  const original = chars.map((c) => c.textContent ?? "");
  // pin every letter to its own width so the line around it does not jitter while glyphs change
  chars.forEach((c) => { c.style.width = `${c.getBoundingClientRect().width}px`; c.style.textAlign = "left"; });
  const shown = original.map(() => "");
  const draw = (head: number, reshuffle: boolean) => {
    chars.forEach((c, k) => {
      let glyph = original[k];
      if (k >= head) glyph = reshuffle || !shown[k] ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : shown[k];
      if (shown[k] !== glyph) { c.textContent = glyph; shown[k] = glyph; }
    });
  };
  draw(0, true);
  el.setAttribute("data-fx-ready", "");

  const head = { value: 0 };
  let shuffled = 0;
  const tl = gsap.timeline({ paused: true, onComplete: () => split.revert() });
  tl.to(head, {
    value: chars.length,
    duration: 0.3 + chars.length * 0.11,
    ease: "power1.in",
    onUpdate: () => {
      const now = performance.now();
      const reshuffle = now - shuffled > 55;
      if (reshuffle) shuffled = now;
      draw(Math.floor(head.value), reshuffle);
    },
  });
  return { play: () => { tl.play(); }, cancel: () => { tl.kill(); split.revert(); } };
}

function typed(el: HTMLElement): Fx {
  const split = SplitText.create(el, { type: "lines,words,chars", linesClass: "fx-line", wordsClass: "fx-word", charsClass: "fx-char" });
  const lines = split.lines as HTMLElement[];
  const perChar = el.textContent && el.textContent.length > 60 ? 0.016 : 0.03;
  const lineGap = 0.3;
  gsap.set(split.chars, { opacity: 0 });
  el.setAttribute("data-fx-ready", "");

  const tl = gsap.timeline({ paused: true, onComplete: () => split.revert() });
  lines.forEach((line, index) => {
    const chars = Array.from(line.querySelectorAll<HTMLElement>(".fx-char"));
    const original = chars.map((c) => c.textContent ?? "");
    const shown = original.slice(); // what each char currently displays
    const lineBox = line.getBoundingClientRect();
    const stops = chars.map((c) => c.getBoundingClientRect().left - lineBox.left);
    const last = chars[chars.length - 1]?.getBoundingClientRect();
    stops.push(last ? last.right - lineBox.left : 0);
    const cursor = document.createElement("i");
    cursor.className = "fx-cursor";
    line.appendChild(cursor);
    gsap.set(cursor, { opacity: 0 });

    const head = { value: 0 };
    let shuffled = 0;
    const render = () => {
      const now = performance.now();
      const reshuffle = now - shuffled > 50;
      if (reshuffle) shuffled = now;
      const h = head.value;
      for (let k = 0; k < chars.length; k += 1) {
        const behind = (h - k) / FADE;
        let opacity = behind >= 1 ? 1 : behind > 0 ? behind : 0;
        let glyph = original[k];
        if (k >= h && k < h + GUESSES && original[k].trim()) {
          opacity = 0.3;
          glyph = reshuffle || shown[k] === original[k] ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : shown[k];
        }
        if (shown[k] !== glyph) { chars[k].textContent = glyph; shown[k] = glyph; }
        chars[k].style.opacity = String(opacity);
      }
      cursor.style.left = `${stops[Math.min(Math.floor(h), chars.length)]}px`;
    };
    const start = index * lineGap;
    tl.set(cursor, { opacity: 1 }, start);
    tl.to(head, { value: chars.length + FADE, duration: (chars.length + FADE) * perChar, ease: "none", onUpdate: render }, start);
    tl.to(cursor, { opacity: 0, duration: 0.1, repeat: 3, yoyo: true, ease: "none" }, `>`);
  });
  return { play: () => { tl.play(); }, cancel: () => { tl.kill(); split.revert(); } };
}

const EFFECTS: Record<string, (el: HTMLElement) => Fx> = { rise, glyphs, type: typed };

export function TextFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const fx: Fx[] = [];
    let observer: IntersectionObserver | null = null;

    // wait for the real fonts, so lines and glyphs are measured at their final size
    document.fonts.ready.then(() => {
      if (cancelled) return;
      const players = new Map<Element, Fx>();
      document.querySelectorAll<HTMLElement>("[data-fx]").forEach((el) => {
        const make = EFFECTS[el.dataset.fx ?? ""];
        if (!make) return;
        const player = make(el);
        players.set(el, player);
        fx.push(player);
      });
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const player = players.get(entry.target);
          if (!player) continue;
          players.delete(entry.target);
          observer?.unobserve(entry.target);
          const delay = Number((entry.target as HTMLElement).dataset.fxDelay ?? 0);
          window.setTimeout(() => { if (!cancelled) player.play(); }, delay * 1000);
        }
      }, { rootMargin: "0px 0px -10% 0px" });
      players.forEach((_, el) => observer?.observe(el));
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      fx.forEach((player) => player.cancel());
    };
  }, []);

  return null;
}
