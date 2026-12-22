# Stack Decoded design system

One system for every page. Tokens live in `src/styles/app.css`; components in
`src/components/ui` (shadcn/ui on Radix, restyled to these tokens).

## World

An engineering manual open on a desk (warm paper, near-black green ink, one
deep-green action colour) next to a dark bench where experiments run (near-black,
thin lines, blue only for the data that is changing). Modes: lessons are **Read**,
labs and review are **Operate** — precision and restraint over decoration.

## Tokens

| Role | Paper (light) | Lab (dark, `.lab` scope) |
|---|---|---|
| `background` | #FAFAF6 | #090B0D |
| `foreground` | #142D24 | #EDEFF2 |
| `card` (raised surface) | #FFFFFF | #101317 |
| `muted` / `muted-foreground` | #F1F1EA / #586960 | #15181C / #A9B0B9 |
| `primary` / `primary-foreground` | #07513C / #FFFFFF | #E7F2FF / #102235 |
| `accent` (selected, hover) | #E3EFE8 | #1A2A3A |
| `border` (decorative) | #DCDFD5 | #2C3036 |
| `input` (meaningful borders, ≥3:1) | #808B85 | #6B737D |
| `ring` (focus) | #1B6FD1 | #75BCFF |
| `success` / `warning` / `destructive` | #07513C / #8A4B00 / #A1261B | #8CDFBD / #EFBF88 / #FFB4A8 |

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
| `text-display` (page h1) | clamp(2rem → 2.75rem) / 1.25, −0.02em | 600 |
| `text-title` (section h2) | 1.5rem / 1.4, −0.01em | 600 |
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
- No equal-size card grids as page structure; lists are rows with rules.
- Sequence numbers only where order matters (lesson steps, lab steps).
