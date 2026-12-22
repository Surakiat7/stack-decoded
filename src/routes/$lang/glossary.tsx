import { createFileRoute } from '@tanstack/react-router'
import { Page, PageHeader } from '~/components/layout'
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
    <Page width="prose">
      <PageHeader title={T.glossary_title()} lead={T.glossary_lead()} />
      <dl className="border-t border-input">
        {sorted.map((g) => (
          <div key={g.id} id={g.id} className="scroll-mt-24 border-b py-5 target:bg-accent/60 target:px-3">
            <dt className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-heading">{g[lang].term}</span>
              <span lang={other} className="text-meta">
                {g[other].term}
              </span>
            </dt>
            <dd className="mt-1 text-subtle">{g[lang].def}</dd>
          </div>
        ))}
      </dl>
    </Page>
  )
}
