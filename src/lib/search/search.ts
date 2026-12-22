// Shared by the content build (indexing) and the browser (querying), so both
// sides segment Thai text the same way.
import type { SearchDoc } from '../content/types.ts'

/** Tokens that must match exactly instead of being split: E0382, 409, context.Canceled … */
const CODE_TOKEN = /\b(?:[A-Z]{1,3}\d{3,5}|\d{3}|[a-z]+(?:[._][A-Za-z]+)+)\b/g

const segmenters = new Map<string, Intl.Segmenter>()
function segmenter(locale: string) {
  let s = segmenters.get(locale)
  if (!s) {
    s = new Intl.Segmenter(locale, { granularity: 'word' })
    segmenters.set(locale, s)
  }
  return s
}

export function normalise(text: string) {
  return text.normalize('NFC').toLowerCase().trim()
}

/** Word-level tokens. Thai is segmented with the ICU dictionary via Intl.Segmenter. */
export function words(text: string): string[] {
  const out: string[] = []
  for (const part of segmenter('th').segment(normalise(text))) {
    if (part.isWordLike) out.push(part.segment)
  }
  return out
}

export function codeTokens(text: string): string[] {
  return [...text.matchAll(CODE_TOKEN)].map((m) => normalise(m[0]))
}

export type Hit = { doc: SearchDoc; score: number }

const KIND_WEIGHT: Record<SearchDoc['kind'], number> = { lesson: 1.2, step: 1, lab: 1.1, review: 1, glossary: 0.9 }

export function search(docs: SearchDoc[], query: string, limit = 12): Hit[] {
  const q = normalise(query)
  if (!q) return []
  const qCodes = codeTokens(query)
  const qWords = words(query)
  const hits: Hit[] = []
  for (const doc of docs) {
    let score = 0
    for (const key of doc.keys) {
      const k = normalise(key)
      if (k === q) score += 12
      else if (q.length >= 3 && k.includes(q)) score += 6
      else if (k.length >= 3 && q.includes(k)) score += 5
    }
    for (const c of qCodes) if (doc.keys.some((k) => normalise(k) === c)) score += 10
    const title = normalise(doc.title)
    if (title.includes(q)) score += 6
    if (qWords.length) {
      const set = new Set(doc.words)
      const matched = qWords.filter((w) => set.has(w)).length
      score += (matched / qWords.length) * 5
      if (matched === qWords.length && qWords.length > 1) score += 2
    }
    if (score > 0) hits.push({ doc, score: score * KIND_WEIGHT[doc.kind] })
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}
