import { Link, type ErrorComponentProps } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Page, PageHeader } from '~/components/layout'
import { useLang, useT } from '~/lib/i18n'

export function NotFound() {
  const T = useT()
  const lang = useLang()
  return (
    <Page width="prose">
      <PageHeader title={T.not_found_title()} lead={T.not_found_body()}>
        <Button asChild>
          <Link to="/$lang/learn" params={{ lang }}>
            {T.nav_learn()}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/$lang/search" params={{ lang }}>
            {T.nav_search()}
          </Link>
        </Button>
      </PageHeader>
    </Page>
  )
}

export function ErrorView({ error, reset }: ErrorComponentProps) {
  const T = useT()
  const lang = useLang()
  return (
    <Page width="prose">
      <div role="alert">
        <PageHeader title={T.error_title()} lead={T.error_body()}>
          <Button onClick={reset}>{T.search_retry()}</Button>
          <Button asChild variant="outline">
            <Link to="/$lang" params={{ lang }}>
              Stack Decoded
            </Link>
          </Button>
        </PageHeader>
        {import.meta.env.DEV ? <pre className="text-meta whitespace-pre-wrap">{String((error as Error)?.stack ?? error)}</pre> : null}
      </div>
    </Page>
  )
}
