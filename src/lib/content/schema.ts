import { z } from 'zod'

import { TRACKS } from './constants.ts'

export { LANGS, TRACKS, type Lang, type Track } from './constants.ts'

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'kebab-case slug')
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')

/** Text that must exist in every language. */
export const bilingual = z.object({ th: z.string().min(1), en: z.string().min(1) })
export type Bilingual = z.infer<typeof bilingual>

export const sourceSchema = z.object({
  id: slug,
  title: z.string().min(1),
  publisher: z.string().min(1),
  url: z.url(),
  section: z.string().min(1),
  version: z.string().optional(),
  /** Date the link was last fetched successfully by scripts/check-sources.ts. */
  checkedAt: isoDate.nullable(),
})
export type Source = z.infer<typeof sourceSchema>

/** How a code sample relates to code that actually ran. */
export const codeKind = z.enum(['runs', 'fails-to-compile', 'partial', 'concept'])
export type CodeKind = z.infer<typeof codeKind>

export const exampleRefSchema = z.object({
  id: slug,
  file: z.string().min(1),
  /** The test that exercises this example; "none" only for concept-only code. */
  testId: z.string().min(1),
})

export const lessonSchema = z
  .object({
    id: slug,
    track: z.enum(TRACKS),
    /** Course order inside the track, e.g. 5 for Rust 05. */
    number: z.number().int().min(1).max(99),
    level: z.union([z.literal(101), z.literal(201), z.literal(301)]),
    /** "track/lesson-id" keys of published lessons. */
    prerequisites: z.array(z.string().regex(/^[a-z]+\/[a-z0-9-]+$/, 'track/lesson-id')),
    minutes: z.object({ reading: z.number().int().positive(), practice: z.number().int().nonnegative() }),
    translations: z.object({ th: z.string(), en: z.string() }),
    objectives: z.array(slug).min(1),
    examples: z.array(exampleRefSchema),
    sources: z.array(z.object({ sourceId: slug, supports: z.array(z.string().min(1)).min(1) })).min(1),
    labId: slug.optional(),
    reviewCaseId: slug.optional(),
    quizId: slug,
    /** Requires a local toolchain to follow along (otherwise browser-only is enough). */
    needsLocalTools: z.boolean(),
    status: z.enum(['draft', 'verified']),
  })
  .strict()
export type LessonMeta = z.infer<typeof lessonSchema>

export const quizSchema = z
  .object({
    id: slug,
    kind: z.enum(['predict', 'practice', 'review']),
    question: bilingual,
    /** Optional code shown above the options. */
    code: z.object({ language: z.string(), source: z.string() }).optional(),
    options: z
      .array(z.object({ id: slug, label: bilingual, correct: z.boolean(), why: bilingual }))
      .min(2),
    hints: z.tuple([bilingual, bilingual]),
  })
  .strict()
  .refine((q) => q.options.filter((o) => o.correct).length === 1, 'exactly one correct option')
export type Quiz = z.infer<typeof quizSchema>

export const glossarySchema = z.array(
  z
    .object({
      id: slug,
      th: z.object({ term: z.string(), def: z.string() }),
      en: z.object({ term: z.string(), def: z.string() }),
      aliases: z.array(z.string()),
    })
    .strict(),
)
export type GlossaryEntry = z.infer<typeof glossarySchema>[number]

export const reviewCaseSchema = z
  .object({
    id: slug,
    track: z.enum(TRACKS),
    title: bilingual,
    rule: bilingual,
    authorNote: bilingual,
    file: z.string(),
    language: z.string(),
    before: z.string(),
    after: z.string(),
    expectedDecision: z.enum(['approve', 'question', 'request-changes']),
    /** Line numbers in the "after" file that a careful reviewer should flag. */
    keyLines: z.array(z.number().int().positive()),
    explanation: bilingual,
    evidence: z.array(bilingual).min(1),
    missingTest: z.object({ label: bilingual, file: z.string(), language: z.string() }).optional(),
    testStatus: z.enum(['ran-in-ci', 'recorded-locally', 'not-run']),
    modelComments: z.array(
      z.object({ line: z.number().int().positive(), severity: z.enum(['blocker', 'question', 'suggestion', 'nit']), th: z.string(), en: z.string() }),
    ),
    labLink: z.string().optional(),
    sources: z.array(slug).min(1),
  })
  .strict()
export type ReviewCaseMeta = z.infer<typeof reviewCaseSchema>
