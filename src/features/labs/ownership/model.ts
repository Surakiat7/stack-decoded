// Conceptual model of String ownership in a 6-line program. When the program
// doesn't compile, the only steps are the compile check and the error — the
// model never shows a partly-run program.
import type { Lang } from '~/lib/i18n'

export type Scenario = 'move' | 'borrow' | 'clone'
export type OwnInput = { scenario: Scenario; last: boolean; step: string }

export const parseOwn = (s: Record<string, unknown>): OwnInput => ({
  scenario: s.scenario === 'borrow' || s.scenario === 'clone' ? s.scenario : 'move',
  last: s.last === '1' || s.last === 1 || s.last === true,
  step: typeof s.step === 'string' ? s.step : 'compile',
})

const RHS: Record<Scenario, string> = { move: 'title', borrow: '&title', clone: 'title.clone()' }

export function ownCode(scenario: Scenario, last: boolean) {
  return [
    'fn main() {',
    '    let title = String::from("Review checkout");',
    `    let task_title = ${RHS[scenario]};`,
    '    println!("{task_title}");',
    `    ${last ? '' : '// '}println!("{title}");`,
    '}',
  ]
}

export const compiles = (i: OwnInput) => !(i.scenario === 'move' && i.last)

export function ownSteps(i: OwnInput): string[] {
  if (!compiles(i)) return ['compile', 'error']
  return ['compile', 'alloc', 'assign', 'print1', ...(i.last ? ['print2'] : []), 'drop']
}

export type Var = { name: string; state: 'none' | 'owner' | 'moved' | 'ref' | 'dropped'; points: number | null }
export type OwnView = {
  steps: string[]
  step: string
  vars: Var[]
  /** Heap buffers that exist right now. */
  heap: { id: number; text: string; state: 'live' | 'freed' }[]
  output: string[]
  error: string | null
  activeLines: number[]
  title: string
  why: string
}

const tr = (lang: Lang, th: string, en: string) => (lang === 'th' ? th : en)

