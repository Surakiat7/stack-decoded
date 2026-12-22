import { LANGS, type Lang } from './i18n'

declare const __SITE_ORIGIN__: string

/** Empty until a production domain is confirmed; then canonicals become absolute. */
export const SITE_ORIGIN = typeof __SITE_ORIGIN__ === 'string' ? __SITE_ORIGIN__.replace(/\/$/, '') : ''

const abs = (path: string) => `${SITE_ORIGIN}${path}`

/**
 * Title, description, canonical and reciprocal hreflang for one page.
 * `path` is the route path without the language prefix, e.g. "/learn/rust".
 * Personal data (progress) never goes in here: these tags are prerendered.
 */
export function seo({ lang, path, title, description }: { lang: Lang; path: string; title: string; description: string }) {
  const clean = path === '/' ? '' : path
  const full = title === 'Stack Decoded' ? title : `${title} · Stack Decoded`
  return {
    meta: [
      { title: full },
      { name: 'description', content: description },
      { property: 'og:title', content: full },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: lang === 'th' ? 'th_TH' : 'en_US' },
      { property: 'og:site_name', content: 'Stack Decoded' },
    ],
    links: [
      { rel: 'canonical', href: abs(`/${lang}${clean}`) },
      ...LANGS.map((l) => ({ rel: 'alternate', hrefLang: l, href: abs(`/${l}${clean}`) })),
      { rel: 'alternate', hrefLang: 'x-default', href: abs(`/th${clean}`) },
    ],
  }
}
