import { Suspense, lazy, useRef, useState, type ReactNode } from 'react'

const LazySheet = lazy(() => import('./lazy-sheet'))

/** Trigger props + a sheet element that only downloads after the first open. */
export function useLazySheet({ side, title, className }: { side: 'left' | 'right'; title: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return {
    open,
    close: () => setOpen(false),
    triggerProps: {
      ref: trigger,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': open,
      onClick: () => {
        setLoaded(true)
        setOpen(true)
      },
    },
    render: (children: ReactNode) =>
      loaded ? (
        <Suspense fallback={null}>
          <LazySheet open={open} onOpenChange={setOpen} side={side} title={title} returnFocus={trigger} className={className}>
            {children}
          </LazySheet>
        </Suspense>
      ) : null,
  }
}
