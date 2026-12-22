import { Link, createFileRoute } from '@tanstack/react-router'
import { reviewIndex, trackById } from '~/lib/content/registry'
import { isLang, pick, t, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/review/')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return seo({ lang, path: '/review', title: T.review_title(), description: T.review_lead() })
  },
  component: ReviewIndex,
})

function ReviewIndex() {
  const T = useT()
  const lang = useLang()
  return (
    <div className="page-narrow">
      <h1>{T.review_title()}</h1>
      <p className="lead">{T.review_lead()}</p>
      <p className="meta">{T.review_privacy()}</p>
      <h2 style={{ marginTop: 32 }}>{T.review_cases()}</h2>
      <ol className="track-toc">
        {reviewIndex.map((r, i) => (
          <li key={r.id} style={{ gridTemplateColumns: '48px minmax(0, 1fr) auto' }}>
            <span className="num">{String(i + 1).padStart(2, '0')}</span>
            <h3>
              <Link to="/$lang/review/$case" params={{ lang, case: r.id }}>
                {pick(r.title, lang)}
              </Link>
            </h3>
            <span className="meta">{pick(trackById(r.track)!.name, lang)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
