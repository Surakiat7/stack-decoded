import { useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowRight } from 'lucide-react'
import type { GlossaryEntry } from '~/lib/content/schema'
import { loadGlossary } from '~/lib/content/registry'
import { useLang, useT } from '~/lib/i18n'

/**
 * Glossary terms in lesson prose are plain links to the glossary page, so
 * they work without JavaScript. When JS is ready, a click opens a short
 * definition in place instead; the link stays as "read more".
 */
export function TermPopover({ container }: { container: RefObject<HTMLElement | null> }) {
  const lang = useLang()
  const T = useT()
  const [entry, setEntry] = useState<{ g: GlossaryEntry; x: number; y: number; anchor: HTMLElement } | null>(null)
  const glossary = useRef<GlossaryEntry[] | null>(null)
  const pop = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = container.current
    if (!root) return
    const onClick = async (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.term')
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      glossary.current ??= await loadGlossary()
      const g = glossary.current.find((x) => x.id === a.dataset.term)
      if (!g) return (window.location.href = a.href)
      const r = a.getBoundingClientRect()
      setEntry({ g, x: Math.min(r.left, window.innerWidth - 376), y: r.bottom + 8, anchor: a })
    }
    root.addEventListener('click', onClick)
    return () => root.removeEventListener('click', onClick)
  }, [container])

  useEffect(() => {
    if (!entry) return
    pop.current?.focus()
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e instanceof MouseEvent && pop.current?.contains(e.target as Node)) return
      entry.anchor.focus()
      setEntry(null)
    }
    const onScroll = () => setEntry(null)
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('mousedown', close)
      window.removeEventListener('scroll', onScroll)
    }
  }, [entry])

  if (!entry) return null
  const other = lang === 'th' ? 'en' : 'th'
  return (
    <div
      ref={pop}
      role="dialog"
      aria-label={entry.g[lang].term}
      tabIndex={-1}
      style={{ left: Math.max(16, entry.x), top: entry.y }}
      className="fixed z-40 w-[min(22rem,calc(100vw-2rem))] rounded-xl border bg-popover p-4 text-[0.9375rem] leading-relaxed text-popover-foreground shadow-lg outline-none"
    >
      <p className="font-semibold">{entry.g[lang].term}</p>
      <p lang={other} className="text-meta">
        {entry.g[other].term}
      </p>
      <p className="mt-2">{entry.g[lang].def}</p>
      <a href={entry.anchor.getAttribute('href') ?? '#'} className="text-label mt-3 inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline">
        {T.nav_glossary()}
        <ArrowRight aria-hidden className="size-4" />
      </a>
    </div>
  )
}
