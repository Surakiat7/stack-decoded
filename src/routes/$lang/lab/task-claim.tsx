import { Link, createFileRoute } from '@tanstack/react-router'
import { LabSlot } from '~/features/labs/lab-slot'
import { isLang, t, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/lab/task-claim')({
  validateSearch: (s: Record<string, unknown>) => {
    const out: Record<string, string> = {}
    for (const k of ['mode', 'step', 'first', 'rollback']) if (typeof s[k] === 'string' || typeof s[k] === 'number') out[k] = String(s[k])
    return out
  },
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return seo({ lang, path: '/lab/task-claim', title: T.claim_title(), description: T.claim_lead() })
  },
  component: ClaimLabPage,
})

function ClaimLabPage() {
  const T = useT()
  const lang = useLang()
  return (
    <>
      {/* Readable without JavaScript: the question and what to try. */}
      <noscript>
        <div className="page-narrow">
          <h1>{T.claim_title()}</h1>
          <p className="lead">{T.claim_lead()}</p>
        </div>
      </noscript>
      <LabSlot labId="task-claim" full />
      <div className="page-narrow" style={{ paddingTop: 24 }}>
        <p>
          <Link to="/$lang/review/$case" params={{ lang, case: 'postgres-check-then-write' }}>
            {T.claim_go_review()} →
          </Link>
        </p>
      </div>
    </>
  )
}
