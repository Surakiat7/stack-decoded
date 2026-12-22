import { Component, Suspense, type ReactNode } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import { useHydrated } from '~/lib/hooks'
import { useLang, useT } from '~/lib/i18n'
import { progress } from '~/features/progress/store'
import { LABS } from './registry'

/**
 * Labs are client-only: their state comes from the URL query, which the
 * prerendered HTML can't know. The prose and code around them render
 * without waiting for this chunk.
 */
export function LabSlot({ labId, lessonKey, full = false }: { labId: string; lessonKey?: string; full?: boolean }) {
  const T = useT()
  const lang = useLang()
  const hydrated = useHydrated()
  const search = useSearch({ strict: false }) as Record<string, unknown>
  const navigate = useNavigate()
  const Lab = LABS[labId]
  if (!Lab) return null

  const box = full ? 'lab grid min-h-[60vh] place-items-center px-4 text-center' : 'lab my-8 grid min-h-72 place-items-center rounded-xl border border-border p-6 text-center max-md:-mx-4 max-md:rounded-none'
  const fallback = (
    <div className={box}>
      <p role="status" className="text-meta flex items-center gap-2">
        <LoaderCircle aria-hidden className="size-4 animate-spin" />
        {T.lab_loading()}
      </p>
    </div>
  )
  if (!hydrated) return fallback

  return (
    <LabErrorBoundary
      fallback={
        <div className={box}>
          <p role="alert" className="text-meta">
            {T.lab_failed()}
          </p>
        </div>
      }
    >
      <Suspense fallback={fallback}>
        <Lab
          lang={lang}
          full={full}
          search={search}
          onSearch={(next) => {
            // replace: stepping through a lab shouldn't flood the back button
            navigate({ to: '.', search: ((prev: Record<string, unknown>) => ({ ...prev, ...next })) as never, replace: true, resetScroll: false, hash: (h) => h ?? '' })
          }}
          onInteract={() => lessonKey && progress.mark(lessonKey, 'tried')}
        />
      </Suspense>
    </LabErrorBoundary>
  )
}

class LabErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
