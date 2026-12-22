import { useCallback, useEffect, useRef, useState } from 'react'
import { t, type Lang } from '~/lib/i18n'
import { usePrefersReducedMotion } from '~/lib/hooks'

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
    stop: () => setPlaying(false),
  }
}

export function LabControls({ lang, stepper, stepTitles }: { lang: Lang; stepper: ReturnType<typeof useStepper>; stepTitles: string[] }) {
  const T = t(lang)
  const { index, total } = stepper
  return (
    <div className="lab-bar">
      <span className="lab-count" aria-live="polite">
        {T.lab_step({ current: String(index + 1).padStart(2, '0'), total: String(total).padStart(2, '0') })}
      </span>
      <div className="stepbar" role="group" aria-label={T.lab_step({ current: String(index + 1), total: String(total) })}>
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            type="button"
            className={i <= index ? 'on' : ''}
            aria-current={i === index ? 'step' : undefined}
            aria-label={`${T.lab_step_label({ n: String(i + 1) })}: ${stepTitles[i] ?? ''}`}
            onClick={() => stepper.go(i)}
          />
        ))}
      </div>
      <div className="lab-controls">
        <button type="button" className="btn" onClick={stepper.prev} disabled={index === 0}>
          {T.lab_prev()}
        </button>
        <button type="button" className="btn" onClick={stepper.toggle} aria-pressed={stepper.playing}>
          {stepper.playing ? T.lab_pause() : T.lab_play()}
        </button>
        <button type="button" className="btn" onClick={stepper.reset} disabled={index === 0}>
          {T.lab_reset()}
        </button>
        <button type="button" className="btn btn-primary" onClick={stepper.next} disabled={index === total - 1}>
          {T.lab_next()}
        </button>
      </div>
    </div>
  )
}

/** Code panel whose highlighted lines follow the current step. */
export function LabCode({ file, kind, lines, active, output, outputIsError }: { file: string; kind: string; lines: string[]; active: number[]; output?: string; outputIsError?: boolean }) {
  return (
    <div className="lab-code">
      <div className="file">
        <span>{file}</span>
        <span>{kind}</span>
      </div>
      <pre tabIndex={0} aria-label={file}>
        {lines.map((l, i) => (
          <span key={i} className={`ln${active.includes(i + 1) ? ' active' : ''}`} aria-current={active.includes(i + 1) ? 'true' : undefined}>
            <i aria-hidden="true">{i + 1}</i>
            {l || ' '}
            {'\n'}
          </span>
        ))}
      </pre>
      {output !== undefined && (
        <div className={`lab-output${outputIsError ? ' error' : ''}`} aria-live="polite">
          {output}
        </div>
      )}
    </div>
  )
}

/** Mobile shows one frame at a time; the others collapse to their caption. */
export function useFrameFocus(auto: number) {
  const [manual, setManual] = useState<number | null>(null)
  useEffect(() => setManual(null), [auto])
  return [manual ?? auto, setManual] as const
}
