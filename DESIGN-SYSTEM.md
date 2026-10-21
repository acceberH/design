# Rebecca Huang — Living Design System

> **Status:** v0.1 · foundation captured from the live site on 2026-09-16  
> **Owner:** Rebecca Huang  
> **Purpose:** a small, opinionated system for a product designer / builder portfolio. It makes the site feel coherent without forcing every case study into the same visual identity.

## How to use this document

This is the source of truth for the portfolio's shared visual language. Reach for these rules before adding a new arbitrary Tailwind value, inline style, animation, or component.

The system has two layers:

1. **Portfolio foundation** — navigation, page shells, readable case-study structure, type, spacing, motion, and accessibility. This layer must feel recognizably Rebecca across the site.
2. **Project expression** — a case study may introduce its own product color, imagery, and typeface when that helps tell the project story. It must still use the foundation's reading rhythm, layout, and interaction rules.

`typography-design-system.md` remains useful as an earlier type audit. Where it conflicts with this document, this document wins. Its next revision should be folded into the typography section below rather than expanded independently.

## Design context

### Audience and job

The primary audience is hiring managers, collaborators, and potential clients reviewing evidence of product-design and engineering work. They need to understand the work quickly, then choose where to go deeper.

### Personality

**Clear, thoughtful, quietly experimental.** The portfolio should feel like a precise working notebook, not a marketing template: warm enough to feel human, structured enough to signal rigor, and expressive only when it serves the story.

### Principles

- **Clarity earns attention.** Let hierarchy, copy, and evidence do the work before decoration.
- **One calm foundation; many project voices.** The portfolio frame stays consistent while individual case studies retain authorship.
- **Movement explains continuity.** Motion should orient, reveal, or respond — never run merely to fill empty space.
- **Evidence has room to breathe.** Screens, diagrams, research, and outcomes need intentional scale and captions.
- **Reduce before adding.** Reuse a token or pattern before inventing a new visual value.

---

## 1. System architecture

| Layer | Owns | Does not own |
| --- | --- | --- |
| `foundation` | canvas, text hierarchy, spacing, shared dock, focus, page containers, motion curve | a project's product brand |
| `case-study` | narrative sections, evidence blocks, quotes, outcome callouts | global navigation behavior |
| `project-theme` | a named project accent, project imagery, project type exceptions | new global neutrals or arbitrary layout rules |
| `playground` | deliberately experimental visuals and interactions | defaults for production portfolio pages |

### Current page families

- **Portfolio:** `/`, `/about`, shared `GlobalDock`, `BrandFacehash`.
- **Case studies:** `/work/*` and the recruiter-scoped `/hr/work/*` routes.
- **Playground:** `/playground` and its motion gallery; this is the safe place to trial new patterns.

When a playground experiment proves useful in two or more portfolio contexts, promote it into the foundation. Do not promote it just because it looks interesting in isolation.

---

## 2. Foundations / tokens

The names below are the target semantic vocabulary. Values labelled **current** are already visible in the codebase; use the semantic name in new work, then migrate repeated literal values gradually.

### Color

| Token | Current value | Role |
| --- | --- | --- |
| `--ds-canvas` | `#f4f7f8` | Portfolio and case-study page background |
| `--ds-surface` | `rgba(255,255,255,0.70)` | Translucent elevated surface, mainly About |
| `--ds-surface-solid` | `#ffffff` | Forms, media frames, and places requiring stable contrast |
| `--ds-ink` | `#1a1a2e` / `#111827` | Primary text and high-emphasis icons |
| `--ds-ink-soft` | `#45617C` | Supporting headings and branded emphasis |
| `--ds-muted` | `#657987` | Body-secondary text |
| `--ds-subtle` | `#879A96` | Labels, metadata, dividers, inactive controls |
| `--ds-accent` | `#577D98` | Portfolio interaction accent; use sparingly |
| `--ds-border` | `rgba(87,125,152,0.12)` | Soft surface boundary |
| `--ds-positive` | `#16a34a` | Improvement / outcome delta only |
| `--ds-danger` | `#ef4444` | Problem, failure, or destructive state only |

**Rules**

- The foundation is light. Do not add a dark-mode UI until it is designed and verified as a complete second theme.
- `--ds-accent` is an emphasis, not a default text color. Keep most reading text in `--ds-ink` or `--ds-muted`.
- A case study may register one `--project-accent`; it may not replace foundation text or status colors.
- Never communicate status with color alone; pair it with a label, icon, or directional sign.

### Typography

#### Roles

| Role | Family | Use |
| --- | --- | --- |
| `--ds-font-sans` | SF Pro Display / SF Pro Text, system fallback | Default UI, case-study reading, headings |
| `--ds-font-accent` | Instrument Serif | One short moment of editorial emphasis: rotating verb, quote, or a key phrase |
| project type | Registered per case study | Only where it is an artifact of the project brand (for example, Cycle) |

Do not use an unregistered font name. The current `Satoshi` body declaration has no matching font load and should not be copied into new work.

#### Type scale

