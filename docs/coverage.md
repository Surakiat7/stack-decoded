# Coverage

Status as of 2026-12-22. **Phase 1 of 4.** 8 of the planned 80 lessons are
published. A lesson counts only when both languages are written, the content
checks pass, and its examples exist — titles in `content/curriculum.json` do
not count.

## Published lessons

“Tests” says where the example code has actually run.

| Lesson | TH | EN | Code | Sources (links checked) | Visual / lab | Tests |
|---|---|---|---|---|---|---|
| Rust 01 · Install rustup and Cargo | ✓ | ✓ | `examples/rust/hello-cargo` | 3 | table (no lab) | CI only — not run locally (no Rust toolchain on the build machine) |
| Rust 05 · Ownership | ✓ | ✓ | `examples/rust/task-desk-basics` | 3 | `ownership` lab | CI only |
| Rust 06 · Borrowing | ✓ | ✓ | `examples/rust/task-desk-basics` | 2 | `borrowing` lab | CI only |
| NestJS 05 · DTOs and ValidationPipe | ✓ | ✓ | `examples/nestjs/task-api` | 4 | `nest-validation` lab | **Ran locally: 14/14 passed** (`RESULTS.md`) |
| Go 06 · Context and cancellation | ✓ | ✓ | `examples/go/context-cancel` | 3 | `go-cancel` lab | CI only |
| C# 10 · Optimistic concurrency | ✓ | ✓ | `examples/csharp/OptimisticConcurrency` | 3 | `efcore-concurrency` lab | CI only |
| FastAPI 06 · def versus async def | ✓ | ✓ | `examples/fastapi/def-vs-async` | 2 | `fastapi-blocking` lab | **Ran locally: 3/3, five runs** (`RESULTS.md`) |
| PostgreSQL 10 · Locks and concurrent claims | ✓ | ✓ | `examples/postgresql/claim-race` | 5 | `task-claim` lab | CI only (needs a PostgreSQL server) |

All 25 source URLs returned 2xx on 2026-12-22 (`pnpm sources:check`).
“CI only” means a job exists in `.github/workflows/ci.yml` but no run has been
observed yet; treat those examples as unverified until the first green run.

## Review cases (5)

| Case | Expected call | Test evidence |
|---|---|---|
| `rust-clone-everywhere` | request changes | CI only |
| `postgres-check-then-write` | request changes | CI only |
| `nest-type-assertion` | request changes | ran locally (`ai-patch.e2e.test.ts`) |
| `go-background-context` | request changes | CI only |
| `fastapi-def-fix` | **approve** | ran locally |

## Site checks (ran locally)

- `pnpm content:check` — 8 lessons, 5 review cases, 26 terms, 25 sources, no errors.
- `pnpm typecheck` — clean.
- `pnpm test` — 38/38 unit tests.
- `pnpm test:e2e` — 89 passed, 1 skipped (mobile-only test on desktop), against the static build, desktop 1440 and mobile 390; widths 360/768/1280 checked on key pages; axe (WCAG 2.2 A/AA tags) clean on four representative pages.
- `pnpm perf:check` — first-load JS 134–139 KiB gz, under the 180 KiB budget.

## Open work, in order

1. Get the first green CI run for Rust, Go, .NET and PostgreSQL examples; fix whatever it finds.
2. Second draft of the lesson layout and a written comparison (spec §02.5).
3. Phase 2: Rust 01–16 complete (02–04, 07–16), every track’s 101 lessons, downloadable projects per stack.
4. `/{lang}/compare/create-task` cross-language comparison (phase 3) and the shared contract tests with an OpenAPI file.
5. Lighthouse runs (3 per page) and a decision on lesson HTML size.
6. Pagefind evaluation once more lessons exist.
7. Legacy Rust 101 migration: no original was found in this repo; nothing to migrate yet.
