import type { Lang } from '~/lib/i18n'

export type Bi = Record<Lang, string>
export type Tone = 'idle' | 'active' | 'wait' | 'ok' | 'err' | 'skip'

/**
 * A data-driven lab: an execution graph (nodes + the edge that is firing)
 * next to a layered view of the data before and after, both tied to the code
 * lines running at that step. New courses add a lab by writing one of these.
 */
export type SeqLab = {
  id: string
  title: Bi
  /** What kind of evidence this is, shown on the badge: always a simulation. */
  badge: Bi
  note: Bi
  nodes: { id: string; label: Bi; sub?: Bi }[]
  /** Two implementations compared step-by-step; step ids match by meaning. */
  variants: { id: string; label: Bi; file: string; code: string[] }[]
  /** One thing the learner can change at a time. */
  input?: { id: string; label: Bi; options: { id: string; label: Bi }[] }
  steps: (variant: string, input: string) => SeqStep[]
  links?: { href: string; label: Bi }[]
}

export type SeqStep = {
  /** Stable meaning, shared across variants, e.g. "validate". */
  id: string
  title: Bi
  why: Bi
  activeLines: number[]
  /** The edge carrying data right now (from → to). */
  edge?: [string, string]
  nodes: Record<string, { tone: Tone; text?: Bi }>
  layers: { label: Bi; value: string; changed?: boolean }[]
  output?: string
  outputError?: boolean
}
