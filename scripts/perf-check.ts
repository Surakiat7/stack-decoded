// Measures the JavaScript a prerendered page loads before it is usable:
// every <script src> and <link rel="modulepreload"> in its HTML, gzipped.
// Lazy chunks (labs, search index, glossary) are reported separately because
// they load only on demand. Budget: 180 KiB gzip for first load (docs/performance.md).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const DIST = 'dist/client'
const BUDGET_KIB = 180
const PAGES = ['/th', '/th/learn/rust/ownership', '/en/lab/task-claim', '/th/review/postgres-check-then-write', '/en/search']

if (!existsSync(DIST)) {
  console.error('dist/client not found: run `pnpm build` first')
  process.exit(1)
}

const gz = (file: string) => gzipSync(readFileSync(file)).length
const kib = (n: number) => (n / 1024).toFixed(1)

let failed = false
for (const page of PAGES) {
  const html = readFileSync(join(DIST, page, 'index.html'), 'utf8')
  const urls = new Set<string>()
  for (const m of html.matchAll(/<(?:script[^>]+src|link[^>]+rel="modulepreload"[^>]+href)="([^"]+\.js)"/g)) urls.add(m[1]!)
  for (const m of html.matchAll(/<link[^>]+href="([^"]+\.js)"[^>]+rel="modulepreload"/g)) urls.add(m[1]!)
  // Inline bootstrap scripts can `import("/assets/…")` the entry; count those too.
  for (const m of html.matchAll(/import\(["'](\/assets\/[^"']+\.js)["']\)/g)) urls.add(m[1]!)
  let total = 0
  for (const u of urls) total += gz(join(DIST, u))
  const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"/g)].reduce((n, m) => n + gz(join(DIST, m[1]!)), 0)
  const ok = total / 1024 <= BUDGET_KIB
  if (!ok) failed = true
  console.log(`${ok ? 'ok  ' : 'OVER'} ${page.padEnd(42)} JS ${kib(total).padStart(6)} KiB gz (${urls.size} files) · CSS ${kib(css)} KiB gz · HTML ${kib(Buffer.byteLength(html))} KiB`)
}

console.log('\nOn-demand chunks (not in first load):')
for (const f of readdirSync(join(DIST, 'assets')).filter((f) => /^(task-claim-lab|ownership-lab|sequence-lab|search-(th|en)|glossary)-/.test(f))) {
  console.log(`     ${f.padEnd(42)} ${kib(gz(join(DIST, 'assets', f))).padStart(6)} KiB gz`)
}
if (failed) {
  console.error(`\nFirst-load JS is over the ${BUDGET_KIB} KiB budget.`)
  process.exit(1)
}
