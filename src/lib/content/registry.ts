// The only module that knows where generated content lives. Lessons, review
// cases and search indexes are lazy chunks, so a page loads just what it shows.
import manifestJson from '~/generated/manifest.json'
import curriculumJson from '~/generated/curriculum.json'
import reviewIndexJson from '~/generated/review-index.json'
import tracksJson from '../../../content/tracks.json'
import type { Lang, LessonDoc, ManifestLesson, ReviewCase, SearchDoc, Track } from './types'
import type { Curriculum } from '../../../scripts/curriculum-schema'
import type { GlossaryEntry } from './schema'

export const manifest = manifestJson as ManifestLesson[]
export const curriculum = curriculumJson as Curriculum

export type TrackInfo = {
  id: Track
  order: number
  name: Record<Lang, string>
  tagline: Record<Lang, string>
  project: Record<Lang, string>
  roadmap: Record<'101' | '201' | '301', Record<Lang, string>>
  mascot: boolean
}
export const tracks = (tracksJson as TrackInfo[]).sort((a, b) => a.order - b.order)
export const trackById = (id: string) => tracks.find((t) => t.id === id)

export const lessonKey = (l: { track: string; id: string }) => `${l.track}/${l.id}`

/** Published = has content in both languages and passed content checks. */
export const published = manifest.filter((l) => l.status === 'verified')
export const findLesson = (track: string, id: string) => manifest.find((l) => l.track === track && l.id === id)
export const findLessonByKey = (key: string) => manifest.find((l) => lessonKey(l) === key)

export function trackLessons(track: Track) {
  const authored = manifest.filter((l) => l.track === track)
  return curriculum[track].map((p) => ({ planned: p, lesson: authored.find((a) => a.id === p.id) }))
}

export const trackMinutes = (track: Track) =>
  published.filter((l) => l.track === track).reduce((n, l) => n + l.minutes.reading + l.minutes.practice, 0)

/** Next/previous published lesson in the same track. */
export function neighbours(track: Track, id: string) {
  const list = published.filter((l) => l.track === track).sort((a, b) => a.number - b.number)
  const i = list.findIndex((l) => l.id === id)
  return { prev: i > 0 ? list[i - 1] : undefined, next: i >= 0 ? list[i + 1] : undefined }
}

const lessonChunks = import.meta.glob<LessonDoc>('../../generated/lessons/*/*.json', { import: 'default' })
export async function loadLesson(lang: Lang, track: string, id: string): Promise<LessonDoc | undefined> {
  const load = lessonChunks[`../../generated/lessons/${lang}/${track}--${id}.json`]
  return load ? load() : undefined
}

export const reviewIndex = reviewIndexJson as Pick<ReviewCase, 'id' | 'track' | 'title' | 'expectedDecision'>[]
const reviewChunks = import.meta.glob<ReviewCase>('../../generated/review/*.json', { import: 'default' })
export async function loadReview(id: string): Promise<ReviewCase | undefined> {
  const load = reviewChunks[`../../generated/review/${id}.json`]
  return load ? load() : undefined
}

const glossaryChunk = import.meta.glob<GlossaryEntry[]>('../../generated/glossary.json', { import: 'default' })
export const loadGlossary = () => glossaryChunk['../../generated/glossary.json']!()

const searchChunks = import.meta.glob<SearchDoc[]>('../../generated/search-*.json', { import: 'default' })
export const loadSearchIndex = (lang: Lang) => searchChunks[`../../generated/search-${lang}.json`]!()
