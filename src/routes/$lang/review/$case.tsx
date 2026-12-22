import { useEffect, useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { CodeBlock } from '~/features/reader/code-block'
import { drafts } from '~/features/progress/store'
import { loadReview, trackById } from '~/lib/content/registry'
import type { ReviewCase } from '~/lib/content/types'
import { isLang, pick, useLang, useT, type Lang } from '~/lib/i18n'
import { seo } from '~/lib/seo'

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
    <div className="page">
      <p className="eyebrow">
        <Link to="/$lang/review" params={{ lang }}>
          {T.review_title()}
        </Link>{' '}
        · {pick(trackById(rc.track)!.name, lang)}
      </p>
      <h1>{pick(rc.title, lang)}</h1>
      <p className="meta">{T.review_privacy()}</p>

      <div className="review-layout">
        <div>
          <section className="review-brief">
            <h2 style={{ fontSize: '1.05rem' }}>{T.review_rule()}</h2>
            <p>{pick(rc.rule, lang)}</p>
            <h2 style={{ fontSize: '1.05rem' }}>{T.review_author_note()}</h2>
            <blockquote style={{ margin: '0 0 1em', paddingLeft: 14, borderLeft: '3px solid var(--rule-strong)', color: 'var(--ink-2)' }}>{pick(rc.authorNote, lang)}</blockquote>
          </section>

          <div className="diff" role="region" aria-label={`${T.review_diff()} · ${rc.file}`}>
            <div className="diff-head">
              {T.review_diff()} · {rc.file}
            </div>
            <div className="diff-body">
              {rc.diff.map((line, i) => {
                const n = line.new
                const c = n ? d.comments[n] : undefined
                const isKey = d.submitted && n !== undefined && rc.keyLines.includes(n)
                const sign = line.kind === 'add' ? '+' : line.kind === 'del' ? '−' : ' '
                const signText = line.kind === 'add' ? T.review_line_added() : line.kind === 'del' ? T.review_line_removed() : T.review_line_unchanged()
                return (
                  <div key={i}>
                    <div className={`diff-row ${line.kind}${c ? ' has-comment' : ''}${isKey ? ' key-line' : ''}`}>
                      <span className="n" aria-hidden="true">
                        {line.old ?? ''}
                      </span>
                      {n !== undefined && !d.submitted ? (
                        <button type="button" className="n" aria-label={T.review_add_comment({ line: String(n) })} aria-expanded={open === n} onClick={() => setOpen(open === n ? null : n)}>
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
                      />
                    )}
                    {n !== undefined && c && open !== n && (
                      <div className="line-comment">
                        <span className={`sev sev-${c.severity}`}>{c.severity}</span> {c.text}
                      </div>
                    )}
                    {d.submitted &&
                      n !== undefined &&
                      rc.modelComments
                        .filter((m) => m.line === n)
                        .map((m) => (
                          <div key={m.line + m.severity} className="line-comment" style={{ background: '#eef5f1' }}>
                            <span className={`sev sev-${m.severity}`}>{m.severity}</span> {lang === 'th' ? m.th : m.en}
                          </div>
                        ))}
                  </div>
                )
              })}
            </div>
          </div>
          <p className="meta">{T.review_draft_saved()}</p>
        </div>

        <aside className="review-panel" aria-label={T.review_decision()}>
          {!d.submitted ? (
            <>
              <fieldset>
                <legend>{T.review_decision()}</legend>
                {(['approve', 'question', 'request-changes'] as const).map((k) => (
                  <label key={k} className="choice">
                    <input type="radio" name="decision" checked={d.decision === k} onChange={() => (update({ ...d, decision: k }), setNudge(false))} />
                    {decisionLabel[k]}
                  </label>
                ))}
              </fieldset>
              <label htmlFor="reason" style={{ fontWeight: 600 }}>
                {T.review_reason()}
              </label>
              <textarea id="reason" value={d.reason} onChange={(e) => update({ ...d, reason: e.target.value })} />
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => {
                  if (!d.decision) return setNudge(true)
                  update({ ...d, submitted: true })
                  setOpen(null)
                }}
              >
                {T.review_submit()}
              </button>
              {nudge && (
                <p className="meta" role="alert">
                  {T.review_need_decision()}
                </p>
              )}
              <details className="rubric" style={{ marginTop: 16 }} open>
                <summary style={{ fontWeight: 600, cursor: 'pointer' }}>{T.review_rubric()}</summary>
                <p className="meta">{T.review_rubric_note()}</p>
                <ul style={{ paddingLeft: '1.2em' }}>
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
    </div>
  )
}

