import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowRight, Clock, Laptop, MonitorSmartphone } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CrabMascot } from '~/components/brand'
import { Page, PageHeader, Section } from '~/components/layout'
import { useProgress } from '~/features/progress/store'
import { StatusBadges } from '~/components/status-badges'
import { findLessonByKey, lessonKey, trackById, trackLessons, trackMinutes } from '~/lib/content/registry'
import { isLang, pick, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/$lang/learn/$track/')({
  loader: ({ params }) => {
    const track = trackById(params.track)
    if (!track) throw notFound()
    return { trackId: track.id }
  },
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const track = trackById(params.track)
    return track ? seo({ lang, path: `/learn/${track.id}`, title: pick(track.name, lang), description: `${pick(track.tagline, lang)} ${pick(track.project, lang)}` }) : {}
  },
  component: TrackPage,
})

const LEVELS = [101, 201, 301] as const

function TrackPage() {
  const T = useT()
  const lang = useLang()
  const { trackId } = Route.useLoaderData()
  const track = trackById(trackId)!
  const rows = trackLessons(track.id)
  const minutes = trackMinutes(track.id)
  const open = rows.filter((r) => r.lesson?.status === 'verified')
  const first = open[0]?.lesson
  const progress = useProgress()

  return (
    <Page>
      <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <PageHeader
          className="mb-0"
          crumbs={[{ label: T.learn_title(), to: '/$lang/learn', params: { lang } }, { label: pick(track.name, lang) }]}
          crumbsLabel={T.nav_learn()}
          title={pick(track.name, lang)}
          lead={pick(track.tagline, lang)}
          meta={
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>{T.learn_open_count({ open: String(open.length), total: String(rows.length) })}</span>
              {minutes > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock aria-hidden className="size-4" />
                  {T.learn_minutes({ minutes: String(minutes) })}
                </span>
              )}
            </span>
          }
        >
          {first && (
            <Button asChild size="lg">
              <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: track.id, lesson: first.id }}>
                {T.learn_start({ number: String(first.number).padStart(2, '0') })}
                <ArrowRight />
              </Link>
            </Button>
          )}
        </PageHeader>
        {track.mascot && (
          <div className="shrink-0 rounded-xl border bg-card p-6 md:w-64" style={{ background: 'color-mix(in srgb, var(--track-rust) 10%, var(--card))' }}>
            <CrabMascot className="mx-auto w-40" title={lang === 'th' ? 'ปูเสฉวนแบกแล็ปท็อป มาสคอตของเล่ม Rust' : 'A hermit crab carrying a laptop, the Rust book mascot'} />
          </div>
        )}
      </div>

      <Section id="project" title={T.learn_project()}>
        <p className="max-w-prose text-subtle">{pick(track.project, lang)}</p>
      </Section>

      {LEVELS.map((level) => (
        <Section key={level} id={`level-${level}`} title={T[`learn_level_${level}`]()} description={pick(track.roadmap[String(level) as '101'], lang)}>
          <ol className="border-t border-input">
            {rows
              .filter((r) => r.planned.level === level)
              .map(({ planned, lesson }) => {
                const live = lesson?.status === 'verified'
                const st = lesson ? progress.lessons[lessonKey(lesson)] : undefined
                return (
                  <li key={planned.id} className={cn('grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:px-2', !live && 'text-muted-foreground')}>
                    <span className="font-mono text-sm text-muted-foreground">{String(planned.number).padStart(2, '0')}</span>
                    <div className="min-w-0">
                      {live ? (
                        <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: track.id, lesson: planned.id }} className="font-medium underline-offset-4 hover:underline">
                          {pick(lesson!.title, lang)}
                        </Link>
                      ) : (
                        <span>{pick(planned, lang)}</span>
                      )}
                      {live && (
                        <>
                          <p className="mt-1 text-[0.9375rem] text-subtle">{pick(lesson!.summary, lang)}</p>
                          <p className="text-meta mt-2">
                            {T.learn_prereq()}:{' '}
                            {lesson!.prerequisites.length === 0
                              ? T.learn_prereq_none()
                              : lesson!.prerequisites
                                  .map((p) => {
                                    const pre = findLessonByKey(p)
                                    return pre ? pick(pre.title, lang) : p
                                  })
                                  .join(', ')}
                          </p>
                          <div className="mt-2">
                            <StatusBadges st={st} />
                          </div>
                        </>
                      )}
                    </div>
                    <span className="text-meta flex items-center gap-2 sm:justify-end">
                      {live ? (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <Clock aria-hidden className="size-3.5" />
                            {lesson!.minutes.reading + lesson!.minutes.practice} min
                          </span>
                          <span aria-hidden>·</span>
                          <span className="inline-flex items-center gap-1">
                            {lesson!.needsLocalTools ? <Laptop aria-hidden className="size-3.5" /> : <MonitorSmartphone aria-hidden className="size-3.5" />}
                            {lesson!.needsLocalTools ? T.learn_needs_tools() : T.learn_browser_ok()}
                          </span>
                        </>
                      ) : (
                        <Badge variant="outline" className="rounded-full font-normal text-muted-foreground">
                          {lesson ? T.learn_draft() : T.learn_planned()}
                        </Badge>
                      )}
                    </span>
                  </li>
                )
              })}
          </ol>
        </Section>
      ))}
    </Page>
  )
}
