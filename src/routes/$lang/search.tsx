import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { loadSearchIndex } from '~/lib/content/registry'
import type { SearchDoc } from '~/lib/content/types'
import { search } from '~/lib/search/search'
import { isLang, t, useLang, useT } from '~/lib/i18n'
import { useHydrated } from '~/lib/hooks'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/search')({
  validateSearch: (s: Record<string, unknown>) => (typeof s.q === 'string' ? { q: s.q.slice(0, 120) } : {}) as { q?: string },
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return { ...seo({ lang, path: '/search', title: T.search_title(), description: T.search_label() }) }
  },
  component: SearchPage,
})

const KIND = { lesson: 'search_kind_lesson', step: 'search_kind_step', glossary: 'search_kind_glossary', review: 'search_kind_review', lab: 'search_kind_lab' } as const

function SearchPage() {
  const T = useT()
  const lang = useLang()
  const hydrated = useHydrated()
  const { q = '' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [text, setText] = useState('')
  const [docs, setDocs] = useState<SearchDoc[] | null>(null)
  const [failed, setFailed] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // The index is a lazy chunk: it loads only when someone opens search.
  const load = () => {
    setFailed(false)
    loadSearchIndex(lang)
      .then(setDocs)
      .catch(() => setFailed(true))
  }
  useEffect(load, [lang])
  useEffect(() => {
    if (hydrated) setText(q)
  }, [hydrated, q])
  useEffect(() => {
    input.current?.focus()
  }, [])

  const query = hydrated ? text : ''
  const hits = useMemo(() => (docs && query.trim() ? search(docs, query) : []), [docs, query])

  return (
    <div className="page-narrow">
      <h1>{T.search_title()}</h1>
      <form
        role="search"
        className="search-box"
        onSubmit={(e) => {
          e.preventDefault()
          navigate({ search: { q: text }, replace: true })
        }}
      >
        <label htmlFor="q" className="sr-only">
          {T.search_label()}
        </label>
        <input
          ref={input}
          id="q"
          type="search"
          value={text}
          placeholder={T.search_placeholder()}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value)
            navigate({ search: e.target.value ? { q: e.target.value } : {}, replace: true })
          }}
        />
        <button className="btn btn-primary" type="submit">
          {T.nav_search()}
        </button>
      </form>

      <div aria-live="polite">
        {failed && (
          <p className="banner">
            {T.search_failed()}{' '}
            <button type="button" className="btn" onClick={load}>
              {T.search_retry()}
            </button>
          </p>
        )}
        {!docs && !failed && query && <p className="meta">{T.search_loading()}</p>}
        {docs && query.trim() && hits.length === 0 && (
          <p>
            {T.search_empty({ query })}{' '}
            <Link to="/$lang/glossary" params={{ lang }}>
              {T.nav_glossary()}
            </Link>
          </p>
        )}
        {hits.length > 0 && <p className="meta">{T.search_results({ count: String(hits.length) })}</p>}
      </div>
      <ul className="results">
        {hits.map(({ doc }) => (
          <li key={doc.href}>
            <span className="meta">{T[KIND[doc.kind]]()} · </span>
            <a href={`/${lang}${doc.href}`}>{doc.title}</a>
            {doc.context && doc.context !== doc.title && <p>{doc.context}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
