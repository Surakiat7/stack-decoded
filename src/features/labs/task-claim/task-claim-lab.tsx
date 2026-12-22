import { useEffect, useMemo, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, ArrowRight, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Segmented } from '~/components/segmented'
import { t } from '~/lib/i18n'
import type { LabProps } from '../registry'
import { LabShell, useFrameFocus, useStepper } from '../player'
import { CODE, STEPS, claimModel, parseInput, type ClaimView, type Mode, type Outcome } from './model'

const BLUE = '#75BCFF'
const DIM = '#67717b'
const WHITE = '#EDEFF2'
const GRAY = '#AAB3BF'
const GREEN = '#8CDFBD'
const AMBER = '#EFBF88'

const outcomeColor = (o: Outcome) => (o === 'pending' ? DIM : o === 'ok' ? GREEN : AMBER)

export default function TaskClaimLab({ lang, full, search, onSearch, onInteract }: LabProps) {
  const T = t(lang)
  const input = parseInput(search)
  const view = useMemo(() => claimModel(input, lang), [input.mode, input.first, input.rollback, input.step, lang])
  const touched = useRef(false)
  const set = (next: Record<string, string | undefined>) => {
    if (!touched.current) {
      touched.current = true
      onInteract()
    }
    onSearch(next)
  }
  const stepper = useStepper(STEPS, input.step, (step) => set({ step }))
  const [frame, setFrame] = useFrameFocus(view.focusFrame)
  const stepIndex = STEPS.indexOf(input.step)

  // ←/→ step through when focus is inside the lab but not in a control that uses arrows itself.
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, [role="radiogroup"], [role="group"], [role="tablist"]')) return
      if (e.key === 'ArrowRight') stepper.next()
      if (e.key === 'ArrowLeft') stepper.prev()
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  })

  const th = lang === 'th'
  return (
    <div ref={root}>
      <LabShell
        id="claim"
        lang={lang}
        full={full}
        title={T.claim_title()}
        lead={full ? T.claim_lead() : undefined}
        badge={`${T.lab_sim_badge()} · PostgreSQL Read Committed`}
        settings={
          <>
            <Segmented<Mode>
              label="SQL"
              value={input.mode}
              onChange={(mode) => set({ mode })}
              options={[
                { value: 'old', label: T.claim_mode_old() },
                { value: 'safe', label: T.claim_mode_safe() },
              ]}
            />
            <Button variant="outline" onClick={() => set({ first: input.first === 'may' ? 'non' : 'may' })}>
              <ArrowLeftRight />
              {T.claim_first()}: {view.first.name}
            </Button>
            <div className="flex min-h-11 items-center gap-3">
              <Checkbox id="claim-rollback" checked={input.rollback} onCheckedChange={(c) => set({ rollback: c === true ? '1' : undefined })} />
              <Label htmlFor="claim-rollback" className="cursor-pointer text-[0.9375rem] font-normal">
                {T.claim_rollback()}
              </Label>
            </div>
          </>
        }
        frames={[
          { title: th ? 'คำขอที่ส่งเข้ามา' : 'Incoming requests', drawing: <RequestsFrame v={view} label={view.captions[0]} lang={lang} step={stepIndex} />, caption: view.captions[0] },
          { title: th ? 'แถวในตาราง tasks' : 'The tasks row', drawing: <RowFrame v={view} label={view.captions[1]} lang={lang} />, caption: view.captions[1] },
          { title: th ? 'ผลของแต่ละคน' : 'Each outcome', drawing: <OutcomeFrame v={view} label={view.captions[2]} />, caption: view.captions[2] },
        ]}
        frame={frame}
        onFrame={setFrame}
        stepper={stepper}
        stepTitles={STEPS.map((s) => claimModel({ ...input, step: s }, lang).title)}
        explain={{ title: view.title, why: view.why, hint: view.hint }}
        code={{
          file: 'claim-task.sql',
          kind: input.mode === 'safe' ? (th ? 'เงื่อนไขอยู่ในคำสั่งเดียว' : 'One conditional write') : th ? 'ตรวจแยกแล้วค่อยเขียน' : 'Separate check',
          lines: CODE[input.mode],
          active: view.activeLines,
          output: `${view.first.name}: ${view.first.http}   ${view.second.name}: ${view.second.http}   assignee_id (committed) = ${view.committedOwner}`,
        }}
        table={{
          head: ['#', view.first.name, view.second.name, 'assignee_id'],
          rows: view.table.map((r, k) => ({ key: r.step, current: r.step === input.step, cells: [String(k + 1), r.first, r.second, r.row] })),
          footnote: `* ${th ? 'ค่าที่ยังไม่ commit คนอื่นอ่านไม่เห็น' : 'uncommitted — invisible to other sessions'}`,
        }}
        extra={
          <details className="group border-t border-border pt-2">
            <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium">
              <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
              {T.claim_question()}
            </summary>
            <div className="max-w-prose space-y-3 pb-2 text-subtle">
              <p>{T.claim_answer()}</p>
              <p className="rounded-lg border border-border bg-card px-4 py-3 text-[0.9375rem]">{T.claim_review_comment()}</p>
            </div>
          </details>
        }
        note={T.claim_note()}
        links={[
          {
            href: 'review',
            label: T.claim_go_review(),
            internal: (
              <Link to="/$lang/review/$case" params={{ lang, case: 'postgres-check-then-write' }} className="text-label inline-flex items-center gap-1 text-lab-blue underline-offset-4 hover:underline">
                {T.claim_go_review()}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            ),
          },
          { href: 'https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED', label: 'PostgreSQL · Read Committed' },
          { href: 'https://www.postgresql.org/docs/current/sql-update.html', label: 'UPDATE … RETURNING' },
        ]}
      />
    </div>
  )
}

