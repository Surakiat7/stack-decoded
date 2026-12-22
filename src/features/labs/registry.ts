// Allowed lab ids. Lesson Markdown can only embed labs listed here; each is a
// separate chunk loaded when the lab scrolls into a page that needs it.
import { lazy, type ComponentType } from 'react'
import type { Lang } from '~/lib/i18n'

export type LabProps = {
  lang: Lang
  full: boolean
  /** Current URL query. Labs read their own keys (scenario, step, mode…) and ignore the rest. */
  search: Record<string, unknown>
  onSearch: (next: Record<string, string | undefined>) => void
  /** Called on the first real interaction, so "tried" is never set by just opening a page. */
  onInteract: () => void
}

export const LABS: Record<string, ComponentType<LabProps>> = {
  'task-claim': lazy(() => import('./task-claim/task-claim-lab')),
  ownership: lazy(() => import('./ownership/ownership-lab')),
  borrowing: lazy(() => import('./sequence/borrowing')),
  'nest-validation': lazy(() => import('./sequence/nest-validation')),
  'fastapi-blocking': lazy(() => import('./sequence/fastapi-blocking')),
  'go-cancel': lazy(() => import('./sequence/go-cancel')),
  'efcore-concurrency': lazy(() => import('./sequence/efcore-concurrency')),
}
