import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { Block } from '~/lib/content/types'
import { useT } from '~/lib/i18n'
import { CodeBlock } from './code-block'
import { Quiz } from './quiz'
import { LabSlot } from '~/features/labs/lab-slot'

type Ctx = { lessonKey: string; stepId: string }

export function Blocks({ blocks, ctx }: { blocks: Block[]; ctx: Ctx }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} ctx={ctx} />
      ))}
    </>
  )
}

function BlockView({ block, ctx }: { block: Block; ctx: Ctx }) {
  const T = useT()
  switch (block.type) {
    case 'html':
      // Content is authored in this repo and compiled with raw HTML disabled.
      return <div className="prose" dangerouslySetInnerHTML={{ __html: block.html }} />
    case 'code':
      return <CodeBlock block={block} />
    case 'quiz':
      return <Quiz quiz={block} lessonKey={ctx.lessonKey} stepId={ctx.stepId} />
    case 'lab':
      return <LabSlot labId={block.labId} lessonKey={ctx.lessonKey} />
    case 'os':
      return <OsTabs tabs={block.tabs} ctx={ctx} />
    case 'callout':
      if (block.tone === 'deep') {
        return (
          <>
            <details className="deep">
              <summary>{T.lesson_deep_label()}</summary>
              <div>
                <Blocks blocks={block.blocks} ctx={ctx} />
              </div>
            </details>
            <p className="deep-hidden-note">{T.lesson_deep_hidden()}</p>
          </>
        )
      }
      return (
        <aside className={`callout callout-${block.tone}`}>
          <span className="callout-label">{block.tone === 'note' ? T.callout_note() : block.tone === 'warn' ? T.callout_warn() : T.callout_sim()}</span>
          <Blocks blocks={block.blocks} ctx={ctx} />
        </aside>
      )
  }
}

type Os = 'macos' | 'windows' | 'linux'
const OS_KEY = 'sd:os'

function guessOs(): Os {
  try {
    const saved = localStorage.getItem(OS_KEY)
    if (saved === 'macos' || saved === 'windows' || saved === 'linux') return saved
  } catch {
    // ignore
  }
  const p = `${navigator.platform} ${navigator.userAgent}`.toLowerCase()
  if (p.includes('win')) return 'windows'
  if (p.includes('mac')) return 'macos'
  return 'linux'
}

/** ARIA tabs. Prerendered with the first tab; switches to the visitor's OS after hydration. */
function OsTabs({ tabs, ctx }: { tabs: Extract<Block, { type: 'os' }>['tabs']; ctx: Ctx }) {
  const T = useT()
  const id = useId()
  const [active, setActive] = useState<Os>(tabs[0]?.os ?? 'macos')
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    const g = guessOs()
    if (tabs.some((t) => t.os === g)) setActive(g)
  }, [tabs])

  function choose(os: Os) {
    setActive(os)
    try {
      localStorage.setItem(OS_KEY, os)
    } catch {
      // ignore
    }
  }

  function onKey(e: KeyboardEvent, i: number) {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const next = (i + dir + tabs.length) % tabs.length
    choose(tabs[next]!.os)
    refs.current[next]?.focus()
  }

  const label = { macos: T.os_macos(), windows: T.os_windows(), linux: T.os_linux() }
  return (
    <div className="os-tabs">
      <div role="tablist" aria-label={T.os_choose()}>
        {tabs.map((t, i) => (
          <button
            key={t.os}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            type="button"
            id={`${id}-${t.os}-tab`}
            aria-controls={`${id}-${t.os}`}
            aria-selected={active === t.os}
            tabIndex={active === t.os ? 0 : -1}
            onClick={() => choose(t.os)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {label[t.os]}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.os} role="tabpanel" id={`${id}-${t.os}`} aria-labelledby={`${id}-${t.os}-tab`} hidden={active !== t.os}>
          <Blocks blocks={t.blocks} ctx={ctx} />
        </div>
      ))}
    </div>
  )
}
