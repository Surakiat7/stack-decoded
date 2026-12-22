# Performance

## Measured (production build, `pnpm perf:check`, 2026-12-22)

JavaScript a prerendered page loads before it’s usable — every `<script src>`
and `modulepreload` in its HTML, gzipped. Budget: **180 KiB**.

| Page | First-load JS (gzip) | CSS (gzip) | HTML |
|---|---|---|---|
| `/th` | 135.0 KiB · 8 files | 6.1 KiB | 9.8 KiB |
| `/th/learn/rust/ownership` | 138.9 KiB · 8 files | 6.1 KiB | 108.2 KiB |
| `/en/lab/task-claim` | 134.2 KiB · 7 files | 6.1 KiB | 5.7 KiB |
| `/th/review/postgres-check-then-write` | 136.5 KiB · 7 files | 6.1 KiB | 40.4 KiB |
| `/en/search` | 134.4 KiB · 6 files | 6.1 KiB | 5.2 KiB |

Loaded only when needed: task-claim lab 6.6 KiB, ownership lab 4.9 KiB,
sequence-lab engine 2.5 KiB, search index 8.7–9.4 KiB, glossary 4.2 KiB.

**Before/after a fix:** the main chunk was 159.6 KiB gz until Zod was removed
from the browser bundle (it came in through the progress store and the i18n
constants). After: 132.8 KiB gz.

Lesson HTML is large (108 KiB for Ownership) because it contains both the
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
