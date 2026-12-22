import type { ReactNode } from 'react'
import { FlaskConical, Info, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

const TONES = {
  note: { icon: Info, box: 'border-border bg-muted', icon_: 'text-muted-foreground' },
  warn: { icon: TriangleAlert, box: 'border-warning/40 bg-warning-soft', icon_: 'text-warning' },
  sim: { icon: FlaskConical, box: 'border-ring/30 bg-info-soft', icon_: 'text-ring' },
} as const

/** Full border + tint + leading icon and label (never a one-sided colour bar). */
export function Callout({ tone, label, children, className }: { tone: keyof typeof TONES; label: string; children: ReactNode; className?: string }) {
  const t = TONES[tone]
  const Icon = t.icon
  return (
    <aside className={cn('my-6 flex max-w-prose gap-3 rounded-xl border p-4', t.box, className)}>
      <Icon aria-hidden className={cn('mt-1 size-5 shrink-0', t.icon_)} />
      <div className="min-w-0 flex-1">
        <p className="text-label mb-1">{label}</p>
        <div className="text-[0.9375rem] leading-relaxed [&_.prose]:max-w-none">{children}</div>
      </div>
    </aside>
  )
}
