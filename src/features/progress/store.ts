// Learner progress, kept in this browser only. Keyed by stable lesson keys
// ("rust/ownership") and step ids — never by titles or positions — so it
// survives language switches and lesson reordering.
import { useSyncExternalStore } from 'react'

const KEY = 'sd:progress'

export type LessonProgress = { read?: string; tried?: string; passed?: string; lastStep?: string }
export type Progress = {
  version: 1
  lessons: Record<string, LessonProgress>
  bookmarks: { lesson: string; step: string; at: string }[]
  mistakes: { quiz: string; lesson: string; step: string; chosen: string; at: string }[]
  last?: { lesson: string; step: string }
}
export type LessonStatus = 'read' | 'tried' | 'passed'

export const emptyProgress = (): Progress => ({ version: 1, lessons: {}, bookmarks: [], mistakes: [] })

// A hand-written guard instead of Zod keeps the validator out of the first-load bundle.
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const strFields = (v: unknown, keys: string[], optional = false) =>
  isObj(v) && keys.every((k) => (optional && v[k] === undefined) || isStr(v[k]))

/**
 * Parses whatever is stored. Unknown or corrupt data is ignored (not deleted)
 * so a future version can still migrate it. Malformed entries are dropped
 * one by one rather than discarding all progress.
 */
export function migrate(raw: unknown): Progress {
  if (!isObj(raw) || raw.version !== 1) return emptyProgress()
  const lessons: Progress['lessons'] = {}
  if (isObj(raw.lessons)) {
    for (const [k, v] of Object.entries(raw.lessons)) if (strFields(v, ['read', 'tried', 'passed', 'lastStep'], true)) lessons[k] = v as LessonProgress
  }
  const list = <T>(v: unknown, keys: string[]) => (Array.isArray(v) ? (v.filter((x) => strFields(x, keys)) as T[]) : [])
  const out: Progress = {
    version: 1,
    lessons,
    bookmarks: list(raw.bookmarks, ['lesson', 'step', 'at']),
    mistakes: list(raw.mistakes, ['quiz', 'lesson', 'step', 'chosen', 'at']),
  }
  if (strFields(raw.last, ['lesson', 'step'])) out.last = raw.last as Progress['last']
  return out
}

let state: Progress = emptyProgress()
let loaded = false
let storageOk = true
const listeners = new Set<() => void>()

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = localStorage.getItem(KEY)
    state = raw ? migrate(JSON.parse(raw)) : emptyProgress()
    // Probe that writes work too (Safari private mode used to throw here).
    localStorage.setItem(`${KEY}:probe`, '1')
    localStorage.removeItem(`${KEY}:probe`)
  } catch {
    storageOk = false
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    try {
      state = e.newValue ? migrate(JSON.parse(e.newValue)) : emptyProgress()
    } catch {
      state = emptyProgress()
    }
    emit()
  })
}

function emit() {
  for (const l of listeners) l()
}

function save(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    storageOk = false
  }
  emit()
}

const subscribe = (l: () => void) => {
  load()
  listeners.add(l)
  return () => listeners.delete(l)
}
const SERVER = emptyProgress()

/** Prerendered HTML always sees empty progress; the real values fill in after hydration. */
export function useProgress(): Progress {
  return useSyncExternalStore(
    subscribe,
    () => (load(), state),
    () => SERVER,
  )
}

export function useStorageOk(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (load(), storageOk),
    () => true,
  )
}

const now = () => new Date().toISOString()

export const progress = {
  get: () => (load(), state),
  mark(lesson: string, status: LessonStatus) {
    load()
    const cur = state.lessons[lesson] ?? {}
    if (cur[status]) return
    save({ ...state, lessons: { ...state.lessons, [lesson]: { ...cur, [status]: now() } } })
  },
  visit(lesson: string, step: string) {
    load()
    const cur = state.lessons[lesson] ?? {}
    if (cur.lastStep === step && state.last?.lesson === lesson && state.last.step === step) return
    save({ ...state, lessons: { ...state.lessons, [lesson]: { ...cur, lastStep: step } }, last: { lesson, step } })
  },
  toggleBookmark(lesson: string, step: string) {
    load()
    const has = state.bookmarks.some((b) => b.lesson === lesson && b.step === step)
    save({
      ...state,
      bookmarks: has ? state.bookmarks.filter((b) => !(b.lesson === lesson && b.step === step)) : [...state.bookmarks, { lesson, step, at: now() }],
    })
  },
  recordMistake(quiz: string, lesson: string, step: string, chosen: string) {
    load()
    const others = state.mistakes.filter((m) => m.quiz !== quiz)
    save({ ...state, mistakes: [...others, { quiz, lesson, step, chosen, at: now() }].slice(-50) })
  },
  clearMistake(quiz: string) {
    load()
    if (!state.mistakes.some((m) => m.quiz === quiz)) return
    save({ ...state, mistakes: state.mistakes.filter((m) => m.quiz !== quiz) })
  },
  reset() {
    save(emptyProgress())
  },
}

/** Per-tab drafts (unsent answers, review comments). Survive a language switch, not a closed tab. */
export const drafts = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = sessionStorage.getItem(`sd:draft:${key}`)
      return raw ? (JSON.parse(raw) as T) : fallback
    } catch {
      return fallback
    }
  },
  set(key: string, value: unknown) {
    try {
      sessionStorage.setItem(`sd:draft:${key}`, JSON.stringify(value))
    } catch {
      // Drafts are a convenience; losing them is acceptable.
    }
  },
  clear(key: string) {
    try {
      sessionStorage.removeItem(`sd:draft:${key}`)
    } catch {
      // ignore
    }
  },
}
