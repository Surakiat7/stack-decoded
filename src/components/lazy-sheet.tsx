// Loaded on first open (see use-lazy-sheet.tsx), so Radix Dialog and its
// scroll-lock code stay out of every page's first load.
import type { ReactNode, RefObject } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

export default function LazySheet({
  open,
  onOpenChange,
  side,
  title,
  returnFocus,
  className,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  side: 'left' | 'right'
  title: string
  returnFocus: RefObject<HTMLButtonElement | null>
  className?: string
  children: ReactNode
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        className={cn('w-[min(340px,88vw)] overflow-y-auto p-4', className)}
        // The trigger lives outside this lazily loaded tree; send focus back to it explicitly.
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          returnFocus.current?.focus()
        }}
      >
        <SheetHeader className="px-0">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  )
}
