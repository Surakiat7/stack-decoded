// Mirrors examples/go/context-cancel/handler_test.go (runs in CI, not locally).
import type { SeqLab, SeqStep } from './types'
import { makeSequenceLab } from './sequence-lab'

const CODE = {
  request: [
    'ctx, cancel := context.WithTimeout(r.Context(), timeout)',
    'defer cancel()',
    'task, err := store.Find(ctx, 42)',
    'switch {',
    'case errors.Is(err, context.DeadlineExceeded):',
    '    http.Error(w, "upstream timeout", 504); return',
    'case errors.Is(err, context.Canceled):',
    '    return // the caller left',
    '}',
    'json.NewEncoder(w).Encode(task)',
  ],
  background: ['task, err := store.Find(context.Background(), 42)', 'if err != nil {', '    http.Error(w, "internal error", 500); return', '}', 'json.NewEncoder(w).Encode(task)'],
}

function steps(variant: string, input: string): SeqStep[] {
  const detached = variant === 'background'
  const ev = input === 'deadline' || input === 'answers' ? input : 'cancel'
  const s: SeqStep[] = [
    {
      id: 'request',
      title: { th: 'คำขอเข้ามา handler เรียก store', en: 'A request arrives; the handler calls the store' },
      why: detached
        ? { th: 'handler นี้สร้าง context ใหม่ด้วย context.Background() สัญญาณจากผู้เรียกจึงไม่ถูกส่งต่อไปถึง store', en: 'This handler creates a fresh context with context.Background(), so nothing from the caller reaches the store.' }
        : { th: 'handler ส่ง r.Context() ต่อ พร้อมตั้ง deadline ทับ ถ้าผู้เรียกยกเลิกหรือเลยเวลา store จะรู้', en: 'The handler passes r.Context() down with a deadline on top. If the caller cancels or time runs out, the store finds out.' },
      activeLines: detached ? [1] : [1, 2, 3],
      edge: ['handler', 'store'],
      nodes: { client: { tone: 'active' }, handler: { tone: 'active' }, store: { tone: 'active', text: { th: 'กำลังค้น', en: 'querying' } } },
      layers: [
        { label: { th: 'context ของคำขอ', en: 'Request context' }, value: 'r.Context(): active' },
        { label: { th: 'context ที่ store ได้', en: 'Context the store sees' }, value: detached ? 'context.Background()  (never cancelled)' : 'WithTimeout(r.Context(), timeout)', changed: true },
      ],
    },
  ]
  if (ev === 'answers') {
    s.push({
      id: 'outcome',
      title: { th: 'store ตอบทัน ได้ 200', en: 'The store answers in time: 200' },
      why: { th: 'ทั้งสองแบบได้ผลเหมือนกันในกรณีปกติ ความต่างจะเห็นก็ต่อเมื่อผู้เรียกยกเลิกหรือเลยเวลา ลองเปลี่ยนเหตุการณ์ด้านบน', en: 'Both versions behave the same in the happy path. The difference only shows when the caller cancels or time runs out. Change the event above.' },
      activeLines: detached ? [5] : [10],
      edge: ['store', 'client'],
      nodes: { client: { tone: 'ok', text: { th: '200', en: '200' } }, handler: { tone: 'ok' }, store: { tone: 'ok', text: { th: 'เสร็จ', en: 'done' } } },
      layers: [
        { label: { th: 'ผลลัพธ์', en: 'Result' }, value: '200 {"id":42,"title":"Review checkout"}', changed: true },
        { label: { th: 'query ที่ทำจนจบ', en: 'Queries run to completion' }, value: '1' },
      ],
      output: '200 OK',
    })
    return s
  }
  const evTitle =
    ev === 'cancel'
      ? { th: 'ผู้เรียกปิดการเชื่อมต่อ', en: 'The caller disconnects' }
      : detached
        ? { th: 'ผ่านไปนาน แต่ไม่มี deadline', en: 'Time passes, but there’s no deadline' }
        : { th: 'เลย deadline ที่ตั้งไว้', en: 'The deadline passes' }
  s.push({
    id: 'event',
    title: evTitle,
    why:
      ev === 'cancel'
        ? { th: 'net/http ยกเลิก r.Context() เมื่อการเชื่อมต่อของผู้เรียกปิด', en: 'net/http cancels r.Context() when the caller’s connection closes.' }
        : detached
          ? { th: 'แบบนี้ไม่ได้ตั้ง deadline เลย ถ้าฐานข้อมูลค้าง คำขอก็ค้างไปด้วย', en: 'This version sets no deadline at all. If the database hangs, so does the request.' }
          : { th: 'context.WithTimeout ยกเลิก ctx เองเมื่อครบเวลา ด้วยเหตุ DeadlineExceeded', en: 'context.WithTimeout cancels ctx itself when time is up, with DeadlineExceeded.' },
    activeLines: detached ? [1] : [1],
    nodes: {
      client: { tone: ev === 'cancel' ? 'skip' : 'wait', text: ev === 'cancel' ? { th: 'ปิดแล้ว', en: 'gone' } : { th: 'รอ', en: 'waiting' } },
      handler: { tone: 'wait' },
      store: { tone: 'active', text: { th: 'ยังค้นอยู่', en: 'still querying' } },
    },
    layers: [
      { label: { th: 'context ของคำขอ', en: 'Request context' }, value: ev === 'cancel' ? 'r.Context(): Done (context canceled)' : 'r.Context(): active', changed: ev === 'cancel' },
      {
        label: { th: 'context ที่ store ได้', en: 'Context the store sees' },
        value: detached ? 'context.Background(): still active' : ev === 'cancel' ? 'ctx: Done (context canceled)' : 'ctx: Done (context deadline exceeded)',
        changed: !detached,
      },
    ],
  })
  s.push({
    id: 'outcome',
    title: detached
      ? { th: 'store ทำงานต่อจนจบ แม้ไม่มีใครรอผล', en: 'The store keeps working though nobody is waiting' }
      : ev === 'cancel'
        ? { th: 'store หยุดทันที handler กลับโดยไม่ตอบ', en: 'The store stops at once; the handler returns without writing' }
        : { th: 'store หยุด handler ตอบ 504', en: 'The store stops; the handler answers 504' },
    why: detached
      ? {
          th: 'งานยังกินการเชื่อมต่อฐานข้อมูลและ CPU ต่อไป ถ้ามีคำขอแบบนี้มาก ๆ ระบบจะเต็มไปด้วยงานที่ไม่มีใครต้องการ เทสต์ TestDetachedContextKeepsWorking ยืนยันว่า query ทำจนจบหลังผู้เรียกยกเลิก',
          en: 'The work keeps holding a database connection and CPU. With many such requests the system fills with work nobody wants. TestDetachedContextKeepsWorking confirms the query completes after the caller cancelled.',
        }
      : ev === 'cancel'
        ? { th: 'select ใน Find เห็น ctx.Done() ก่อน จึงคืน context.Canceled เทสต์ TestCancelledCallerStopsTheQuery ยืนยันว่าไม่มี query ไหนทำจนจบ', en: 'The select in Find sees ctx.Done() first and returns context.Canceled. TestCancelledCallerStopsTheQuery confirms no query completed.' }
        : { th: 'errors.Is(err, context.DeadlineExceeded) จับได้ แล้วตอบ 504 ตามที่ตกลงไว้ เทสต์ TestDeadlineMapsTo504 ยืนยัน', en: 'errors.Is(err, context.DeadlineExceeded) matches and the handler answers 504 as agreed. TestDeadlineMapsTo504 confirms it.' },
    activeLines: detached ? [1] : ev === 'cancel' ? [7, 8] : [5, 6],
    edge: detached ? ['store', 'handler'] : ev === 'cancel' ? undefined : ['handler', 'client'],
    nodes: detached
      ? { client: { tone: ev === 'cancel' ? 'skip' : 'wait' }, handler: { tone: 'wait' }, store: { tone: 'err', text: { th: 'ทำจนจบ (สูญเปล่า)', en: 'completes (wasted)' } } }
      : {
          client: { tone: ev === 'cancel' ? 'skip' : 'err', text: ev === 'cancel' ? undefined : { th: '504', en: '504' } },
          handler: { tone: 'ok' },
          store: { tone: 'ok', text: { th: 'หยุดแล้ว', en: 'stopped' } },
        },
    layers: [
      { label: { th: 'error ที่ store คืน', en: 'Error from the store' }, value: detached ? 'nil (work finished)' : ev === 'cancel' ? 'context.Canceled' : 'context.DeadlineExceeded', changed: true },
      { label: { th: 'query ที่ทำจนจบ', en: 'Queries run to completion' }, value: detached ? '1' : '0', changed: true },
    ],
    output: detached ? (ev === 'cancel' ? 'response written to a closed connection' : 'still waiting… (no deadline)') : ev === 'cancel' ? '(no response: caller gone)' : '504 Gateway Timeout',
    outputError: detached,
  })
  return s
}

