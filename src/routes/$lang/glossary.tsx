import { createFileRoute } from '@tanstack/react-router'
import { loadGlossary } from '~/lib/content/registry'
import { isLang, t, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/glossary')({
  loader: async () => ({ entries: await loadGlossary() }),
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return seo({ lang, path: '/glossary', title: T.glossary_title(), description: T.glossary_lead() })
  },
  component: Glossary,
})

function Glossary() {
  const T = useT()
  const lang = useLang()
  const other = lang === 'th' ? 'en' : 'th'
  const { entries } = Route.useLoaderData()
  const sorted = [...entries].sort((a, b) => a[lang].term.localeCompare(b[lang].term, lang))
  return (
    <div className="page-narrow glossary">
      <h1>{T.glossary_title()}</h1>
      <p className="lead">{T.glossary_lead()}</p>
      <dl>
        {sorted.map((g) => (
          <div key={g.id}>
            <dt id={g.id}>
              {g[lang].term}
              <small lang={other}>{g[other].term}</small>
            </dt>
            <dd>{g[lang].def}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
