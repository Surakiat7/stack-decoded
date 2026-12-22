// Shapes of the JSON emitted by scripts/build-content.ts into src/generated/.
import type { CodeKind } from './schema.ts'
import type { Lang, Track } from './constants.ts'

export type { Lang, Track, CodeKind }

export type CodeBlock = {
  type: 'code'
  language: string
  kind: CodeKind
  label?: string
  /** Path relative to the repo, when the code comes from examples/. */
  file?: string
  raw: string
  /** Pre-highlighted HTML, one entry per line. */
  lines: string[]
  /** Real line number of lines[0] in `file`. */
  startLine: number
}

export type QuizBlock = {
  type: 'quiz'
  id: string
  kind: 'predict' | 'practice' | 'review'
  question: string
  code?: CodeBlock
  options: { id: string; label: string; why: string; correct: boolean }[]
  hints: [string, string]
}

export type Block =
  | { type: 'html'; html: string }
  | CodeBlock
  | QuizBlock
  | { type: 'lab'; labId: string }
  | { type: 'os'; tabs: { os: 'macos' | 'windows' | 'linux'; blocks: Block[] }[] }
  | { type: 'callout'; tone: 'note' | 'warn' | 'sim' | 'deep'; blocks: Block[] }

export type Step = { id: string; title: string; blocks: Block[] }

export type SourceRef = {
  id: string
  title: string
  publisher: string
  url: string
  section: string
  version?: string
  checkedAt: string | null
  supports: string[]
}

export type LessonDoc = {
  id: string
  track: Track
  lang: Lang
  title: string
  summary: string
  objectives: { id: string; text: string }[]
  steps: Step[]
  sources: SourceRef[]
}

export type ManifestLesson = {
  id: string
  track: Track
  number: number
  level: 101 | 201 | 301
  status: 'draft' | 'verified'
  minutes: { reading: number; practice: number }
  prerequisites: string[]
  needsLocalTools: boolean
  labId?: string
  reviewCaseId?: string
  title: Record<Lang, string>
  summary: Record<Lang, string>
  steps: { id: string; title: Record<Lang, string> }[]
}

export type ReviewLine = {
  kind: 'same' | 'add' | 'del'
  /** Line number in the old file (del/same). */
  old?: number
  /** Line number in the new file (add/same). */
  new?: number
  html: string
  raw: string
}

export type ReviewCase = {
  id: string
  track: Track
  title: Record<Lang, string>
  rule: Record<Lang, string>
  authorNote: Record<Lang, string>
  file: string
  diff: ReviewLine[]
  expectedDecision: 'approve' | 'question' | 'request-changes'
  keyLines: number[]
  explanation: Record<Lang, string>
  evidence: Record<Lang, string>[]
  missingTest?: { label: Record<Lang, string>; code: CodeBlock }
  testStatus: 'ran-in-ci' | 'recorded-locally' | 'not-run'
  modelComments: { line: number; severity: 'blocker' | 'question' | 'suggestion' | 'nit'; th: string; en: string }[]
  labLink?: string
  sources: SourceRef[]
}

export type SearchDoc = {
  /** Route-relative href without the language prefix, e.g. /learn/rust/ownership?step=explain */
  href: string
  kind: 'lesson' | 'step' | 'glossary' | 'review' | 'lab'
  title: string
  context: string
  /** Exact-match keys such as error codes (E0382) and aliases. */
  keys: string[]
  /** Normalised words used for fuzzy matching, already segmented. */
  words: string[]
}
