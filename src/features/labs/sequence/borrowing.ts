import type { SeqLab, SeqStep } from './types'
import { makeSequenceLab } from './sequence-lab'

const conflict = [
  'fn main() {',
  '    let mut titles = vec![String::from("Review checkout")];',
  '    let first = &titles[0];',
  '    titles.push(String::from("Ship release"));',
  '    println!("{first}");',
  '}',
]
const fixed = [
  'fn main() {',
  '    let mut titles = vec![String::from("Review checkout")];',
  '    let first = &titles[0];',
  '    println!("{first}");',
  '    titles.push(String::from("Ship release"));',
  '}',
]

const lab: SeqLab = {
  id: 'borrowing',
  title: { th: 'ถือ & ไว้ แล้วมีคน push เข้า Vec', en: 'Holding a & while someone pushes to the Vec' },
  badge: { th: 'แบบจำลอง · เชิงแนวคิด', en: 'Simulation · conceptual' },
  note: {
    th: 'แบบจำลองเพื่อการเรียน ไม่ได้รันคอมไพเลอร์จริง ไฟล์เดียวกันอยู่ที่ examples/rust/task-desk-basics/compile-fail/E0502-push-while-borrowed.rs',
    en: 'Teaching model, not a real compiler run. The same file is examples/rust/task-desk-basics/compile-fail/E0502-push-while-borrowed.rs',
  },
  nodes: [
    { id: 'vec', label: { th: 'titles (Vec)', en: 'titles (Vec)' } },
    { id: 'first', label: { th: 'first (&)', en: 'first (&)' } },
    { id: 'push', label: { th: 'push (&mut)', en: 'push (&mut)' } },
    { id: 'print', label: { th: 'println!', en: 'println!' } },
  ],
  variants: [
    { id: 'conflict', label: { th: 'push ก่อนใช้ first', en: 'push before using first' }, file: 'src/main.rs', code: conflict },
    { id: 'fixed', label: { th: 'ใช้ first ให้เสร็จก่อน', en: 'finish with first first' }, file: 'src/main.rs', code: fixed },
  ],
  steps: (variant) => {
    if (variant === 'conflict') {
      const s: SeqStep[] = [
        {
          id: 'compile',
          title: { th: 'คอมไพเลอร์ตรวจช่วงชีวิตของการยืม', en: 'The compiler checks how long each borrow lives' },
          why: { th: 'first ยืม titles แบบอ่าน และยังถูกใช้ที่บรรทัด 5 แปลว่าการยืมนี้ต้องอยู่ถึงบรรทัด 5', en: 'first borrows titles immutably and is used on line 5, so that borrow must stay alive until line 5.' },
          activeLines: [3, 5],
          nodes: { vec: { tone: 'active' }, first: { tone: 'active', text: { th: 'ยืมถึงบรรทัด 5', en: 'borrowed until line 5' } } },
          layers: [
            { label: { th: 'การยืมที่ยังมีชีวิต', en: 'Live borrows' }, value: '&titles (first): line 3 → 5', changed: true },
            { label: { th: 'สิ่งที่บรรทัด 4 ต้องการ', en: 'What line 4 needs' }, value: '&mut titles' },
          ],
        },
        {
          id: 'error',
          title: { th: 'คอมไพล์ไม่ผ่าน: E0502', en: 'Compile error: E0502' },
          why: {
            th: 'push ต้องยืมแบบแก้ได้ (&mut) แต่ระหว่างบรรทัด 3 ถึง 5 มีการยืมแบบอ่านอยู่ Rust ห้ามมีทั้งสองแบบพร้อมกัน เพราะ push อาจย้าย Vec ไปที่ใหม่ แล้ว first จะชี้ไปหน่วยความจำที่ถูกคืนแล้ว',
            en: 'push needs a mutable borrow (&mut), but an immutable borrow is alive from line 3 to 5. Rust forbids both at once: push may move the Vec’s buffer, leaving first pointing at freed memory.',
          },
          activeLines: [3, 4, 5],
          edge: ['push', 'vec'],
          nodes: { vec: { tone: 'err' }, first: { tone: 'wait' }, push: { tone: 'err', text: { th: 'ขอ &mut ไม่ได้', en: 'can’t get &mut' } } },
          layers: [
            { label: { th: 'การยืมที่ยังมีชีวิต', en: 'Live borrows' }, value: '&titles (first): line 3 → 5' },
            { label: { th: 'สิ่งที่บรรทัด 4 ต้องการ', en: 'What line 4 needs' }, value: '&mut titles  ✗', changed: true },
          ],
          output: 'error[E0502]: cannot borrow `titles` as mutable because it is also borrowed as immutable',
          outputError: true,
        },
      ]
      return s
    }
    return [
      {
        id: 'compile',
        title: { th: 'คอมไพล์ผ่าน', en: 'It compiles' },
        why: { th: 'first ถูกใช้ครั้งสุดท้ายที่บรรทัด 4 การยืมจึงจบก่อนบรรทัด 5 ที่ push', en: 'first is last used on line 4, so the borrow ends before the push on line 5.' },
        activeLines: [3, 4],
        nodes: { vec: { tone: 'active' }, first: { tone: 'ok', text: { th: 'ยืมถึงบรรทัด 4', en: 'borrowed until line 4' } } },
        layers: [
          { label: { th: 'การยืมที่ยังมีชีวิต', en: 'Live borrows' }, value: '&titles (first): line 3 → 4', changed: true },
          { label: { th: 'สิ่งที่บรรทัด 5 ต้องการ', en: 'What line 5 needs' }, value: '&mut titles' },
        ],
      },
      {
        id: 'borrow',
        title: { th: 'first ยืมสมาชิกตัวแรก', en: 'first borrows the first element' },
        why: { th: 'first ชี้เข้าไปใน buffer ของ Vec โดยไม่ได้เป็นเจ้าของ', en: 'first points into the Vec’s buffer without owning it.' },
        activeLines: [3],
        edge: ['vec', 'first'],
        nodes: { vec: { tone: 'active', text: { th: 'len 1', en: 'len 1' } }, first: { tone: 'active' } },
        layers: [
          { label: { th: 'titles', en: 'titles' }, value: '["Review checkout"]' },
          { label: { th: 'first', en: 'first' }, value: '&"Review checkout"', changed: true },
        ],
      },
      {
        id: 'print',
        title: { th: 'ใช้ first แล้วการยืมจบ', en: 'Use first; the borrow ends' },
        why: { th: 'หลังบรรทัดนี้ไม่มีใครใช้ first อีก คอมไพเลอร์จึงถือว่าการยืมจบแล้ว', en: 'Nothing uses first after this line, so the compiler considers the borrow over.' },
        activeLines: [4],
        edge: ['first', 'print'],
        nodes: { vec: { tone: 'idle' }, first: { tone: 'ok', text: { th: 'จบแล้ว', en: 'done' } }, print: { tone: 'active' } },
        layers: [
          { label: { th: 'titles', en: 'titles' }, value: '["Review checkout"]' },
          { label: { th: 'ผลลัพธ์', en: 'Output' }, value: 'Review checkout', changed: true },
        ],
        output: 'Review checkout',
      },
      {
        id: 'push',
        title: { th: 'push ได้ เพราะไม่มีใครยืมอยู่', en: 'push works: nobody is borrowing' },
        why: { th: 'ตอนนี้ขอ &mut ได้แล้ว ถ้า Vec ต้องย้าย buffer ไปที่ใหม่ ก็ไม่มีตัวอ้างอิงเก่าค้างอยู่ให้พัง', en: 'Now &mut is available. If the Vec has to move its buffer, there is no stale reference left to break.' },
        activeLines: [5],
        edge: ['push', 'vec'],
        nodes: { vec: { tone: 'ok', text: { th: 'len 2', en: 'len 2' } }, push: { tone: 'active' }, first: { tone: 'skip' } },
        layers: [
          { label: { th: 'titles', en: 'titles' }, value: '["Review checkout", "Ship release"]', changed: true },
          { label: { th: 'first', en: 'first' }, value: '(no longer used)' },
        ],
        output: 'Review checkout',
      },
    ]
  },
  links: [
    { href: 'https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html', label: { th: 'Rust Book 4.2', en: 'Rust Book 4.2' } },
    { href: 'https://doc.rust-lang.org/error_codes/E0502.html', label: { th: 'E0502', en: 'E0502' } },
  ],
}

export default makeSequenceLab(lab)
