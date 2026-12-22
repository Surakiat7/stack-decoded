import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Page, Section } from '~/components/layout'
import { TrackToc } from '~/components/track-toc'
import { LabSlot } from '~/features/labs/lab-slot'
import { useProgress } from '~/features/progress/store'
import { findLessonByKey, published } from '~/lib/content/registry'
import { isLang, pick, t, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    return seo({ lang, path: '/', title: 'Stack Decoded', description: t(lang).site_description() })
  },
  component: Home,
})

const rowLink =
  'group grid gap-x-8 gap-y-1 py-5 transition-colors hover:bg-muted/60 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-baseline sm:px-2'

function Home() {
  const T = useT()
  const lang = useLang()
  const paths = [
    { to: '/$lang/learn' as const, title: T.home_path_learn(), desc: T.home_path_learn_desc() },
    { to: '/$lang/search' as const, title: T.home_path_stuck(), desc: T.home_path_stuck_desc() },
    { to: '/$lang/review' as const, title: T.home_path_review(), desc: T.home_path_review_desc() },
  ]
  return (
    <Page>
      <Resume />
      <section aria-labelledby="home-title" className="max-w-prose">
        <h1 id="home-title" className="text-display">
          {T.home_title()}
        </h1>
        <p className="text-lead mt-4">{T.home_lead()}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/$lang/lab/task-claim" params={{ lang }}>
              {T.home_open_lab()}
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/$lang/learn/$track" params={{ lang, track: 'rust' }}>
              {T.home_start_rust()}
            </Link>
          </Button>
        </div>
      </section>

      {/* The lab itself is the hero image: it can be stepped through right here. */}
      <LabSlot labId="task-claim" />

      <Section id="paths" title={T.home_paths_title()}>
        <ul className="border-t border-input">
          {paths.map((p) => (
            <li key={p.to} className="border-b">
              <Link to={p.to} params={{ lang }} className={rowLink}>
                <span className="text-heading group-hover:underline group-hover:underline-offset-4">{p.title}</span>
                <span className="text-subtle">{p.desc}</span>
                <ArrowRight aria-hidden className="hidden size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="tracks" title={T.home_tracks_title()} description={T.home_tracks_note()}>
        <TrackToc />
      </Section>
    </Page>
  )
}

/** "Pick up where you left off" — only after hydration, from this browser's progress. */
function Resume() {
  const T = useT()
  const lang = useLang()
  const p = useProgress()
  if (!p.last) return null
  const lesson = findLessonByKey(p.last.lesson)
  if (!lesson || !published.includes(lesson)) return null
  const step = lesson.steps.find((s) => s.id === p.last!.step)
  return (
    <aside aria-label={T.home_resume_title()} className="mb-10 flex max-w-prose flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
      <History aria-hidden className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-meta">{T.home_resume_title()}</p>
        <p className="truncate font-medium">
          {pick(lesson.title, lang)}
          {step && ` · ${pick(step.title, lang)}`}
        </p>
      </div>
      <Button asChild variant="outline">
        <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: lesson.track, lesson: lesson.id }} hash={p.last.step}>
          {T.home_resume_go()}
          <ArrowRight />
        </Link>
      </Button>
    </aside>
  )
}
