import { useMemo, useRef } from 'react'
import { t } from '~/lib/i18n'
import type { LabProps } from '../registry'
import { LabCode, LabControls, useFrameFocus, useStepper } from '../player'
import { compiles, ownCode, ownModel, parseOwn, type OwnView, type Scenario } from './model'

const BLUE = '#75BCFF'
const DIM = '#67717b'
const AMBER = '#EFBF88'
const RED = '#FFB4A8'

export default function OwnershipLab({ lang, full, search, onSearch, onInteract }: LabProps) {
  const T = t(lang)
  const input = parseOwn(search)
  const view = useMemo(() => ownModel(input, lang), [input.scenario, input.last, input.step, lang])
  const touched = useRef(false)
  const set = (next: Record<string, string | undefined>) => {
    if (!touched.current) {
      touched.current = true
      onInteract()
    }
    onSearch(next)
  }
  const stepper = useStepper(view.steps, view.step, (step) => set({ step }))
  const [frame, setFrame] = useFrameFocus(view.step === 'compile' || view.step === 'error' ? 0 : 1)
  const titles = view.steps.map((s) => ownModel({ ...input, step: s }, lang).title)
  const ok = compiles(input)
  const scenarioLabel: Record<Scenario, string> = { move: lang === 'th' ? 'ย้าย (move)' : 'Move', borrow: lang === 'th' ? 'ยืม (&)' : 'Borrow (&)', clone: 'clone()' }

  return (
    <section className={`lab${full ? ' lab-full' : ''}`} aria-labelledby="own-title">
      <div className="lab-inner">
        <div className="lab-top">
          <h3 id="own-title" className="lab-title">
            {lang === 'th' ? 'String หนึ่งก้อน ใครเป็นเจ้าของ?' : 'One String. Who owns it?'}
          </h3>
          <span className="lab-badge">{T.lab_sim_badge()} · {lang === 'th' ? 'แบบจำลองเชิงแนวคิด' : 'conceptual model'}</span>
        </div>
        <div className="lab-settings" role="group" aria-label={T.lab_input()}>
          <div className="segment" role="group" aria-label="let task_title = …">
            {(['move', 'borrow', 'clone'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={input.scenario === s} onClick={() => set({ scenario: s, step: 'compile' })}>
                {scenarioLabel[s]}
              </button>
            ))}
          </div>
          <label>
            <input type="checkbox" checked={input.last} onChange={(e) => set({ last: e.target.checked ? '1' : undefined, step: 'compile' })} />
            {lang === 'th' ? 'เปิดบรรทัดที่ 5: println!("{title}")' : 'Enable line 5: println!("{title}")'}
          </label>
        </div>

        <div className="frames frames-2">
          <figure className={`frame${frame === 0 ? ' current' : ''}`}>
            <figcaption>
              <span>
                <b>01 / </b>
                {lang === 'th' ? 'ตัวแปรใน main' : 'Variables in main'}
              </span>
              <button type="button" className="btn frame-toggle" aria-pressed={frame === 0} onClick={() => setFrame(0)}>
                {frame === 0 ? T.lab_in_view() : T.lab_show_frame()}
              </button>
            </figcaption>
            <StackFrame v={view} ok={ok} lang={lang} />
            <p>{ok ? varSummary(view, lang) : lang === 'th' ? 'ยังไม่มีตัวแปรไหนถูกสร้าง เพราะโปรแกรมไม่ได้รัน' : 'No variable exists: the program never ran.'}</p>
          </figure>
          <figure className={`frame${frame === 1 ? ' current' : ''}`}>
            <figcaption>
              <span>
                <b>02 / </b>heap
              </span>
              <button type="button" className="btn frame-toggle" aria-pressed={frame === 1} onClick={() => setFrame(1)}>
                {frame === 1 ? T.lab_in_view() : T.lab_show_frame()}
              </button>
            </figcaption>
            <HeapFrame v={view} lang={lang} />
            <p>
              {lang === 'th'
                ? `ข้อความใน heap: ${view.heap.filter((h) => h.state === 'live').length} ก้อน`
                : `Live heap buffers: ${view.heap.filter((h) => h.state === 'live').length}`}
            </p>
          </figure>
        </div>

        <LabControls lang={lang} stepper={stepper} stepTitles={titles} />

        <div className="lab-under">
          <section aria-live="polite">
            <h3>{view.title}</h3>
            <p>{view.why}</p>
          </section>
          <LabCode
            file="src/main.rs"
            kind={ok ? (lang === 'th' ? 'คอมไพล์ผ่าน' : 'compiles') : lang === 'th' ? 'คอมไพล์ไม่ผ่าน' : 'does not compile'}
            lines={ownCode(input.scenario, input.last)}
            active={view.activeLines}
            output={view.error ?? (view.output.length ? view.output.join('\n') : lang === 'th' ? '(ยังไม่มีผลลัพธ์)' : '(no output yet)')}
            outputIsError={!!view.error}
          />
        </div>
        <p className="lab-meta" style={{ marginTop: 14 }}>
          {lang === 'th'
            ? 'แบบจำลองเพื่อการเรียน · ไม่ได้รันคอมไพเลอร์จริง · ข้อความ error ย่อมาจากรูปแบบที่ rustc รายงาน'
            : 'Teaching model · no real compiler run · the error text is abridged from rustc’s format'}
        </p>
      </div>
    </section>
  )
}

