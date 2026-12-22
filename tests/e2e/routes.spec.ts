import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const PAGES = [
  '/th',
  '/en',
  '/th/learn',
  '/en/learn/rust',
  '/th/learn/rust/install-rust',
  '/th/learn/rust/ownership',
  '/en/learn/rust/borrowing',
  '/th/learn/nestjs/dto-validation-pipe',
  '/en/learn/go/context-cancellation',
  '/th/learn/csharp/optimistic-concurrency',
  '/en/learn/fastapi/def-vs-async-def',
  '/th/learn/postgresql/locks-concurrent-claims',
  '/th/lab/task-claim',
  '/en/review',
  '/th/review/postgres-check-then-write',
  '/th/glossary',
  '/en/search',
  '/th/saved',
]

/** Collects console errors and warnings, including React hydration mismatches. */
function watchConsole(page: Page) {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' || (m.type() === 'warning' && /hydrat/i.test(m.text()))) problems.push(m.text())
  })
  page.on('pageerror', (e) => problems.push(e.message))
  return problems
}

for (const path of PAGES) {
  test(`${path} loads directly, hydrates cleanly, has no horizontal scroll`, async ({ page }) => {
    const problems = watchConsole(page)
    const res = await page.goto(path)
    expect(res?.status()).toBe(200)
    await page.waitForLoadState('networkidle')
    const lang = path.split('/')[1]
    await expect(page.locator('html')).toHaveAttribute('lang', lang!)
    await expect(page.locator('h1').first()).toBeVisible()
    // Compare with the configured viewport: on mobile emulation innerWidth grows with overflowing content.
    const width = page.viewportSize()!.width
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(problems).toEqual([])
  })
}

test('every page has canonical and reciprocal hreflang', async ({ page }) => {
  await page.goto('/en/learn/rust/ownership')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/learn\/rust\/ownership$/)
  await expect(page.locator('link[hreflang="th"]')).toHaveAttribute('href', /\/th\/learn\/rust\/ownership$/)
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', /\/en\/learn\/rust\/ownership$/)
})

test('unknown lesson is a real 404', async ({ page }) => {
  const res = await page.goto('/th/learn/rust/does-not-exist')
  expect(res?.status()).toBe(404)
})

for (const path of ['/th', '/th/learn/rust/ownership', '/en/lab/task-claim', '/th/review/rust-clone-everywhere']) {
  test(`axe: ${path} has no serious or critical violations`, async ({ page }) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(bad.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)).toEqual([])
  })
}

for (const width of [360, 768, 1280]) {
  for (const path of ['/th/learn/rust/ownership', '/th/lab/task-claim', '/en/review/nest-type-assertion', '/th']) {
    test(`${path} fits a ${width}px screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  }
}