export function ownModel(input: OwnInput, lang: Lang): OwnView {
  const steps = ownSteps(input)
  const step = steps.includes(input.step) ? input.step : 'compile'
  const k = steps.indexOf(step)
  const { scenario, last } = input
  const at = (id: string) => steps.indexOf(id) >= 0 && k >= steps.indexOf(id)

  if (!compiles(input)) {
    const err = step === 'error'
    return {
      steps,
      step,
      vars: [],
      heap: [],
      output: [],
      error: err ? 'error[E0382]: borrow of moved value: `title`\n  3 | let task_title = title;  -- value moved here\n  5 | println!("{title}");     -- value borrowed here after move' : null,
      activeLines: err ? [3, 5] : [],
      title: err ? tr(lang, 'คอมไพล์ไม่ผ่าน: ใช้ title หลังย้ายไปแล้ว', 'Compile error: title used after the move') : tr(lang, 'คอมไพเลอร์ตรวจทั้งไฟล์ก่อนรัน', 'The compiler checks the whole file before anything runs'),
      why: err
        ? tr(
            lang,
            'บรรทัด 3 ย้ายความเป็นเจ้าของไปที่ task_title แล้ว บรรทัด 5 ยังขอยืม title อยู่ คอมไพเลอร์จึงหยุดตรงนี้ ไม่มีโปรแกรมให้รัน และไม่มีบรรทัดไหนถูกพิมพ์ ลองเปลี่ยนเป็นแบบยืมหรือ clone แล้วดูว่าภาพเปลี่ยนอย่างไร',
            'Line 3 moved ownership to task_title, but line 5 still borrows title. The compiler stops here: there is no program to run and nothing prints. Switch to borrow or clone and watch how the picture changes.',
          )
        : tr(lang, 'Rust ตรวจความเป็นเจ้าของตอนคอมไพล์ ถ้าไม่ผ่าน จะไม่มีขั้นไหนถูกรันเลย', 'Rust checks ownership at compile time. If that fails, no step runs at all.'),
    }
  }

  const title: Var = { name: 'title', state: 'none', points: null }
  const task: Var = { name: 'task_title', state: 'none', points: null }
  const heap: OwnView['heap'] = []
  if (at('alloc')) {
    title.state = 'owner'
    title.points = 1
    heap.push({ id: 1, text: 'Review checkout', state: 'live' })
  }
  if (at('assign')) {
    if (scenario === 'move') {
      title.state = 'moved'
      title.points = null
      task.state = 'owner'
      task.points = 1
    } else if (scenario === 'borrow') {
      task.state = 'ref'
      task.points = 1
    } else {
      task.state = 'owner'
      task.points = 2
      heap.push({ id: 2, text: 'Review checkout', state: 'live' })
    }
  }
  const output: string[] = []
  if (at('print1')) output.push('Review checkout')
  if (at('print2')) output.push('Review checkout')
  if (at('drop')) {
    for (const v of [title, task]) if (v.state !== 'moved') v.state = 'dropped'
    for (const h of heap) h.state = 'freed'
  }

  const line: Record<string, number[]> = { compile: [], alloc: [2], assign: [3], print1: [4], print2: [5], drop: [6] }
  const texts: Record<string, [string, string, string, string]> = {
    compile: ['คอมไพล์ผ่าน เริ่มรันได้', 'It compiles, so it can run', 'คอมไพเลอร์ตรวจแล้วว่าไม่มีตัวแปรไหนถูกใช้หลังย้าย ขั้นต่อไปคือสิ่งที่เกิดตอนรันจริง (ในแบบจำลอง)', 'The compiler found no use after a move. The next steps model what happens at run time.'],
    alloc: ['จองข้อความใน heap', 'Allocate the text on the heap', 'String::from จองหน่วยความจำใน heap แล้วคัดลอก "Review checkout" ลงไป ตัวแปร title เก็บ ptr, len, capacity และเป็นเจ้าของ', 'String::from allocates heap memory and copies "Review checkout" into it. title holds ptr, len and capacity, and owns the buffer.'],
    assign:
      scenario === 'move'
        ? ['ย้ายเจ้าของไปที่ task_title', 'Ownership moves to task_title', 'คัดลอกแค่ ptr, len, capacity ข้อความใน heap ไม่ได้ถูกคัดลอก จากนี้ title ใช้ไม่ได้แล้ว', 'Only ptr, len and capacity are copied; the heap text isn’t. From now on title is unusable.']
        : scenario === 'borrow'
          ? ['task_title ยืม title', 'task_title borrows title', 'task_title เป็นตัวอ้างอิงที่ชี้ไปหา title ไม่ได้เป็นเจ้าของ title ยังเป็นเจ้าของและใช้ต่อได้', 'task_title is a reference pointing at title. It doesn’t own anything; title still owns the text and stays usable.']
          : ['clone สร้างข้อความชุดใหม่', 'clone makes a second buffer', 'จองหน่วยความจำก้อนใหม่ใน heap แล้วคัดลอกข้อความลงไป ตอนนี้มีเจ้าของสองคน คนละก้อน', 'A new heap buffer is allocated and the text copied into it. Now there are two owners of two separate buffers.'],
    print1: ['พิมพ์ผ่าน task_title', 'Print through task_title', 'println! ยืม task_title มาอ่านชั่วคราว ไม่ได้ย้ายอะไร', 'println! borrows task_title to read it. Nothing moves.'],
    print2: ['พิมพ์ผ่าน title', 'Print through title', 'title ยังใช้ได้ เพราะไม่เคยถูกย้าย (ยืมหรือ clone)', 'title still works because it was never moved (borrowed or cloned).'],
    drop: ['จบ main คืนหน่วยความจำ', 'End of main: memory is freed', last || scenario !== 'move' ? 'ทุกเจ้าของหมดขอบเขต ข้อความแต่ละก้อนถูกคืนครั้งเดียว ตัวอ้างอิงไม่ต้องคืนอะไร' : 'task_title เป็นเจ้าของคนเดียว จึงเป็นคนคืนข้อความ title ถูกย้ายไปแล้วจึงไม่ต้องทำอะไร', last || scenario !== 'move' ? 'Every owner leaves scope and each buffer is freed exactly once. A reference has nothing to free.' : 'task_title is the only owner, so it frees the text. title was moved and has nothing to free.'],
  }
  const t4 = texts[step]!
  return {
    steps,
    step,
    vars: [title, task],
    heap,
    output,
    error: null,
    activeLines: line[step] ?? [],
    title: lang === 'th' ? t4[0] : t4[1],
    why: lang === 'th' ? t4[2] : t4[3],
  }
}
