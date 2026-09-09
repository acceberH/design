"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Reorder, useDragControls } from "framer-motion";

/* -------------------------------------------------------
   CARD SHELL
------------------------------------------------------- */

function DeepDiveCard({
  index,
  eyebrow,
  dark,
  full,
  children,
}: {
  index: number;
  eyebrow: string;
  dark?: boolean;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article
      className={`${full ? "lg:col-span-2" : ""} rounded-[28px] border p-6 ${
        dark ? "border-[#29475d] bg-[#15283a] text-white" : "border-white/80 bg-[#f7faf9] text-[#173044]"
      }`}
      style={{
        boxShadow: dark
          ? "0 12px 40px rgba(17,36,54,0.16)"
          : "inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 30px rgba(46,73,94,0.06)",
      }}
    >
      <div
        className={`mb-5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.15em] ${
          dark ? "text-[#7d95a2]" : "text-[#8297a2]"
        }`}
      >
        <span>Deep dive {String(index).padStart(2, "0")}</span>
        <span>{eyebrow}</span>
      </div>
      {children}
    </article>
  );
}

/* -------------------------------------------------------
   1. MULTI-SELECT COMBOBOX

   Full ARIA combobox pattern: role="combobox" on the input,
   a role="listbox" popup, aria-activedescendant tracking the
   highlighted option instead of moving real focus, and
   Backspace-to-remove-last-tag when the query is empty.
------------------------------------------------------- */

const A11Y_PATTERNS = [
  "Roving tabindex",
  "Focus trap",
  "Live region",
  "Type-ahead",
  "Skip link",
  "Focus visible",
  "Landmark roles",
  "Reduced motion",
  "Screen-reader only",
  "Focus restoration",
];

