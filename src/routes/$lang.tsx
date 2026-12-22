import { useEffect } from 'react'
import { Link, Outlet, createFileRoute, notFound, useNavigate, useRouter, useRouterState } from '@tanstack/react-router'
import { Menu, Search, TriangleAlert, WifiOff } from 'lucide-react'
import { Logo } from '~/components/brand'
import { segmentedItem, segmentedRoot } from '~/components/segmented'
import { Button } from '@/components/ui/button'
import { useLazySheet } from '~/components/use-lazy-sheet'
import { LANGS, LANG_LABEL, LANG_NAME, isLang, rememberLang, swapLangHref, useLang, useT } from '~/lib/i18n'
import { useHydrated, useOnline } from '~/lib/hooks'
import { useStorageOk } from '~/features/progress/store'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/$lang')({
  beforeLoad: ({ params }) => {
    if (!isLang(params.lang)) throw notFound()
  },
  // No head here: each child page sets its own title, canonical and hreflang,
  // and a second set from the layout would duplicate them.
  component: LangLayout,
})

const navLink =
  'inline-flex h-11 items-center rounded-lg px-3 text-[0.9375rem] text-subtle transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-foreground'

function NavLinks({ vertical = false }: { vertical?: boolean }) {
  const T = useT()
  const lang = useLang()
  const cls = cn(navLink, vertical && 'w-full justify-start text-base')
  return (
    <>
      <Link to="/$lang/learn" params={{ lang }} className={cls}>
        {T.nav_learn()}
      </Link>
      <Link to="/$lang/lab/task-claim" params={{ lang }} className={cls}>
        {T.nav_lab()}
      </Link>
      <Link to="/$lang/review" params={{ lang }} className={cls}>
        {T.nav_review()}
      </Link>
      <Link to="/$lang/glossary" params={{ lang }} className={cls}>
        {T.nav_glossary()}
      </Link>
      <Link to="/$lang/saved" params={{ lang }} className={cls}>
        {T.nav_saved()}
      </Link>
      {vertical && (
        <Link to="/$lang/search" params={{ lang }} className={cls}>
          {T.nav_search()}
        </Link>
      )}
    </>
  )
}

function LangLayout() {
  const T = useT()
  const lang = useLang()
  const menu = useLazySheet({ side: 'right', title: T.nav_menu(), className: 'w-[min(320px,86vw)]' })
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  useEffect(() => menu.close(), [pathname])

  return (
    <>
      <a href="#main" className="fixed top-2 left-2 z-50 -translate-y-20 rounded-lg bg-foreground px-4 py-2 text-background focus:translate-y-0">
        {T.skip_to_content()}
      </a>
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-page items-center gap-2 px-4 sm:px-6 lg:px-8">
          <Link to="/$lang" params={{ lang }} className="mr-auto flex items-center gap-2.5 rounded-lg py-2 pr-2 font-semibold tracking-[-0.01em]">
            <Logo />
            <span className="text-[1.0625rem] max-[379px]:sr-only">Stack Decoded</span>
            <span className="text-meta hidden border-l pl-2.5 font-normal xl:inline">ThaiDevLab</span>
          </Link>
          <nav aria-label={T.nav_menu()} className="hidden items-center gap-1 lg:flex">
            <NavLinks />
          </nav>
          <SearchButton />
          <LangSwitch />
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={T.nav_menu()} {...menu.triggerProps}>
            <Menu />
          </Button>
          {menu.render(
            <nav aria-label={T.nav_menu()} className="flex flex-col gap-1">
              <NavLinks vertical />
            </nav>,
          )}
        </div>
      </header>
      <StatusBanners />
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <footer className="mt-16 border-t">
        <div className="text-meta mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-8 sm:px-6 lg:px-8">
          <span>
            Stack Decoded {T.site_by()} · {T.footer_note()}
          </span>
          <a href="https://github.com/Surakiat7/stack-decoded" rel="noopener" target="_blank" className="underline-offset-4 hover:text-foreground hover:underline">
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
    <div className={segmentedRoot} role="group" aria-label={T.lang_switch_label()}>
      {LANGS.map((l) => (
        <a
          key={l}
          href={swapLangHref(here, l)}
          lang={l}
          hrefLang={l}
          aria-current={l === lang ? 'true' : undefined}
          aria-label={l === lang ? `${LANG_NAME[l]} (${T.lang_current()})` : LANG_NAME[l]}
          className={cn(segmentedItem, 'px-3')}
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
      ))}
    </div>
  )
}

function StatusBanners() {
  const T = useT()
  const storageOk = useStorageOk()
  const online = useOnline()
  if (storageOk && online) return null
  return (
    <div role="status" className="mx-auto max-w-page space-y-2 px-4 pt-4 sm:px-6 lg:px-8">
      {!storageOk && (
        <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-[0.9375rem]">
          <TriangleAlert aria-hidden className="mt-1 size-4 shrink-0 text-warning" />
          {T.storage_unavailable()}
        </p>
      )}
      {!online && (
        <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-[0.9375rem]">
          <WifiOff aria-hidden className="mt-1 size-4 shrink-0 text-warning" />
          {T.offline()}
        </p>
      )}
    </div>
  )
}

/** Opens search; "/" or Ctrl/⌘+K from anywhere outside a text field. */
function SearchButton() {
  const T = useT()
  const lang = useLang()
  const navigate = useNavigate()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        navigate({ to: '/$lang/search', params: { lang } })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lang, navigate])
  return (
    <Link
      to="/$lang/search"
      params={{ lang }}
      aria-label={T.nav_search()}
      className="inline-flex h-11 items-center gap-2 rounded-lg border border-input bg-card px-3 text-[0.9375rem] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-sm:w-11 max-sm:justify-center max-sm:px-0"
    >
      <Search aria-hidden className="size-4" />
      <span className="hidden sm:inline">{T.nav_search()}</span>
      <kbd className="hidden rounded border border-border bg-background px-1.5 font-mono text-[0.75rem] leading-5 text-muted-foreground lg:inline">/</kbd>
    </Link>
  )
}
