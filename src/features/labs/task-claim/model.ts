// Pure state model for the task-claim lab: same input → same frames, code
// highlight, outcome and explanation. The UI only renders what this returns.
//
// Behaviour modelled: PostgreSQL, Read Committed, two separate connections.
// In Read Committed an UPDATE that waited on a row lock re-evaluates its WHERE
// against the updated row once the first transaction commits; if the first
// rolls back, the waiter proceeds against the original row.
// https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED
import type { Lang } from '~/lib/i18n'

export const STEPS = ['open', 'read', 'lock', 'resolve', 'readback'] as const
export type StepId = (typeof STEPS)[number]
export type Mode = 'old' | 'safe'
export type Person = 'may' | 'non'

export type ClaimInput = { mode: Mode; first: Person; rollback: boolean; step: StepId }

export const parseInput = (s: Record<string, unknown>): ClaimInput => ({
  mode: s.mode === 'safe' || s.mode === 'guarded' ? 'safe' : 'old',
  first: s.first === 'non' ? 'non' : 'may',
  rollback: s.rollback === '1' || s.rollback === 1 || s.rollback === true,
  step: (STEPS as readonly string[]).includes(String(s.step)) ? (s.step as StepId) : 'open',
})

const NAME: Record<Person, Record<Lang, string>> = { may: { th: 'เมย์', en: 'May' }, non: { th: 'นนท์', en: 'Non' } }
const USER_ID: Record<Person, number> = { may: 11, non: 22 }

export const CODE: Record<Mode, string[]> = {
  old: [
    '-- $1 = task_id, $2 = project_id',
    'SELECT assignee_id FROM tasks',
    'WHERE id = $1 AND project_id = $2;',
    '-- app: continue only if assignee_id IS NULL',
    'UPDATE tasks SET assignee_id = $3',
    'WHERE id = $1 AND project_id = $2',
    'RETURNING id, assignee_id;',
  ],
  safe: [
    '-- $1 = task_id, $2 = project_id, $3 = actor_id',
    'UPDATE tasks',
    'SET assignee_id = $3',
    'WHERE id = $1',
    '  AND project_id = $2',
    '  AND assignee_id IS NULL',
    'RETURNING id, assignee_id;',
  ],
}

/** Lines (1-based) that are executing at each step. */
const ACTIVE: Record<Mode, Record<StepId, number[]>> = {
  old: { open: [], read: [2, 3, 4], lock: [5, 6], resolve: [5, 6, 7], readback: [7] },
  safe: { open: [], read: [6], lock: [2, 3, 4, 5, 6], resolve: [6], readback: [7] },
}

export type Outcome = 'pending' | 'wait' | 'ok' | 'conflict' | 'rolledback'

export type ClaimView = {
  first: { who: Person; name: string; userId: number; status: Outcome; http: string }
  second: { who: Person; name: string; userId: number; status: Outcome; http: string }
  /** Value of assignee_id as other sessions can read it (committed). */
  committedOwner: string
  /** Uncommitted value held by the first transaction, if any. */
  pendingOwner: string | null
  rowLocked: boolean
  finalOwner: string | null
  title: string
  why: string
  hint: string
  captions: [string, string, string]
  activeLines: number[]
  /** Which frame best explains this step (used on small screens). */
  focusFrame: 0 | 1 | 2
  /** Data for the accessible table alternative. */
  table: { step: StepId; first: string; second: string; row: string }[]
}

const tr = (lang: Lang, th: string, en: string) => (lang === 'th' ? th : en)

