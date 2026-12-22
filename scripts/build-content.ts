// Validates every content file and compiles it into src/generated/.
//   node scripts/build-content.ts          validate + write
//   node scripts/build-content.ts --check  validate only (non-zero exit on any problem)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkDirective from 'remark-directive'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import { createHighlighter } from 'shiki'
import { z } from 'zod'
import {
  LANGS,
  TRACKS,
  codeKind,
  glossarySchema,
  lessonSchema,
  quizSchema,
  reviewCaseSchema,
  sourceSchema,
  type CodeKind,
  type Lang,
  type LessonMeta,
  type Quiz,
  type Source,
} from '../src/lib/content/schema.ts'
import type {
  Block,
  CodeBlock,
  LessonDoc,
  ManifestLesson,
  QuizBlock,
  ReviewCase,
  ReviewLine,
  SearchDoc,
  SourceRef,
  Step,
} from '../src/lib/content/types.ts'
import { codeTokens, words } from '../src/lib/search/search.ts'
import { curriculumSchema } from './curriculum-schema.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = join(ROOT, 'content')
const OUT = join(ROOT, 'src', 'generated')
const CHECK_ONLY = process.argv.includes('--check')

const errors: string[] = []
const warnings: string[] = []
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`)

const readJson = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))
const rel = (file: string) => relative(ROOT, file).replaceAll('\\', '/')

function parseWith<T>(schema: z.ZodType<T>, value: unknown, where: string): T | undefined {
  const r = schema.safeParse(value)
  if (!r.success) {
    for (const issue of r.error.issues) fail(where, `${issue.path.join('.') || '(root)'} ${issue.message}`)
    return undefined
  }
  return r.data
}

// ---------------------------------------------------------------- highlighting

const SHIKI_LANGS = ['rust', 'typescript', 'go', 'csharp', 'python', 'sql', 'shellscript', 'powershell', 'json', 'http', 'toml', 'text'] as const
const LANG_ALIAS: Record<string, string> = { ts: 'typescript', sh: 'shellscript', bash: 'shellscript', shell: 'shellscript', ps: 'powershell', py: 'python', cs: 'csharp', txt: 'text', plain: 'text' }
const CODE_THEME = 'github-dark-default'
const highlighter = await createHighlighter({ themes: [CODE_THEME], langs: SHIKI_LANGS.filter((l) => l !== 'text') })

const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// Some theme token colours fall under 4.5:1 on the code surfaces (card, diff
// tints, active line). Lighten each colour toward white until it passes on all.
const CODE_BACKGROUNDS = ['#121418', '#0e1013', '#10241a', '#2a1517', '#14212f', '#16181c']
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const accessibleColor = new Map<string, string>()
function readable(color: string) {
  const hex = color.toLowerCase()
  if (!/^#[0-9a-f]{6}$/.test(hex)) return color
  let out = accessibleColor.get(hex)
  if (out) return out
  out = hex
  for (let step = 0; step < 40 && CODE_BACKGROUNDS.some((bg) => contrast(out!, bg) < 4.6); step++) {
    out = '#' + [1, 3, 5].map((i) => Math.round(parseInt(out!.slice(i, i + 2), 16) + (255 - parseInt(out!.slice(i, i + 2), 16)) * 0.08).toString(16).padStart(2, '0')).join('')
  }
  accessibleColor.set(hex, out)
  return out
}

function highlightLines(code: string, language: string): string[] {
  const lang = LANG_ALIAS[language] ?? language
  if (lang === 'text' || !(SHIKI_LANGS as readonly string[]).includes(lang)) {
    return code.split('\n').map(escapeHtml)
  }
  const { tokens } = highlighter.codeToTokens(code, { lang: lang as never, theme: CODE_THEME })
  return tokens.map((line) =>
    line
      .map((t) => {
        const style = [t.color ? `color:${readable(t.color)}` : '', t.fontStyle === 1 ? 'font-style:italic' : ''].filter(Boolean).join(';')
        return style ? `<span style="${style}">${escapeHtml(t.content)}</span>` : escapeHtml(t.content)
      })
      .join(''),
  )
}

function codeBlock(raw: string, language: string, opts: { kind?: CodeKind; label?: string; file?: string; startLine?: number } = {}): CodeBlock {
  const trimmed = raw.replace(/\n+$/, '')
  return {
    type: 'code',
    language: LANG_ALIAS[language] ?? language,
    kind: opts.kind ?? 'runs',
    ...(opts.label ? { label: opts.label } : {}),
    ...(opts.file ? { file: opts.file } : {}),
    raw: trimmed,
    lines: highlightLines(trimmed, language),
    startLine: opts.startLine ?? 1,
  }
}

const EXT_LANG: Record<string, string> = { rs: 'rust', ts: 'typescript', go: 'go', cs: 'csharp', py: 'python', sql: 'sql', toml: 'toml', json: 'json' }

/** Reads a named region (`#region name` … `#endregion`) from a file under examples/. */
function exampleRegion(file: string, region: string | undefined, where: string) {
  const abs = join(ROOT, file)
  if (!existsSync(abs)) {
    fail(where, `example file not found: ${file}`)
    return undefined
  }
  const all = readFileSync(abs, 'utf8').replaceAll('\r\n', '\n').split('\n')
  // Accepts `// #region x`, `-- #region x` and Python's `# region x`.
  const isMarker = (l: string) => /#\s?(end)?region\b/.test(l)
  let start = 0
  let end = all.length
  if (region) {
    const s = all.findIndex((l) => new RegExp(`#\\s?region ${region}\\b`).test(l))
    if (s < 0) {
      fail(where, `region "${region}" not found in ${file}`)
      return undefined
    }
    const e = all.findIndex((l, i) => i > s && /#\s?endregion\b/.test(l))
    start = s + 1
    end = e < 0 ? all.length : e
  }
  // Keep real file line numbers: count marker lines as they appear in the file.
  const lines = all.slice(start, end)
  if (lines.some(isMarker)) fail(where, `nested region markers inside ${file}#${region}`)
  const ext = file.split('.').pop() ?? ''
  return { raw: lines.join('\n'), startLine: start + 1, language: EXT_LANG[ext] ?? 'text' }
}

// ---------------------------------------------------------------- sources & glossary

const sources = new Map<string, Source>()
for (const s of parseWith(z.array(sourceSchema), readJson(join(CONTENT, 'sources', 'sources.json')), 'content/sources/sources.json') ?? []) {
  if (sources.has(s.id)) fail('sources.json', `duplicate id ${s.id}`)
  sources.set(s.id, s)
}
const glossary = parseWith(glossarySchema, readJson(join(CONTENT, 'glossary.json')), 'content/glossary.json') ?? []
const glossaryIds = new Set(glossary.map((g) => g.id))

// ---------------------------------------------------------------- markdown

type MdNode = {
  type: string
  name?: string
  attributes?: Record<string, string | null | undefined>
  children?: MdNode[]
  value?: string
  lang?: string | null
  meta?: string | null
  depth?: number
  data?: Record<string, unknown>
}

function frontMatter(src: string, where: string) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(src)
  if (!m) {
    fail(where, 'missing front matter')
    return { fields: {} as Record<string, string>, body: src }
  }
  const fields: Record<string, string> = {}
  for (const line of m[1]!.split('\n')) {
    if (!line.trim()) continue
    const i = line.indexOf(':')
    if (i < 0) fail(where, `bad front matter line: ${line}`)
    else fields[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return { fields, body: src.slice(m[0].length) }
}

const htmlProcessor = unified().use(remarkRehype).use(rehypeStringify)
// remark-rehype drops raw HTML nodes by default (allowDangerousHtml is off).
const toHtml = (children: MdNode[]) => String(htmlProcessor.stringify(htmlProcessor.runSync({ type: 'root', children } as never) as never))

const textOf = (n: MdNode): string => (n.value ?? '') + (n.children ?? []).map(textOf).join('')

type Ctx = {
  where: string
  lang: Lang
  lesson?: LessonMeta
  quizzes: Map<string, Quiz>
  /** Structure fingerprint used to compare TH and EN. */
  shape: string[]
  usedSources: Set<string>
  plain: string[]
}

/** Turns inline directives into links; rejects anything unknown. */
function inline(node: MdNode, ctx: Ctx) {
  if (node.type === 'html') fail(ctx.where, `raw HTML is not allowed: ${node.value}`)
  if (node.type === 'textDirective') {
    const id = node.attributes?.id ?? ''
    if (node.name === 'term') {
      if (!glossaryIds.has(id)) fail(ctx.where, `unknown glossary term "${id}"`)
      node.data = { hName: 'a', hProperties: { href: `/${ctx.lang}/glossary#${id}`, className: ['term'], 'data-term': id } }
    } else if (node.name === 'src') {
      if (!sources.has(id)) fail(ctx.where, `unknown source "${id}"`)
      else if (ctx.lesson && !ctx.lesson.sources.some((s) => s.sourceId === id)) fail(ctx.where, `source "${id}" used but not listed in lesson.json`)
      ctx.usedSources.add(id)
      node.data = { hName: 'a', hProperties: { href: sources.get(id)?.url, className: ['cite'], rel: 'noopener', target: '_blank', 'data-source': id } }
    } else {
      fail(ctx.where, `unknown inline directive :${node.name}`)
    }
  }
  if (node.type === 'link') {
    const url = (node as { url?: string }).url ?? ''
    if (url.startsWith('/') && !url.startsWith(`/${ctx.lang}/`)) fail(ctx.where, `internal link must keep language prefix: ${url}`)
    if (url.startsWith('http')) node.data = { hProperties: { rel: 'noopener', target: '_blank' } }
  }
  node.children?.forEach((c) => inline(c, ctx))
}

function quizBlock(id: string, ctx: Ctx): QuizBlock | undefined {
  const q = ctx.quizzes.get(id)
  if (!q) {
    fail(ctx.where, `unknown quiz "${id}"`)
    return undefined
  }
  const L = ctx.lang
  ctx.plain.push(q.question[L])
  return {
    type: 'quiz',
    id: q.id,
    kind: q.kind,
    question: q.question[L],
    ...(q.code ? { code: codeBlock(q.code.source, q.code.language, { kind: 'partial' }) } : {}),
    options: q.options.map((o) => ({ id: o.id, label: o.label[L], why: o.why[L], correct: o.correct })),
    hints: [q.hints[0][L], q.hints[1][L]],
  }
}

function blocks(nodes: MdNode[], ctx: Ctx): Block[] {
  const out: Block[] = []
  let pending: MdNode[] = []
  const flush = () => {
    if (pending.length) out.push({ type: 'html', html: toHtml(pending) })
    pending = []
  }
  for (const node of nodes) {
    if (node.type === 'code') {
      flush()
      const meta = Object.fromEntries((node.meta ?? '').split(/\s+/).filter(Boolean).map((kv) => kv.split('=') as [string, string]))
      const kind = meta.kind ? codeKind.safeParse(meta.kind) : undefined
      if (kind && !kind.success) fail(ctx.where, `bad code kind ${meta.kind}`)
      ctx.shape.push(`fence:${node.lang}`)
      out.push(codeBlock(node.value ?? '', node.lang ?? 'text', { kind: kind?.success ? kind.data : 'partial', label: meta.label?.replaceAll('_', ' ') }))
      continue
    }
    if (node.type === 'leafDirective') {
      flush()
      const a = node.attributes ?? {}
      if (node.name === 'code') {
        const file = a.file ?? ''
        const ex = ctx.lesson?.examples.find((e) => file.startsWith(e.file) || e.file === file)
        if (ctx.lesson && !ex) fail(ctx.where, `code file ${file} is not listed in lesson.json examples`)
        const r = exampleRegion(file, a.region ?? undefined, ctx.where)
        const kind = codeKind.safeParse(a.kind ?? 'runs')
        if (!kind.success) fail(ctx.where, `bad code kind ${a.kind}`)
        ctx.shape.push(`code:${file}#${a.region ?? ''}`)
        if (r) out.push(codeBlock(r.raw, r.language, { kind: kind.success ? kind.data : 'runs', label: a.label ?? undefined, file, startLine: r.startLine }))
      } else if (node.name === 'quiz') {
        ctx.shape.push(`quiz:${a.id}`)
        const q = quizBlock(a.id ?? '', ctx)
        if (q) out.push(q)
      } else if (node.name === 'lab') {
        ctx.shape.push(`lab:${a.id}`)
        if (ctx.lesson && ctx.lesson.labId !== a.id) fail(ctx.where, `lab "${a.id}" does not match lesson.json labId`)
        out.push({ type: 'lab', labId: a.id ?? '' })
      } else fail(ctx.where, `unknown block directive ::${node.name}`)
      continue
    }
    if (node.type === 'containerDirective') {
      flush()
      if (node.name === 'os') {
        const os = node.attributes?.name as 'macos' | 'windows' | 'linux'
        if (!['macos', 'windows', 'linux'].includes(os)) fail(ctx.where, `bad os ${os}`)
        ctx.shape.push(`os:${os}`)
        const prev = out.at(-1)
        const tab = { os, blocks: blocks(node.children ?? [], ctx) }
        if (prev?.type === 'os') prev.tabs.push(tab)
        else out.push({ type: 'os', tabs: [tab] })
      } else if (node.name === 'note' || node.name === 'warn' || node.name === 'sim' || node.name === 'deep') {
        ctx.shape.push(`callout:${node.name}`)
        out.push({ type: 'callout', tone: node.name, blocks: blocks(node.children ?? [], ctx) })
      } else fail(ctx.where, `unknown container :::${node.name}`)
      continue
    }
    inline(node, ctx)
    ctx.plain.push(textOf(node))
    pending.push(node)
  }
  flush()
  return out
}

function parseLessonMd(file: string, ctx: Ctx) {
  const src = readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
  const { fields, body } = frontMatter(src, ctx.where)
  const tree = unified().use(remarkParse).use(remarkGfm).use(remarkDirective).parse(body) as unknown as MdNode
  const steps: Step[] = []
  for (const node of tree.children ?? []) {
    if (node.type === 'containerDirective' && node.name === 'step') {
      const id = node.attributes?.id ?? ''
      if (!/^[a-z0-9-]+$/.test(id)) fail(ctx.where, `step needs an id: :::step{#id}`)
      const children = [...(node.children ?? [])]
      const head = children[0]
      if (head?.type !== 'heading' || head.depth !== 2) fail(ctx.where, `step ${id} must start with a level-2 heading`)
      else children.shift()
      ctx.shape.push(`step:${id}`)
      const title = head ? textOf(head) : id
      ctx.plain.push(title)
      steps.push({ id, title, blocks: blocks(children, ctx) })
    } else if (node.type !== 'yaml') {
      fail(ctx.where, `content outside a :::step block (${node.type})`)
    }
  }
  return { fields, steps }
}

// ---------------------------------------------------------------- lessons

const curriculum = parseWith(curriculumSchema, readJson(join(CONTENT, 'curriculum.json')), 'content/curriculum.json')
const manifest: ManifestLesson[] = []
const docs: LessonDoc[] = []
const searchDocs: Record<Lang, SearchDoc[]> = { th: [], en: [] }
const allQuizIds = new Set<string>()

for (const track of TRACKS) {
  const trackDir = join(CONTENT, track)
  if (!existsSync(trackDir)) continue
  for (const lessonDir of readdirSync(trackDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const dir = join(trackDir, lessonDir.name)
    const where = rel(dir)
    const meta = parseWith(lessonSchema, readJson(join(dir, 'lesson.json')), `${where}/lesson.json`)
    if (!meta) continue
    if (meta.id !== lessonDir.name) fail(where, `folder name must equal lesson id ${meta.id}`)
    if (meta.track !== track) fail(where, `track mismatch`)
    for (const ex of meta.examples) if (!existsSync(join(ROOT, ex.file))) fail(where, `example ${ex.file} missing`)
    for (const s of meta.sources) if (!sources.has(s.sourceId)) fail(where, `unknown source ${s.sourceId}`)

    const quizzes = new Map<string, Quiz>()
    const quizFile = join(dir, 'quizzes.json')
    if (existsSync(quizFile)) {
      for (const q of parseWith(z.array(quizSchema), readJson(quizFile), `${where}/quizzes.json`) ?? []) {
        if (allQuizIds.has(q.id)) fail(where, `duplicate quiz id ${q.id}`)
        allQuizIds.add(q.id)
        quizzes.set(q.id, q)
      }
    }
    if (!quizzes.has(meta.quizId)) fail(where, `quizId ${meta.quizId} not found in quizzes.json`)

    const byLang = {} as Record<Lang, { doc: LessonDoc; shape: string[]; plain: string[]; keywords: string[] }>
    for (const lang of LANGS) {
      const file = join(dir, `${lang}.md`)
      if (!existsSync(file)) {
        fail(where, `missing ${lang}.md`)
        continue
      }
      const ctx: Ctx = { where: `${where}/${lang}.md`, lang, lesson: meta, quizzes, shape: [], usedSources: new Set(), plain: [] }
      const { fields, steps } = parseLessonMd(file, ctx)
      if (!fields.title || !fields.summary) fail(ctx.where, 'front matter needs title and summary')
      const objectives = meta.objectives.map((id) => {
        const text = fields[`objective.${id}`]
        if (!text) fail(ctx.where, `objective.${id} missing`)
        return { id, text: text ?? id }
      })
      for (const s of meta.sources) if (!ctx.usedSources.has(s.sourceId)) warnings.push(`${ctx.where}: source ${s.sourceId} listed but never cited inline`)
      const srcRefs: SourceRef[] = meta.sources.map(({ sourceId, supports }) => ({ ...sources.get(sourceId)!, supports }))
      const doc: LessonDoc = { id: meta.id, track, lang, title: fields.title ?? meta.id, summary: fields.summary ?? '', objectives, steps, sources: srcRefs }
      byLang[lang] = { doc, shape: ctx.shape, plain: ctx.plain, keywords: (fields.keywords ?? '').split(',').map((k) => k.trim()).filter(Boolean) }
    }
    const th = byLang.th
    const en = byLang.en
    if (th && en && th.shape.join('|') !== en.shape.join('|')) {
      const i = th.shape.findIndex((s, k) => s !== en.shape[k])
      fail(where, `TH and EN structure differ at #${i}: th=${th.shape[i]} en=${en.shape[i]}`)
    }
    if (!th || !en) continue
    // `(?<![.\w])` lets real identifiers such as Go's context.TODO() through.
    if (meta.status === 'verified' && /(?<![.\w])(TODO|TBD|lorem ipsum)\b/i.test(th.plain.join(' ') + en.plain.join(' '))) fail(where, 'placeholder text in a verified lesson')

    docs.push(th.doc, en.doc)
    manifest.push({
      id: meta.id,
      track,
      number: meta.number,
      level: meta.level,
      status: meta.status,
      minutes: meta.minutes,
      prerequisites: meta.prerequisites,
      needsLocalTools: meta.needsLocalTools,
      ...(meta.labId ? { labId: meta.labId } : {}),
      ...(meta.reviewCaseId ? { reviewCaseId: meta.reviewCaseId } : {}),
      title: { th: th.doc.title, en: en.doc.title },
      summary: { th: th.doc.summary, en: en.doc.summary },
      steps: th.doc.steps.map((s, i) => ({ id: s.id, title: { th: s.title, en: en.doc.steps[i]?.title ?? s.id } })),
    })

    if (meta.status !== 'verified') continue
    // Both languages' keywords are indexed so "borrow" finds the Thai page and vice versa.
    const keys = [...th.keywords, ...en.keywords]
    for (const lang of LANGS) {
      const { doc } = byLang[lang]
      const other = byLang[lang === 'th' ? 'en' : 'th'].doc
      searchDocs[lang].push({
        href: `/learn/${track}/${meta.id}`,
        kind: 'lesson',
        title: doc.title,
        context: doc.summary,
        keys: [...keys, ...codeTokens(byLang[lang].plain.join(' '))],
        words: [...new Set([...words(doc.title), ...words(other.title), ...words(doc.summary), ...keys.flatMap(words)])],
      })
      doc.steps.forEach((step, i) => {
        const otherStep = other.steps[i]
        searchDocs[lang].push({
          href: `/learn/${track}/${meta.id}#${step.id}`,
          kind: 'step',
          title: `${doc.title} · ${step.title}`,
          context: step.title,
          keys: [],
          words: [...new Set([...words(step.title), ...words(otherStep?.title ?? '')])],
        })
      })
    }
  }
}

// Prerequisites must exist and form a DAG.
const lessonKey = (l: { track: string; id: string }) => `${l.track}/${l.id}`
const known = new Map(manifest.map((l) => [lessonKey(l), l]))
for (const l of manifest) for (const p of l.prerequisites) if (!known.has(p)) fail(lessonKey(l), `prerequisite ${p} does not exist (write "${p}" as track/lesson-id)`)
{
  const state = new Map<string, 'visiting' | 'done'>()
  const visit = (k: string, path: string[]) => {
    if (state.get(k) === 'done') return
    if (state.get(k) === 'visiting') return fail(k, `prerequisite cycle: ${[...path, k].join(' → ')}`)
    state.set(k, 'visiting')
    for (const p of known.get(k)?.prerequisites ?? []) visit(p, [...path, k])
    state.set(k, 'done')
  }
  for (const k of known.keys()) visit(k, [])
}

// Lessons may only embed labs that exist in the registry (the allow-list).
{
  const registry = readFileSync(join(ROOT, 'src', 'features', 'labs', 'registry.ts'), 'utf8')
  const labIds = new Set([...registry.matchAll(/^\s*'?([a-z0-9-]+)'?:\s*lazy\(/gm)].map((m) => m[1]))
  for (const l of manifest) if (l.labId && !labIds.has(l.labId)) fail(lessonKey(l), `lab "${l.labId}" is not registered in src/features/labs/registry.ts`)
}

// Every authored lesson must be part of the curriculum plan, at the same number.
for (const l of manifest) {
  const planned = curriculum?.[l.track]?.find((p) => p.id === l.id)
  if (!planned) fail(lessonKey(l), 'not listed in content/curriculum.json')
  else if (planned.number !== l.number || planned.level !== l.level) fail(lessonKey(l), 'number/level differ from curriculum.json')
}

// ---------------------------------------------------------------- review cases

const reviewCases: ReviewCase[] = []

/** Minimal LCS line diff; review files are short. */
function lineDiff(a: string[], b: string[]): { kind: ReviewLine['kind']; old?: number; new?: number; text: string }[] {
  const n = a.length
  const m = b.length
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
  const out: ReturnType<typeof lineDiff> = []
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) out.push({ kind: 'same', old: ++i, new: ++j, text: a[i - 1]! })
    // On ties prefer the deletion, so removed lines are listed before their replacement.
    else if (j < m && (i >= n || dp[i]![j + 1]! > dp[i + 1]![j]!)) out.push({ kind: 'add', new: ++j, text: b[j - 1]! })
    else out.push({ kind: 'del', old: ++i, text: a[i - 1]! })
  }
  return out
}

const reviewDir = join(CONTENT, 'review')
if (existsSync(reviewDir)) {
  for (const d of readdirSync(reviewDir, { withFileTypes: true }).filter((x) => x.isDirectory())) {
    const dir = join(reviewDir, d.name)
    const where = rel(dir)
    const c = parseWith(reviewCaseSchema, readJson(join(dir, 'case.json')), `${where}/case.json`)
    if (!c) continue
    if (c.id !== d.name) fail(where, 'folder name must equal id')
    const read = (f: string) => readFileSync(join(dir, f), 'utf8').replaceAll('\r\n', '\n').replace(/\n+$/, '').split('\n')
    const before = read(c.before)
    const after = read(c.after)
    const ops = lineDiff(before, after)
    const hlAfter = highlightLines(after.join('\n'), c.language)
    const hlBefore = highlightLines(before.join('\n'), c.language)
    const diff: ReviewLine[] = ops.map((o) => ({
      kind: o.kind,
      ...(o.old ? { old: o.old } : {}),
      ...(o.new ? { new: o.new } : {}),
      raw: o.text,
      html: (o.new ? hlAfter[o.new - 1] : hlBefore[(o.old ?? 1) - 1]) ?? escapeHtml(o.text),
    }))
    for (const k of c.keyLines) if (k > after.length) fail(where, `keyLine ${k} beyond file length ${after.length}`)
    for (const mc of c.modelComments) if (mc.line > after.length) fail(where, `model comment line ${mc.line} beyond file`)
    for (const s of c.sources) if (!sources.has(s)) fail(where, `unknown source ${s}`)
    const missing = c.missingTest
      ? { label: c.missingTest.label, code: codeBlock(readFileSync(join(dir, c.missingTest.file), 'utf8').replaceAll('\r\n', '\n'), c.missingTest.language, { kind: c.testStatus === 'not-run' ? 'partial' : 'runs', file: rel(join(dir, c.missingTest.file)) }) }
      : undefined
    reviewCases.push({
      id: c.id,
      track: c.track,
      title: c.title,
      rule: c.rule,
      authorNote: c.authorNote,
      file: c.file,
      diff,
      expectedDecision: c.expectedDecision,
      keyLines: c.keyLines,
      explanation: c.explanation,
      evidence: c.evidence,
      ...(missing ? { missingTest: missing } : {}),
      testStatus: c.testStatus,
      modelComments: c.modelComments,
      ...(c.labLink ? { labLink: c.labLink } : {}),
      sources: c.sources.map((id) => ({ ...sources.get(id)!, supports: [] })),
    })
    for (const lang of LANGS) {
      searchDocs[lang].push({
        href: `/review/${c.id}`,
        kind: 'review',
        title: c.title[lang],
        context: c.rule[lang],
        keys: [],
        words: [...new Set([...words(c.title.th), ...words(c.title.en), ...words(c.rule[lang])])],
      })
    }
  }
}
for (const l of manifest) if (l.reviewCaseId && !reviewCases.some((r) => r.id === l.reviewCaseId)) fail(lessonKey(l), `review case ${l.reviewCaseId} missing`)

// ---------------------------------------------------------------- glossary + labs in search

for (const g of glossary) {
  for (const lang of LANGS) {
    searchDocs[lang].push({
      href: `/glossary#${g.id}`,
      kind: 'glossary',
      title: g[lang].term,
      context: g[lang].def,
      keys: [g.th.term, g.en.term, ...g.aliases],
      words: [...new Set([...words(g.th.term), ...words(g.en.term), ...g.aliases.flatMap(words)])],
    })
  }
}
const labs = parseWith(
  z.array(z.object({ href: z.string(), title: z.object({ th: z.string(), en: z.string() }), keys: z.array(z.string()) })),
  readJson(join(CONTENT, 'labs.json')),
  'content/labs.json',
)
for (const lab of labs ?? []) {
  for (const lang of LANGS) {
    searchDocs[lang].push({ href: lab.href, kind: 'lab', title: lab.title[lang], context: '', keys: lab.keys, words: [...new Set([...words(lab.title.th), ...words(lab.title.en), ...lab.keys.flatMap(words)])] })
  }
}

// ---------------------------------------------------------------- report & write

for (const w of warnings) console.warn(`warn  ${w}`)
if (errors.length) {
  for (const e of errors) console.error(`error ${e}`)
  console.error(`\n${errors.length} content error(s).`)
  process.exit(1)
}

const verified = manifest.filter((l) => l.status === 'verified').length
console.log(`content ok · ${manifest.length} lessons (${verified} verified) · ${reviewCases.length} review cases · ${glossary.length} terms · ${sources.size} sources`)

if (!CHECK_ONLY) {
  rmSync(OUT, { recursive: true, force: true })
  const write = (file: string, data: unknown) => {
    mkdirSync(dirname(join(OUT, file)), { recursive: true })
    writeFileSync(join(OUT, file), JSON.stringify(data))
  }
  write('manifest.json', manifest.sort((a, b) => a.track.localeCompare(b.track) || a.number - b.number))
  write('curriculum.json', curriculum)
  for (const d of docs) write(`lessons/${d.lang}/${d.track}--${d.id}.json`, d)
  for (const r of reviewCases) write(`review/${r.id}.json`, r)
  write('review-index.json', reviewCases.map((r) => ({ id: r.id, track: r.track, title: r.title, expectedDecision: r.expectedDecision })))
  write('glossary.json', glossary)
  for (const lang of LANGS) write(`search-${lang}.json`, searchDocs[lang])
}
