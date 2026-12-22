import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Page, PageHeader } from '~/components/layout'
import { reviewIndex, trackById } from '~/lib/content/registry'
import { isLang, pick, t, useLang, useT } from '~/lib/i18n'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/$lang/review/')({
  head: ({ params }) => {
    const lang = isLang(params.lang) ? params.lang : 'th'
    const T = t(lang)
    return seo({ lang, path: '/review', title: T.review_title(), description: T.review_lead() })
  },
  component: ReviewIndex,
})

function ReviewIndex() {
  const T = useT()
  const lang = useLang()
  return (
    <Page>
      <PageHeader
        title={T.review_title()}
        lead={T.review_lead()}
        meta={
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck aria-hidden className="size-4" />
            {T.review_privacy()}
          </span>
        }
      />
      <h2 className="text-title mb-6">{T.review_cases()}</h2>
      <ul className="border-t border-input">
        {reviewIndex.map((r) => (
          <li key={r.id} className="border-b">
            <Link
              to="/$lang/review/$case"
              params={{ lang, case: r.id }}
              className="group grid gap-x-8 gap-y-2 py-5 transition-colors hover:bg-muted/60 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:px-2"
            >
              <span className="text-heading group-hover:underline group-hover:underline-offset-4">{pick(r.title, lang)}</span>
              <Badge variant="outline" className="w-fit rounded-full font-normal">
                {pick(trackById(r.track)!.name, lang)}
              </Badge>
              <ArrowRight aria-hidden className="hidden size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" />
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  )
}