| Token | Desktop | Mobile | Line height | Use |
| --- | ---: | ---: | --- | --- |
| `display` | 48px | 42px | 1.10 | Home hero only |
| `title` | 42px | 34px | 1.10 | Case-study title / major page title |
| `heading-1` | 28px | 26px | 1.20 | Major story section |
| `heading-2` | 20px | 20px | 1.30 | Subsection / evidence title |
| `body` | 16px | 16px | 1.65–1.75 | Main reading copy |
| `meta` | 13px | 13px | 1.50 | Date, role, context, secondary UI |
| `label` | 11px | 11px | 1.40 | Uppercase section eyebrow / compact caption |

- Use `font-weight: 400` for body and `500` for headings / labels. Existing 600–700 values are migration debt, not a new default.
- Use `letter-spacing: -0.02em` only for `display` and `title`; labels use `0.10em–0.16em` and uppercase.
- A paragraph should generally cap at **65–75 characters** (approximately `max-w-[680px]`), even inside the 960px case-study shell.
- The accent serif is italic by default and never set in all caps.

### Space, shape, and layout

#### Spacing scale

Use this scale for new shared components. A one-off value needs a documented visual reason.

| Token | Value | Typical use |
| --- | ---: | --- |
| `space-1` | 4px | icon / text adjustment |
| `space-2` | 8px | tight paired elements |
| `space-3` | 12px | compact controls |
| `space-4` | 16px | standard internal gap |
| `space-5` | 20px | related groups |
| `space-6` | 24px | card padding on compact layouts |
| `space-8` | 32px | card padding / section sub-group |
| `space-10` | 40px | section transition |
| `space-12` | 48px | large section separation |
| `space-16` | 64px | page-section separation |
| `space-24` | 96px | hero breathing room |

#### Containers

| Token | Value | Use |
| --- | --- | --- |
| `--ds-content-reading` | 680px | prose and quotations |
| `--ds-content-case` | 960px | primary case-study shell |
| `--ds-content-wide` | 1280px | broad comparison or media panel |
| `--ds-content-about` | 1440px | About dashboard only |
| `--ds-content-home` | `75vw`, with a sensible mobile gutter | Home hero and selected work |

Use a 16px mobile gutter, 24px tablet gutter, and 32px desktop gutter. Never rely on `75vw` alone for small viewports.

#### Shape and elevation

| Token | Value | Use |
| --- | --- | --- |
| `radius-sm` | 8px | compact media and controls |
| `radius-md` | 12px | dock icons, standard controls |
| `radius-lg` | 16px | media frames / larger panels |
| `radius-xl` | 20px | About cards |
| `radius-pill` | 999px | chips, identity badge, facehash trigger |
| `shadow-float` | `0 4px 24px rgba(0,0,0,.06)` | persistent dock only |
| `shadow-glass` | `0 8px 32px rgba(0,0,0,.10)` | identity trigger only |

Borders are preferred over shadows. A card must have a job — grouping content, making a control discoverable, or separating a distinct material — rather than becoming the default wrapper for every section.

---

## 3. Canonical patterns

### Navigation

`GlobalDock` is the primary site navigation and project-to-project navigator.

- Keep it fixed, centered, and visually light.
- Retain keyboard left/right navigation between case studies; never make hover the only way to discover the next item.
- Icon hit targets must remain at least 44 × 44px on touch devices.
- `BrandFacehash` is the home affordance. Do not introduce a competing logo treatment in the same view.
- `NavPill` is a legacy alternate navigation pattern. New work uses `GlobalDock` unless a page explicitly requires a reduced / embedded navigation mode.

### Page and case-study shell

Each case study follows this order, adapted to the project story:

1. **Hero:** project name, one-line outcome or premise, role / timeline / tools as meta, one strong visual.
2. **Context:** the user, constraint, and why the problem mattered.
3. **Evidence:** research, divergence, decisions, and artifacts in a readable sequence.
4. **Solution:** final product shown at a scale that makes it inspectable.
5. **Outcome and reflection:** metrics / qualitative learning, what changed, what is next.

Use one `960px` outer case-study shell, one `680px` prose measure, and full-bleed media only when the artifact benefits from it. Avoid switching between `max-w-4xl`, `max-w-7xl`, and arbitrary widths within the same narrative without a content reason.

### Cards and panels

- **Foundation Card:** `radius-xl`, `--ds-surface`, `--ds-border`, 24–32px padding. Reserved for dense About content or grouped interactive controls.
- **Evidence Panel:** usually a borderless media / diagram frame with a caption. Do not wrap it in a second card.
- **Callout:** a short pull quote, decision, or outcome. Use type and a subtle rule / tint, not an oversized colored box.
- **Chip / Tag:** only for concise taxonomy. It must not replace a clear text heading or become a decoration field.

### Images and media

- Every project image has meaningful alt text; decorative backgrounds use empty alt text and `aria-hidden` when appropriate.
- Preserve screenshot detail; use `object-fit: cover` only for intentional editorial crops.
- Use a calm border or very soft frame when an image edge disappears into the canvas. Avoid default drop shadows.
- Caption research and process artifacts with `label` / `meta` styling and explain why the artifact matters.

