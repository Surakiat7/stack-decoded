import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, createFileRoute, notFound, useRouter, useRouterState } from '@tanstack/react-router'
import { Logo } from '~/components/brand'
import { LANGS, LANG_LABEL, LANG_NAME, isLang, rememberLang, swapLangHref, useLang, useT } from '~/lib/i18n'
import { useHydrated, useOnline } from '~/lib/hooks'
import { useStorageOk } from '~/features/progress/store'

export const Route = createFileRoute('/$lang')({
  beforeLoad: ({ params }) => {
    if (!isLang(params.lang)) throw notFound()
  },
  // No head here: each child page sets its own title, canonical and hreflang,
  // and a second set from the layout would duplicate them.
  component: LangLayout,
})

function LangLayout() {
  const T = useT()
  const lang = useLang()
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <>
      <a className="skip" href="#main">
        {T.skip_to_content()}
      </a>
      <header className="site-header">
        <div className="inner">
          <Link to="/$lang" params={{ lang }} className="brand">
            <Logo />
            <span>Stack Decoded</span>
            <small>ThaiDevLab</small>
          </Link>
          <button
            type="button"
            className="btn btn-quiet menu-btn"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? T.nav_close() : T.nav_menu()}
          </button>
          <nav id="site-nav" className={`site-nav${menuOpen ? ' open' : ''}`} aria-label={T.nav_menu()}>
            <Link to="/$lang/learn" params={{ lang }}>
              {T.nav_learn()}
            </Link>
            <Link to="/$lang/lab/task-claim" params={{ lang }}>
              {T.nav_lab()}
            </Link>
            <Link to="/$lang/review" params={{ lang }}>
              {T.nav_review()}
            </Link>
            <Link to="/$lang/glossary" params={{ lang }}>
              {T.nav_glossary()}
            </Link>
            <Link to="/$lang/saved" params={{ lang }}>
              {T.nav_saved()}
            </Link>
            <Link to="/$lang/search" params={{ lang }}>
              {T.nav_search()}
            </Link>
          </nav>
          <LangSwitch />
        </div>
      </header>
      <StatusBanners />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="inner">
          <span>
            Stack Decoded {T.site_by()} · {T.footer_note()}
          </span>
          <a href="https://github.com/Surakiat7/stack-decoded" rel="noopener" target="_blank">
            {T.footer_source()}
          </a>
        </div>
      </footer>
    </>
  )
}

/**
 * A real link to the same page in the other language. Query (scenario, step)
 * and hash are added once hydrated so the prerendered HTML stays identical.
 */
function LangSwitch() {
  const T = useT()
  const lang = useLang()
  const router = useRouter()
  const hydrated = useHydrated()
  const loc = useRouterState({ select: (s) => s.location })
  const here = hydrated ? `${loc.pathname}${loc.searchStr}${typeof window !== 'undefined' ? window.location.hash : ''}` : loc.pathname
  return (
    <div className="segment lang-switch" role="group" aria-label={T.lang_switch_label()}>
      {LANGS.map((l) => {
        const href = swapLangHref(here, l)
        return (
          <a
            key={l}
            href={href}
            lang={l}
            hrefLang={l}
            aria-current={l === lang ? 'true' : undefined}
            aria-label={l === lang ? `${LANG_NAME[l]} (${T.lang_current()})` : LANG_NAME[l]}
            onClick={(e) => {
              rememberLang(l)
              if (l === lang || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              const hash = window.location.hash
              router.navigate({ href: swapLangHref(`${loc.pathname}${loc.searchStr}`, l), resetScroll: false }).then(() => {
                if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
              })
            }}
          >
            {LANG_LABEL[l]}
          </a>
        )
      })}
    </div>
  )
}

function StatusBanners() {
  const T = useT()
  const storageOk = useStorageOk()
  const online = useOnline()
  const ref = useRef<HTMLDivElement>(null)
  if (storageOk && online) return null
  return (
    <div ref={ref} className="page" style={{ paddingBlock: 0 }} role="status">
      {!storageOk && <p className="banner">{T.storage_unavailable()}</p>}
      {!online && <p className="banner">{T.offline()}</p>}
    </div>
  )
}
