# Architecture and decisions

## Shape

One TanStack Start app, prerendered to static files. Content lives in Git and
is compiled at build time. No server runtime, no database, no account.

```text
content/            lessons (lesson.json, th.md, en.md, quizzes.json), review cases,
                    glossary, sources, curriculum plan, track metadata
examples/           runnable code per stack; lessons quote named regions from here
scripts/            build-content (validate + compile), check-sources, perf-check,
                    serve-static, check-compile-fail
src/routes/         /$lang/… pages (file-based routes)
src/features/       reader, labs, progress
src/lib/            content registry, i18n, search, seo
src/generated/      build output of scripts/build-content.ts (git-ignored)
tests/unit, e2e     Vitest and Playwright
```

## Decisions

| Area | Choice | Why | Cost | How it’s tested |
|---|---|---|---|---|
| Framework | `@tanstack/react-start` 1.170, `@tanstack/react-router` 1.171, React 19.3, Vite 8 | Required by the spec; file routes with typed params and loaders | — | `pnpm typecheck`, e2e |
| Hosting model | Static prerender (`tanstackStart({ prerender })`), 53 pages, `crawlLinks` + explicit page list from the manifest | The owner asked for no Docker in dev or deploy; static files host anywhere | No server: `/` can’t read `Accept-Language` | e2e runs against `dist/client` through `scripts/serve-static.ts` |
| Language prefix | The router’s `$lang` segment is the **only** place a prefix is added | Avoids double prefixes from router + i18n library | — | unit: `swapLangHref`; e2e: TH → EN → TH keeps query and history |
| UI strings | Paraglide JS 3.5, compiled; every call passes `{ locale }` explicitly (`t(lang)`) | No request-global locale, so nothing can leak between visitors | All UI messages for both languages ship in the main chunk (small) | unit: key parity; per-call locale |
| First visit to `/` | A tiny static page that forwards in the browser: saved choice → `navigator.languages` → Thai; two plain links without JS | Static hosting has no server to negotiate; client-side detection can’t be cached across users | One extra redirect on first visit | e2e: `en-US` browser lands on `/en`, then a saved Thai choice wins |
| Content | Markdown with `remark-directive` blocks (`:::step`, `::code`, `::quiz`, `::lab`, `:term`, `:src`), Zod-validated metadata, raw HTML rejected | Authors write prose; structure is checked | Build-time only (Zod, remark, Shiki never ship to the browser) | `pnpm content:check`: schemas, TH/EN structural parity, prerequisites DAG, sources cited, internal links keep the language prefix, labs exist in the registry, no placeholders |
| Code samples | Quoted from `examples/` by region (`// #region name`), real line numbers, Shiki `github-light` pre-rendered per line | One source for both languages; the shown code is the tested code | Highlighting colours adjusted for contrast | CI runs each example; compile-fail files must fail with the error in their name |
| Labs | Allow-listed registry, each a lazy chunk, client-only (state comes from the URL query) | Lab state can’t be prerendered; keeps first load small | Labs appear after hydration (prose and code are readable before) | unit: pure models; e2e: lab flows |
| Generic labs | `makeSequenceLab(data)`: node graph + layered before/after view + code lines, all from one step model | New courses add a lab with data only | — | e2e: NestJS / ownership flows |
| Search | Build-time index per language; `Intl.Segmenter` for Thai, exact tokens for error codes (`E0382`); both languages’ keywords indexed | Pagefind was considered but not used yet: our index is small and Thai segmentation is the hard part | ~9 KiB gz per language, loaded on the search page | unit + e2e: “ยืมข้อมูล”, “borrow”, “E0382”, “รับงานพร้อมกัน”, “context canceled” in the top 3 |
| Progress | `localStorage`, keyed by `track/lesson-id` and step id; drafts in `sessionStorage`; hand-written validator | No account; survives language switches; Zod stayed out of the bundle | Per-browser only | unit: migration of corrupt data; e2e: blocked storage still lets you learn |
| Styling / UI kit | Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui on Radix (Button, Badge, Tabs, ToggleGroup, Checkbox, RadioGroup, Textarea, Sheet, Collapsible, Label), lucide-react icons; tokens and rules in `DESIGN.md` | One token set and one size scale everywhere; Radix gives keyboard and focus behaviour for free; components live in the repo so they follow our tokens | ~25 KiB gz more first-load JS than plain CSS; kept under budget by loading the Sheet (Dialog) only on first open and using a styled native `<select>` instead of Radix Select | axe + e2e; perf-check |
| Fonts | IBM Plex Sans Thai + IBM Plex Mono via `@fontsource`, Thai + Latin subsets, 400/600 and 400/500 only | OFL-licensed, self-hosted WOFF2 | — | — |

## URL contract

```text
/{lang}
/{lang}/learn
/{lang}/learn/{track}
/{lang}/learn/{track}/{lesson}?scenario=borrow&step=assign#visual
/{lang}/lab/task-claim?mode=safe&step=lock&first=non&rollback=1
/{lang}/review/{case}
/{lang}/glossary   /{lang}/search?q=…   /{lang}/saved
```

Query values are plain strings (custom `parseSearch`/`stringifySearch`), so
links stay readable. Malformed values fall back to the first step.

`/{lang}/compare/create-task` from the spec is **not built yet** (phase 3).

## Not done / known limits

- `SITE_ORIGIN` is unset, so canonical and hreflang URLs are path-only until a
  domain is confirmed.
- Static hosts need a 404 page; `scripts/serve-static.ts` serves a minimal one.
  Configure your host similarly.
- Pagefind, CodeMirror and TanStack Query are not used; nothing needs them yet.
