import { useEffect, useState } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowRight, ChevronRight, CircleCheck, CircleX, ExternalLink, MessageSquarePlus, RotateCcw, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { NativeSelect } from '~/components/native-select'
import { Textarea } from '@/components/ui/textarea'
import { Page, PageHeader } from '~/components/layout'
import { CodeBlock } from '~/features/reader/code-block'
import { drafts } from '~/features/progress/store'
import { loadReview, trackById } from '~/lib/content/registry'
import type { ReviewCase } from '~/lib/content/types'
import { isLang, pick, useLang, useT, type Lang } from '~/lib/i18n'
import { seo } from '~/lib/seo'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/$lang/review/$case')({
  loader: async ({ params }) => {
    const rc = await loadReview(params.case)
    if (!rc) throw notFound()
    return { rc }
  },
  head: ({ loaderData, params }) => {
    if (!loaderData || !isLang(params.lang)) return {}
    const { rc } = loaderData
    return seo({ lang: params.lang, path: `/review/${rc.id}`, title: pick(rc.title, params.lang), description: pick(rc.rule, params.lang) })
  },
  component: ReviewPage,
})

type Severity = 'blocker' | 'question' | 'suggestion' | 'nit'
type Decision = ReviewCase['expectedDecision']
type Draft = { comments: Record<number, { severity: Severity; text: string }>; decision: Decision | null; reason: string; submitted: boolean }
const EMPTY: Draft = { comments: {}, decision: null, reason: '', submitted: false }

const SEV_CLASS: Record<Severity, string> = {
  blocker: 'border-destructive/40 text-destructive',
  question: 'border-ring/40 text-ring',
  suggestion: 'border-success/40 text-success',
  nit: 'border-input text-muted-foreground',
}

function SeverityBadge({ s }: { s: Severity }) {
  return (
    <Badge variant="outline" className={cn('rounded-full font-mono text-[0.75rem] font-normal', SEV_CLASS[s])}>
      {s}
    </Badge>
  )
}

