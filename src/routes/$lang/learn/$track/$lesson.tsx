import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Check, CircleCheck, Clock, ExternalLink, ListTree, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLazySheet } from '~/components/use-lazy-sheet'
import { Breadcrumbs } from '~/components/layout'
import { Segmented } from '~/components/segmented'
import { StatusBadges } from '~/components/status-badges'
import { Blocks } from '~/features/reader/blocks'
import { TermPopover } from '~/features/reader/term-popover'
import { progress, useProgress } from '~/features/progress/store'
import { findLesson, lessonKey, loadLesson, neighbours, trackById } from '~/lib/content/registry'
import type { LessonDoc } from '~/lib/content/types'
import { isLang, pick, useLang, useT } from '~/lib/i18n'
import { useHydrated } from '~/lib/hooks'
import { seo } from '~/lib/seo'
import { cn } from '@/lib/utils'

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
  const track = trackById(doc.track)!
  const { prev, next } = neighbours(doc.track, doc.id)
  const hydrated = useHydrated()
  const p = useProgress()
  const status = p.lessons[key]
  const [active, setActive] = useState(doc.steps[0]?.id ?? '')
  const [mode, setMode] = useState<Mode>('deep')
  const [collapsed, setCollapsed] = useState(false)
  const drawer = useLazySheet({ side: 'left', title: T.lesson_contents() })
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

  const tocList = (onNavigate?: () => void) => (
    <ol className="space-y-0.5">
      {doc.steps.map((s, i) => {
        const marked = p.bookmarks.some((b) => b.lesson === key && b.step === s.id)
        const current = hydrated && active === s.id
        return (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={current ? 'true' : undefined}
              onClick={onNavigate}
              className={cn(
                'flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-[0.9375rem] leading-snug text-subtle transition-colors hover:bg-muted hover:text-foreground',
                current && 'bg-accent font-medium text-foreground',
              )}
            >
              <span className="w-5 shrink-0 font-mono text-[0.8125rem] text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1">{s.title}</span>
              {marked && <BookmarkCheck aria-label={T.lesson_bookmarked()} className="size-4 shrink-0 text-primary" />}
            </a>
          </li>
        )
      })}
      <li>
        <a href="#sources" onClick={onNavigate} className="flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-[0.9375rem] text-subtle hover:bg-muted hover:text-foreground">
          <span className="w-5 shrink-0" />
          {T.lesson_sources()}
        </a>
      </li>
    </ol>
  )

  return (
    <div
      className={cn(
        'mx-auto grid max-w-page gap-10 px-4 py-10 sm:px-6 lg:px-8 lg:py-14',
        collapsed ? 'lg:grid-cols-[2.75rem_minmax(0,1fr)]' : 'lg:grid-cols-[15rem_minmax(0,1fr)]',
        hydrated && mode === 'quick' && 'mode-quick',
      )}
    >
      <aside className="hidden lg:block">
        <nav aria-label={T.lesson_contents()} className="toc sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
          <div className="mb-2 flex items-center justify-between gap-2">
            {!collapsed && <p className="text-label px-3 text-muted-foreground">{T.lesson_contents()}</p>}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-expanded={!collapsed}
              aria-label={T.lesson_contents()}
              title={T.lesson_contents()}
              onClick={() => setCollapsed((c) => !c)}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
          </div>
          {!collapsed && tocList()}
        </nav>
      </aside>

      <article ref={mainRef} className="min-w-0">
        <header className="max-w-prose">
          <Breadcrumbs
            label={T.nav_learn()}
            items={[
              { label: T.learn_title(), to: '/$lang/learn', params: { lang } },
              { label: pick(track.name, lang), to: '/$lang/learn/$track', params: { lang, track: doc.track } },
              { label: `${meta.level} · ${String(meta.number).padStart(2, '0')}` },
            ]}
          />
          <h1 className="text-display">{doc.title}</h1>
          <p className="text-lead mt-4">{doc.summary}</p>
          <p className="text-meta mt-3 inline-flex items-center gap-1.5">
            <Clock aria-hidden className="size-4" />
            {T.lesson_reading_time({ reading: String(meta.minutes.reading), practice: String(meta.minutes.practice) })}
          </p>
          <div className="lesson-tools mt-6 flex flex-wrap items-center gap-3">
            <Button variant="outline" className="mobile-toc-btn lg:hidden" {...drawer.triggerProps}>
              <ListTree />
              {T.lesson_contents()}
            </Button>
            {drawer.render(<nav aria-label={T.lesson_contents()}>{tocList(drawer.close)}</nav>)}
            <Segmented<Mode>
              label={T.lesson_mode_label()}
              value={hydrated ? mode : 'deep'}
              onChange={chooseMode}
              options={[
                { value: 'quick', label: T.lesson_mode_quick() },
                { value: 'deep', label: T.lesson_mode_deep() },
              ]}
            />
            {/* Empty in the prerendered page; filled from this browser after hydration. */}
            <div aria-live="polite">
              <StatusBadges st={status} />
            </div>
          </div>
        </header>

        <section aria-labelledby="obj-title" className="mt-10 max-w-prose rounded-xl border bg-card p-5 sm:p-6">
          <h2 id="obj-title" className="text-label text-muted-foreground">
            {T.lesson_objectives()}
          </h2>
          <ul className="mt-3 space-y-2">
            {doc.objectives.map((o) => (
              <li key={o.id} className="flex gap-3">
                <Check aria-hidden className="mt-1.5 size-4 shrink-0 text-primary" />
                <span>{o.text}</span>
              </li>
            ))}
          </ul>
        </section>

        {doc.steps.map((s, i) => {
          const marked = p.bookmarks.some((b) => b.lesson === key && b.step === s.id)
          return (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="mt-16 scroll-mt-24 border-t pt-10">
              <div className="mb-6 flex max-w-prose items-start gap-3">
                <span className="mt-1.5 font-mono text-sm text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                <h2 id={`${s.id}-h`} className="text-title flex-1">
                  {s.title}
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mt-1.5"
                  aria-pressed={marked}
                  aria-label={marked ? T.lesson_bookmarked() : T.lesson_bookmark()}
                  title={marked ? T.lesson_bookmarked() : T.lesson_bookmark()}
                  onClick={() => progress.toggleBookmark(key, s.id)}
                >
                  {marked ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
                </Button>
              </div>
              <Blocks blocks={s.blocks} ctx={{ lessonKey: key, stepId: s.id }} />
            </section>
          )
        })}

        <Sources doc={doc} />

        <footer className="mt-16 flex max-w-prose flex-wrap items-center justify-between gap-4 border-t border-input pt-8">
          <Button variant={status?.read ? 'outline' : 'default'} aria-pressed={!!status?.read} onClick={() => progress.mark(key, 'read')}>
            {status?.read ? <CircleCheck /> : <Check />}
            {status?.read ? T.lesson_marked_read() : T.lesson_mark_read()}
          </Button>
          <div className="flex flex-wrap gap-3">
            {prev && (
              <Button asChild variant="outline">
                <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: prev.track, lesson: prev.id }}>
                  <ArrowLeft />
                  {pick(prev.title, lang)}
                </Link>
              </Button>
            )}
            {next && (
              <Button asChild variant="outline">
                <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: next.track, lesson: next.id }}>
                  {pick(next.title, lang)}
                  <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </footer>
      </article>
      <TermPopover container={mainRef} />
    </div>
  )
}

function Sources({ doc }: { doc: LessonDoc }) {
  const T = useT()
  return (
    <section id="sources" aria-labelledby="sources-h" className="mt-16 max-w-prose scroll-mt-24 border-t pt-10">
      <h2 id="sources-h" className="text-title mb-6">
        {T.lesson_sources()}
      </h2>
      <ol className="space-y-4">
        {doc.sources.map((s, i) => (
          <li key={s.id} id={`src-${s.id}`} className="flex gap-3">
            <span className="w-5 shrink-0 font-mono text-sm leading-7 text-muted-foreground">{i + 1}</span>
            <div className="min-w-0">
              <a href={s.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">
                {s.title} · {s.section}
                <ExternalLink aria-hidden className="size-3.5" />
              </a>
              <p className="text-meta">
                {s.publisher}
                {s.version ? ` · ${s.version}` : ''} · {s.checkedAt ? T.lesson_checked({ date: s.checkedAt }) : T.lesson_unchecked()}
              </p>
              <p className="text-meta">{s.supports.join(' · ')}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
