import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * The browser's own <select>, styled like every other 44px control. Chosen over
 * a custom listbox: native pickers work best on phones and add no JavaScript.
 */
export function NativeSelect({ className, wrapperClassName, controlSize = 'default', ...props }: ComponentProps<'select'> & { wrapperClassName?: string; controlSize?: 'default' | 'sm' }) {
  return (
    <span className={cn('relative inline-flex', wrapperClassName)}>
      <select
        {...props}
        className={cn(
          'w-full cursor-pointer appearance-none rounded-lg border border-input bg-card pr-10 pl-3 text-[0.9375rem] text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50',
          controlSize === 'sm' ? 'h-9' : 'h-11',
          className,
        )}
      />
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
    </span>
  )
}