export function claimModel(input: ClaimInput, lang: Lang): ClaimView {
  const { mode, rollback, step } = input
  const safe = mode === 'safe'
  const A = input.first
  const B: Person = A === 'may' ? 'non' : 'may'
  const a = NAME[A][lang]
  const b = NAME[B][lang]
  const i = STEPS.indexOf(step)

  // Who owns the row at the end? Second writer wins if the guard is missing or the first rolled back.
  const winner: Person = rollback || !safe ? B : A
  const w = NAME[winner][lang]

  const statusA: Outcome = i < 2 ? 'pending' : i === 2 ? 'pending' : rollback ? 'rolledback' : 'ok'
  const statusB: Outcome = i < 2 ? 'pending' : i === 2 ? 'wait' : safe && !rollback ? 'conflict' : 'ok'
  const http = (o: Outcome) => ({ pending: '…', wait: 'WAIT', ok: '200', conflict: '409', rolledback: 'ROLLBACK' })[o]

  const committedOwner = i < 3 ? 'NULL' : String(USER_ID[winner])
  const pendingOwner = i === 2 ? String(USER_ID[A]) : null

  const title = [
    tr(lang, 'ทายก่อนว่าใครได้งาน', 'Predict who ends up owning the task'),
    safe
      ? tr(lang, 'ไม่ต้องอ่านแยก ให้เงื่อนไขอยู่ใน UPDATE', 'No separate read: the condition lives in the UPDATE')
      : tr(lang, 'ทั้งคู่ผ่านการตรวจจากค่าเดิม', 'Both checks see the old value'),
    tr(lang, `${a} เขียนก่อน ส่วน${b}ต้องรอ`, `${a} writes first. ${b} waits.`),
    rollback
      ? tr(lang, `${a} ยกเลิกการเขียน`, `${a} rolls back`)
      : safe
        ? tr(lang, 'ฐานข้อมูลตรวจเงื่อนไขอีกครั้งกับแถวใหม่', 'The database re-checks the condition on the new row')
        : tr(lang, 'รอแล้วก็ยังเขียนทับได้', 'Waiting still allows an overwrite'),
    tr(lang, `อ่านกลับแล้ว งานเป็นของ${w}`, `Read it back: ${w} owns the task`),
  ][i]!

  const why = [
    tr(
      lang,
      'ทั้งสองคนเปิดหน้างานก่อนมีใครกดรับ ค่า assignee_id ยังเป็น NULL แปลว่ายังไม่มีผู้รับผิดชอบ แต่ละคำขอใช้การเชื่อมต่อฐานข้อมูลคนละเส้น',
      'Both pages opened while assignee_id was NULL — nobody owned the task. Each claim uses its own database connection.',
    ),
    safe
      ? tr(
          lang,
          'ตัด SELECT ที่ใช้ตัดสินใจออก แล้วใส่ AND assignee_id IS NULL ลงใน UPDATE ตรง ๆ ค่าที่หน้าเว็บเห็นอาจเก่าไปแล้ว ให้ฐานข้อมูลเป็นคนตัดสินตอนเขียน',
          'Drop the SELECT used for the decision and put AND assignee_id IS NULL into the UPDATE itself. What the page saw may already be stale; let the database decide at write time.',
        )
      : tr(
          lang,
          'ทั้งสองคำขอ SELECT ได้ค่า NULL แอปเลยยอมให้เขียนทั้งคู่ ช่องว่างระหว่างอ่านกับเขียนนี้แหละที่ข้อมูลเปลี่ยนได้ก่อนถึงคิวเรา',
          'Both SELECTs read NULL, so the application lets both writes go ahead. The row can change in the gap between that read and the write.',
        ),
    tr(
      lang,
      `${a} แก้แถวแล้วแต่ยังไม่ COMMIT เมื่อ${b}จะแก้แถวเดียวกัน ฐานข้อมูลให้รอ ส่วนคนอื่นที่แค่อ่านยังเห็นแถวเดิมที่ว่างอยู่ เพราะค่าที่ยังไม่ commit คนอื่นมองไม่เห็น`,
      `${a} has changed the row but not committed. ${b} tries to update the same row and has to wait. Plain readers still see the original, unclaimed row: uncommitted values aren't visible to others.`,
    ),
    rollback
      ? tr(
          lang,
          `${a} ROLLBACK การเขียนครั้งแรกจึงไม่มีผล แถวยังว่าง ${b}เลยรับงานได้ทั้งสองวิธี คำตอบที่${a}ได้ขึ้นกับว่ายกเลิกเพราะอะไร`,
          `${a} rolls back, so the first write never happened and the row is still free. ${b} can claim it in either version. What ${a} gets back depends on why it was cancelled.`,
        )
      : safe
        ? tr(
            lang,
            `${a} COMMIT แล้ว ที่ระดับ Read Committed คำสั่งที่รออยู่จะตรวจ WHERE อีกรอบกับแถวล่าสุด ตอนนี้ assignee_id ไม่ใช่ NULL แล้ว คำสั่งของ${b}จึงเปลี่ยน 0 แถว`,
            `${a} commits. Under Read Committed, the waiting UPDATE re-checks its WHERE against the latest row. assignee_id is no longer NULL, so ${b}'s statement updates zero rows.`,
          )
        : tr(
            lang,
            `${a} COMMIT แล้ว แต่เงื่อนไขที่ตรวจแค่รหัสงานกับรหัสโปรเจกต์ยังตรงอยู่ คำสั่งของ${b}จึงเขียนทับผู้รับผิดชอบแล้ว COMMIT สำเร็จ`,
            `${a} commits. The WHERE only checks the task and project IDs, which still match, so ${b}'s update overwrites the owner and commits.`,
          ),
    rollback
      ? tr(
          lang,
          'การยกเลิกทำให้การเขียนครั้งแรกไม่มีผลเลย ลองปิดตัวเลือก ROLLBACK แล้วเทียบสองวิธีที่ขั้นนี้',
          'The rollback undid the first write entirely. Turn rollback off and compare both versions at this step.',
        )
      : safe
        ? tr(
            lang,
            `งานยังเป็นของ${a} ในสถานการณ์นี้ API ตอบ 200 ให้ผู้ชนะ และ 409 ให้คนที่รับซ้ำ เทสต์ต้องอ่านแถวกลับมาหลัง COMMIT ด้วย ไม่ใช่ดูแค่รหัสตอบกลับ`,
            `The task stays with ${a}. Here the API returns 200 to the winner and 409 to the other caller. Tests must read the row back after commit, not just check status codes.`,
          )
        : tr(
            lang,
            'ทั้งคู่ได้ 200 แต่ในตารางเหลือเจ้าของคนเดียว เทสต์ที่ส่งทีละคำขอจะไม่มีวันเจอปัญหานี้ ลองสลับเป็น “ตรวจตอนเขียน” แล้วเทียบผล',
            'Both callers got 200, but only one owner remains in the table. A test that sends one request at a time will never catch this. Switch to “Guard the write” and compare.',
          ),
  ][i]!

  const hint =
    i === 4
      ? tr(lang, 'ลองสลับคนเริ่มก่อนโดยไม่ย้อนขั้น ผลเปลี่ยนแค่ชื่อ หรือเปลี่ยนกติกาด้วย?', 'Swap who goes first without resetting. Does only the name change, or the rule too?')
      : i === 2
        ? tr(lang, `ทายก่อนกดถัดไป: หลัง${a} COMMIT คำสั่งของ${b}จะเปลี่ยนกี่แถว?`, `Predict before you advance: after ${a} commits, how many rows will ${b}'s statement change?`)
        : tr(lang, 'ลองทายผลของคำขอที่สองก่อนกดถัดไป', 'Predict the second response before advancing.')

  const captions: [string, string, string] = [
    tr(lang, 'ทั้งสองหน้าเริ่มจากงานว่าง', 'Both pages start with an open task'),
    i === 2
      ? tr(lang, `แถวถูกล็อก · ค่า ${pendingOwner} ยังไม่ commit`, `Row locked · ${pendingOwner} not committed yet`)
      : i < 2
        ? tr(lang, 'ยังไม่มีเจ้าของ', 'No owner yet')
        : tr(lang, `ผู้รับผิดชอบคือ${w}`, `Assigned to ${w}`),
    i < 2
      ? tr(lang, 'ยังไม่มีผลตอบกลับ', 'No responses yet')
      : i === 2
        ? tr(lang, `${b}รอล็อกของแถว`, `${b} waits for the row lock`)
        : rollback
          ? tr(lang, 'มีหนึ่งคำขอถูกยกเลิก', 'One claim was rolled back')
          : safe
            ? tr(lang, 'รับสำเร็จแค่คนเดียว', 'Exactly one successful claim')
            : tr(lang, 'ทั้งสองคนเห็นว่าสำเร็จ', 'Both see a successful claim'),
  ]

  const row = (k: number) => (k < 2 ? 'NULL' : k === 2 ? `NULL (${USER_ID[A]}*)` : String(USER_ID[winner]))
  const st = (who: 'a' | 'b', k: number) => {
    if (k < 2) return k === 1 && !safe ? 'SELECT → NULL' : '…'
    if (k === 2) return who === 'a' ? 'UPDATE (1 row, uncommitted)' : 'UPDATE … WAIT'
    if (who === 'a') return rollback ? 'ROLLBACK' : 'COMMIT → 200'
    return safe && !rollback ? 'UPDATE 0 rows → 409' : 'UPDATE 1 row → 200'
  }

  return {
    first: { who: A, name: a, userId: USER_ID[A], status: statusA, http: http(statusA) },
    second: { who: B, name: b, userId: USER_ID[B], status: statusB, http: http(statusB) },
    committedOwner,
    pendingOwner,
    rowLocked: i === 2,
    finalOwner: i >= 3 ? w : null,
    title,
    why,
    hint,
    captions,
    activeLines: ACTIVE[mode][step],
    focusFrame: i < 2 ? 0 : i === 2 ? 1 : 2,
    table: STEPS.map((s, k) => ({ step: s, first: st('a', k), second: st('b', k), row: row(k) })),
  }
}
