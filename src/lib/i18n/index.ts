// The router's `$lang` segment is the single place a language prefix is added.
// Paraglide only compiles UI strings; every call passes the locale explicitly,
// so no request-global locale exists that could leak between visitors.
import { useParams } from '@tanstack/react-router'
import { useMemo } from 'react'
import { m as messages } from '~/paraglide/messages'
import { LANGS, type Lang } from '~/lib/content/constants'

export { LANGS, type Lang }

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v)

export const LANG_LABEL: Record<Lang, string> = { th: 'ไทย', en: 'EN' }
export const LANG_NAME: Record<Lang, string> = { th: 'ภาษาไทย', en: 'English' }

type Messages = typeof messages
type Bound = {
  [K in keyof Messages]: Messages[K] extends (inputs: infer I, options?: infer _O) => infer R
    ? {} extends I
      ? (inputs?: I) => R
      : (inputs: I) => R
    : never
}

const cache = new Map<Lang, Bound>()

/** UI strings bound to one language. */
export function t(lang: Lang): Bound {
  let bound = cache.get(lang)
  if (!bound) {
    bound = {} as Bound
    for (const key of Object.keys(messages) as (keyof Messages)[]) {
      const fn = messages[key] as (i: unknown, o: { locale: Lang }) => string
      ;(bound as Record<string, unknown>)[key] = (inputs: unknown) => fn(inputs ?? {}, { locale: lang })
    }
    cache.set(lang, bound)
  }
  return bound
}

export function useLang(): Lang {
  const { lang } = useParams({ strict: false }) as { lang?: string }
  return isLang(lang) ? lang : 'th'
}

export function useT() {
  const lang = useLang()
  return useMemo(() => t(lang), [lang])
}

/** Pick the string for `lang` from a { th, en } record. */
export const pick = <T>(rec: Record<Lang, T>, lang: Lang): T => rec[lang]

/** Same page in the other language: keeps path, query (scenario, step…) and hash. */
export function swapLangHref(href: string, to: Lang): string {
  const url = new URL(href, 'http://x')
  const parts = url.pathname.split('/')
  if (isLang(parts[1])) parts[1] = to
  else parts.splice(1, 0, to)
  return parts.join('/') + url.search + url.hash
}

const PREF_KEY = 'sd:lang'

export function rememberLang(lang: Lang) {
  try {
    localStorage.setItem(PREF_KEY, lang)
  } catch {
    // Storage blocked: the URL still carries the language.
  }
}

/**
 * First visit to `/`: a saved choice wins, then the browser's languages,
 * then Thai. Runs in the browser only, so static hosting never caches one
 * visitor's language for another.
 */
export function detectLang(saved: string | null, browser: readonly string[]): Lang {
  if (isLang(saved)) return saved
  for (const tag of browser) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLang(base)) return base
  }
  return 'th'
}

export function readSavedLang(): string | null {
  try {
    return localStorage.getItem(PREF_KEY)
  } catch {
    return null
  }
}
