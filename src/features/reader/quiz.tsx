import { useEffect, useId, useState } from 'react'
import { CircleCheck, CircleX, Lightbulb, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import type { QuizBlock } from '~/lib/content/types'
import { useT } from '~/lib/i18n'
import { drafts, progress } from '~/features/progress/store'
import { cn } from '@/lib/utils'
import { CodeBlock } from './code-block'

const LABEL = { predict: 'quiz_predict_label', practice: 'quiz_practice_label', review: 'quiz_review_label' } as const

/**
 * Pick → submit → see why every option is right or wrong. The answer is only
 * revealed after a submission, and a practice question counts as "passed"
 * only when answered correctly — never just by opening the page.
 */
export function Quiz({ quiz, lessonKey, stepId }: { quiz: QuizBlock; lessonKey: string; stepId: string }) {
  const T = useT()
  const id = useId()
  const draftKey = `quiz:${quiz.id}`
  const [choice, setChoice] = useState<string>('')
  const [submitted, setSubmitted] = useState(false)
  const [hints, setHints] = useState(0)
  const [nudge, setNudge] = useState(false)

  // Restore an unsent choice after a language switch (same tab only).
  useEffect(() => {
    setChoice(drafts.get<string>(draftKey, ''))
  }, [draftKey])

  const picked = quiz.options.find((o) => o.id === choice)
  const correct = submitted && picked?.correct === true

  function submit() {
    if (!picked) {
      setNudge(true)
      return
    }
    setSubmitted(true)
    drafts.clear(draftKey)
    if (picked.correct) {
      progress.clearMistake(quiz.id)
      if (quiz.kind === 'practice') progress.mark(lessonKey, 'passed')
    } else {
      progress.recordMistake(quiz.id, lessonKey, stepId, picked.id)
    }
  }

  return (
    <section className="quiz my-8 max-w-prose rounded-xl border bg-card p-5 sm:p-6" aria-labelledby={`${id}-q`}>
      <p className="text-label text-primary">{T[LABEL[quiz.kind]]()}</p>
      <p id={`${id}-q`} className="text-heading mt-1">
        {quiz.question}
      </p>
      {quiz.code && <CodeBlock block={quiz.code} bare className="my-4" />}
      <RadioGroup
        value={choice}
        onValueChange={(v) => {
          setChoice(v)
          setNudge(false)
          drafts.set(draftKey, v)
        }}
        disabled={submitted}
        aria-labelledby={`${id}-q`}
        className="mt-4 gap-2"
      >
        {quiz.options.map((o) => {
          const state = submitted ? (o.correct ? 'correct' : o.id === choice ? 'wrong' : 'other') : 'open'
          return (
            <Label
              key={o.id}
              htmlFor={`${id}-${o.id}`}
              className={cn(
                'flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-base leading-relaxed font-normal transition-colors',
                state === 'open' && 'hover:bg-muted has-[[data-state=checked]]:border-foreground',
                state === 'correct' && 'border-success/50 bg-success-soft',
                state === 'wrong' && 'border-destructive/50 bg-destructive-soft',
                state === 'other' && 'opacity-80',
                submitted && 'cursor-default',
              )}
            >
              <RadioGroupItem id={`${id}-${o.id}`} value={o.id} className="mt-1" />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                {o.label}
                {submitted && <span className="text-meta mt-1 block">{o.why}</span>}
              </span>
              {state === 'correct' && <CircleCheck aria-hidden className="mt-1 size-5 shrink-0 text-success" />}
              {state === 'wrong' && <CircleX aria-hidden className="mt-1 size-5 shrink-0 text-destructive" />}
            </Label>
          )
        })}
      </RadioGroup>

      {!submitted && hints > 0 && (
        <ul className="mt-4 space-y-2">
          {quiz.hints.slice(0, hints).map((h, i) => (
            <li key={i} className="flex gap-2 rounded-lg bg-info-soft px-3 py-2 text-[0.9375rem]">
              <Lightbulb aria-hidden className="mt-1 size-4 shrink-0 text-ring" />
              {h}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3" aria-live="polite">
        {!submitted ? (
          <>
            <Button onClick={submit}>{T.quiz_check()}</Button>
            {hints < 2 && (
              <Button variant="outline" onClick={() => setHints((h) => h + 1)}>
                <Lightbulb />
                {hints === 0 ? T.quiz_hint_1() : T.quiz_hint_2()}
              </Button>
            )}
            {nudge && <span className="text-meta">{T.quiz_choose_first()}</span>}
          </>
        ) : (
          <>
            <span className={cn('verdict text-label inline-flex items-center gap-1.5', correct ? 'text-success' : 'text-destructive')}>
              {correct ? <CircleCheck aria-hidden className="size-5" /> : <CircleX aria-hidden className="size-5" />}
              {correct ? T.quiz_correct() : T.quiz_wrong()}
            </span>
            {!correct && (
              <Button
                variant="outline"
                onClick={() => {
                  setSubmitted(false)
                  setChoice('')
                }}
              >
                <RotateCcw />
                {T.quiz_retry()}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
