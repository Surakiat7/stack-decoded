import { Link } from '@tanstack/react-router'
import { trackLessons, trackMinutes, tracks } from '~/lib/content/registry'
import { pick, useLang, useT } from '~/lib/i18n'

export function TrackToc() {
  const T = useT()
  const lang = useLang()
  return (
    <ol className="track-toc">
      {tracks.map((tr, i) => {
        const rows = trackLessons(tr.id)
        const open = rows.filter((r) => r.lesson?.status === 'verified').length
        const minutes = trackMinutes(tr.id)
        return (
          <li key={tr.id}>
            <span className="num">{String(i + 1).padStart(2, '0')}</span>
            <h3>
              <Link to="/$lang/learn/$track" params={{ lang, track: tr.id }}>
                {pick(tr.name, lang)}
              </Link>
            </h3>
            <p>{pick(tr.tagline, lang)}</p>
            <span className="meta">
              {T.learn_open_count({ open: String(open), total: String(rows.length) })}
              {minutes > 0 && (
                <>
                  <br />
                  {T.learn_minutes({ minutes: String(minutes) })}
                </>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
