import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, FlaskConical, Pause, Play, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { t, type Lang } from '~/lib/i18n'
import { usePrefersReducedMotion } from '~/lib/hooks'
import { cn } from '@/lib/utils'

/**
 * Shared step controller. Starts paused (learners advance themselves);
 * Play auto-advances and stops on the last step, when the tab is hidden,
 * or as soon as the learner touches anything else.
 */
export function useStepper(steps: readonly string[], current: string | undefined, onStep: (id: string) => void) {
  const index = Math.max(0, steps.indexOf(current ?? ''))
  const [playing, setPlaying] = useState(false)
  const reduced = usePrefersReducedMotion()
  const timer = useRef<number | undefined>(undefined)

  const go = useCallback((i: number) => onStep(steps[Math.min(steps.length - 1, Math.max(0, i))]!), [steps, onStep])

  useEffect(() => {
    if (!playing) return
    if (index >= steps.length - 1) {
      setPlaying(false)
      return
    }
    // Reduced motion keeps auto-advance but slows it so each step can be read.
    timer.current = window.setTimeout(() => go(index + 1), reduced ? 9000 : 6000)
    return () => window.clearTimeout(timer.current)
  }, [playing, index, steps.length, go, reduced])

  useEffect(() => {
    const onHide = () => document.hidden && setPlaying(false)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  return {
    index,
    total: steps.length,
    playing,
    go: (i: number) => {
      setPlaying(false)
      go(i)
    },
    prev: () => {
      setPlaying(false)
      go(index - 1)
    },
    next: () => {
      setPlaying(false)
      go(index + 1)
    },
    reset: () => {
      setPlaying(false)
      go(0)
    },
    toggle: () => {
      if (!playing && index >= steps.length - 1) go(0)
      setPlaying((p) => !p)
    },
  }
}
export type Stepper = ReturnType<typeof useStepper>

/** Mobile shows one frame at a time; the others collapse to their caption. */
export function useFrameFocus(auto: number) {
  const [manual, setManual] = useState<number | null>(null)
  useEffect(() => setManual(null), [auto])
  return [manual ?? auto, setManual] as const
}

export type LabFrame = { title: string; drawing: ReactNode; caption: string }

/**
 * The one layout every lab uses: header, settings, frames, step controls,
 * explanation next to the code that runs at this step, then the text table.
 */
export function LabShell({
  id,
  lang,
  full,
  title,
  lead,
  badge,
  settings,
  frames,
  frame,
  onFrame,
  stepper,
  stepTitles,
  explain,
  code,
  table,
  extra,
  note,
  links,
}: {
  id: string
  lang: Lang
  full: boolean
  title: string
  lead?: string
  badge: string
  settings: ReactNode
  frames: LabFrame[]
  frame: number
  onFrame: (i: number) => void
  stepper: Stepper
  stepTitles: string[]
  explain: { title: string; why: string; hint?: string }
  code: { file: string; kind: string; lines: string[]; active: number[]; output?: string; outputIsError?: boolean }
  table: { head: string[]; rows: { key: string; cells: string[]; current: boolean }[]; footnote?: string }
  extra?: ReactNode
  note: string
  links?: { href: string; label: string; internal?: ReactNode }[]
}) {
  const T = t(lang)
  const Title = full ? 'h1' : 'h3'
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn('lab', full ? 'py-10 lg:py-14' : 'my-8 max-md:-mx-4')}
    >
      <div className={cn(full ? 'mx-auto max-w-page px-4 sm:px-6 lg:px-8' : '')}>
       <div className={cn('overflow-hidden border bg-background', full ? 'rounded-xl' : 'rounded-xl max-md:rounded-none max-md:border-x-0')}>
        {/* Editor-style title bar: which lab, and that it is a simulation. */}
        <div className="flex min-h-11 items-center gap-3 border-b bg-card px-4">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-[#3a3f46]" />
            <span className="size-2.5 rounded-full bg-[#3a3f46]" />
            <span className="size-2.5 rounded-full bg-[#3a3f46]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-[0.8125rem] text-muted-foreground">lab/{id}</span>
          <Badge variant="outline" className="h-7 shrink-0 gap-1.5 rounded-full border-lab-amber/50 px-3 text-[0.8125rem] font-normal text-lab-amber">
            <FlaskConical aria-hidden className="size-3.5" />
            <span className="max-sm:sr-only">{badge}</span>
            <span className="sm:hidden" aria-hidden>
              {T.lab_sim_badge()}
            </span>
          </Badge>
        </div>
        <div className="p-4 sm:p-6">
        <div className="max-w-prose">
          <Title id={`${id}-title`} className={full ? 'text-display' : 'text-title'}>
            {title}
          </Title>
          {lead && <p className="text-lead mt-3">{lead}</p>}
        </div>

        <div role="group" aria-label={T.lab_input()} className="mt-6 flex flex-wrap items-center gap-3">
          {settings}
        </div>

        <div className={cn('mt-6 grid gap-4', frames.length === 3 ? 'md:grid-cols-3' : frames.length === 2 ? 'md:grid-cols-2' : '')}>
          {frames.map((f, i) => (
            <figure
              key={i}
              data-current={frame === i}
              className="lab-frame m-0 flex min-w-0 flex-col rounded-xl border border-border bg-[#050607] data-[current=true]:border-[#4d6f91] max-md:data-[current=false]:bg-muted"
            >
              <figcaption className="flex min-h-12 items-center justify-between gap-2 px-4 pt-2">
                <span className="text-label">
                  <span className="font-mono text-muted-foreground">{String(i + 1).padStart(2, '0')}</span> {f.title}
                </span>
                <Button variant="outline" size="sm" className="md:hidden" aria-pressed={frame === i} onClick={() => onFrame(i)}>
                  {frame === i ? T.lab_in_view() : T.lab_show_frame()}
                </Button>
              </figcaption>
              {f.drawing}
              <p className="mt-auto px-4 pt-1 pb-4 text-center text-[0.9375rem] leading-relaxed text-subtle max-md:text-left">{f.caption}</p>
            </figure>
          ))}
        </div>

        <LabControls lang={lang} stepper={stepper} stepTitles={stepTitles} />

        <div className="grid gap-6 border-t border-border pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-8">
          <div aria-live="polite" className="min-w-0">
            <h4 className="text-heading">{explain.title}</h4>
            <p className="mt-2 text-subtle">{explain.why}</p>
            {explain.hint && <p className="mt-4 text-[0.9375rem] text-lab-blue">{explain.hint}</p>}
          </div>
          <LabCode {...code} />
        </div>

        <details className="group mt-6 border-t border-border pt-2">
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium">
            <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
            {T.lab_table()}
          </summary>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[0.9375rem]">
              <thead>
                <tr>
                  {table.head.map((h) => (
                    <th key={h} scope="col" className="border-b border-input px-3 py-2 text-left font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r) => (
                  <tr key={r.key} aria-current={r.current ? 'step' : undefined} className="aria-[current=step]:text-lab-blue">
                    {r.cells.map((c, i) => (
                      <td key={i} className="border-b border-border px-3 py-2 align-top">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {table.footnote && <p className="text-meta mt-2">{table.footnote}</p>}
        </details>

        {extra}

        <p className="text-meta mt-6">{note}</p>
        {links && links.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {links.map((l) =>
              l.internal ? (
                <span key={l.href}>{l.internal}</span>
              ) : (
                <a key={l.href} href={l.href} target="_blank" rel="noopener" className="text-label inline-flex items-center gap-1 text-lab-blue underline-offset-4 hover:underline">
                  {l.label}
                  <ArrowUpRight aria-hidden className="size-4" />
                </a>
              ),
            )}
          </div>
        )}
        </div>
       </div>
      </div>
    </section>
  )
}

export function LabControls({ lang, stepper, stepTitles }: { lang: Lang; stepper: Stepper; stepTitles: string[] }) {
  const T = t(lang)
  const { index, total } = stepper
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <div className="my-6 flex flex-wrap items-center gap-x-4 gap-y-3">
      <span className="lab-count font-mono text-[0.875rem] font-medium whitespace-nowrap text-lab-blue" aria-live="polite">
        {T.lab_step({ current: pad(index + 1), total: pad(total) })}
      </span>
      <div className="order-last flex w-full flex-1 gap-1.5 sm:order-none sm:w-auto" role="group" aria-label={T.lab_step({ current: String(index + 1), total: String(total) })}>
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-current={i === index ? 'step' : undefined}
            aria-label={`${T.lab_step_label({ n: String(i + 1) })}: ${stepTitles[i] ?? ''}`}
            onClick={() => stepper.go(i)}
            className="group flex h-11 min-w-6 flex-1 items-center rounded-sm"
          >
            <span className={cn('h-1 w-full rounded-full bg-[#3a3f46] transition-colors', i <= index && 'bg-lab-blue', i === index && 'h-1.5 bg-[#edeff2]')} />
          </button>
        ))}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        {/* Below 640px the secondary controls are icon-only (labels stay for screen readers); Next takes the rest. */}
        <Button variant="outline" onClick={stepper.prev} disabled={index === 0} className="max-sm:w-11 max-sm:px-0">
          <ChevronLeft />
          <span className="max-sm:sr-only">{T.lab_prev()}</span>
        </Button>
        <Button variant="outline" onClick={stepper.toggle} aria-pressed={stepper.playing} className="max-sm:w-11 max-sm:px-0">
          {stepper.playing ? <Pause /> : <Play />}
          <span className="max-sm:sr-only">{stepper.playing ? T.lab_pause() : T.lab_play()}</span>
        </Button>
        <Button variant="outline" size="icon" onClick={stepper.reset} disabled={index === 0} aria-label={T.lab_reset()} title={T.lab_reset()}>
          <RotateCcw />
        </Button>
        <Button onClick={stepper.next} disabled={index === total - 1} className="max-sm:flex-1">
          {T.lab_next()}
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

/** Code panel whose highlighted lines follow the current step. */
export function LabCode({ file, kind, lines, active, output, outputIsError }: { file: string; kind: string; lines: string[]; active: number[]; output?: string; outputIsError?: boolean }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 font-mono text-[0.8125rem] text-muted-foreground">
        <span>{file}</span>
        <span>{kind}</span>
      </div>
      <pre tabIndex={0} aria-label={file} className="code-lines overflow-x-auto py-3 pl-1 outline-offset-[-2px]">
        {lines.map((l, i) => (
          <span key={i} className={cn('ln', active.includes(i + 1) && 'is-active')} aria-current={active.includes(i + 1) ? 'true' : undefined}>
            <i aria-hidden="true" className="w-[2.25em]!">
              {i + 1}
            </i>
            {l || ' '}
            {'\n'}
          </span>
        ))}
      </pre>
      {output !== undefined && (
        <div aria-live="polite" className={cn('lab-output border-t border-border px-4 py-3 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap', outputIsError ? 'text-[#ffb4a8]' : 'text-muted-foreground')}>
          {output}
        </div>
      )}
    </div>
  )
}
