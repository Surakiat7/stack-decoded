import { Link, createFileRoute } from '@tanstack/react-router'
import { LabSlot } from '~/features/labs/lab-slot'
import { useProgress } from '~/features/progress/store'
import { findLessonByKey, published } from '~/lib/content/registry'
import { TrackToc } from '~/components/track-toc'
import { isLang, pick, t, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    return seo({ lang, path: '/', title: 'Stack Decoded', description: t(lang).site_description() })
  },
  component: Home,
})

function Home() {
  const T = useT()
  const lang = useLang()
  return (
    <div className="page">
      <Resume />
      <section className="hero" aria-labelledby="home-title">
        <div className="hero-text">
          <p className="eyebrow">{T.home_eyebrow()}</p>
          <h1 id="home-title">{T.home_title()}</h1>
          <p className="lead">{T.home_lead()}</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/$lang/lab/task-claim" params={{ lang }}>
              {T.home_open_lab()}
            </Link>
            <Link className="btn" to="/$lang/learn/$track" params={{ lang, track: 'rust' }}>
              {T.home_start_rust()}
            </Link>
          </div>
        </div>
        {/* The lab itself is the hero image: it can be stepped through right here. */}
        <LabSlot labId="task-claim" />
      </section>

      <nav className="paths" aria-label={T.home_paths_title()}>
        <Link to="/$lang/learn" params={{ lang }}>
          <h3>{T.home_path_learn()}</h3>
          <p>{T.home_path_learn_desc()}</p>
        </Link>
        <Link to="/$lang/search" params={{ lang }}>
          <h3>{T.home_path_stuck()}</h3>
          <p>{T.home_path_stuck_desc()}</p>
        </Link>
        <Link to="/$lang/review" params={{ lang }}>
          <h3>{T.home_path_review()}</h3>
          <p>{T.home_path_review_desc()}</p>
        </Link>
      </nav>

      <section style={{ marginTop: 56 }} aria-labelledby="tracks-title">
        <h2 id="tracks-title">{T.home_tracks_title()}</h2>
        <p className="meta">{T.home_tracks_note()}</p>
        <TrackToc />
      </section>
    </div>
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
    <aside className="resume" aria-label={T.home_resume_title()}>
      <p className="meta" style={{ margin: 0 }}>
        {T.home_resume_title()}
      </p>
      <Link to="/$lang/learn/$track/$lesson" params={{ lang, track: lesson.track, lesson: lesson.id }} hash={p.last.step}>
        {T.home_resume_cta({ step: `${pick(lesson.title, lang)}${step ? ` · ${pick(step.title, lang)}` : ''}` })}
      </Link>
    </aside>
  )
}