function ReviewPage() {
  const { rc } = Route.useLoaderData()
  const T = useT()
  const lang = useLang()
  const key = `review:${rc.id}`
  const [d, setD] = useState<Draft>(EMPTY)
  const [open, setOpen] = useState<number | null>(null)
  const [nudge, setNudge] = useState(false)

  // Drafts survive a language switch in the same tab.
  useEffect(() => setD(drafts.get(key, EMPTY)), [key])
  const update = (next: Draft) => {
    setD(next)
    drafts.set(key, next)
  }

  const decisionLabel: Record<Decision, string> = { approve: T.review_approve(), question: T.review_question(), 'request-changes': T.review_request_changes() }
  const sevLabel: Record<Severity, string> = { blocker: T.review_sev_blocker(), question: T.review_sev_question(), suggestion: T.review_sev_suggestion(), nit: T.review_sev_nit() }
  const hit = rc.keyLines.filter((l) => d.comments[l]).length

  return (
    <Page>
      <PageHeader
        crumbs={[{ label: T.review_title(), to: '/$lang/review', params: { lang } }, { label: pick(trackById(rc.track)!.name, lang) }]}
        crumbsLabel={T.nav_review()}
        title={pick(rc.title, lang)}
        meta={
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck aria-hidden className="size-4" />
            {T.review_privacy()}
          </span>
        }
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <section className="max-w-prose space-y-6">
            <div>
              <h2 className="text-label text-muted-foreground">{T.review_rule()}</h2>
              <p className="mt-1">{pick(rc.rule, lang)}</p>
            </div>
            <div>
              <h2 className="text-label text-muted-foreground">{T.review_author_note()}</h2>
              <p className="mt-2 rounded-xl border bg-muted px-4 py-3 text-subtle">{pick(rc.authorNote, lang)}</p>
            </div>
          </section>

          <div role="region" aria-label={`${T.review_diff()} · ${rc.file}`} className="mt-8 overflow-hidden rounded-xl border bg-card">
            <div className="flex min-h-11 items-center justify-between gap-2 border-b px-4 font-mono text-[0.8125rem] text-muted-foreground">
              <span>{rc.file}</span>
              {!d.submitted && (
                <span className="hidden items-center gap-1.5 font-sans sm:inline-flex">
                  <MessageSquarePlus aria-hidden className="size-4" />
                  {T.review_click_line()}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              {rc.diff.map((line, i) => {
                const n = line.new
                const c = n ? d.comments[n] : undefined
                const isKey = d.submitted && n !== undefined && rc.keyLines.includes(n)
                const sign = line.kind === 'add' ? '+' : line.kind === 'del' ? '−' : ' '
                const signText = line.kind === 'add' ? T.review_line_added() : line.kind === 'del' ? T.review_line_removed() : T.review_line_unchanged()
                return (
                  <div key={i}>
                    <div className={cn('diff-row', line.kind, isKey && 'key-line', c && 'bg-info-soft')}>
                      <span className="n" aria-hidden="true">
                        {line.old ?? ''}
                      </span>
                      {n !== undefined && !d.submitted ? (
                        <button
                          type="button"
                          className="n min-h-7 cursor-pointer text-primary hover:bg-accent focus-visible:bg-accent"
                          aria-label={T.review_add_comment({ line: String(n) })}
                          aria-expanded={open === n}
                          onClick={() => setOpen(open === n ? null : n)}
                        >
                          {n}
                        </button>
                      ) : (
                        <span className="n">{n ?? ''}</span>
                      )}
                      <span className="sign">
                        <span aria-hidden="true">{sign}</span>
                        <span className="sr-only">{signText}</span>
                      </span>
                      <span className="src" dangerouslySetInnerHTML={{ __html: line.html || ' ' }} />
                    </div>
                    {n !== undefined && open === n && !d.submitted && (
                      <CommentEditor
                        lang={lang}
                        line={n}
                        initial={c}
                        sevLabel={sevLabel}
                        onSave={(v) => {
                          update({ ...d, comments: { ...d.comments, [n]: v } })
                          setOpen(null)
                        }}
                        onRemove={() => {
                          const { [n]: _, ...rest } = d.comments
                          update({ ...d, comments: rest })
                          setOpen(null)
                        }}
                        onCancel={() => setOpen(null)}
                      />
                    )}
                    {n !== undefined && c && open !== n && (
                      <div className="flex items-start gap-2 border-y bg-background px-4 py-3 text-[0.9375rem] sm:pl-24">
                        <SeverityBadge s={c.severity} />
                        <span className="min-w-0 flex-1">{c.text}</span>
                      </div>
                    )}
                    {d.submitted &&
                      n !== undefined &&
                      rc.modelComments
                        .filter((m) => m.line === n)
                        .map((m) => (
                          <div key={m.line + m.severity} className="flex items-start gap-2 border-y bg-success-soft px-4 py-3 text-[0.9375rem] sm:pl-24">
                            <SeverityBadge s={m.severity} />
                            <span className="min-w-0 flex-1">{lang === 'th' ? m.th : m.en}</span>
                          </div>
                        ))}
                  </div>
                )
              })}
            </div>
          </div>
          <p className="text-meta mt-3">{T.review_draft_saved()}</p>
        </div>

        <aside aria-label={T.review_decision()} className="rounded-xl border bg-card p-5 lg:sticky lg:top-24">
          {!d.submitted ? (
            <>
              <h2 className="text-heading" id="decision-h">
                {T.review_decision()}
              </h2>
              <RadioGroup
                aria-labelledby="decision-h"
                value={d.decision ?? ''}
                onValueChange={(v) => {
                  update({ ...d, decision: v as Decision })
                  setNudge(false)
                }}
                className="mt-3 gap-1"
              >
                {(['approve', 'question', 'request-changes'] as const).map((k) => (
                  <Label key={k} htmlFor={`dec-${k}`} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-base font-normal hover:bg-muted">
                    <RadioGroupItem id={`dec-${k}`} value={k} />
                    {decisionLabel[k]}
                  </Label>
                ))}
              </RadioGroup>
              <Label htmlFor="reason" className="text-label mt-5 block">
                {T.review_reason()}
              </Label>
              <Textarea id="reason" value={d.reason} onChange={(e) => update({ ...d, reason: e.target.value })} className="mt-2 min-h-24 bg-background text-base" />
              <Button
                className="mt-4 w-full"
                onClick={() => {
                  if (!d.decision) return setNudge(true)
                  update({ ...d, submitted: true })
                  setOpen(null)
                }}
              >
                {T.review_submit()}
              </Button>
              {nudge && (
                <p className="text-meta mt-2" role="alert">
                  {T.review_need_decision()}
                </p>
              )}
              <details className="group mt-5 border-t pt-2" open>
                <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-label">
                  <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
                  {T.review_rubric()}
                </summary>
                <p className="text-meta">{T.review_rubric_note()}</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.9375rem]">
                  <li>{T.review_rub_rule()}</li>
                  <li>{T.review_rub_path()}</li>
                  <li>{T.review_rub_proof()}</li>
                  <li>{T.review_rub_fix()}</li>
                  <li>{T.review_rub_comm()}</li>
                </ul>
              </details>
            </>
          ) : (
            <Result rc={rc} d={d} hit={hit} decisionLabel={decisionLabel} onReset={() => update(EMPTY)} />
          )}
        </aside>
      </div>

      {d.submitted && <Answer rc={rc} lang={lang} />}
    </Page>
  )
}

function CommentEditor({
  lang,
  line,
  initial,
  sevLabel,
  onSave,
  onRemove,
  onCancel,
}: {
  lang: Lang
  line: number
  initial?: { severity: Severity; text: string }
  sevLabel: Record<Severity, string>
  onSave: (v: { severity: Severity; text: string }) => void
  onRemove: () => void
  onCancel: () => void
}) {
  const T = useT()
  const [severity, setSeverity] = useState<Severity>(initial?.severity ?? 'question')
  const [text, setText] = useState(initial?.text ?? '')
  return (
    <div className="space-y-3 border-y bg-background px-4 py-4 sm:pl-24" lang={lang}>
      <div className="flex flex-wrap items-center gap-3">
        <Label htmlFor={`sev-${line}`} className="text-label">
          {T.review_severity()}
        </Label>
        <NativeSelect id={`sev-${line}`} value={severity} onChange={(e) => setSeverity(e.target.value as Severity)} wrapperClassName="min-w-60">
          {(Object.keys(sevLabel) as Severity[]).map((s) => (
            <option key={s} value={s}>
              {sevLabel[s]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <Textarea
        aria-label={T.review_add_comment({ line: String(line) })}
        placeholder={T.review_comment_placeholder()}
        value={text}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        className="min-h-24 bg-card text-base"
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onSave({ severity, text: text.trim() || '—' })}>{T.review_comment_save()}</Button>
        {initial ? (
          <Button variant="outline" onClick={onRemove}>
            {T.review_comment_remove()}
          </Button>
        ) : (
          <Button variant="ghost" onClick={onCancel}>
            {T.nav_close()}
          </Button>
        )}
      </div>
    </div>
  )
}

function Result({ rc, d, hit, decisionLabel, onReset }: { rc: ReviewCase; d: Draft; hit: number; decisionLabel: Record<Decision, string>; onReset: () => void }) {
  const T = useT()
  const match = d.decision === rc.expectedDecision
  const [self, setSelf] = useState<Record<string, string>>({})
  const dims = [T.review_rub_rule(), T.review_rub_path(), T.review_rub_proof(), T.review_rub_fix(), T.review_rub_comm()]
  return (
    <div aria-live="polite">
      <h2 className="text-heading">{T.review_result()}</h2>
      <p className="text-label mt-4 text-muted-foreground">{T.review_machine()}</p>
      <p className="mt-1">{T.review_expected({ decision: decisionLabel[rc.expectedDecision] })}</p>
      <p className={cn('verdict text-label mt-1 inline-flex items-center gap-1.5', match ? 'text-success' : 'text-destructive')}>
        {match ? <CircleCheck aria-hidden className="size-4" /> : <CircleX aria-hidden className="size-4" />}
        {match ? T.review_match() : T.review_mismatch()}
      </p>
      <p className="mt-2 text-[0.9375rem]">{T.review_key_lines({ hit: String(hit), total: String(rc.keyLines.length) })}</p>

      <p className="text-label mt-5 text-muted-foreground">{T.review_self()}</p>
      <ul className="mt-2 divide-y">
        {dims.map((label) => (
          <li key={label} className="flex items-center justify-between gap-3 py-2 text-[0.9375rem]">
            <span>{label}</span>
            <NativeSelect aria-label={label} controlSize="sm" value={self[label] ?? ''} onChange={(e) => setSelf({ ...self, [label]: e.target.value })} wrapperClassName="w-20">
              <option value="">–</option>
              {['0', '1', '2'].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </NativeSelect>
          </li>
        ))}
      </ul>
      <Button variant="outline" className="mt-5 w-full" onClick={onReset}>
        <RotateCcw />
        {T.review_reset()}
      </Button>
    </div>
  )
}

function Answer({ rc, lang }: { rc: ReviewCase; lang: Lang }) {
  const T = useT()
  const statusLabel = { 'ran-in-ci': T.review_test_ci(), 'recorded-locally': T.review_test_local(), 'not-run': T.review_test_notrun() }[rc.testStatus]
  return (
    <section aria-labelledby="answer-h" className="mt-16 border-t border-input pt-10">
      <h2 id="answer-h" className="text-title">
        {T.review_result()}
      </h2>
      <p className="mt-4 max-w-prose">{pick(rc.explanation, lang)}</p>

      <h3 className="text-heading mt-10">{T.review_evidence()}</h3>
      <ul className="mt-3 max-w-prose list-disc space-y-2 pl-5">
        {rc.evidence.map((e, i) => (
          <li key={i}>{pick(e, lang)}</li>
        ))}
      </ul>

      {rc.missingTest && (
        <>
          <h3 className="text-heading mt-10">
            {T.review_missing_test()} · {pick(rc.missingTest.label, lang)}
          </h3>
          <p className="text-meta mt-1">{statusLabel}</p>
          <CodeBlock block={rc.missingTest.code} />
        </>
      )}

      <h3 className="text-heading mt-10">{T.review_model_comments()}</h3>
      <ul className="mt-3 max-w-prose space-y-3">
        {rc.modelComments.map((m) => (
          <li key={m.line + m.severity} className="rounded-xl border bg-card p-4">
            <p className="flex items-center gap-2">
              <span className="font-mono text-sm text-muted-foreground">L{m.line}</span>
              <SeverityBadge s={m.severity} />
            </p>
            <p lang="th" className="mt-2">
              {m.th}
            </p>
            <p lang="en" className="mt-2 text-subtle">
              {m.en}
            </p>
          </li>
        ))}
      </ul>

      {rc.labLink && (
        <Button asChild variant="outline" className="mt-8">
          <a href={`/${lang}${rc.labLink}`}>
            {T.review_try_lab()}
            <ArrowRight />
          </a>
        </Button>
      )}

      <h3 className="text-heading mt-10">{T.lesson_sources()}</h3>
      <ul className="mt-3 space-y-2">
        {rc.sources.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline">
              {s.title} · {s.section}
              <ExternalLink aria-hidden className="size-3.5" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
