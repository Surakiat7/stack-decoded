# Stack Decoded design system

One system for every page. Tokens live in `src/styles/app.css`; components in
`src/components/ui` (shadcn/ui on Radix, restyled to these tokens).

## World

Developer dark, chosen by the owner on 2026-12-22 over the earlier warm-paper
look: one near-black reading surface, crisp near-white type, a bright green for
actions, blue reserved for the data that is changing inside labs. Labs sit in an
editor-style window (title bar, file path, simulation badge). Each course keeps
one identity colour (cards, progress bars, track pages). Modes: lessons are
**Read**, labs and review are **Operate**.

## Tokens

| Role | Value | Contrast |
|---|---|---|
| `background` / `card` / `popover` | #0B0C0E / #121418 / #16181D | — |
| `foreground` · `heading` | #E6E8EB · #F5F6F7 | 15.9:1 |
| `subtle` (secondary text) | #C4CAD3 | 11.9:1 |
| `muted-foreground` (meta) | #9AA3AD | 7.7:1 |
| `primary` / `primary-foreground` | #3DDC97 / #04130C | 11.1:1 / 10.8:1 |
| `border` (decoration) / `input` (meaningful) | #23262C / #636B75 | 1.3:1 / 3.6:1 |
| `ring` · lab blue | #75BCFF | 9.7:1 |
| `warning` / `destructive` | #F2B36D / #FF7B72 | 10.7:1 / 7.8:1 |
| Lab well (`.lab`) | background #07080A, card #0E1013 | — |
| Tracks | Rust #F5874F · NestJS #F2547A · Go #3FC5E8 · C# #B28CF0 · FastAPI #2FC4A8 · PostgreSQL #6AA7F0 | — |

Code uses Shiki `github-dark-default`; any token colour under 4.6:1 on a code
surface is lightened at build time.

## Scale

- **Spacing:** Tailwind’s 4px scale only. Inside a group 8–12px, between groups 24–32px, between page sections 64px. Headings get more space above (32–48px) than below (12–16px).
- **Controls:** one height, 44px (`h-11`), for buttons, toggles, selects and inputs, so touch targets meet WCAG 2.2. Icon buttons are 44×44.
- **Radius:** 8px for controls (`rounded-lg`), 14px for surfaces (`rounded-xl`), full for badges.
- **Elevation:** a border or a shadow, never both. Surfaces use a 1px border; only overlays (popover, sheet) get a shadow.
- **Measure:** prose at 68ch; page frame max 1240px; gutters 16px (mobile) / 24px / 32px.

## Type roles

IBM Plex Sans Thai for all text; IBM Plex Mono only for code, line numbers and step counters.

| Role | Size / line height | Weight |
|---|---|---|
| `text-display` (page h1) | clamp(2.25rem → 3.75rem) / 1.15, −0.03em | 700 |
| `text-title` (section h2) | 1.625rem / 1.35, −0.015em | 600 |
| `text-heading` (h3) | 1.125rem / 1.5 | 600 |
| body | 17px / 1.8 (18px from 1024px) | 400 |
| `text-meta` | 0.875rem / 1.6, muted-foreground | 400 |
| `text-label` | 0.875rem / 1.4 | 500 |
| code | 0.875–0.9rem / 1.7 mono | 400 |

## Rules (from the Impeccable craft floor, applied)

- No eyebrow labels above headings; breadcrumbs are navigation, styled as a `nav`.
- No one-sided colour bars on boxes: callouts and highlights use a full border plus tint and a leading icon/label.
- Icons from lucide-react only; no Unicode glyphs or emoji as icons.
- Monospace only for code, data and measurement, never as a “technical” costume.
- Course cards are the one card grid (chosen by the owner); other lists are rows with rules.
- Sequence numbers only where order matters (lesson steps, lab steps).
