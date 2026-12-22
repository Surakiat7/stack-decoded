import { useEffect, useMemo, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { t } from '~/lib/i18n'
import type { LabProps } from '../registry'
import { LabCode, LabControls, useFrameFocus, useStepper } from '../player'
import { CODE, STEPS, claimModel, parseInput, type ClaimView, type Outcome } from './model'

const BLUE = '#75BCFF'
const DIM = '#67717b'
const WHITE = '#EDEFF2'
const GRAY = '#AAB3BF'
const GREEN = '#8CDFBD'
const AMBER = '#EFBF88'

const outcomeColor = (o: Outcome) => (o === 'pending' ? DIM : o === 'wait' ? AMBER : o === 'ok' ? GREEN : o === 'conflict' ? AMBER : AMBER)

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
  const stepTitles = STEPS.map((s) => claimModel({ ...input, step: s }, lang).title)

  // Keyboard: ←/→ step through when focus is inside the lab but not in a text field.
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, [role="tablist"], .stepbar')) return
      if (e.key === 'ArrowRight') stepper.next()
      if (e.key === 'ArrowLeft') stepper.prev()
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  })

  const names = [lang === 'th' ? 'คำขอที่ส่งเข้ามา' : 'Incoming requests', lang === 'th' ? 'แถวในตาราง tasks' : 'The tasks row', lang === 'th' ? 'ผลของแต่ละคน' : 'Each outcome']

  return (
    <section ref={root} className={`lab${full ? ' lab-full' : ''}`} aria-labelledby="claim-title">
      <div className="lab-inner">
        <div className="lab-top">
          <div>
            <p className="lab-meta" style={{ margin: 0 }}>
              POSTGRESQL / READ COMMITTED
            </p>
            {full ? (
              <h1 id="claim-title" className="lab-title" style={{ fontSize: 'clamp(1.6rem, 1.2rem + 1.6vw, 2.4rem)' }}>
                {T.claim_title()}
              </h1>
            ) : (
              <h3 id="claim-title" className="lab-title">
                {T.claim_title()}
              </h3>
            )}
            {full && <p style={{ color: '#b9bdc4', maxWidth: '62ch', margin: '6px 0 0' }}>{T.claim_lead()}</p>}
          </div>
          <span className="lab-badge">{T.lab_sim_badge()} · 2 connections</span>
        </div>

        <div className="lab-settings" role="group" aria-label={T.lab_input()}>
          <div className="segment" role="group" aria-label="SQL">
            <button type="button" aria-pressed={input.mode === 'old'} onClick={() => set({ mode: 'old' })}>
              {T.claim_mode_old()}
            </button>
            <button type="button" aria-pressed={input.mode === 'safe'} onClick={() => set({ mode: 'safe' })}>
              {T.claim_mode_safe()}
            </button>
          </div>
          <button type="button" className="btn" onClick={() => set({ first: input.first === 'may' ? 'non' : 'may' })}>
            {T.claim_first()}: {view.first.name} ⇄
          </button>
          <label>
            <input type="checkbox" checked={input.rollback} onChange={(e) => set({ rollback: e.target.checked ? '1' : undefined })} />
            {T.claim_rollback()}
          </label>
        </div>

        <div className="frames">
          {[0, 1, 2].map((k) => (
            <figure key={k} className={`frame${frame === k ? ' current' : ''}`}>
              <figcaption>
                <span>
                  <b>0{k + 1} / </b>
                  {names[k]}
                </span>
                <button type="button" className="btn frame-toggle" aria-pressed={frame === k} onClick={() => setFrame(k)}>
                  {frame === k ? T.lab_in_view() : T.lab_show_frame()}
                </button>
              </figcaption>
              {k === 0 && <RequestsFrame v={view} label={view.captions[0]} lang={lang} step={STEPS.indexOf(input.step)} />}
              {k === 1 && <RowFrame v={view} label={view.captions[1]} lang={lang} />}
              {k === 2 && <OutcomeFrame v={view} label={view.captions[2]} />}
              <p>{view.captions[k]}</p>
            </figure>
          ))}
        </div>

        <LabControls lang={lang} stepper={stepper} stepTitles={stepTitles} />

        <div className="lab-under">
          <section aria-live="polite">
            <h3>{view.title}</h3>
            <p>{view.why}</p>
            <p className="hint">{view.hint}</p>
          </section>
          <LabCode
            file="claim-task.sql"
            kind={input.mode === 'safe' ? (lang === 'th' ? 'เงื่อนไขอยู่ในคำสั่งเดียว' : 'One conditional write') : lang === 'th' ? 'ตรวจแยกแล้วค่อยเขียน' : 'Separate check'}
            lines={CODE[input.mode]}
            active={view.activeLines}
            output={`${view.first.name}: ${view.first.http}   ${view.second.name}: ${view.second.http}   assignee_id (committed) = ${view.committedOwner}`}
          />
        </div>

        <details className="lab-extra">
          <summary>{T.lab_table()}</summary>
          <table className="lab-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">{view.first.name}</th>
                <th scope="col">{view.second.name}</th>
                <th scope="col">assignee_id</th>
              </tr>
            </thead>
            <tbody>
              {view.table.map((r, k) => (
                <tr key={r.step} aria-current={r.step === input.step ? 'step' : undefined}>
                  <td>{k + 1}</td>
                  <td>{r.first}</td>
                  <td>{r.second}</td>
                  <td>{r.row}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="lab-meta">* {lang === 'th' ? 'ค่าที่ยังไม่ commit คนอื่นอ่านไม่เห็น' : 'uncommitted — invisible to other sessions'}</p>
        </details>

        <details className="lab-extra">
          <summary>{T.claim_question()}</summary>
          <p>{T.claim_answer()}</p>
          <p style={{ color: '#c7cbd2' }}>{T.claim_review_comment()}</p>
        </details>

        <p className="lab-meta" style={{ marginTop: 14 }}>
          {T.claim_note()}
        </p>
        <div className="lab-links">
          <Link to="/$lang/review/$case" params={{ lang, case: 'postgres-check-then-write' }}>
            {T.claim_go_review()} →
          </Link>
          <a href="https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED" target="_blank" rel="noopener">
            PostgreSQL · Read Committed ↗
          </a>
          <a href="https://www.postgresql.org/docs/current/sql-update.html" target="_blank" rel="noopener">
            UPDATE … RETURNING ↗
          </a>
        </div>
      </div>
    </section>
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
        <rect x={x} y={y} width={226} height={89} rx={4} fill="#0b0d0f" stroke={c} />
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
    <svg viewBox="0 0 370 220" role="img" aria-label={label}>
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
    <svg viewBox="0 0 370 220" role="img" aria-label={label}>
      <Grid />
      <rect x={39} y={22} width={292} height={172} rx={9} fill="#090b0d" stroke="#6b737d" />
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
      <rect x={49} y={87} width={271} height={40} rx={3} fill="#0f1721" stroke={v.rowLocked ? AMBER : '#3a546d'} className="fade" />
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
    <svg viewBox="0 0 370 220" role="img" aria-label={label}>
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
