import { createFileRoute } from '@tanstack/react-router'
import { isLang, t, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'
import { TrackToc } from '~/components/track-toc'

export const Route = createFileRoute('/$lang/learn/')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return seo({ lang, path: '/learn', title: T.learn_title(), description: T.learn_lead() })
  },
  component: Learn,
})

function Learn() {
  const T = useT()
  return (
    <div className="page">
      <h1>{T.learn_title()}</h1>
      <p className="lead">{T.learn_lead()}</p>
      <p className="meta">{T.home_tracks_note()}</p>
      <TrackToc />
    </div>
  )
}
