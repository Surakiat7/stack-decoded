# Design review

Notes on what was studied, what was taken, and what was rejected because it
does not help someone learn. Screenshots of the built site are in
[`screenshots/`](screenshots/).

## References studied

All three were opened in a headless Chromium on 2026-12-22 and viewed as
rendered screenshots (Dribbble pages don't render without JavaScript, so a text
fetch returned nothing). Observations are limited to what the shots show.

| Shot | Owner | What we studied | What we took | What we left out |
|---|---|---|---|---|
| [Front-End Development E-Learning Platform](https://dribbble.com/shots/21236501-Front-End-Development-E-Learning-Platform) | Conceptzilla | Separating areas with thin rules and whitespace instead of cards; a two-column hero with a strong illustration | Thin 1px rules and generous whitespace to separate the track list and the learner paths on the home page (`.track-toc`, `.paths`) | The stat strip (“34k+ trained students”, “400+ companies”): the spec forbids invented numbers, and we have no real ones. Decorative geometric art that carries no information. |
| [Zenva Academy](https://dribbble.com/shots/22521291-Zenva-Academy) | Shakuro | Brand continuity across many sections and a course grid | Consistent header and type scale across every page; the course list reachable from every page’s nav | Full-bleed photo/3D imagery, rotated collages and a uniform card grid — they push code off the first screen, which the spec explicitly rules out. |
| [Online Education Web Platform](https://dribbble.com/shots/23602227-Online-Education-Web-Platform) | Conceptzilla | Showing a course’s contents and outcomes before starting: sidebar syllabus, per-lesson progress, “course details” tiles | Left syllabus on lesson pages (`.toc`, 232px), lesson outcomes shown above the content (“By the end you will”), time shown per lesson as an estimate | Price/cart/ratings/review counts; rounded tile dashboards; per-lesson progress bars computed from watch time (we only count read / tried / passed, never “opened”). |

The visual-lab reference (`stack-decoded-visual-lab.html`) was the primary
source for the dark lab surface: three framed panels on near-black with thin
grey borders, monospace labels, and blue only for the data that is changing.
We rebuilt its behaviour in React (`src/features/labs/task-claim`) rather than
embedding it, and extended the same frame language to the other labs.

## Guidelines applied

These were read as public guidelines; no external skill or script was installed.

- **Anthropic frontend-design** — the visual identity comes from the subject:
  an engineering manual on a desk (warm paper, ink-green type) next to a dark
  bench where experiments run. The hero is the lab itself, not an illustration
  of it.
- **Impeccable-style critique, after real pages existed** — reviewing the
  screenshots found and fixed: a translucent sticky header that let text show
  through; the contents collapse button overlapping its label; SVG labels too
  small when the lab sat in half the hero width (moved the lab to full width);
  the language switch hidden inside the mobile menu (moved out).
- **Vercel Web Interface Guidelines** — checked by the e2e suite rather than by
  eye: keyboard-reachable controls, focus returned after closing the mobile
  contents panel, Escape to close, real links for language switching, URL holds
  lab state (`?mode=safe&step=lock`), back button works, nothing scrolls
  horizontally at 360/390/768/1280/1440 px, no hydration warnings.

## Palette (measured contrast)

Computed with the WCAG 2 relative-luminance formula; the e2e axe run checks
the rendered pages.

| Token | Use | Ratio |
|---|---|---|
| `--ink` #142D24 on `--paper` #FAFAF6 | body text | 14.0:1 |
| `--ink-2` #3C5047 | secondary text | 8.3:1 |
| `--ink-3` #5A6B63 | meta text | 5.4:1 |
| `--primary` #07513C, white text on it | primary action | 9.3:1 |
| `--rule-strong` #808B85 | meaningful borders | 3.4:1 (was 2.9:1 — fixed) |
| `--lab-text` #EDEFF2 on `--lab` #090B0D | lab text | 17.1:1 |
| `--lab-blue` #75BCFF | the data that is changing | 9.8:1 |
| `--lab-line-strong` #6B737D | meaningful lab lines | 4.1:1 |
| idle node stroke #67717B on #181A1E | inactive graph nodes | 3.5:1 (was 2.9:1 — fixed) |
| `--lab-line` #30343A | decoration only, never meaning | 1.6:1 |

Syntax-highlighting colours from Shiki’s `github-light` theme are darkened at
build time until they reach 4.6:1 on white and on the diff tints
(`scripts/build-content.ts`, `readable()`), after axe flagged #E36209 on the
removed-line tint.

## Lesson page: one layout, not two drafts (gap)

The spec asks for two drafts of the lesson page with the same lesson before
picking one. **This was not done.** One layout was built, modelled on the
visual-lab reference and the Conceptzilla syllabus pattern, then checked on
mobile and desktop and revised from screenshots. A second draft (for example,
code and visual side by side, with prose in a narrow column) remains open in
[`coverage.md`](coverage.md).

## Second pass: one design system (2026-12-22)

Feedback: the UI was inconsistent. The site moved to Tailwind CSS v4 and
shadcn/ui (Radix) with one token set and one size scale, written down in
[`../DESIGN.md`](../DESIGN.md). The Impeccable skill is not installed on this
machine; its published rules (`craft-floor`, `layout`, `typeset`, `polish` from
github.com/pbakaus/impeccable) were read and applied by hand.

Fixed against the craft floor:

| Rule | Before | After |
|---|---|---|
| No eyebrow above headings | “ลองก่อน แล้วค่อยอ่านทฤษฎี”, “RUST 101 · 05” kickers | removed; breadcrumbs as a `nav` |
| No one-sided colour bars | callouts, resume, hints, TOC, review comments | full border + tint + leading icon; TOC uses a tinted pill |
| Real icons, not glyphs | ☆ ★ ☰ « ✓ ✗ ⇄ ↗ → | lucide-react, one stroke weight |
| Monospace only for code/data | meta and eyebrow text in mono | sans `text-meta`; mono kept for code, line numbers, step counters |
| Section numbers only when order matters | 01–06 on the course list | removed there; kept for lesson steps and lab steps |
| No nested cards | code box inside the quiz card | tinted, borderless code inside quizzes |
| One elevation per surface | shadows on bordered controls | border only; shadow only on overlays |

Scale applied everywhere: 44px controls (buttons, toggles, selects, inputs),
8px control radius, 14px surface radius, 4px spacing steps, more space above
headings than below, prose at 68ch. Every lab now renders through one
`LabShell`, so the three lab types share header, settings row, frames,
controls, explanation-and-code layout and the text table.

## Third pass: developer dark (2026-12-22)

The second pass changed structure but barely changed the look, and the owner
said so. Three directions were offered (developer dark, bolder paper, bright
edu); the owner picked **developer dark**. Changes that are visible: whole site
on a dark surface, 700-weight display headings up to 3.75rem, bright green
primary actions, dark syntax theme, labs inside an editor-style window, course
cards with identity colours and progress bars, and a search button with `/` and
Ctrl/⌘+K shortcuts. Contrast re-checked by formula and by axe on the e2e pages.
