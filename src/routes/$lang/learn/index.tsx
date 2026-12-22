import { createFileRoute } from '@tanstack/react-router'
import { Page, PageHeader } from '~/components/layout'
import { TrackToc } from '~/components/track-toc'
import { isLang, t, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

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
    <Page>
      <PageHeader title={T.learn_title()} lead={T.learn_lead()} meta={T.home_tracks_note()} />
      <TrackToc />
    </Page>
  )
}
