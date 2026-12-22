# Performance

## Measured (production build, `pnpm perf:check`, 2026-12-22)

JavaScript a prerendered page loads before it’s usable — every `<script src>`
and `modulepreload` in its HTML, gzipped. Budget: **180 KiB**.

| Page | First-load JS (gzip) | CSS (gzip) | HTML |
|---|---|---|---|
| `/th` | 159.6 KiB · 13 files | 11.5 KiB | 22.6 KiB |
| `/th/learn/rust/ownership` | 173.8 KiB · 24 files | 11.5 KiB | 179.0 KiB |
| `/en/lab/task-claim` | 157.8 KiB · 11 files | 11.5 KiB | 10.1 KiB |
| `/th/review/postgres-check-then-write` | 167.8 KiB · 20 files | 11.5 KiB | 53.5 KiB |
| `/en/search` | 159.2 KiB · 12 files | 11.5 KiB | 10.9 KiB |

These numbers are after the move to Tailwind + shadcn/ui (2026-12-22). The first
version with plain CSS was 134–139 KiB. The UI kit first pushed the lesson and
review pages over budget (186 and 196 KiB); loading the Sheet only on first
open and replacing Radix Select with a styled native `<select>` brought them
back under 180 KiB.

Loaded only when needed: task-claim lab 6.6 KiB, ownership lab 4.9 KiB,
sequence-lab engine 2.5 KiB, search index 8.7–9.4 KiB, glossary 4.2 KiB.

**Before/after a fix:** the main chunk was 159.6 KiB gz until Zod was removed
from the browser bundle (it came in through the progress store and the i18n
constants). After: 132.8 KiB gz.

Lesson HTML is large (179 KiB for Ownership, partly Tailwind class names) because it contains both the
rendered lesson and its serialized loader data. Not yet optimised.

## Not measured yet

- **Lighthouse**: not run. The plan is three runs per representative page,
  same device profile, median reported.
- **Core Web Vitals field data**: none — there are no real users yet. A high
  Lighthouse score would not count as passing LCP ≤ 2.5 s, INP ≤ 200 ms,
  CLS ≤ 0.1 at p75.

## Rules in place

- Routes are code-split automatically; labs and the search index are separate
  lazy chunks.
- Content highlighting happens at build time; Shiki never reaches the browser.
- Personal data (progress) renders only after hydration, into space the
  prerendered page already reserves.
