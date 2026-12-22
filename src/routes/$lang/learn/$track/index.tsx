import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { CrabMascot } from '~/components/brand'
import { useProgress } from '~/features/progress/store'
import { findLessonByKey, lessonKey, trackById, trackLessons, trackMinutes } from '~/lib/content/registry'
import { isLang, pick, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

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
  const first = rows.find((r) => r.lesson?.status === 'verified')?.lesson
  const progress = useProgress()

  return (
    <div className="page">
      <p className="eyebrow">
        <Link to="/$lang/learn" params={{ lang }}>
          {T.learn_title()}
        </Link>
      </p>
      <div className={track.mascot ? 'mascot-cover' : undefined} style={{ marginBottom: 24 }}>
        {track.mascot && <CrabMascot title={lang === 'th' ? 'ปูเสฉวนแบกแล็ปท็อป มาสคอตของเล่ม Rust' : 'A hermit crab carrying a laptop, the Rust book mascot'} />}
        <div>
          <h1 style={{ marginBottom: 6 }}>{pick(track.name, lang)}</h1>
          <p className="lead" style={{ margin: 0 }}>
            {pick(track.tagline, lang)}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', maxWidth: 980 }}>
        <section>
          <h2 style={{ fontSize: '1rem' }}>{T.learn_project()}</h2>
          <p>{pick(track.project, lang)}</p>
        </section>
        <section>
          <h2 style={{ fontSize: '1rem' }}>{T.learn_open_count({ open: String(rows.filter((r) => r.lesson?.status === 'verified').length), total: String(rows.length) })}</h2>
          <p className="meta">
            {minutes > 0 && T.learn_minutes({ minutes: String(minutes) })}
            {minutes > 0 && ' · '}
            {T.home_tracks_note()}
          </p>
          {first && (
            <Link className="btn btn-primary" to="/$lang/learn/$track/$lesson" params={{ lang, track: track.id, lesson: first.id }}>
              {T.learn_start({ number: String(first.number).padStart(2, '0') })}
            </Link>
          )}
        </section>
      </div>

      <div className="levels">
        {LEVELS.map((level) => (
          <section key={level} className="level" aria-labelledby={`lv-${level}`}>
            <h2 id={`lv-${level}`}>{T[`learn_level_${level}`]()}</h2>
            <p style={{ color: 'var(--ink-2)', maxWidth: 'var(--measure)' }}>{pick(track.roadmap[String(level) as '101'], lang)}</p>
            <ol className="lesson-list">
              {rows
                .filter((r) => r.planned.level === level)
                .map(({ planned, lesson }) => {
                  const num = String(planned.number).padStart(2, '0')
                  const live = lesson?.status === 'verified'
                  const st = lesson ? progress.lessons[lessonKey(lesson)] : undefined
                  return (
                    <li key={planned.id} className={live ? undefined : 'planned'}>
                      <span className="meta">{num}</span>
                      <span>
                        {live ? (
                          <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: track.id, lesson: planned.id }}>
                            {pick(lesson!.title, lang)}
                          </Link>
                        ) : (
                          pick(planned, lang)
                        )}
                      </span>
                      <span className="meta">
                        {live
                          ? `${lesson!.minutes.reading + lesson!.minutes.practice} min · ${lesson!.needsLocalTools ? T.learn_needs_tools() : T.learn_browser_ok()}`
                          : lesson
                            ? T.learn_draft()
                            : T.learn_planned()}
                      </span>
                      {live && (
                        <>
                          <p className="summary">{pick(lesson!.summary, lang)}</p>
                          <p className="summary">
                            <span className="meta">
                              {T.learn_prereq()}:{' '}
                              {lesson!.prerequisites.length === 0
                                ? T.learn_prereq_none()
                                : lesson!.prerequisites.map((p) => {
                                    const pre = findLessonByKey(p)
                                    return pre ? pick(pre.title, lang) : p
                                  }).join(', ')}
                            </span>
                            {st && (
                              <span className="status-dots" style={{ marginLeft: 12 }}>
                                <span className={st.read ? 'on' : ''}>{st.read ? '✓' : '○'} {T.lesson_status_read()}</span>
                                <span className={st.tried ? 'on' : ''}>{st.tried ? '✓' : '○'} {T.lesson_status_tried()}</span>
                                <span className={st.passed ? 'on' : ''}>{st.passed ? '✓' : '○'} {T.lesson_status_passed()}</span>
                              </span>
                            )}
                          </p>
                        </>
                      )}
                    </li>
                  )
                })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