function varSummary(v: OwnView, lang: 'th' | 'en') {
  const word = (s: string) =>
    lang === 'th'
      ? ({ none: 'ยังไม่มี', owner: 'เป็นเจ้าของ', moved: 'ถูกย้ายแล้ว ใช้ไม่ได้', ref: 'ยืมอยู่', dropped: 'หมดขอบเขต' } as Record<string, string>)[s]
      : ({ none: 'not yet', owner: 'owner', moved: 'moved, unusable', ref: 'borrowing', dropped: 'out of scope' } as Record<string, string>)[s]
  return v.vars.map((x) => `${x.name}: ${word(x.state)}`).join(' · ')
}

function StackFrame({ v, ok, lang }: { v: OwnView; ok: boolean; lang: 'th' | 'en' }) {
  const label = ok ? varSummary(v, lang) : 'compile error'
  if (!ok) {
    return (
      <svg viewBox="0 0 370 200" role="img" aria-label={label}>
        <rect x={40} y={40} width={290} height={120} rx={6} fill="#0b0d0f" stroke={v.error ? RED : DIM} strokeDasharray="4 5" />
        <text x={185} y={95} className="tm" textAnchor="middle" style={{ fill: v.error ? RED : '#cfd3d7' }}>
          {v.error ? 'error[E0382]' : 'cargo check …'}
        </text>
        <text x={185} y={122} className="ts" textAnchor="middle">
          {v.error ? (lang === 'th' ? 'หยุดก่อนรัน' : 'stopped before running') : lang === 'th' ? 'ตรวจความเป็นเจ้าของ' : 'checking ownership'}
        </text>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 370 200" role="img" aria-label={label}>
      {v.vars.map((x, i) => {
        const y = 30 + i * 82
        const live = x.state === 'owner' || x.state === 'ref'
        const color = x.state === 'moved' ? AMBER : live ? BLUE : DIM
        return (
          <g key={x.name} className="fade">
            <text x={24} y={y + 16} className="t" style={{ fill: x.state === 'none' ? '#7b838c' : '#EDEFF2' }}>
              {x.name}
            </text>
            <rect x={24} y={y + 24} width={230} height={38} rx={4} fill="#0b0d0f" stroke={color} />
            {x.state === 'ref' ? (
              <text x={36} y={y + 48} className="ts">
                &amp;title → ({lang === 'th' ? 'ชี้ไปที่ตัวแปร title' : 'points at title'})
              </text>
            ) : x.state === 'owner' ? (
              <text x={36} y={y + 48} className="ts">
                ptr · len · capacity
              </text>
            ) : x.state === 'moved' ? (
              <>
                <text x={36} y={y + 48} className="ts" style={{ fill: AMBER }}>
                  {lang === 'th' ? 'ถูกย้ายแล้ว (ใช้ไม่ได้)' : 'moved (unusable)'}
                </text>
                <path d={`M24 ${y + 24}L254 ${y + 62}`} stroke={AMBER} strokeWidth={1.2} />
              </>
            ) : (
              <text x={36} y={y + 48} className="ts">
                {x.state === 'dropped' ? (lang === 'th' ? 'หมดขอบเขต' : 'out of scope') : '—'}
              </text>
            )}
            {x.points !== null && x.state !== 'ref' && <path d={`M254 ${y + 43}H${320}`} stroke={BLUE} strokeWidth={1.5} className="trace" />}
          </g>
        )
      })}
      {v.vars[1]?.state === 'ref' && <path d="M240 136 C 300 136, 300 74, 254 74" fill="none" stroke={BLUE} strokeWidth={1.5} className="dash trace" />}
    </svg>
  )
}

function HeapFrame({ v, lang }: { v: OwnView; lang: 'th' | 'en' }) {
  const label = lang === 'th' ? `ข้อความใน heap ${v.heap.length} ก้อน` : `${v.heap.length} heap buffers`
  return (
    <svg viewBox="0 0 370 200" role="img" aria-label={label}>
      <defs>
        <pattern id="own-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#1f2428" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={370} height={200} fill="url(#own-grid)" />
      {v.heap.length === 0 && (
        <text x={185} y={104} className="ts" textAnchor="middle">
          {lang === 'th' ? '(ยังไม่มีข้อมูลใน heap)' : '(nothing on the heap yet)'}
        </text>
      )}
      {v.heap.map((h, i) => {
        const y = 40 + i * 82
        const live = h.state === 'live'
        return (
          <g key={h.id} className="fade">
            <path d={`M0 ${y + 24}H60`} stroke={live ? BLUE : DIM} strokeWidth={1.5} className="trace" />
            <rect x={60} y={y} width={250} height={48} rx={4} fill="#0f1721" stroke={live ? BLUE : DIM} strokeDasharray={live ? undefined : '4 5'} />
            <text x={74} y={y + 30} className="tb" style={{ fill: live ? BLUE : '#7b838c' }}>
              "Review checkout"
            </text>
            <text x={300} y={y - 6} className="ts" textAnchor="end">
              {live ? `buffer #${h.id}` : lang === 'th' ? `คืนแล้ว #${h.id}` : `freed #${h.id}`}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
