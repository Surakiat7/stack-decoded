import { useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { CodeBlock as CodeBlockData } from '~/lib/content/types'
import { useT } from '~/lib/i18n'
import { cn } from '@/lib/utils'

const KIND = {
  runs: { key: 'code_kind_runs', cls: 'border-success/40 text-success' },
  'fails-to-compile': { key: 'code_kind_fails', cls: 'border-destructive/40 text-destructive' },
  partial: { key: 'code_kind_partial', cls: 'border-input text-muted-foreground' },
  concept: { key: 'code_kind_concept', cls: 'border-input text-muted-foreground' },
} as const

export function CodeBlock({ block, highlight = [], className, bare = false }: { block: CodeBlockData; highlight?: number[]; className?: string; bare?: boolean }) {
  const T = useT()
  const preRef = useRef<HTMLPreElement>(null)
  const [copy, setCopy] = useState<'idle' | 'ok' | 'fail'>('idle')
  const hl = new Set(highlight)
  const kind = KIND[block.kind]

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(block.raw)
      setCopy('ok')
    } catch {
      // Clipboard can be blocked (insecure context, permissions): select the text instead.
      const sel = window.getSelection()
      if (preRef.current && sel) {
        const range = document.createRange()
        range.selectNodeContents(preRef.current)
        sel.removeAllRanges()
        sel.addRange(range)
      }
      setCopy('fail')
    }
    window.setTimeout(() => setCopy('idle'), 2500)
  }

  const label = block.file ?? block.label ?? block.language
  return (
    // `bare` sits inside another surface (a quiz card): a tint instead of a second bordered card.
    <figure className={cn('my-6 max-w-[52rem] min-w-0 overflow-hidden', bare ? 'rounded-lg bg-muted' : 'rounded-xl border bg-card', className)}>
      <figcaption className={cn('flex min-h-12 flex-wrap items-center justify-between gap-2 py-1 pr-1 pl-4', bare ? 'border-b border-background' : 'border-b')}>
        <span className="font-mono text-[0.8125rem] break-all text-muted-foreground">{label}</span>
        <span className="flex items-center gap-1">
          <Badge variant="outline" className={cn('rounded-full font-normal', kind.cls)}>
            {T[kind.key]()}
          </Badge>
          <Button variant="ghost" size="sm" onClick={onCopy} aria-live="polite">
            {copy === 'ok' ? <Check /> : <Copy />}
            {copy === 'ok' ? T.code_copied() : T.code_copy()}
          </Button>
        </span>
      </figcaption>
      {copy === 'fail' && (
        <p role="status" className="text-meta border-b px-4 py-2">
          {T.code_copy_failed()}
        </p>
      )}
      {/* tabIndex lets keyboard users scroll long lines; the label says so. */}
      <pre ref={preRef} tabIndex={0} aria-label={`${label} · ${T.code_scroll_hint()}`} className="code-lines overflow-x-auto py-3 outline-offset-[-2px]">
        <code>
          {block.lines.map((html, i) => {
            const n = block.startLine + i
            return (
              <span key={n} className={cn('ln', hl.has(n) && 'is-active')}>
                <i aria-hidden="true">{n}</i>
                <span dangerouslySetInnerHTML={{ __html: html || ' ' }} />
                {'\n'}
              </span>
            )
          })}
        </code>
      </pre>
    </figure>
  )
}
