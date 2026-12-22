import { useMemo, useRef } from 'react'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '~/components/native-select'
import { Segmented } from '~/components/segmented'
import type { LabProps } from '../registry'
import { LabShell, useFrameFocus, useStepper } from '../player'
import type { SeqLab, SeqStep, Tone } from './types'

const TONE: Record<Tone, string> = { idle: '#67717b', active: '#75BCFF', wait: '#EFBF88', ok: '#8CDFBD', err: '#FFB4A8', skip: '#3a3f46' }

export function makeSequenceLab(lab: SeqLab) {
  return function SequenceLab({ lang, full, search, onSearch, onInteract }: LabProps) {
    const th = lang === 'th'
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
      // Switching variant keeps the step when its meaning exists in the new sequence.
      onSearch(next)
    }
    const stepper = useStepper(ids, current, (s) => set({ step: s }))
    const [frame, setFrame] = useFrameFocus(step.edge ? 0 : 1)
    const v = lab.variants.find((x) => x.id === variant)!

    return (
      <LabShell
        id={lab.id}
        lang={lang}
        full={full}
        title={lab.title[lang]}
        badge={lab.badge[lang]}
        settings={
          <>
            {lab.variants.length > 1 && (
              <Segmented label={v.file} value={variant} onChange={(id) => set({ variant: id })} options={lab.variants.map((x) => ({ value: x.id, label: x.label[lang] }))} />
            )}
            {lab.input && (
              <div className="flex items-center gap-3">
                <Label htmlFor={`${lab.id}-input`} className="text-[0.9375rem] font-normal text-subtle">
                  {lab.input.label[lang]}
                </Label>
                <NativeSelect id={`${lab.id}-input`} value={input} onChange={(e) => set({ input: e.target.value, step: ids[0] })} wrapperClassName="min-w-56">
                  {lab.input.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label[lang]}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </>
        }
        frames={[
          { title: th ? 'เส้นทางการทำงาน' : 'Execution path', drawing: <Graph lab={lab} step={step} lang={lang} />, caption: nodeSummary(lab, step, lang) || '—' },
          {
            title: th ? 'ข้อมูลก่อนและหลัง' : 'Data before and after',
            drawing: <Layers step={step} lang={lang} />,
            caption: step.layers.filter((l) => l.changed).map((l) => l.label[lang]).join(' · ') || (th ? 'ยังไม่มีอะไรเปลี่ยน' : 'Nothing changed yet'),
          },
        ]}
        frame={frame}
        onFrame={setFrame}
        stepper={stepper}
        stepTitles={steps.map((s) => s.title[lang])}
        explain={{ title: step.title[lang], why: step.why[lang] }}
        code={{ file: v.file, kind: v.label[lang], lines: v.code, active: step.activeLines, output: step.output, outputIsError: step.outputError }}
        table={{
          head: ['#', th ? 'ขั้น' : 'Step', th ? 'ผลที่สังเกตได้' : 'Observable result'],
          rows: steps.map((s, i) => ({ key: s.id, current: s.id === current, cells: [String(i + 1), s.title[lang], s.output ?? '—'] })),
        }}
        note={lab.note[lang]}
        links={lab.links?.map((l) => ({ href: l.href, label: l.label[lang] }))}
      />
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
    <svg viewBox={`0 0 ${W} 200`} role="img" aria-label={nodeSummary(lab, step, lang) || lab.title[lang]} className="lab-svg">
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
  return (
    <svg viewBox="0 0 400 200" role="img" aria-label={rows.map((r) => `${r.label[lang]}: ${r.value}`).join('; ')} className="lab-svg">
      {rows.map((r, i) => {
        const yy = 16 + i * (170 / Math.max(rows.length, 1))
        const xx = 16 + i * 14
        return (
          <g key={i} className="fade">
            <rect x={xx} y={yy} width={340} height={44} rx={6} fill="#0b0d0f" stroke={r.changed ? '#75BCFF' : '#67717b'} />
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
