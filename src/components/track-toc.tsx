import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { trackLessons, trackMinutes, tracks } from '~/lib/content/registry'
import { pick, useLang, useT } from '~/lib/i18n'

/** The six courses as scannable rows separated by thin rules (no card grid). */
export function TrackToc() {
  const T = useT()
  const lang = useLang()
  return (
    <ul className="border-t border-input">
      {tracks.map((tr) => {
        const rows = trackLessons(tr.id)
        const open = rows.filter((r) => r.lesson?.status === 'verified').length
        const minutes = trackMinutes(tr.id)
        return (
          <li key={tr.id} className="border-b">
            <Link
              to="/$lang/learn/$track"
              params={{ lang, track: tr.id }}
              className="group grid gap-x-8 gap-y-1 py-5 transition-colors hover:bg-muted/60 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-baseline sm:px-2"
            >
              <span className="text-heading group-hover:underline group-hover:underline-offset-4">{pick(tr.name, lang)}</span>
              <span className="text-subtle">{pick(tr.tagline, lang)}</span>
              <span className="text-meta flex items-center gap-3 whitespace-nowrap">
                <span>
                  {T.learn_open_count({ open: String(open), total: String(rows.length) })}
                  {minutes > 0 && ` · ${T.learn_minutes({ minutes: String(minutes) })}`}
                </span>
                <ArrowRight aria-hidden className="hidden size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
