import { useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Logo } from '~/components/brand'
import { LANGS, LANG_NAME, detectLang, readSavedLang, t } from '~/lib/i18n'

// Static hosting has no server to read Accept-Language, so `/` is a tiny
// language chooser that forwards in the browser. Without JavaScript the
// two links still work.
export const Route = createFileRoute('/')({
  head: () => ({
    meta: [{ title: 'Stack Decoded · เลือกภาษา / Choose a language' }, { name: 'robots', content: 'noindex' }],
    links: LANGS.map((l) => ({ rel: 'alternate', hrefLang: l, href: `/${l}` })),
  }),
  component: LanguageGate,
})

function LanguageGate() {
  useEffect(() => {
    const lang = detectLang(readSavedLang(), navigator.languages ?? [navigator.language])
    window.location.replace(`/${lang}${window.location.hash}`)
  }, [])

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-prose flex-col items-center justify-center px-4 text-center">
      <Logo className="size-11" />
      <h1 className="text-title mt-4">Stack Decoded</h1>
      <p className="text-meta mt-2">
        {t('th').lang_page_redirecting()} · {t('en').lang_page_redirecting()}
      </p>
      <nav aria-label="Language / ภาษา" className="mt-8 flex gap-3">
        {LANGS.map((l) => (
          <a
            key={l}
            href={`/${l}`}
            lang={l}
            hrefLang={l}
            className="inline-flex h-11 items-center rounded-lg border border-input bg-card px-5 text-[0.9375rem] font-medium transition-colors hover:bg-muted"
          >
            {LANG_NAME[l]}
          </a>
        ))}
      </nav>
    </main>
  )
}
