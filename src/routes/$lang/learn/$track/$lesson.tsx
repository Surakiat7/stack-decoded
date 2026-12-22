import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Blocks } from '~/features/reader/blocks'
import { TermPopover } from '~/features/reader/term-popover'
import { progress, useProgress } from '~/features/progress/store'
import { findLesson, lessonKey, loadLesson, neighbours } from '~/lib/content/registry'
import type { LessonDoc } from '~/lib/content/types'
import { isLang, pick, useLang, useT } from '~/lib/i18n'
import { useHydrated } from '~/lib/hooks'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/learn/$track/$lesson')({
  // Lab state (scenario, step, mode…) lives in the query; anything malformed falls back inside the lab.
  validateSearch: (s: Record<string, unknown>) => {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(s)) if (typeof v === 'string' || typeof v === 'number') out[k] = String(v).slice(0, 40)
    return out
  },
  loader: async ({ params }) => {
    const meta = findLesson(params.track, params.lesson)
    if (!meta || meta.status !== 'verified' || !isLang(params.lang)) throw notFound()
    const doc = await loadLesson(params.lang, params.track, params.lesson)
    if (!doc) throw notFound()
    return { doc }
  },
  head: ({ loaderData, params }) => {
    if (!loaderData || !isLang(params.lang)) return {}
    const { doc } = loaderData
    return seo({ lang: params.lang, path: `/learn/${doc.track}/${doc.id}`, title: doc.title, description: doc.summary })
  },
  component: LessonPage,
})

type Mode = 'quick' | 'deep'
const MODE_KEY = 'sd:reading-mode'

