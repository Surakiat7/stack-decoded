import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, BookmarkCheck, CircleAlert, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Page, PageHeader, Section } from '~/components/layout'
import { StatusBadges } from '~/components/status-badges'
import { progress, useProgress } from '~/features/progress/store'
import { findLessonByKey } from '~/lib/content/registry'
import { isLang, pick, t, useLang, useT } from '~/lib/i18n'
import { useHydrated } from '~/lib/hooks'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/saved')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    const base = seo({ lang, path: '/saved', title: T.saved_title(), description: T.saved_lead() })
    return { ...base, meta: [...base.meta, { name: 'robots', content: 'noindex' }] }
  },
  component: Saved,
})

const rowLink = 'group flex items-center gap-3 py-4 transition-colors hover:bg-muted/60 sm:px-2'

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

  const stepTitle = (key: string, step: string) => {
    const m = findLessonByKey(key)
    const s = m?.steps.find((x) => x.id === step)
    return m ? `${pick(m.title, lang)}${s ? ` · ${pick(s.title, lang)}` : ''}` : key
  }

  return (
    <Page width="prose">
      <PageHeader title={T.saved_title()} lead={T.saved_lead()} />
      {/* Personal data never reaches the prerendered HTML. */}
      {hydrated && empty && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
          <p className="flex-1">{T.saved_empty()}</p>
          <Button asChild>
            <Link to="/$lang/learn/$track" params={{ lang, track: 'rust' }}>
              {T.home_start_rust()}
              <ArrowRight />
            </Link>
          </Button>
        </div>
      )}

      {hydrated && lessons.length > 0 && (
        <Section id="progress" title={T.saved_progress()}>
          <ul className="border-t border-input">
            {lessons.map(({ key, st, meta }) => (
              <li key={key} className="border-b">
                <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: meta!.track, lesson: meta!.id }} hash={st.lastStep} className={`${rowLink} flex-wrap`}>
                  <span className="min-w-0 flex-1 font-medium group-hover:underline group-hover:underline-offset-4">{pick(meta!.title, lang)}</span>
                  <StatusBadges st={st} />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {hydrated && p.bookmarks.length > 0 && (
        <Section id="bookmarks" title={T.saved_bookmarks()}>
          <ul className="border-t border-input">
            {p.bookmarks.map((b) => {
              const m = findLessonByKey(b.lesson)
              return m ? (
                <li key={`${b.lesson}#${b.step}`} className="border-b">
                  <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: m.track, lesson: m.id }} hash={b.step} className={rowLink}>
                    <BookmarkCheck aria-hidden className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 group-hover:underline group-hover:underline-offset-4">{stepTitle(b.lesson, b.step)}</span>
                  </Link>
                </li>
              ) : null
            })}
          </ul>
        </Section>
      )}

      {hydrated && p.mistakes.length > 0 && (
        <Section id="mistakes" title={T.saved_mistakes()} description={T.saved_mistakes_hint()}>
          <ul className="border-t border-input">
            {p.mistakes.map((m) => {
              const l = findLessonByKey(m.lesson)
              return l ? (
                <li key={m.quiz} className="border-b">
                  <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: l.track, lesson: l.id }} hash={m.step} className={rowLink}>
                    <CircleAlert aria-hidden className="size-4 shrink-0 text-warning" />
                    <span className="min-w-0 flex-1 group-hover:underline group-hover:underline-offset-4">{stepTitle(m.lesson, m.step)}</span>
                  </Link>
                </li>
              ) : null
            })}
          </ul>
        </Section>
      )}

      {hydrated && !empty && (
        <div className="mt-16 border-t pt-8">
          <Button
            variant={confirm ? 'destructive' : 'outline'}
            onClick={() => {
              if (!confirm) return setConfirm(true)
              progress.reset()
              setConfirm(false)
            }}
          >
            <Trash2 />
            {confirm ? T.saved_clear_confirm() : T.saved_clear()}
          </Button>
        </div>
      )}
    </Page>
  )
}
