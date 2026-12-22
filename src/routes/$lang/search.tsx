import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { LoaderCircle, RotateCcw, Search as SearchIcon, SearchX } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Page, PageHeader } from '~/components/layout'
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
    return seo({ lang, path: '/search', title: T.search_title(), description: T.search_label() })
  },
  component: SearchPage,
})

const KIND = { lesson: 'search_kind_lesson', step: 'search_kind_step', glossary: 'search_kind_glossary', review: 'search_kind_review', lab: 'search_kind_lab' } as const

function SearchPage() {
  const T = useT()
  const lang = useLang()
  const router = useRouter()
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
    <Page width="prose">
      <PageHeader title={T.search_title()} className="mb-6" />
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          navigate({ search: { q: text }, replace: true })
        }}
      >
        <label htmlFor="q" className="sr-only">
          {T.search_label()}
        </label>
        <div className="relative flex-1">
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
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
            className="h-12 w-full rounded-lg border border-input bg-card pr-4 pl-12 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
          />
        </div>
        <Button type="submit" size="lg">
          {T.nav_search()}
        </Button>
      </form>

      <div aria-live="polite" className="mt-6">
        {failed && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4">
            <p className="flex-1">{T.search_failed()}</p>
            <Button variant="outline" onClick={load}>
              <RotateCcw />
              {T.search_retry()}
            </Button>
          </div>
        )}
        {!docs && !failed && query && (
          <p className="text-meta flex items-center gap-2">
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            {T.search_loading()}
          </p>
        )}
        {docs && query.trim() && hits.length === 0 && (
          <div className="flex gap-3 rounded-xl border bg-card p-5">
            <SearchX aria-hidden className="mt-1 size-5 shrink-0 text-muted-foreground" />
            <p>
              {T.search_empty({ query })}{' '}
              <Link to="/$lang/glossary" params={{ lang }} className="text-primary underline underline-offset-4">
                {T.nav_glossary()}
              </Link>
            </p>
          </div>
        )}
        {hits.length > 0 && <p className="text-meta">{T.search_results({ count: String(hits.length) })}</p>}
      </div>

      <ul className="results mt-3 border-t border-input empty:border-0">
        {hits.map(({ doc }) => (
          <li key={doc.href} className="border-b py-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-full font-normal">
                {T[KIND[doc.kind]]()}
              </Badge>
              <a
                href={`/${lang}${doc.href}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                  e.preventDefault()
                  router.navigate({ href: `/${lang}${doc.href}` })
                }}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {doc.title}
              </a>
            </div>
            {doc.context && doc.context !== doc.title && <p className="mt-1 text-[0.9375rem] text-subtle">{doc.context}</p>}
          </li>
        ))}
      </ul>
    </Page>
  )
}