function CommentEditor({
  lang,
  line,
  initial,
  sevLabel,
  onSave,
  onRemove,
}: {
  lang: Lang
  line: number
  initial?: { severity: Severity; text: string }
  sevLabel: Record<Severity, string>
  onSave: (v: { severity: Severity; text: string }) => void
  onRemove: () => void
}) {
  const T = useT()
  const [severity, setSeverity] = useState<Severity>(initial?.severity ?? 'question')
  const [text, setText] = useState(initial?.text ?? '')
  return (
    <div className="line-comment" lang={lang}>
      <label>
        {T.review_severity()}{' '}
        <select value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>
          {(Object.keys(sevLabel) as Severity[]).map((s) => (
            <option key={s} value={s}>
              {sevLabel[s]}
            </option>
          ))}
        </select>
      </label>
      <textarea aria-label={T.review_add_comment({ line: String(line) })} placeholder={T.review_comment_placeholder()} value={text} autoFocus onChange={(e) => setText(e.target.value)} />
      <span style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-primary" onClick={() => onSave({ severity, text: text.trim() || '—' })}>
          {T.review_comment_save()}
        </button>
        {initial && (
          <button type="button" className="btn" onClick={onRemove}>
            {T.review_comment_remove()}
          </button>
        )}
      </span>
    </div>
  )
}

function Result({ rc, d, hit, decisionLabel, onReset }: { rc: ReviewCase; d: Draft; hit: number; decisionLabel: Record<Decision, string>; onReset: () => void }) {
  const T = useT()
  const match = d.decision === rc.expectedDecision
  const [self, setSelf] = useState<Record<string, number>>({})
  const dims = [T.review_rub_rule(), T.review_rub_path(), T.review_rub_proof(), T.review_rub_fix(), T.review_rub_comm()]
  return (
    <div aria-live="polite">
      <h2 style={{ fontSize: '1.1rem' }}>{T.review_result()}</h2>
      <p className="meta" style={{ margin: 0 }}>
        {T.review_machine()}
      </p>
      <p style={{ margin: '4px 0' }}>
        {T.review_expected({ decision: decisionLabel[rc.expectedDecision] })} — <b className={`verdict ${match ? 'ok' : 'no'}`}>{match ? T.review_match() : T.review_mismatch()}</b>
      </p>
      <p>{T.review_key_lines({ hit: String(hit), total: String(rc.keyLines.length) })}</p>
      <div className="rubric">
        <p className="meta" style={{ margin: 0 }}>
          {T.review_self()}
        </p>
        <table>
          <tbody>
            {dims.map((label) => (
              <tr key={label}>
                <th scope="row" style={{ fontWeight: 400 }}>
                  {label}
                </th>
                <td>
                  <select aria-label={label} value={self[label] ?? ''} onChange={(e) => setSelf({ ...self, [label]: Number(e.target.value) })}>
                    <option value="">–</option>
                    <option value="0">0</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn" style={{ marginTop: 12 }} onClick={onReset}>
        {T.review_reset()}
      </button>
    </div>
  )
}

function Answer({ rc, lang }: { rc: ReviewCase; lang: Lang }) {
  const T = useT()
  const statusLabel = { 'ran-in-ci': T.review_test_ci(), 'recorded-locally': T.review_test_local(), 'not-run': T.review_test_notrun() }[rc.testStatus]
  return (
    <section className="answer" aria-labelledby="answer-h">
      <h2 id="answer-h">{T.review_result()}</h2>
      <p style={{ maxWidth: 'var(--measure)' }}>{pick(rc.explanation, lang)}</p>

      <h3>{T.review_evidence()}</h3>
      <ul style={{ maxWidth: 'var(--measure)' }}>
        {rc.evidence.map((e, i) => (
          <li key={i}>{pick(e, lang)}</li>
        ))}
      </ul>

      {rc.missingTest && (
        <>
          <h3>
            {T.review_missing_test()} · {pick(rc.missingTest.label, lang)}
          </h3>
          <p className="meta">{statusLabel}</p>
          <CodeBlock block={rc.missingTest.code} />
        </>
      )}

      <h3>{T.review_model_comments()}</h3>
      {rc.modelComments.map((m) => (
        <div key={m.line + m.severity} className="model-comment">
          <p className="meta">
            L{m.line} · <span className={`sev sev-${m.severity}`}>{m.severity}</span>
          </p>
          <p lang="th">{m.th}</p>
          <p lang="en" className="en">
            {m.en}
          </p>
        </div>
      ))}

      {rc.labLink && (
        <p>
          <a href={`/${lang}${rc.labLink}`}>{T.review_try_lab()} →</a>
        </p>
      )}

      <h3>{T.lesson_sources()}</h3>
      <ul>
        {rc.sources.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener">
              {s.title} · {s.section}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
