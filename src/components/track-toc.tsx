import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Clock } from 'lucide-react'
import { trackLessons, trackMinutes, tracks } from '~/lib/content/registry'
import type { Track } from '~/lib/content/types'
import { pick, useLang, useT } from '~/lib/i18n'

/** Each course keeps one identity colour across cards, track pages and badges. */
export const TRACK_COLOR: Record<Track, string> = {
  rust: 'var(--track-rust)',
  nestjs: 'var(--track-nestjs)',
  go: 'var(--track-go)',
  csharp: 'var(--track-csharp)',
  fastapi: 'var(--track-fastapi)',
  postgresql: 'var(--track-postgresql)',
}

/** The six courses as cards with their colour, lessons open and estimated time. */
export function TrackToc() {
  const T = useT()
  const lang = useLang()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((tr) => {
        const rows = trackLessons(tr.id)
        const open = rows.filter((r) => r.lesson?.status === 'verified').length
        const minutes = trackMinutes(tr.id)
        const color = TRACK_COLOR[tr.id]
        return (
          <li key={tr.id}>
            <Link
              to="/$lang/learn/$track"
              params={{ lang, track: tr.id }}
              style={{ '--tc': color } as React.CSSProperties}
              className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-colors hover:border-[color-mix(in_srgb,var(--tc)_55%,transparent)] hover:bg-[color-mix(in_srgb,var(--tc)_6%,var(--card))]"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
                  <span className="text-heading">{pick(tr.name, lang)}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              </span>
              <span className="mt-3 flex-1 text-[0.9375rem] leading-relaxed text-subtle">{pick(tr.tagline, lang)}</span>
              <span className="mt-5 block">
                <span className="block h-1 overflow-hidden rounded-full bg-secondary" aria-hidden>
                  <span className="block h-full rounded-full" style={{ width: `${Math.max(4, (open / rows.length) * 100)}%`, background: color }} />
                </span>
                <span className="text-meta mt-2 flex items-center justify-between gap-3">
                  <span>{T.learn_open_count({ open: String(open), total: String(rows.length) })}</span>
                  {minutes > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Clock aria-hidden className="size-3.5" />
                      {T.learn_minutes({ minutes: String(minutes) })}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
