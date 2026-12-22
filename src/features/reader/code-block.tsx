import { useRef, useState } from 'react'
import type { CodeBlock as CodeBlockData } from '~/lib/content/types'
import { useT } from '~/lib/i18n'

const KIND_KEY = {
  runs: 'code_kind_runs',
  'fails-to-compile': 'code_kind_fails',
  partial: 'code_kind_partial',
  concept: 'code_kind_concept',
} as const

export function CodeBlock({ block, highlight = [] }: { block: CodeBlockData; highlight?: number[] }) {
  const T = useT()
  const preRef = useRef<HTMLPreElement>(null)
  const [copy, setCopy] = useState<'idle' | 'ok' | 'fail'>('idle')
  const hl = new Set(highlight)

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

  // Shell snippets are copied, so they get a copy button even without a file.
  const label = block.file ?? block.label
  return (
    <figure className="code" style={{ margin: undefined }}>
      <div className="code-head">
        <span className="file">{label ? label : block.language}</span>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className={`kind kind-${block.kind}`}>{T[KIND_KEY[block.kind]]()}</span>
          <button type="button" className="btn btn-quiet" onClick={onCopy} aria-live="polite">
            {copy === 'ok' ? T.code_copied() : T.code_copy()}
          </button>
        </span>
      </div>
      {copy === 'fail' && (
        <p role="status" className="meta" style={{ padding: '4px 14px', margin: 0 }}>
          {T.code_copy_failed()}
        </p>
      )}
      {/* tabIndex lets keyboard users scroll long lines; the label says so. */}
      <pre ref={preRef} tabIndex={0} aria-label={`${label ?? block.language} · ${T.code_scroll_hint()}`}>
        <code>
          {block.lines.map((html, i) => {
            const n = block.startLine + i
            return (
              <span key={n} className={`ln${hl.has(n) ? ' hl' : ''}`}>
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
