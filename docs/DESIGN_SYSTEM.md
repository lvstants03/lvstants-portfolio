# UI/UX DESIGN SYSTEM SPECIFICATION (v2.0)
**Project:** Ly Van My (LVSTANTS) Portfolio  
**Direction:** Architectural Editorial Dark  
**Palette:** Warm Obsidian × Champagne Gold

---

## 1. Design Philosophy
The portfolio follows an **Architectural Editorial Dark** aesthetic inspired by studio portfolios and precision software tools:
- **Less, but sharper:** Replace repetitive rounded card clutter with negative space, `1px` hairline structural borders, and confident typographic hierarchy.
- **Tactile Surface Depth:** Four calibrated obsidian surface elevations layered under a subtle fractal film grain overlay (`opacity: 0.026`), avoiding cliché dot grids and neon glows.
- **Disciplined Accent (80 / 15 / 5):** Champagne Gold (`#E5B85C`) is strictly reserved for primary CTAs, active rail indicators, and editorial serif accents (≤ 5% screen area).
- **Distinct Section Rhythm:** Every homepage section adopts its own layout grammar (Asymmetric Editorial Hero → Manifesto + Spec Sheet → 2×2 Hairline Matrix → Editorial Case Study Rows → Split Sticky Timeline → Indexed Credentials Ledger → Monumental CTA Footer).

---

## 2. Color Tokens (`src/styles/globals.css`)

| Token | Hex / Value | Usage |
|---|---|---|
| `--color-canvas` | `#0A0A0B` | Global background canvas |
| `--color-surface-1` | `#111113` | Primary panels, matrices, form containers |
| `--color-surface-2` | `#17171A` | Elevated controls, hover states |
| `--color-surface-3` | `#202024` | High-elevation surfaces |
| `--color-ink-primary` | `#F5F5F4` | Headings, primary copy |
| `--color-ink-secondary` | `#A1A1AA` | Body paragraphs, descriptions |
| `--color-ink-muted` | `#71717A` | Mono metadata, indices, labels |
| `--color-accent` | `#E5B85C` | Primary CTA, italic display accents, active bars |
| `--color-accent-hover` | `#F0CA7A` | Primary CTA hover |
| `--color-live` | `#34D399` | Live production & availability indicators (static dot) |
| `--color-danger` | `#F87171` | Validation errors, fist brake HUD state |
| `--color-hairline` | `rgba(255, 255, 255, 0.08)` | Structural dividers and borders |

---

## 3. Typography (`src/app/layout.tsx`)
Both families load with `subsets: ["latin", "vietnamese"]` for crisp Vietnamese diacritics and clean Swiss studio precision (zero gimmicky italic serif):
1. **Primary Sans (`--font-be-vietnam`):** `Be Vietnam Pro` — neo-grotesque typeface crafted for razor-sharp Vietnamese & Latin legibility across headings and body text (`tracking-[-0.03em]` to `tracking-[-0.035em]` on display headings).
2. **Technical Mono (`--font-ibm-mono`):** `IBM Plex Mono` — architectural monospace for section indices (`01–05`), dates, metrics (`tabular-nums`), tech chips, and terminal snippets.

---

## 4. Layout & Interaction Standards
- **Container:** `max-w-6xl` (`1152px`) with `px-6 lg:px-8`.
- **Section Spacing:** `py-24 md:py-32` separated by `border-t border-white/[0.07]`.
- **Radii:** `rounded-md` (tags/chips), `rounded-xl` (buttons/inputs), `rounded-2xl` (panels/media frames).
- **Unified Sensory Dock (`InteractiveWidgets.tsx`):** Ambient Lo-Fi Audio (opt-in only, no auto-play), MediaPipe Hand Gesture Scroll, and Web Speech Voice AI consolidated into a single bottom-right capsule dock.