function MultiCombobox() {
  const [selected, setSelected] = useState<string[]>(["Roving tabindex"]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const options = A11Y_PATTERNS.filter(
    (option) => !selected.includes(option) && option.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const commit = (option: string) => {
    setSelected((prev) => [...prev, option]);
    setQuery("");
    inputRef.current?.focus();
  };

  const remove = (option: string) => {
    setSelected((prev) => prev.filter((item) => item !== option));
    inputRef.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open && options[activeIndex]) commit(options[activeIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Backspace" && query === "" && selected.length > 0) {
      remove(selected[selected.length - 1]);
    }
  };

  const activeId = options[activeIndex] ? `${listboxId}-${activeIndex}` : undefined;

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={`${listboxId}-input`} className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#637f91]">
        Multi-select Combobox
      </label>
      <p className="mt-2 text-sm leading-relaxed text-[#657987]">
        Arrow keys move the highlight, Enter selects, Backspace on an empty query pops the last tag.
      </p>

      <div
        onClick={() => inputRef.current?.focus()}
        className="mt-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#c7d4d9] bg-white px-2.5 py-2 focus-within:border-[#577d98]"
      >
        {selected.map((item) => (
          <span key={item} className="flex items-center gap-1 rounded-full bg-[#e7eef0] px-2.5 py-1 text-xs font-medium text-[#264357]">
            {item}
            <button
              type="button"
              aria-label={`Remove ${item}`}
              onClick={(event) => {
                event.stopPropagation();
                remove(item);
              }}
              className="text-[#7d95a2] hover:text-[#264357]"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={`${listboxId}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={selected.length ? "" : "Search patterns…"}
          className="min-w-[120px] flex-1 bg-transparent px-1 py-1 text-sm text-[#173044] outline-none"
        />
      </div>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Accessible patterns"
          className="absolute z-10 mt-2 max-h-48 w-full overflow-auto rounded-2xl border border-[#dde6e9] bg-white p-1.5 shadow-[0_16px_40px_rgba(23,48,68,0.12)]"
        >
          {options.length === 0 && <li className="px-3 py-3 text-sm text-[#8297a2]">No matches</li>}
          {options.map((option, index) => (
            <li
              key={option}
              id={`${listboxId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => {
                event.preventDefault();
                commit(option);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`cursor-pointer rounded-xl px-3 py-2 text-sm ${
                index === activeIndex ? "bg-[#e7eef0] text-[#173044]" : "text-[#455b68]"
              }`}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   2. COMMAND PALETTE

   Real ⌘K / Ctrl+K global shortcut, real actions (routes to
   actual pages on this site, copies the real contact email,
   opens the real socials), focus moves into the dialog on
   open and is restored to the trigger button on close.
------------------------------------------------------- */

type CommandAction = {
  id: string;
  label: string;
  hint: string;
  run: () => void;
};

function useCommands(router: ReturnType<typeof useRouter>, onStatus: (message: string) => void): CommandAction[] {
  return useMemo(
    () => [
      { id: "home", label: "Go to Home", hint: "Navigate", run: () => router.push("/#hero-section") },
      { id: "work", label: "Go to Work", hint: "Navigate", run: () => router.push("/#work") },
      { id: "about", label: "Go to About", hint: "Navigate", run: () => router.push("/about") },
      {
        id: "weather",
        label: "Jump to Weather Organism study",
        hint: "This page",
        run: () => document.getElementById("weather-organism")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      },
      {
        id: "email",
        label: "Copy email address",
        hint: "qiongran.huang@gmail.com",
        run: () => {
          void navigator.clipboard.writeText("qiongran.huang@gmail.com");
          onStatus("Email copied to clipboard");
        },
      },
      {
        id: "linkedin",
        label: "Open LinkedIn",
        hint: "External",
        run: () => window.open("https://www.linkedin.com/in/rebecca-huang-a60388249/", "_blank", "noopener,noreferrer"),
      },
      {
        id: "github",
        label: "Open GitHub",
        hint: "External",
        run: () => window.open("https://github.com/acceberH", "_blank", "noopener,noreferrer"),
      },
    ],
    [router, onStatus]
  );
}

function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [status, setStatus] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const showStatus = (message: string) => {
    setStatus(message);
    window.setTimeout(() => setStatus(""), 1800);
  };

  const commands = useCommands(router, showStatus);
  const filtered = commands.filter((command) => command.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  };

  const run = (command: CommandAction) => {
    command.run();
    close();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (filtered[activeIndex]) run(filtered[activeIndex]);
    }
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7d95a2]">Command Palette</p>
      <p className="mt-2 text-sm leading-relaxed text-[#8ea0aa]">
        Global fuzzy search over real actions on this site — try the actual ⌘K shortcut.
      </p>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-[#cfe0e7]"
      >
        <span>Search actions…</span>
        <kbd className="rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold">⌘K</kbd>
      </button>

      <p role="status" className="mt-3 h-4 text-xs text-[#8ea0aa]">
        {status}
      </p>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#050708]/70 pt-[14vh] backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0c1218] shadow-[0_30px_90px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
              <span aria-hidden="true" className="text-[#5f7684]">⌕</span>
              <input
                ref={inputRef}
                role="combobox"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={filtered[activeIndex] ? `${listboxId}-${filtered[activeIndex].id}` : undefined}
                aria-autocomplete="list"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Type a command…"
                className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#5f7684]"
              />
              <kbd className="rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-[#5f7684]">esc</kbd>
            </div>

            <ul id={listboxId} role="listbox" aria-label="Commands" className="max-h-64 overflow-auto p-1.5">
              {filtered.length === 0 && <li className="px-3 py-6 text-center text-xs text-[#5f7684]">No matching commands</li>}
              {filtered.map((command, index) => (
                <li
                  key={command.id}
                  id={`${listboxId}-${command.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    run(command);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm ${
                    index === activeIndex ? "bg-white/[0.08] text-white" : "text-[#a9bac2]"
                  }`}
                >
                  <span>{command.label}</span>
                  <span className="text-[11px] text-[#5f7684]">{command.hint}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   3. DRAG-TO-REORDER LIST

   Pointer drag via framer-motion's Reorder (handle-scoped
   with useDragControls so it doesn't fight the arrow
   buttons), plus a fully keyboard-operable up/down fallback
   with an aria-live announcement of the new position.
------------------------------------------------------- */

const DEFAULT_LAYERS = ["Navigation", "Hero", "Case studies", "Playground", "Footer"];

function ReorderRow({
  item,
  index,
  total,
  onMove,
}: {
  item: string;
  index: number;
  total: number;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      className="flex items-center justify-between rounded-2xl border border-[#dde6e9] bg-white px-3 py-2.5 text-sm text-[#173044] shadow-[0_1px_0_rgba(23,48,68,0.03)]"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          onPointerDown={(event) => controls.start(event)}
          className="cursor-grab touch-none select-none text-[#9ab2bd] active:cursor-grabbing"
        >
          ⠿
        </span>
        <span>{item}</span>
      </div>
      <div role="group" aria-label={`Reorder ${item}`} className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onMove(index, -1)}
          disabled={index === 0}
          aria-label={`Move ${item} up, position ${index} of ${total}`}
          className="rounded-md px-1.5 py-1 text-[#7d95a2] hover:text-[#264357] disabled:opacity-30"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => onMove(index, 1)}
          disabled={index === total - 1}
          aria-label={`Move ${item} down, position ${index + 2} of ${total}`}
          className="rounded-md px-1.5 py-1 text-[#7d95a2] hover:text-[#264357] disabled:opacity-30"
        >
          ↓
        </button>
      </div>
    </Reorder.Item>
  );
}

function ReorderList() {
  const [items, setItems] = useState(DEFAULT_LAYERS);
  const [announcement, setAnnouncement] = useState("");

  const move = (index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      setAnnouncement(`${prev[index]} moved to position ${target + 1} of ${next.length}`);
      return next;
    });
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#637f91]">Drag to Reorder</p>
      <p className="mt-2 text-sm leading-relaxed text-[#657987]">
        Drag the handle, or use the arrows — fully keyboard operable, no mouse required.
      </p>

      <Reorder.Group axis="y" values={items} onReorder={setItems} className="mt-4 flex flex-col gap-2">
        {items.map((item, index) => (
          <ReorderRow key={item} item={item} index={index} total={items.length} onMove={move} />
        ))}
      </Reorder.Group>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

/* -------------------------------------------------------
   4. RANGE DATE PICKER

   Roving-tabindex calendar grid: one cell is tabbable at a
   time, arrow keys move focus (and cross month boundaries),
   Enter/Space sets a range boundary, Escape clears it.
------------------------------------------------------- */

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function daysInMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function isSameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

function dateKey(date: Date) {
  return date.toDateString();
}

function RangeDatePicker() {
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(new Date()));
  const [focusedDate, setFocusedDate] = useState(() => new Date());
  const [range, setRange] = useState<{ start: Date | null; end: Date | null }>({ start: null, end: null });
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const skipNextFocus = useRef(true);

  const firstWeekday = startOfMonth(viewMonth).getDay();
  const totalDays = daysInMonth(viewMonth);
  const cells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => new Date(viewMonth.getFullYear(), viewMonth.getMonth(), i + 1)),
  ];
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  // Tied to React's commit (not requestAnimationFrame) so focus lands on the
  // right cell even under rapid key repeat — a rAF-deferred focus() can lose
  // a race with the next keydown and land on a stale cell.
  useLayoutEffect(() => {
    if (skipNextFocus.current) {
      skipNextFocus.current = false;
      return;
    }
    cellRefs.current.get(dateKey(focusedDate))?.focus();
  }, [focusedDate]);

  const selectDate = (date: Date) => {
    setRange((prev) => {
      if (!prev.start || (prev.start && prev.end)) return { start: date, end: null };
      if (date < prev.start) return { start: date, end: prev.start };
      return { start: prev.start, end: date };
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent, date: Date) => {
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (deltas[event.key] !== undefined) {
      event.preventDefault();
      const next = addDays(date, deltas[event.key]);
      if (next.getMonth() !== viewMonth.getMonth() || next.getFullYear() !== viewMonth.getFullYear()) {
        setViewMonth(startOfMonth(next));
      }
      setFocusedDate(next);
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusedDate(new Date(date.getFullYear(), date.getMonth(), 1));
    } else if (event.key === "End") {
      event.preventDefault();
      setFocusedDate(new Date(date.getFullYear(), date.getMonth(), daysInMonth(date)));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectDate(date);
    } else if (event.key === "Escape") {
      setRange({ start: null, end: null });
    }
  };

  const inRange = (date: Date) => {
    const end = range.end ?? (range.start && hoverDate ? hoverDate : null);
    if (!range.start || !end) return false;
    const [lo, hi] = range.start <= end ? [range.start, end] : [end, range.start];
    return date >= lo && date <= hi;
  };

  const nights =
    range.start && range.end ? Math.round((range.end.getTime() - range.start.getTime()) / 86_400_000) : null;

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#637f91]">Range Date Picker</p>
      <p className="mt-2 text-sm leading-relaxed text-[#657987]">
        Arrow keys move focus across weeks and months, Enter sets a boundary, Escape clears.
      </p>

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setViewMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          className="rounded-full px-2 py-1 text-[#7d95a2] hover:text-[#264357]"
        >
          ‹
        </button>
        <p className="text-sm font-semibold text-[#173044]">
          {viewMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setViewMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          className="rounded-full px-2 py-1 text-[#7d95a2] hover:text-[#264357]"
        >
          ›
        </button>
      </div>

      <div role="grid" aria-label="Choose date range" className="mt-3 text-center text-xs" onMouseLeave={() => setHoverDate(null)}>
        <div className="grid grid-cols-7 gap-1" role="row">
          {WEEKDAYS.map((day, i) => (
            <div key={i} role="columnheader" aria-hidden="true" className="py-1 text-[#8ea0aa]">
              {day}
            </div>
          ))}
        </div>

        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} role="row" className="grid grid-cols-7 gap-1">
            {week.map((date, dayIndex) => {
              if (!date) return <div key={dayIndex} role="presentation" />;

              const boundary = Boolean(
                (range.start && isSameDay(date, range.start)) || (range.end && isSameDay(date, range.end))
              );
              const within = inRange(date);

              return (
                <button
                  key={dateKey(date)}
                  ref={(el) => {
                    if (el) cellRefs.current.set(dateKey(date), el);
                    else cellRefs.current.delete(dateKey(date));
                  }}
                  type="button"
                  role="gridcell"
                  tabIndex={isSameDay(date, focusedDate) ? 0 : -1}
                  aria-selected={boundary}
                  onKeyDown={(event) => handleKeyDown(event, date)}
                  onFocus={() => setFocusedDate(date)}
                  onMouseEnter={() => setHoverDate(date)}
                  onClick={() => selectDate(date)}
                  className={`aspect-square rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#577d98] ${
                    boundary ? "bg-[#264357] text-white" : within ? "bg-[#e7eef0] text-[#173044]" : "text-[#455b68] hover:bg-[#f1f5f6]"
                  }`}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-[#657987]">
        {range.start && range.end
          ? `${range.start.toLocaleDateString(undefined, { month: "short", day: "numeric" })} → ${range.end.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · ${nights} night${nights === 1 ? "" : "s"}`
          : range.start
          ? "Pick an end date…"
          : "Pick a start date."}
      </p>
    </div>
  );
}

/* -------------------------------------------------------
   5. VIRTUALIZED TABLE

   5,000 rows, only ~visible+overscan ever mount. Scroll
   position drives the visible slice; keyboard Up/Down/Home/
   End/PageUp/PageDown move an active row and scroll it into
   view even though it may not exist in the DOM yet.
------------------------------------------------------- */

const ADJECTIVES = ["Fluid", "Quiet", "Bold", "Restless", "Gentle", "Sharp", "Hollow", "Bright", "Slow", "Electric"];
const NOUNS = ["Signal", "Kernel", "Lattice", "Current", "Vector", "Cascade", "Anchor", "Prism", "Echo", "Fragment"];
const STATUSES = ["Stable", "Degraded", "Offline"] as const;

const ROW_COUNT = 5000;
const ROW_HEIGHT = 40;
const VIEWPORT_HEIGHT = 320;
const OVERSCAN = 6;

function rowAt(index: number) {
  const adjective = ADJECTIVES[index % ADJECTIVES.length];
  const noun = NOUNS[(index * 7) % NOUNS.length];
  const value = (((index * 37) % 970) / 10 + 3).toFixed(1);
  const status = STATUSES[index % STATUSES.length];
  return { id: index, name: `${adjective} ${noun} ${index + 1}`, value, status };
}

function VirtualTable() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT);
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIndex = Math.min(ROW_COUNT, startIndex + visibleCount + OVERSCAN * 2);
  const visibleRows = useMemo(
    () => Array.from({ length: endIndex - startIndex }, (_, i) => rowAt(startIndex + i)),
    [startIndex, endIndex]
  );

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(ROW_COUNT - 1, index));
    setActiveIndex(clamped);
    const el = scrollRef.current;
    if (!el) return;
    const top = clamped * ROW_HEIGHT;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + ROW_HEIGHT > el.scrollTop + VIEWPORT_HEIGHT) el.scrollTop = top + ROW_HEIGHT - VIEWPORT_HEIGHT;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      scrollToIndex(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      scrollToIndex(activeIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      scrollToIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      scrollToIndex(ROW_COUNT - 1);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      scrollToIndex(activeIndex + visibleCount);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      scrollToIndex(activeIndex - visibleCount);
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#637f91]">Virtualized Table</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#657987]">
            {ROW_COUNT.toLocaleString()} rows — only ~{visibleCount + OVERSCAN * 2} ever mount at once.
          </p>
        </div>
        <p className="whitespace-nowrap text-xs text-[#8297a2]">Row {activeIndex + 1}</p>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_90px_100px] gap-2 border-b border-[#dde6e9] px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7d95a2]">
        <span>Signal</span>
        <span>Value</span>
        <span>Status</span>
      </div>

      <div
        ref={scrollRef}
        role="listbox"
        aria-label="Virtualized signal table"
        tabIndex={0}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        onKeyDown={onKeyDown}
        style={{ height: VIEWPORT_HEIGHT }}
        className="relative mt-1 overflow-auto rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#577d98]"
      >
        <div style={{ height: ROW_COUNT * ROW_HEIGHT, position: "relative" }}>
          {visibleRows.map((row, i) => {
            const index = startIndex + i;
            return (
              <div
                key={row.id}
                role="option"
                aria-selected={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                style={{ position: "absolute", top: index * ROW_HEIGHT, height: ROW_HEIGHT, left: 0, right: 0 }}
                className={`grid cursor-pointer grid-cols-[1fr_90px_100px] items-center gap-2 px-3 text-sm ${
                  index === activeIndex ? "bg-[#e7eef0]" : ""
                }`}
              >
                <span className="truncate text-[#264357]">{row.name}</span>
                <span className="text-[#455b68]">{row.value}</span>
                <span
                  className={`text-xs font-medium ${
                    row.status === "Stable" ? "text-[#4f8f6a]" : row.status === "Degraded" ? "text-[#b8863f]" : "text-[#b25b52]"
                  }`}
                >
                  {row.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   PUBLIC LAB
------------------------------------------------------- */

export default function DeepDiveLab() {
  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-3 px-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637f91]">Deep end</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.045em] text-[#102033]">Where design meets engineering.</h3>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#657987]">
          The components every design system eventually has to get right — full keyboard support, ARIA semantics, real data underneath.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DeepDiveCard index={1} eyebrow="Combobox">
          <MultiCombobox />
        </DeepDiveCard>
        <DeepDiveCard index={2} eyebrow="Command Palette" dark>
          <CommandPalette />
        </DeepDiveCard>
        <DeepDiveCard index={3} eyebrow="Reorder">
          <ReorderList />
        </DeepDiveCard>
        <DeepDiveCard index={4} eyebrow="Date Range">
          <RangeDatePicker />
        </DeepDiveCard>
        <DeepDiveCard index={5} eyebrow="Virtualization" full>
          <VirtualTable />
        </DeepDiveCard>
      </div>
    </div>
  );
}
