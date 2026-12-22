// Page scaffolding shared by every route, so widths, gutters and vertical
// rhythm come from one place (see DESIGN.md › Scale).
import { Fragment, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Page({ children, width = 'page', className }: { children: ReactNode; width?: 'page' | 'prose'; className?: string }) {
  return (
    <div className={cn('mx-auto w-full px-4 py-10 sm:px-6 lg:px-8 lg:py-14', width === 'prose' ? 'max-w-[calc(68ch+4rem)]' : 'max-w-page', className)}>
      {children}
    </div>
  )
}

export type Crumb = { label: string; to?: string; params?: Record<string, string> }

/** Breadcrumbs are navigation, not an eyebrow label: small, linked, above the title. */
export function Breadcrumbs({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav aria-label={label} className="mb-4">
      <ol className="text-meta flex flex-wrap items-center gap-1">
        {items.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" />}
            <li>
              {c.to ? (
                <Link to={c.to as never} params={c.params as never} className="rounded-sm underline-offset-4 hover:text-foreground hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page">{c.label}</span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}

export function PageHeader({
  crumbs,
  crumbsLabel,
  title,
  lead,
  meta,
  children,
  className,
}: {
  crumbs?: Crumb[]
  crumbsLabel?: string
  title: ReactNode
  lead?: ReactNode
  meta?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('mb-10 max-w-prose', className)}>
      {crumbs && <Breadcrumbs items={crumbs} label={crumbsLabel ?? 'Breadcrumb'} />}
      <h1 className="text-display">{title}</h1>
      {lead && <p className="text-lead mt-4">{lead}</p>}
      {meta && <div className="text-meta mt-3">{meta}</div>}
      {children && <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  )
}

/** A titled section: more space above the heading than below it. */
export function Section({ id, title, description, children, className }: { id?: string; title?: ReactNode; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={title && id ? `${id}-title` : undefined} className={cn('mt-16 first:mt-0', className)}>
      {title && (
        <div className="mb-6 max-w-prose">
          <h2 id={id ? `${id}-title` : undefined} className="text-title">
            {title}
          </h2>
          {description && <p className="text-meta mt-1">{description}</p>}
        </div>
      )}
      {children}
    </section>
  )
}
