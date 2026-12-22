// One segmented-control look for every "pick one of a few" choice: language,
// reading mode, lab variants. Built on Radix ToggleGroup (keyboard arrows,
// roving focus); the language switch reuses the same classes on real links.
import type { ReactNode } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

export const segmentedRoot = 'inline-flex items-stretch overflow-hidden rounded-lg border border-input bg-card'
export const segmentedItem =
  'inline-flex h-11 min-w-11 items-center justify-center gap-2 px-4 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring data-[state=on]:bg-foreground data-[state=on]:text-background aria-[current=true]:bg-foreground aria-[current=true]:text-background [&+&]:border-l [&+&]:border-input'

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode }[]
  label: string
  className?: string
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn(segmentedRoot, 'gap-0 shadow-none', className)}
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} className={cn(segmentedItem, 'rounded-none first:rounded-none last:rounded-none')}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
