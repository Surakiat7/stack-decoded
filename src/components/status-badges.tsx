import { Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { LessonProgress } from '~/features/progress/store'
import { useT } from '~/lib/i18n'

/** Read / tried / passed, shown only for states actually reached. */
export function StatusBadges({ st }: { st?: LessonProgress }) {
  const T = useT()
  if (!st || !(st.read || st.tried || st.passed)) return null
  const items = [
    [st.read, T.lesson_status_read()],
    [st.tried, T.lesson_status_tried()],
    [st.passed, T.lesson_status_passed()],
  ] as const
  return (
    <span className="status-dots flex flex-wrap gap-1.5">
      {items
        .filter(([on]) => on)
        .map(([, label]) => (
          <Badge key={label} variant="secondary" className="gap-1 rounded-full bg-success-soft font-normal text-success">
            <Check aria-hidden className="size-3" />
            {label}
          </Badge>
        ))}
    </span>
  )
}
