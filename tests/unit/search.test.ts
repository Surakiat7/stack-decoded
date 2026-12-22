import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { codeTokens, search, words } from '~/lib/search/search'
import type { SearchDoc } from '~/lib/content/types'

const index = (lang: 'th' | 'en') => JSON.parse(readFileSync(`src/generated/search-${lang}.json`, 'utf8')) as SearchDoc[]
const top3 = (lang: 'th' | 'en', q: string) => search(index(lang), q, 3).map((h) => h.doc.href)

describe('Thai segmentation', () => {
  test('Intl.Segmenter splits Thai into words', () => {
    // Recorded ICU output (Node 22): "พร้อมกัน" is split into two words.
    expect(words('รับงานพร้อมกัน')).toEqual(['รับ', 'งาน', 'พร้อม', 'กัน'])
  })
  test('error codes are exact tokens, not segmented', () => {
    expect(codeTokens('เจอ E0382 ตอน cargo build')).toEqual(['e0382'])
  })
})

// The four queries from the spec, plus a Go one. Each must hit in the top three.
describe.each(['th', 'en'] as const)('search (%s index)', (lang) => {
  test.each([
    ['ยืมข้อมูล', '/learn/rust/borrowing'],
    ['borrow', '/learn/rust/borrowing'],
    ['E0382', '/learn/rust/ownership'],
    ['รับงานพร้อมกัน', 'claim'],
    ['ย้ายค่าแล้วใช้ซ้ำ', '/learn/rust/ownership'],
    ['context canceled', '/learn/go/context-cancellation'],
  ])('%s → %s', (q, expected) => {
    const hits = top3(lang, q)
    expect(hits.some((h) => h.includes(expected)), `${q}: ${hits.join(', ')}`).toBe(true)
  })

  test('a query with no match returns nothing rather than noise', () => {
    expect(search(index(lang), 'kubernetes helm chart')).toEqual([])
  })
})