function LessonPage() {
  const { doc } = Route.useLoaderData()
  const T = useT()
  const lang = useLang()
  const key = lessonKey(doc)
  const meta = findLesson(doc.track, doc.id)!
  const { prev, next } = neighbours(doc.track, doc.id)
  const hydrated = useHydrated()
  const p = useProgress()
  const status = p.lessons[key]
  const [active, setActive] = useState(doc.steps[0]?.id ?? '')
  const [mode, setMode] = useState<Mode>('deep')
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const drawerBtn = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const m = localStorage.getItem(MODE_KEY)
      if (m === 'quick' || m === 'deep') setMode(m)
    } catch {
      // default stays
    }
  }, [])

  // The active section is the last one whose heading has scrolled under the header.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = doc.steps[0]?.id ?? ''
      for (const s of doc.steps) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= 140) current = s.id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [doc])

  useEffect(() => {
    if (active) progress.visit(key, active)
  }, [active, key])

  // Opening a lesson with #step should land on it even after client navigation.
  useEffect(() => {
    const h = window.location.hash.slice(1)
    if (h) document.getElementById(h)?.scrollIntoView()
  }, [doc.id])

  function chooseMode(m: Mode) {
    setMode(m)
    try {
      localStorage.setItem(MODE_KEY, m)
    } catch {
      // ignore
    }
  }

  const toc = (onNavigate?: () => void, collapsible = false) => (
    <nav className="toc" aria-label={T.lesson_contents()}>
      <div className="toc-head">
        {!(collapsible && collapsed) && (
          <p className="meta" style={{ margin: 0 }}>
            {T.lesson_contents()}
          </p>
        )}
        {collapsible && (
          <button type="button" className="btn btn-quiet" aria-expanded={!collapsed} aria-label={T.lesson_contents()} onClick={() => setCollapsed((c) => !c)}>
            <span aria-hidden="true">{collapsed ? '☰' : '«'}</span>
          </button>
        )}
      </div>
      <div className="toc-body">
        <ol>
          {doc.steps.map((s, i) => {
            const marked = p.bookmarks.some((b) => b.lesson === key && b.step === s.id)
            return (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={hydrated && active === s.id ? 'true' : undefined} onClick={onNavigate}>
                  <span className="meta">{String(i + 1).padStart(2, '0')} </span>
                  {s.title}
                  {marked && <span className="bm"> ●</span>}
                </a>
              </li>
            )
          })}
          <li>
            <a href="#sources" onClick={onNavigate}>
              {T.lesson_sources()}
            </a>
          </li>
        </ol>
      </div>
    </nav>
  )

  return (
    <div className={`reader${collapsed ? ' toc-collapsed' : ''} ${hydrated && mode === 'quick' ? 'mode-quick' : ''}`}>
      <aside>{toc(undefined, true)}</aside>

      <article className="reader-main" ref={mainRef}>
        <header className="lesson-head">
          <p className="eyebrow">
            <Link to="/$lang/learn/$track" params={{ lang, track: doc.track }}>
              {doc.track.toUpperCase()} {meta.level}
            </Link>{' '}
            · {String(meta.number).padStart(2, '0')}
          </p>
          <h1>{doc.title}</h1>
          <p className="lead">{doc.summary}</p>
          <p className="meta">{T.lesson_reading_time({ reading: String(meta.minutes.reading), practice: String(meta.minutes.practice) })}</p>
          <div className="lesson-tools">
            <button ref={drawerBtn} type="button" className="btn mobile-toc-btn" aria-expanded={drawer} onClick={() => setDrawer(true)}>
              ☰ {T.lesson_contents()}
            </button>
            <div className="segment" role="group" aria-label={T.lesson_mode_label()}>
              <button type="button" aria-pressed={hydrated ? mode === 'quick' : false} onClick={() => chooseMode('quick')}>
                {T.lesson_mode_quick()}
              </button>
              <button type="button" aria-pressed={hydrated ? mode === 'deep' : true} onClick={() => chooseMode('deep')}>
                {T.lesson_mode_deep()}
              </button>
            </div>
            {/* Status chips stay empty in the prerendered page; filled from this browser after hydration. */}
            <span className="status-dots" aria-live="polite">
              {status?.read && <span className="on">✓ {T.lesson_status_read()}</span>}
              {status?.tried && <span className="on">✓ {T.lesson_status_tried()}</span>}
              {status?.passed && <span className="on">✓ {T.lesson_status_passed()}</span>}
            </span>
          </div>
        </header>

        <section className="objectives" aria-labelledby="obj-title">
          <h2 id="obj-title" style={{ fontSize: '1rem' }}>
            {T.lesson_objectives()}
          </h2>
          <ul>
            {doc.objectives.map((o) => (
              <li key={o.id}>{o.text}</li>
            ))}
          </ul>
        </section>

        {doc.steps.map((s, i) => {
          const marked = p.bookmarks.some((b) => b.lesson === key && b.step === s.id)
          return (
            <section key={s.id} id={s.id} className={`step${hydrated && active === s.id ? ' is-active' : ''}`} aria-labelledby={`${s.id}-h`}>
              <div className="step-head">
                <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
                <h2 id={`${s.id}-h`}>{s.title}</h2>
                <button type="button" className="btn btn-quiet" aria-pressed={marked} onClick={() => progress.toggleBookmark(key, s.id)} title={marked ? T.lesson_bookmarked() : T.lesson_bookmark()}>
                  <span aria-hidden="true">{marked ? '★' : '☆'}</span>
                  <span className="sr-only">{marked ? T.lesson_bookmarked() : T.lesson_bookmark()}</span>
                </button>
              </div>
              <Blocks blocks={s.blocks} ctx={{ lessonKey: key, stepId: s.id }} />
            </section>
          )
        })}

        <Sources doc={doc} />

        <div className="lesson-foot">
          <button type="button" className="btn btn-primary" aria-pressed={!!status?.read} onClick={() => progress.mark(key, 'read')}>
            {status?.read ? `✓ ${T.lesson_marked_read()}` : T.lesson_mark_read()}
          </button>
          <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {prev && (
              <Link className="btn" to="/$lang/learn/$track/$lesson" params={{ lang, track: prev.track, lesson: prev.id }}>
                ← {pick(prev.title, lang)}
              </Link>
            )}
            {next && (
              <Link className="btn" to="/$lang/learn/$track/$lesson" params={{ lang, track: next.track, lesson: next.id }}>
                {pick(next.title, lang)} →
              </Link>
            )}
          </span>
        </div>
      </article>

      {drawer && (
        <TocDrawer
          onClose={() => {
            setDrawer(false)
            drawerBtn.current?.focus()
          }}
        >
          {toc(() => setDrawer(false))}
        </TocDrawer>
      )}
      <TermPopover container={mainRef} />
    </div>
  )
}

/** Modal side panel: traps focus, closes on Escape or scrim click, returns focus to the opener. */
function TocDrawer({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const T = useT()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.querySelector<HTMLElement>('a, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>('a, button')]
        const first = f[0]
        const last = f.at(-1)
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="toc-drawer" role="dialog" aria-modal="true" aria-label={T.lesson_contents()}>
        <button type="button" className="btn" onClick={onClose} style={{ marginBottom: 12 }}>
          {T.nav_close()}
        </button>
        {children}
      </div>
    </>
  )
}

function Sources({ doc }: { doc: LessonDoc }) {
  const T = useT()
  return (
    <section id="sources" className="step sources" aria-labelledby="sources-h">
      <h2 id="sources-h">{T.lesson_sources()}</h2>
      <ol>
        {doc.sources.map((s) => (
          <li key={s.id} id={`src-${s.id}`}>
            <a href={s.url} target="_blank" rel="noopener">
              {s.title} · {s.section}
            </a>
            <span className="meta">
              {s.publisher}
              {s.version ? ` · ${s.version}` : ''} · {s.checkedAt ? T.lesson_checked({ date: s.checkedAt }) : T.lesson_unchecked()}
            </span>
            <span className="meta">{s.supports.join(' · ')}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