const lab: SeqLab = {
  id: 'go-cancel',
  title: { th: 'ผู้เรียกเลิกรอ งานควรหยุดไหม', en: 'The caller stops waiting. Should the work stop?' },
  badge: { th: 'แบบจำลอง · ตามเทสต์ใน CI', en: 'Simulation · mirrors the CI tests' },
  note: {
    th: 'แบบจำลองเพื่อการเรียน ไม่ได้รัน Go จริง พฤติกรรมตามเทสต์ใน examples/go/context-cancel ซึ่งรันใน CI (ยังไม่ได้รันในเครื่องที่สร้างเว็บนี้)',
    en: 'Teaching model, no Go running here. Behaviour follows the tests in examples/go/context-cancel, which run in CI (not yet run on the machine that built this site).',
  },
  nodes: [
    { id: 'client', label: { th: 'ผู้เรียก', en: 'Caller' } },
    { id: 'handler', label: { th: 'handler', en: 'Handler' } },
    { id: 'store', label: { th: 'store / DB', en: 'Store / DB' } },
  ],
  variants: [
    { id: 'request', label: { th: 'ส่ง r.Context() ต่อ', en: 'Pass r.Context()' }, file: 'handler.go', code: CODE.request },
    { id: 'background', label: { th: 'ใช้ context.Background()', en: 'Use context.Background()' }, file: 'handler.go', code: CODE.background },
  ],
  input: {
    id: 'event',
    label: { th: 'เหตุการณ์ระหว่างค้น', en: 'What happens mid-query' },
    options: [
      { id: 'cancel', label: { th: 'ผู้เรียกปิดการเชื่อมต่อ', en: 'The caller disconnects' } },
      { id: 'deadline', label: { th: 'ฐานข้อมูลช้าจนเลยเวลา', en: 'The database is too slow' } },
      { id: 'answers', label: { th: 'ฐานข้อมูลตอบทัน', en: 'The database answers in time' } },
    ],
  },
  steps,
  links: [
    { href: 'https://pkg.go.dev/context', label: { th: 'package context', en: 'package context' } },
    { href: 'https://go.dev/doc/database/cancel-operations', label: { th: 'Canceling database operations', en: 'Canceling database operations' } },
  ],
}

export default makeSequenceLab(lab)
