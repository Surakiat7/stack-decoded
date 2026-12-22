import { useMemo, useRef } from 'react'
import { t } from '~/lib/i18n'
import type { LabProps } from '../registry'
import { LabCode, LabControls, useFrameFocus, useStepper } from '../player'
import type { SeqLab, SeqStep, Tone } from './types'

const TONE: Record<Tone, string> = { idle: '#67717b', active: '#75BCFF', wait: '#EFBF88', ok: '#8CDFBD', err: '#FFB4A8', skip: '#3a3f46' }

export function makeSequenceLab(lab: SeqLab) {
  return function SequenceLab({ lang, full, search, onSearch, onInteract }: LabProps) {
    const T = t(lang)
    const variant = lab.variants.some((v) => v.id === search.variant) ? String(search.variant) : lab.variants[0]!.id
    const input = lab.input?.options.some((o) => o.id === search.input) ? String(search.input) : (lab.input?.options[0]?.id ?? '')
    const steps = useMemo(() => lab.steps(variant, input), [variant, input])
    const ids = steps.map((s) => s.id)
    const current = ids.includes(String(search.step)) ? String(search.step) : ids[0]!
    const step = steps.find((s) => s.id === current)!
    const touched = useRef(false)
    const set = (next: Record<string, string | undefined>) => {
      if (!touched.current) {
        touched.current = true
        onInteract()
      }
      // Switching variant or input keeps the step when its meaning exists in the new sequence.
      onSearch(next)
    }
    const stepper = useStepper(ids, current, (s) => set({ step: s }))
    const [frame, setFrame] = useFrameFocus(step.edge ? 0 : 1)
    const v = lab.variants.find((x) => x.id === variant)!

    return (
      <section className={`lab${full ? ' lab-full' : ''}`} aria-labelledby={`${lab.id}-title`}>
        <div className="lab-inner">
          <div className="lab-top">
            <h3 id={`${lab.id}-title`} className="lab-title">
              {lab.title[lang]}
            </h3>
            <span className="lab-badge">{lab.badge[lang]}</span>
          </div>
          <div className="lab-settings" role="group" aria-label={T.lab_input()}>
            {lab.variants.length > 1 && (
              <div className="segment" role="group" aria-label={v.file}>
                {lab.variants.map((x) => (
                  <button key={x.id} type="button" aria-pressed={x.id === variant} onClick={() => set({ variant: x.id })}>
                    {x.label[lang]}
                  </button>
                ))}
              </div>
            )}
            {lab.input && (
              <label>
                {lab.input.label[lang]}
                <select
                  value={input}
                  onChange={(e) => set({ input: e.target.value, step: ids[0] })}
                  style={{ font: 'inherit', background: '#0d0f12', color: '#EDEFF2', border: '1px solid #6b737d', borderRadius: 6, minHeight: 40, padding: '4px 8px', maxWidth: '100%' }}
                >
                  {lab.input.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label[lang]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="frames frames-2">
            <figure className={`frame${frame === 0 ? ' current' : ''}`}>
              <figcaption>
                <span>
                  <b>01 / </b>
                  {lang === 'th' ? 'เส้นทางการทำงาน' : 'Execution path'}
                </span>
                <button type="button" className="btn frame-toggle" aria-pressed={frame === 0} onClick={() => setFrame(0)}>
                  {frame === 0 ? T.lab_in_view() : T.lab_show_frame()}
                </button>
              </figcaption>
              <Graph lab={lab} step={step} lang={lang} />
              <p>{nodeSummary(lab, step, lang)}</p>
            </figure>
            <figure className={`frame${frame === 1 ? ' current' : ''}`}>
              <figcaption>
                <span>
                  <b>02 / </b>
                  {lang === 'th' ? 'ข้อมูลก่อนและหลัง' : 'Data before and after'}
                </span>
                <button type="button" className="btn frame-toggle" aria-pressed={frame === 1} onClick={() => setFrame(1)}>
                  {frame === 1 ? T.lab_in_view() : T.lab_show_frame()}
                </button>
              </figcaption>
              <Layers step={step} lang={lang} />
              <p>{step.layers.filter((l) => l.changed).map((l) => l.label[lang]).join(' · ') || (lang === 'th' ? 'ยังไม่มีอะไรเปลี่ยน' : 'Nothing changed yet')}</p>
            </figure>
          </div>

          <LabControls lang={lang} stepper={stepper} stepTitles={steps.map((s) => s.title[lang])} />

          <div className="lab-under">
            <section aria-live="polite">
              <h3>{step.title[lang]}</h3>
              <p>{step.why[lang]}</p>
            </section>
            <LabCode file={v.file} kind={v.label[lang]} lines={v.code} active={step.activeLines} output={step.output} outputIsError={step.outputError} />
          </div>

          <details className="lab-extra">
            <summary>{T.lab_table()}</summary>
            <table className="lab-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">{lang === 'th' ? 'ขั้น' : 'Step'}</th>
                  <th scope="col">{lang === 'th' ? 'ผลที่สังเกตได้' : 'Observable result'}</th>
                </tr>
              </thead>
              <tbody>
                {steps.map((s, i) => (
                  <tr key={s.id} aria-current={s.id === current ? 'step' : undefined}>
                    <td>{i + 1}</td>
                    <td>{s.title[lang]}</td>
                    <td>{s.output ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <p className="lab-meta" style={{ marginTop: 14 }}>
            {lab.note[lang]}
          </p>
          {lab.links && (
            <div className="lab-links">
              {lab.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener">
                  {l.label[lang]} ↗
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    )
  }
}

function nodeSummary(lab: SeqLab, step: SeqStep, lang: 'th' | 'en') {
  return lab.nodes
    .map((n) => ({ n, s: step.nodes[n.id] }))
    .filter((x) => x.s && x.s.tone !== 'idle' && x.s.tone !== 'skip')
    .map((x) => `${x.n.label[lang]}${x.s!.text ? `: ${x.s!.text[lang]}` : ''}`)
    .join(' · ')
}

/** Nodes left to right; the firing edge is drawn in blue, skipped nodes dashed. */
function Graph({ lab, step, lang }: { lab: SeqLab; step: SeqStep; lang: 'th' | 'en' }) {
  const n = lab.nodes.length
  const W = 400
  const gap = W / n
  const x = (i: number) => gap / 2 + i * gap
  const y = 86
  const idx = (id: string) => lab.nodes.findIndex((nd) => nd.id === id)
  return (
    <svg viewBox={`0 0 ${W} 200`} role="img" aria-label={nodeSummary(lab, step, lang)}>
      <defs>
        <pattern id={`${lab.id}-grid`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#1f2428" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height="200" fill={`url(#${lab.id}-grid)`} />
      {lab.nodes.slice(1).map((_, i) => (
        <path key={i} d={`M${x(i) + 26} ${y}H${x(i + 1) - 26}`} stroke="#3a3f46" strokeWidth={1.2} />
      ))}
      {step.edge && idx(step.edge[0]) >= 0 && idx(step.edge[1]) >= 0 && (
        <path
          key={step.id}
          className="trace"
          d={(() => {
            const a = x(idx(step.edge![0]))
            const b = x(idx(step.edge![1]))
            const dir = b > a ? 1 : -1
            return `M${a + 26 * dir} ${y - 6}H${b - 26 * dir}`
          })()}
          stroke="#75BCFF"
          strokeWidth={2}
          markerEnd=""
        />
      )}
      {lab.nodes.map((nd, i) => {
        const s = step.nodes[nd.id] ?? { tone: 'idle' as Tone }
        const c = TONE[s.tone]
        return (
          <g key={nd.id} className="fade">
            <circle cx={x(i)} cy={y} r={24} fill="#181a1e" stroke={c} strokeWidth={s.tone === 'active' ? 2 : 1.3} strokeDasharray={s.tone === 'skip' ? '4 5' : undefined} />
            <text x={x(i)} y={y + 4} className="ts" textAnchor="middle" style={{ fill: s.tone === 'idle' || s.tone === 'skip' ? '#8b929c' : '#EDEFF2' }}>
              {String(i + 1).padStart(2, '0')}
            </text>
            <text x={x(i)} y={y + 46} className="ts" textAnchor="middle" style={{ fill: '#cfd3d7' }}>
              {nd.label[lang]}
            </text>
            {s.text && (
              <text x={x(i)} y={y + 64} className="ts" textAnchor="middle" style={{ fill: c }}>
                {s.text[lang]}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** Stacked layers (like overlapping artboards): each is the same data at a different stage. */
function Layers({ step, lang }: { step: SeqStep; lang: 'th' | 'en' }) {
  const rows = step.layers
  const h = 200
  return (
    <svg viewBox={`0 0 400 ${h}`} role="img" aria-label={rows.map((r) => `${r.label[lang]}: ${r.value}`).join('; ')}>
      {rows.map((r, i) => {
        const yy = 16 + i * (170 / Math.max(rows.length, 1))
        const xx = 16 + i * 14
        return (
          <g key={i} className="fade">
            <rect x={xx} y={yy} width={340} height={44} rx={4} fill="#0b0d0f" stroke={r.changed ? '#75BCFF' : '#67717b'} />
            <text x={xx + 12} y={yy + 17} className="ts">
              {r.label[lang]}
            </text>
            <text x={xx + 12} y={yy + 35} className="t" style={{ fill: r.changed ? '#75BCFF' : '#cfd3d7', fontSize: 12.5 }}>
              {r.value.length > 46 ? `${r.value.slice(0, 45)}…` : r.value}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
