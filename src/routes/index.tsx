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
    <main className="page-narrow" style={{ textAlign: 'center', paddingTop: '18vh' }}>
      <div style={{ width: 44, margin: '0 auto 12px' }}>
        <Logo />
      </div>
      <h1 style={{ fontSize: '1.5rem' }}>Stack Decoded</h1>
      <p className="meta">{t('th').lang_page_redirecting()} · {t('en').lang_page_redirecting()}</p>
      <nav aria-label="Language / ภาษา" style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
        {LANGS.map((l) => (
          <a key={l} className="btn" href={`/${l}`} lang={l} hrefLang={l}>
            {LANG_NAME[l]}
          </a>
        ))}
      </nav>
    </main>
  )
}