---

## 4. Motion system

### Default motion tokens

| Token | Value | Use |
| --- | --- | --- |
| `--ds-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances, navigation response, view transitions |
| `--ds-duration-fast` | 180–240ms | hover / focus feedback |
| `--ds-duration-base` | 300–400ms | view transitions, state changes |
| `--ds-duration-enter` | 500–650ms | initial reveal |
| `--ds-distance-enter` | 12–22px | vertical reveal distance |

- Use opacity and transform rather than layout properties.
- One page should have one coherent entrance rhythm; do not stack independent ambient animations by default.
- Home's moving orb field and verb transition are signature, context-specific moments. They are not generic background effects to repeat across case studies.
- Pause, simplify, or remove non-essential motion under `prefers-reduced-motion: reduce`; current Framer Motion work should continue using `useReducedMotion`.
- Infinite motion must be slow, low-contrast, and never block reading or interaction.

---

## 5. Accessibility baseline

- Aim for WCAG 2.2 AA contrast for normal reading text and interactive states.
- Use visible keyboard focus on every interactive element; the current system needs an explicit shared focus treatment before the next component is added.
- Preserve semantic heading order: one `h1`, then sequential section headings. An eyebrow is a paragraph, not a heading.
- Respect reduced motion, support keyboard navigation, and do not depend on hover for meaning.
- Keep touch targets at least 44px square and validate the dock and facehash control on mobile.
- Build image dimensions / `sizes` intentionally to avoid layout shift and avoid `unoptimized` except where a specific asset requires it.

---

## 6. Project-theme contract

A case study can feel like the product it documents without becoming a separate website. Add a small theme declaration at the top of a project only when it needs one:

```css
.project-cycle {
  --project-accent: #891A28;
  --project-tint: #FFF8FA;
  --project-heading: var(--font-cycle-heading);
  --project-body: var(--font-cycle-body);
}
```

Allowed project overrides:

- one accent and one tint;
- an explicitly loaded project typography family;
- artifact-specific visual framing;
- story-specific media composition.

Not allowed without a system revision:

- replacing the global dock interaction model;
- a new foundational neutral palette;
- unrelated shadows, radius scales, or animation curves;
- changing global body typography for one case study.

---

## 7. Implementation and migration plan

### Now — inventory before invention

1. Add foundation tokens to `src/app/globals.css` as CSS custom properties; map the repeated current values first.
2. Use the semantic tokens in new components and pages. Do not attempt a broad visual rewrite in the same change.
3. Keep per-project colors scoped under a page-level project class.

### Next — extract only proven patterns

| Candidate | Evidence | Destination |
| --- | --- | --- |
| Case-study shell | Repeated `#f4f7f8`, `max-w-[960px]`, hero / section rhythm | `CaseStudyShell` / `CaseStudySection` |
| Reveal primitives | Repeated Framer Motion fade / image reveal variants | `components/motion/Reveal.tsx` |
| Case-study meta + eyebrow | Repeated role, duration, labels | `CaseStudyMeta` / `Eyebrow` |
| Evidence media frame | Repeated rounded media and captions | `EvidenceFigure` |
| Foundation card | Repeated About frosted panel | `SurfaceCard` |

Do **not** extract one-off project diagrams, special campaign artifacts, or the Home's signature cursor/orb behavior into generic components.

### Cleanup queue (known drift)

- Consolidate the competing global font declarations: root layout uses SF Pro while `body` declares unloaded `Satoshi`.
- Replace repeated literal canvas / blue-gray colors with semantic variables.
- Merge the typography audit into this file and retire conflicting weight rules.
- Remove or scope legacy global selectors that target third-party Tailwind combinations such as `.rounded-xl.shadow-sm`; global selectors should not silently restyle unrelated future content.
- Consolidate case-study container widths around the three documented tokens.
- Add a shared focus-visible style and verify dock behavior at mobile widths.

### Definition of done for any visual change

- It uses an existing token or documents why a new one was added.
- It works at a 320px viewport and a wide desktop viewport.
- Keyboard focus, contrast, motion preference, and image alt text are reviewed.
- It does not add a competing global navigation, font, radius, or shadow language.
- If reused twice, it is promoted to a documented pattern; if used once, it remains local and scoped.

---

## 8. Governance and changelog

### Change process

1. **Observe:** identify a repeated need in at least two contexts.
2. **Name:** decide whether it is a foundation token, a component pattern, or a project exception.
3. **Add minimally:** introduce the smallest semantic token or component API that solves the real use case.
4. **Migrate safely:** replace repeated uses, visually compare the affected routes, and delete superseded styles.
5. **Record:** add a short note below with the reason and affected primitives.

### Changelog

#### v0.1 — 2026-09-16

- Captured the existing portfolio foundation: mist canvas, blue-gray accent, SF Pro reading face, Instrument Serif editorial accent, 960px case-study shell, frosted About panels, and the dock navigation model.
- Defined the boundary between shared portfolio language and case-study project brands.
- Established a token vocabulary and an incremental migration path; no visual code was changed as part of this documentation pass.

