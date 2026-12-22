import { describe, expect, test } from 'vitest'
import { STEPS, claimModel, parseInput, type ClaimInput } from '~/features/labs/task-claim/model'
import { compiles, ownModel, ownSteps, parseOwn } from '~/features/labs/ownership/model'

const at = (i: Partial<ClaimInput>) => claimModel({ mode: 'old', first: 'may', rollback: false, step: 'readback', ...i }, 'en')

describe('task-claim model (PostgreSQL Read Committed)', () => {
  test('check-then-write: both get 200 and the second writer owns the task', () => {
    const v = at({ mode: 'old' })
    expect([v.first.http, v.second.http]).toEqual(['200', '200'])
    expect(v.finalOwner).toBe('Non')
  })

  test('guarded write: the first keeps it, the second gets 409', () => {
    const v = at({ mode: 'safe' })
    expect([v.first.http, v.second.http]).toEqual(['200', '409'])
    expect(v.finalOwner).toBe('May')
  })

  test('rollback lets the waiter win in both versions', () => {
    for (const mode of ['old', 'safe'] as const) {
      const v = at({ mode, rollback: true })
      expect(v.first.http).toBe('ROLLBACK')
      expect(v.finalOwner).toBe('Non')
    }
  })

  test('the winner follows who went first, not a name', () => {
    expect(at({ mode: 'safe', first: 'non' }).finalOwner).toBe('Non')
    expect(at({ mode: 'old', first: 'non' }).finalOwner).toBe('May')
  })

  test('while the lock is held, readers still see the committed NULL', () => {
    const v = at({ step: 'lock' })
    expect(v.rowLocked).toBe(true)
    expect(v.committedOwner).toBe('NULL')
    expect(v.second.status).toBe('wait')
  })

  test('step ids mean the same thing in both modes, so switching keeps the step', () => {
    for (const step of STEPS) {
      expect(claimModel({ mode: 'old', first: 'may', rollback: false, step }, 'th').focusFrame).toBe(claimModel({ mode: 'safe', first: 'may', rollback: false, step }, 'th').focusFrame)
    }
  })

  test('changing only the language changes the words, not the outcome', () => {
    const th = claimModel({ mode: 'safe', first: 'may', rollback: false, step: 'readback' }, 'th')
    const en = claimModel({ mode: 'safe', first: 'may', rollback: false, step: 'readback' }, 'en')
    expect([th.first.http, th.second.http, th.committedOwner]).toEqual([en.first.http, en.second.http, en.committedOwner])
    expect(th.title).not.toBe(en.title)
  })

  test('malformed query values fall back to a safe start', () => {
    expect(parseInput({ mode: 'drop table', step: '99', rollback: 'yes' })).toEqual({ mode: 'old', first: 'may', rollback: false, step: 'open' })
    expect(parseInput({ mode: 'guarded', step: 'commit' }).mode).toBe('safe')
  })
})

describe('ownership model', () => {
  test('move + using title again never shows a partly-run program', () => {
    const input = parseOwn({ scenario: 'move', last: '1', step: 'error' })
    expect(compiles(input)).toBe(false)
    expect(ownSteps(input)).toEqual(['compile', 'error'])
    const v = ownModel(input, 'en')
    expect(v.output).toEqual([])
    expect(v.error).toContain('E0382')
  })

  test('clone allocates a second heap buffer; borrow does not', () => {
    const clone = ownModel({ scenario: 'clone', last: true, step: 'assign' }, 'en')
    const borrow = ownModel({ scenario: 'borrow', last: true, step: 'assign' }, 'en')
    expect(clone.heap).toHaveLength(2)
    expect(borrow.heap).toHaveLength(1)
    expect(borrow.vars.find((v) => v.name === 'task_title')?.state).toBe('ref')
  })

  test('after a move only the new owner frees the text', () => {
    const v = ownModel({ scenario: 'move', last: false, step: 'drop' }, 'en')
    expect(v.vars.find((x) => x.name === 'title')?.state).toBe('moved')
    expect(v.heap.every((h) => h.state === 'freed')).toBe(true)
    expect(v.output).toEqual(['Review checkout'])
  })
})
