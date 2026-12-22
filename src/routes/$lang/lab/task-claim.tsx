import { createFileRoute } from '@tanstack/react-router'
import { LabSlot } from '~/features/labs/lab-slot'
import { isLang, t, useT } from '~/lib/i18n'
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
  return (
    <>
      {/* Readable without JavaScript: the question and what to try. */}
      <noscript>
        <div className="mx-auto max-w-prose px-4 py-10">
          <h1 className="text-display">{T.claim_title()}</h1>
          <p className="text-lead mt-4">{T.claim_lead()}</p>
        </div>
      </noscript>
      <LabSlot labId="task-claim" full />
    </>
  )
}
