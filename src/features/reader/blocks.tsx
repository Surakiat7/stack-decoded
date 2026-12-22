import { useEffect, useState } from 'react'
import { ChevronDown, EyeOff } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Callout } from '~/components/callout'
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
      if (block.tone === 'deep') return <DeepDive blocks={block.blocks} ctx={ctx} />
      return (
        <Callout tone={block.tone} label={block.tone === 'note' ? T.callout_note() : block.tone === 'warn' ? T.callout_warn() : T.callout_sim()}>
          <Blocks blocks={block.blocks} ctx={ctx} />
        </Callout>
      )
  }
}

function DeepDive({ blocks, ctx }: { blocks: Block[]; ctx: Ctx }) {
  const T = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Collapsible open={open} onOpenChange={setOpen} className="deep-block my-6 max-w-prose rounded-xl border bg-card">
        <CollapsibleTrigger className="group flex min-h-12 w-full items-center gap-2 rounded-xl px-4 text-left font-medium hover:bg-muted">
          <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
          {T.lesson_deep_label()}
        </CollapsibleTrigger>
        {/* Rendered even when closed, so the prerendered page and search engines keep the text. */}
        <CollapsibleContent forceMount className="px-4 pb-4 data-[state=closed]:hidden">
          <Blocks blocks={blocks} ctx={ctx} />
        </CollapsibleContent>
      </Collapsible>
      <p className="deep-hidden-note text-meta my-4 items-center gap-2">
        <EyeOff aria-hidden className="size-4" />
        {T.lesson_deep_hidden()}
      </p>
    </>
  )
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

/** Radix Tabs (arrow keys, roving focus). Prerendered with the first tab; switches to the visitor's OS after hydration. */
function OsTabs({ tabs, ctx }: { tabs: Extract<Block, { type: 'os' }>['tabs']; ctx: Ctx }) {
  const T = useT()
  const [active, setActive] = useState<Os>(tabs[0]?.os ?? 'macos')

  useEffect(() => {
    const g = guessOs()
    if (tabs.some((t) => t.os === g)) setActive(g)
  }, [tabs])

  function choose(os: string) {
    setActive(os as Os)
    try {
      localStorage.setItem(OS_KEY, os)
    } catch {
      // ignore
    }
  }

  const label = { macos: T.os_macos(), windows: T.os_windows(), linux: T.os_linux() }
  return (
    <Tabs value={active} onValueChange={choose} className="my-6 max-w-prose gap-4">
      <TabsList aria-label={T.os_choose()} className="h-11 w-full justify-start overflow-x-auto rounded-lg bg-muted p-1 sm:w-fit">
        {tabs.map((t) => (
          <TabsTrigger key={t.os} value={t.os} className="h-9 flex-none px-4 data-[state=active]:bg-card">
            {label[t.os]}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.os} value={t.os} forceMount className="data-[state=inactive]:hidden">
          <Blocks blocks={t.blocks} ctx={ctx} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
