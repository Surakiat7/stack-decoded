import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { detectLang, swapLangHref, t } from '~/lib/i18n'
import { emptyProgress, migrate } from '~/features/progress/store'

describe('language URLs', () => {
  test('switching keeps path, query and hash', () => {
    expect(swapLangHref('/th/learn/rust/ownership?scenario=borrow&step=read#visual', 'en')).toBe('/en/learn/rust/ownership?scenario=borrow&step=read#visual')
  })
  test('a path without a prefix gets exactly one', () => {
    expect(swapLangHref('/learn', 'th')).toBe('/th/learn')
    expect(swapLangHref('/en', 'th')).toBe('/th')
  })
})

describe('first visit to /', () => {
  test('a saved choice wins over the browser', () => expect(detectLang('th', ['en-US'])).toBe('th'))
  test('then the browser language', () => expect(detectLang(null, ['en-GB', 'th'])).toBe('en'))
  test('unsupported languages fall back to Thai', () => expect(detectLang(null, ['ja-JP', 'de'])).toBe('th'))
  test('junk in storage is ignored', () => expect(detectLang('xx', ['en'])).toBe('en'))
})

describe('UI messages', () => {
  test('th and en have exactly the same keys', () => {
    const th = Object.keys(JSON.parse(readFileSync('messages/th.json', 'utf8')))
    const en = Object.keys(JSON.parse(readFileSync('messages/en.json', 'utf8')))
    expect(th.sort()).toEqual(en.sort())
  })
  test('the locale is explicit per call, never global', () => {
    expect(t('th').nav_learn()).toBe('หลักสูตร')
    expect(t('en').nav_learn()).toBe('Courses')
    expect(t('th').nav_learn()).toBe('หลักสูตร')
  })
})

describe('progress storage', () => {
  test('corrupt or unknown data becomes empty progress instead of crashing', () => {
    expect(migrate(null)).toEqual(emptyProgress())
    expect(migrate('garbage')).toEqual(emptyProgress())
    expect(migrate({ version: 99 })).toEqual(emptyProgress())
  })

  test('valid entries survive; malformed ones are dropped one by one', () => {
    const p = migrate({
      version: 1,
      lessons: { 'rust/ownership': { read: '2026-12-22', lastStep: 'visual' }, broken: { read: 5 } },
      bookmarks: [{ lesson: 'rust/ownership', step: 'visual', at: 'x' }, { lesson: 1 }],
      mistakes: [],
      last: { lesson: 'rust/ownership', step: 'visual' },
    })
    expect(Object.keys(p.lessons)).toEqual(['rust/ownership'])
    expect(p.bookmarks).toHaveLength(1)
    expect(p.last?.step).toBe('visual')
  })

  test('progress is keyed by lesson id, so it is the same in both languages', () => {
    const p = migrate({ version: 1, lessons: { 'rust/ownership': { passed: 'x' } }, bookmarks: [], mistakes: [] })
    expect(p.lessons['rust/ownership']?.passed).toBe('x')
  })
})
