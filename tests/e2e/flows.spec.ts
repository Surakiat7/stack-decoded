import { expect, test } from '@playwright/test'

test('switching TH → EN → TH keeps the lesson, the lab step and the history', async ({ page }) => {
  await page.goto('/th/learn/rust/ownership?scenario=borrow&step=assign#visual')
  await page.waitForLoadState('networkidle')
  const lab = page.locator('#own-title')
  await expect(lab).toBeVisible()
  await expect(page.getByRole('button', { name: 'ยืม (&)' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('group', { name: 'เปลี่ยนภาษา' }).getByRole('link', { name: /English/ }).click()
  await expect(page).toHaveURL(/\/en\/learn\/rust\/ownership\?scenario=borrow&step=assign/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Borrow (&)' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'task_title borrows title' })).toBeVisible()

  await page.getByRole('group', { name: 'Change language' }).getByRole('link', { name: /ภาษาไทย/ }).click()
  await expect(page).toHaveURL(/\/th\/learn\/rust\/ownership\?scenario=borrow&step=assign/)
  await page.goBack()
  await expect(page).toHaveURL(/\/en\/learn\/rust\/ownership/)
})

test('the claim lab: guarded write gives one winner; rollback lets the second win', async ({ page }) => {
  await page.goto('/en/lab/task-claim')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Guard the write' }).click()
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Read it back: May owns the task' })).toBeVisible()
  await expect(page.locator('.lab-output')).toContainText('Non: 409')

  // Change one thing: the first writer rolls back. Same step, different owner.
  await page.getByLabel('First writer rolls back (ROLLBACK)').check()
  await expect(page.getByRole('heading', { name: 'Read it back: Non owns the task' })).toBeVisible()
  await expect(page).toHaveURL(/rollback=1/)

  // Undo restores the earlier result.
  await page.getByLabel('First writer rolls back (ROLLBACK)').uncheck()
  await expect(page.getByRole('heading', { name: 'Read it back: May owns the task' })).toBeVisible()
})

test('the claim lab: switching approach while the second request waits keeps the step', async ({ page }) => {
  await page.goto('/th/lab/task-claim?mode=old&step=lock')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.lab-count')).toContainText('03')
  await page.getByRole('button', { name: 'ตรวจตอนเขียน' }).click()
  await expect(page.locator('.lab-count')).toContainText('03')
  await expect(page).toHaveURL(/mode=safe/)
})

test('search finds the right lesson in the top three for each test query', async ({ page }) => {
  const cases: [string, RegExp][] = [
    ['ยืมข้อมูล', /Borrowing/],
    ['borrow', /Borrowing/],
    ['E0382', /Ownership/],
    ['รับงานพร้อมกัน', /รับ/],
    ['context canceled', /context/i],
  ]
  for (const [q, expected] of cases) {
    await page.goto(`/th/search?q=${encodeURIComponent(q)}`)
    const top3 = page.locator('.results li').filter({ hasText: expected })
    await expect(page.locator('.results li').first()).toBeVisible()
    const texts = await page.locator('.results li a').evaluateAll((els) => els.slice(0, 3).map((e) => e.textContent ?? ''))
    expect(texts.some((t) => expected.test(t)), `${q} → ${texts.join(' | ')}`).toBe(true)
    void top3
  }
})

test('a quiz only counts as passed after a correct answer, and progress survives reload and language switch', async ({ page }) => {
  await page.goto('/en/learn/rust/ownership#challenge')
  await page.waitForLoadState('networkidle')
  const quiz = page.locator('#challenge .quiz')
  await expect(page.locator('.lesson-tools .status-dots')).not.toContainText('Passed')

  await quiz.getByLabel(/title\.clone\(\)/).check()
  await quiz.getByRole('button', { name: 'Check answer' }).click()
  await expect(quiz.locator('.verdict')).toHaveText(/Not quite/)
  await expect(page.locator('.lesson-tools .status-dots')).not.toContainText('Passed')

  await quiz.getByRole('button', { name: 'Try again' }).click()
  await quiz.getByLabel(/fn save\(title: &str\)/).check()
  await quiz.getByRole('button', { name: 'Check answer' }).click()
  await expect(quiz.locator('.verdict')).toHaveText(/Correct/)
  await expect(page.locator('.lesson-tools .status-dots')).toContainText('Passed')

  await page.goto('/th/learn/rust/ownership')
  await expect(page.locator('.lesson-tools .status-dots')).toContainText('ผ่านโจทย์')
})

test('blocked storage: the lesson still works and says progress will not be kept', async ({ browser }) => {
  const context = await browser.newContext()
  await context.addInitScript(() => {
    const boom = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    Object.defineProperty(window, 'localStorage', { get: boom })
  })
  const page = await context.newPage()
  await page.goto('/th/learn/rust/ownership')
  await page.waitForLoadState('networkidle')
  await expect(page.getByText('เบราว์เซอร์นี้ไม่อนุญาตให้บันทึกข้อมูล')).toBeVisible()
  await expect(page.locator('#own-title')).toBeVisible()
  await context.close()
})

test('review: answer is hidden until a decision is submitted', async ({ page }) => {
  await page.goto('/en/review/postgres-check-then-write')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('#answer-h')).toHaveCount(0)
  await page.getByRole('button', { name: 'Submit and reveal' }).click()
  await expect(page.getByText('Choose a decision before submitting')).toBeVisible()

  await page.getByRole('button', { name: 'Comment on line 15' }).click()
  await page.getByRole('textbox', { name: 'Comment on line 15' }).fill('Two callers can both pass line 12 and the second overwrites.')
  await page.getByRole('button', { name: 'Save comment' }).click()
  await page.getByLabel('Request changes').check()
  await page.getByRole('button', { name: 'Submit and reveal' }).click()

  await expect(page.locator('#answer-h')).toBeVisible()
  await expect(page.getByText('Matches your call')).toBeVisible()
  await expect(page.getByText('you commented on 1 of 2')).toBeVisible()
})

test('mobile contents panel closes with Escape and returns focus', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  await page.goto('/th/learn/rust/ownership')
  await page.waitForLoadState('networkidle')
  const opener = page.locator('.mobile-toc-btn')
  await opener.click()
  await expect(page.getByRole('dialog', { name: 'สารบัญ' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('first visit to / picks the browser language, then the saved choice wins', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'en-US' })
  const page = await ctx.newPage()
  await page.goto('/')
  await expect(page).toHaveURL(/\/en$/)
  await page.getByRole('group', { name: 'Change language' }).getByRole('link', { name: /ภาษาไทย/ }).click()
  await expect(page).toHaveURL(/\/th$/)
  await page.goto('/')
  await expect(page).toHaveURL(/\/th$/)
  await ctx.close()
})