function Grid() {
  return (
    <>
      <defs>
        <pattern id="claim-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#1f2428" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="370" height="220" fill="url(#claim-grid)" />
    </>
  )
}

/** Frame 1: two overlapping request cards — the same action from two people (layered comparison). */
function RequestsFrame({ v, label, lang, step }: { v: ClaimView; label: string; lang: 'th' | 'en'; step: number }) {
  const card = (x: number, y: number, name: string, id: number, focus: boolean, status: Outcome) => {
    const c = focus ? BLUE : DIM
    return (
      <g className="fade">
        <rect x={x} y={y} width={226} height={89} rx={6} fill="#0b0d0f" stroke={c} />
        <text x={x + 15} y={y + 24} className="tl" style={{ fill: focus ? BLUE : WHITE }}>
          {name}
        </text>
        <text x={x + 210} y={y + 23} className="ts" textAnchor="end">
          user {id}
        </text>
        <path d={`M${x + 14} ${y + 35}h198`} stroke="#2e343a" />
        <text x={x + 12} y={y + 56} className="ts">
          POST /projects/7/tasks/42/claim
        </text>
        <text x={x + 14} y={y + 77} className="ts" style={{ fill: focus ? BLUE : GRAY }}>
          {lang === 'th' ? 'หน้าจอ: ว่าง' : 'UI: unassigned'} · {status === 'pending' ? '…' : status.toUpperCase()}
        </text>
      </g>
    )
  }
  return (
    <svg viewBox="0 0 370 220" role="img" aria-label={label} className="lab-svg">
      {card(106, 22, v.second.name, v.second.userId, step === 3, v.second.status)}
      {card(37, 107, v.first.name, v.first.userId, step === 2, v.first.status)}
      <path d="M274 147h39v-25" stroke={BLUE} strokeWidth={1.4} fill="none" className="dash" />
    </svg>
  )
}

/** Frame 2: the row inside the database, with the lock and the uncommitted value (architecture view). */
function RowFrame({ v, label, lang }: { v: ClaimView; label: string; lang: 'th' | 'en' }) {
  const owner = v.pendingOwner ? `${v.pendingOwner}*` : v.committedOwner
  return (
    <svg viewBox="0 0 370 220" role="img" aria-label={label} className="lab-svg">
      <Grid />
      <rect x={39} y={22} width={292} height={172} rx={10} fill="#090b0d" stroke="#6b737d" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={54 + 10 * i} cy={38} r={2.9} fill="#545d65" />
      ))}
      <text x={314} y={42} className="ts" textAnchor="end">
        tasks
      </text>
      <path d="M39 52H331" stroke="#333a42" />
      <text x={55} y={76} className="ts">
        id
      </text>
      <text x={116} y={76} className="ts">
        project_id
      </text>
      <text x={222} y={76} className="ts">
        assignee_id
      </text>
      <rect x={49} y={87} width={271} height={40} rx={4} fill="#0f1721" stroke={v.rowLocked ? AMBER : '#3a546d'} className="fade" />
      <text x={56} y={113} className="t">
        42
      </text>
      <text x={116} y={113} className="t">
        7
      </text>
      <text x={222} y={113} className="tb">
        {owner}
      </text>
      {v.rowLocked && (
        <g>
          <rect x={296} y={96} width={14} height={11} rx={2} fill="none" stroke={AMBER} strokeWidth={1.4} />
          <path d="M299 96v-4a4 4 0 0 1 8 0v4" fill="none" stroke={AMBER} strokeWidth={1.4} />
        </g>
      )}
      <path d="M318 88v39h23v31h18" stroke={BLUE} strokeWidth={1.6} fill="none" className="trace" key={owner} />
      <text x={55} y={152} className="tm" style={{ fill: v.rowLocked ? AMBER : GRAY }}>
        {v.rowLocked ? (lang === 'th' ? 'แถวถูกล็อก' : 'Row locked') : v.committedOwner === 'NULL' ? (lang === 'th' ? 'ว่าง อ่านได้' : 'Available') : lang === 'th' ? 'บันทึกแล้ว' : 'Committed'}
      </text>
      <text x={55} y={176} className="ts">
        committed · {v.committedOwner}
      </text>
    </svg>
  )
}

/** Frame 3: a branching node graph — which path each request actually took. */
function OutcomeFrame({ v, label }: { v: ClaimView; label: string }) {
  const node = (x: number, y: number, r: number, stroke: string, text: string) => (
    <g className="fade">
      <circle cx={x} cy={y} r={r} fill="#181a1e" stroke={stroke} strokeWidth={1.3} />
      <text x={x} y={y + 5} className="tm" textAnchor="middle" style={{ fill: stroke === DIM ? GRAY : WHITE }}>
        {text}
      </text>
    </g>
  )
  const ca = outcomeColor(v.first.status)
  const cb = outcomeColor(v.second.status)
  return (
    <svg viewBox="0 0 370 220" role="img" aria-label={label} className="lab-svg">
      <path d="M185 78L106 133" stroke={ca} strokeWidth={1.5} fill="none" className="dash trace" key={`a${v.first.status}`} />
      <path d="M185 78L264 133" stroke={cb} strokeWidth={1.5} fill="none" className="dash trace" key={`b${v.second.status}`} />
      {node(185, 56, 33, BLUE, '#42')}
      {node(95, 141, 32, ca, v.first.name)}
      {node(275, 141, 32, cb, v.second.name)}
      <text x={95} y={202} className="tm" textAnchor="middle" style={{ fill: ca === DIM ? GRAY : ca }}>
        {v.first.http}
      </text>
      <text x={275} y={202} className="tm" textAnchor="middle" style={{ fill: cb === DIM ? GRAY : cb }}>
        {v.second.http}
      </text>
    </svg>
  )
}
