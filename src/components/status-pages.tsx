import { Link, type ErrorComponentProps } from '@tanstack/react-router'
import { useLang, useT } from '~/lib/i18n'

export function NotFound() {
  const T = useT()
  const lang = useLang()
  return (
    <div className="page-narrow">
      <p className="eyebrow">404</p>
      <h1>{T.not_found_title()}</h1>
      <p className="lead">{T.not_found_body()}</p>
      <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link className="btn btn-primary" to="/$lang/learn" params={{ lang }}>
          {T.nav_learn()}
        </Link>
        <Link className="btn" to="/$lang/search" params={{ lang }}>
          {T.nav_search()}
        </Link>
      </p>
    </div>
  )
}

export function ErrorView({ error, reset }: ErrorComponentProps) {
  const T = useT()
  const lang = useLang()
  return (
    <div className="page-narrow" role="alert">
      <h1>{T.error_title()}</h1>
      <p className="lead">{T.error_body()}</p>
      <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" type="button" onClick={reset}>
          {T.search_retry()}
        </button>
        <Link className="btn" to="/$lang" params={{ lang }}>
          Stack Decoded
        </Link>
      </p>
      {import.meta.env.DEV ? <pre style={{ whiteSpace: 'pre-wrap' }}>{String((error as Error)?.stack ?? error)}</pre> : null}
    </div>
  )
}
