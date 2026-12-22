# Stack Decoded

**โดย ThaiDevLab** · เรียน backend จากโค้ดจริง สองภาษา ไทย / English

สำหรับคนเขียน frontend ที่ต้องรับงาน backend และ developer ที่ใช้ AI ช่วยเขียนโค้ดแล้ว
แต่ยังอธิบายไม่ได้ว่าทำไมโค้ดถึงทำงาน เมื่อไรจะพัง และควรอนุมัติหรือไม่ แต่ละบทให้ทายผลก่อน
ไล่ดูทีละขั้นในห้องทดลอง เปลี่ยนเงื่อนไขทีละอย่าง แล้วฝึกรีวิวโค้ดที่ AI เขียน

For frontend developers picking up backend work, and anyone who uses AI to write
code but can’t yet say why it works, when it breaks, or whether to approve it.
Each lesson asks you to predict first, step through a lab, change one thing at a
time, and then review AI-written code.

## สถานะ · Status

Phase 1 of 4 — 8 of 80 planned lessons published, in both languages:
Rust 01, 05, 06 · NestJS 05 · Go 06 · C# 10 · FastAPI 06 · PostgreSQL 10,
plus 7 labs, 5 review cases (one that should be approved), search, glossary and
local progress. Details and open work: [`docs/coverage.md`](docs/coverage.md).

## Run it

Requirements: Node.js ≥ 22.12 and pnpm 11 (versions pinned in `package.json`).

```sh
pnpm install
pnpm dev          # http://localhost:3000
pnpm preview      # build, then serve the static files on http://localhost:4173
```

The site is fully static: `pnpm build` prerenders every page to `dist/client/`,
which any static host can serve. No server runtime, no Docker.

## Checks

| Command | What it does |
|---|---|
| `pnpm content:check` | Validates every lesson, quiz, review case, glossary entry and source; TH/EN structure must match |
| `pnpm typecheck` | TypeScript strict |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm build` | Content + i18n compile, then Vite build with static prerendering |
| `pnpm perf:check` | First-load JS per page from the built HTML (budget 180 KiB gzip) |
| `pnpm test:e2e` | Playwright + axe against the built files, desktop and mobile |
| `pnpm sources:check` | Fetches every reference URL and stamps the date it was reachable |

Examples in each language are checked by `.github/workflows/ci.yml`.

## Repository layout

```text
content/      lessons (lesson.json, th.md, en.md, quizzes.json), review cases, glossary, sources
examples/     runnable code per stack; lessons quote named regions from these files
src/          TanStack Start app (routes, reader, labs, progress, i18n, search)
scripts/      content build, source check, perf check, static server
tests/        unit and e2e
docs/         architecture, design review, performance, coverage, assets
```

Adding a lesson: create `content/{track}/{lesson-id}/` with `lesson.json`,
`th.md`, `en.md` and `quizzes.json`, then run `pnpm content:check`. No app code
changes are needed. A new lab is one data file under
`src/features/labs/sequence/` plus a line in `registry.ts`.

## Docs

- [Architecture and decisions](docs/architecture.md)
- [Design review](docs/design-review.md)
- [Performance](docs/performance.md)
- [Coverage and open work](docs/coverage.md)
- [Assets and licences](docs/assets.md)
