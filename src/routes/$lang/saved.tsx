import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { progress, useProgress } from '~/features/progress/store'
import { findLessonByKey } from '~/lib/content/registry'
import { isLang, pick, t, useLang, useT } from '~/lib/i18n'
import { useHydrated } from '~/lib/hooks'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/saved')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return { ...seo({ lang, path: '/saved', title: T.saved_title(), description: T.saved_lead() }), meta: [...seo({ lang, path: '/saved', title: T.saved_title(), description: T.saved_lead() }).meta, { name: 'robots', content: 'noindex' }] }
  },
  component: Saved,
})

function Saved() {
  const T = useT()
  const lang = useLang()
  const hydrated = useHydrated()
  const p = useProgress()
  const [confirm, setConfirm] = useState(false)
  const lessons = Object.entries(p.lessons)
    .map(([key, st]) => ({ key, st, meta: findLessonByKey(key) }))
    .filter((x) => x.meta)
  const empty = !lessons.length && !p.bookmarks.length && !p.mistakes.length

  // Personal data never reaches the prerendered HTML; show a neutral state until hydrated.
  if (!hydrated) {
    return (
      <div className="page-narrow">
        <h1>{T.saved_title()}</h1>
        <p className="lead">{T.saved_lead()}</p>
      </div>
    )
  }

  const stepTitle = (key: string, step: string) => {
    const m = findLessonByKey(key)
    const s = m?.steps.find((x) => x.id === step)
    return m ? `${pick(m.title, lang)}${s ? ` · ${pick(s.title, lang)}` : ''}` : key
  }

  return (
    <div className="page-narrow">
      <h1>{T.saved_title()}</h1>
      <p className="lead">{T.saved_lead()}</p>
      {empty && (
        <p>
          {T.saved_empty()}{' '}
          <Link to="/$lang/learn/$track" params={{ lang, track: 'rust' }}>
            {T.home_start_rust()}
          </Link>
        </p>
      )}

      {lessons.length > 0 && (
        <section>
          <h2>{T.saved_progress()}</h2>
          <ul className="results">
            {lessons.map(({ key, st, meta }) => (
              <li key={key}>
                <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: meta!.track, lesson: meta!.id }} hash={st.lastStep}>
                  {pick(meta!.title, lang)}
                </Link>
                <p className="status-dots">
                  <span className={st.read ? 'on' : ''}>{st.read ? '✓' : '○'} {T.lesson_status_read()}</span>
                  <span className={st.tried ? 'on' : ''}>{st.tried ? '✓' : '○'} {T.lesson_status_tried()}</span>
                  <span className={st.passed ? 'on' : ''}>{st.passed ? '✓' : '○'} {T.lesson_status_passed()}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.bookmarks.length > 0 && (
        <section>
          <h2>{T.saved_bookmarks()}</h2>
          <ul className="results">
            {p.bookmarks.map((b) => {
              const m = findLessonByKey(b.lesson)
              return m ? (
                <li key={`${b.lesson}#${b.step}`}>
                  <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: m.track, lesson: m.id }} hash={b.step}>
                    {stepTitle(b.lesson, b.step)}
                  </Link>
                </li>
              ) : null
            })}
          </ul>
        </section>
      )}

      {p.mistakes.length > 0 && (
        <section>
          <h2>{T.saved_mistakes()}</h2>
          <p className="meta">{T.saved_mistakes_hint()}</p>
          <ul className="results">
            {p.mistakes.map((m) => {
              const l = findLessonByKey(m.lesson)
              return l ? (
                <li key={m.quiz}>
                  <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: l.track, lesson: l.id }} hash={m.step}>
                    {stepTitle(m.lesson, m.step)}
                  </Link>
                </li>
              ) : null
            })}
          </ul>
        </section>
      )}

      {!empty && (
        <p style={{ marginTop: 32 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!confirm) return setConfirm(true)
              progress.reset()
              setConfirm(false)
            }}
          >
            {confirm ? T.saved_clear_confirm() : T.saved_clear()}
          </button>
        </p>
      )}
    </div>
  )
}
