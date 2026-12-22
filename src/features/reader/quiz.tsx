import { useEffect, useId, useState } from 'react'
import type { QuizBlock } from '~/lib/content/types'
import { useT } from '~/lib/i18n'
import { drafts, progress } from '~/features/progress/store'
import { CodeBlock } from './code-block'

const LABEL = { predict: 'quiz_predict_label', practice: 'quiz_practice_label', review: 'quiz_review_label' } as const

/**
 * Pick → submit → see why every option is right or wrong. The answer is only
 * revealed after a submission, and a practice question counts as "passed"
 * only when answered correctly — never just by opening the page.
 */
export function Quiz({ quiz, lessonKey, stepId }: { quiz: QuizBlock; lessonKey: string; stepId: string }) {
  const T = useT()
  const name = useId()
  const draftKey = `quiz:${quiz.id}`
  const [choice, setChoice] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [hints, setHints] = useState(0)
  const [nudge, setNudge] = useState(false)

  // Restore an unsent choice after a language switch (same tab only).
  useEffect(() => {
    setChoice(drafts.get<string | null>(draftKey, null))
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
    <section className="quiz" aria-labelledby={`${name}-q`}>
      <p className="eyebrow" style={{ margin: 0 }}>
        {T[LABEL[quiz.kind]]()}
      </p>
      <p id={`${name}-q`} style={{ fontWeight: 600, margin: '4px 0 8px' }}>
        {quiz.question}
      </p>
      {quiz.code && <CodeBlock block={quiz.code} />}
      <fieldset disabled={submitted}>
        <legend className="sr-only">{quiz.question}</legend>
        {quiz.options.map((o) => {
          const state = submitted ? (o.correct ? 'correct' : o.id === choice ? 'wrong' : '') : ''
          return (
            <label key={o.id} className={`opt ${state}`}>
              <input
                type="radio"
                name={name}
                value={o.id}
                checked={choice === o.id}
                onChange={() => {
                  setChoice(o.id)
                  setNudge(false)
                  drafts.set(draftKey, o.id)
                }}
              />
              <span>
                {o.label}
                {submitted && <span className="why">{o.why}</span>}
              </span>
            </label>
          )
        })}
      </fieldset>
      {hints >= 1 && !submitted && <p className="hint">{quiz.hints[0]}</p>}
      {hints >= 2 && !submitted && <p className="hint">{quiz.hints[1]}</p>}
      <div className="quiz-actions" aria-live="polite">
        {!submitted ? (
          <>
            <button type="button" className="btn btn-primary" onClick={submit}>
              {T.quiz_check()}
            </button>
            {hints < 2 && (
              <button type="button" className="btn" onClick={() => setHints((h) => h + 1)}>
                {hints === 0 ? T.quiz_hint_1() : T.quiz_hint_2()}
              </button>
            )}
            {nudge && <span className="meta">{T.quiz_choose_first()}</span>}
          </>
        ) : (
          <>
            <span className={`verdict ${correct ? 'ok' : 'no'}`}>{correct ? `✓ ${T.quiz_correct()}` : `✗ ${T.quiz_wrong()}`}</span>
            {!correct && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSubmitted(false)
                  setChoice(null)
                }}
              >
                {T.quiz_retry()}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
