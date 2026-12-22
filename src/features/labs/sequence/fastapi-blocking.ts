// Outcomes match examples/fastapi/def-vs-async (RESULTS.md: FastAPI 0.168.4).
import type { SeqLab, SeqStep } from './types'
import { makeSequenceLab } from './sequence-lab'

const CODE = {
  blocking: ['@app.get("/report/blocking/{name}")', 'async def report_blocking(name: str):', '    events.append(("start", name))', '    time.sleep(0.2)  # blocks the event loop', '    events.append(("end", name))', '    return {"name": name}'],
  awaiting: ['@app.get("/report/awaiting/{name}")', 'async def report_awaiting(name: str):', '    events.append(("start", name))', '    await asyncio.sleep(0.2)  # yields to the loop', '    events.append(("end", name))', '    return {"name": name}'],
  sync: ['@app.get("/report/sync/{name}")', 'def report_sync(name: str):', '    events.append(("start", name))', '    time.sleep(0.2)  # runs in a worker thread', '    events.append(("end", name))', '    return {"name": name}'],
}

function steps(variant: string): SeqStep[] {
  const v = variant === 'awaiting' || variant === 'sync' ? variant : 'blocking'
  const where = v === 'sync' ? 'pool' : 'loop'
  const order: Record<typeof v, string> = {
    blocking: 'start A → end A → start B → end B',
    awaiting: 'start A → start B → end A → end B',
    sync: 'start A → start B → end … → end …',
  }
  const s: SeqStep[] = [
    {
      id: 'arrive',
      title: { th: 'สองคำขอเข้ามาเกือบพร้อมกัน', en: 'Two requests arrive almost together' },
      why: { th: 'ทายก่อน: คำขอ B จะเริ่มได้ก่อน A เสร็จไหม?', en: 'Predict first: can request B start before A finishes?' },
      activeLines: [1, 2],
      edge: ['a', where],
      nodes: { a: { tone: 'active' }, b: { tone: 'wait', text: { th: 'รอเริ่ม', en: 'queued' } }, [where]: { tone: 'active' } },
      layers: [{ label: { th: 'ลำดับเหตุการณ์', en: 'Event order' }, value: '—' }],
    },
    {
      id: 'a-starts',
      title: { th: 'A เริ่มทำงาน', en: 'A starts' },
      why:
        v === 'sync'
          ? { th: 'endpoint เป็น def ธรรมดา FastAPI ส่งไปรันใน threadpool event loop จึงยังว่างรับงานอื่น', en: 'The endpoint is a plain def, so FastAPI runs it in the threadpool. The event loop stays free for other work.' }
          : { th: 'endpoint เป็น async def จึงรันบน event loop โดยตรง', en: 'The endpoint is async def, so it runs directly on the event loop.' },
      activeLines: [3],
      nodes: { a: { tone: 'active', text: { th: 'start', en: 'start' } }, [where]: { tone: 'active', text: { th: 'กำลังรัน A', en: 'running A' } }, b: { tone: 'wait' } },
      layers: [{ label: { th: 'ลำดับเหตุการณ์', en: 'Event order' }, value: 'start A', changed: true }],
    },
    {
      id: 'slow-call',
      title:
        v === 'blocking'
          ? { th: 'time.sleep บล็อก event loop ทั้งตัว', en: 'time.sleep blocks the whole event loop' }
          : v === 'awaiting'
            ? { th: 'await คืนการควบคุมให้ loop', en: 'await hands control back to the loop' }
            : { th: 'thread ของ A รอ แต่ loop ยังว่าง', en: 'A’s thread waits; the loop stays free' },
      why:
        v === 'blocking'
          ? { th: 'ระหว่าง 0.2 วินาทีนี้ loop ทำอะไรอื่นไม่ได้เลย คำขอ B แม้มาถึงแล้วก็ต้องรอ นี่คือเหตุที่ API ทั้งตัวช้าลงเพราะ endpoint เดียว', en: 'For these 0.2 seconds the loop can’t do anything else. B has arrived but must wait. This is how one endpoint slows the whole API.' }
          : v === 'awaiting'
            ? { th: 'asyncio.sleep เป็นการรอที่ไม่บล็อก loop เลยหยิบคำขอ B มาทำต่อได้ทันที', en: 'asyncio.sleep is a non-blocking wait, so the loop picks up request B right away.' }
            : { th: 'time.sleep บล็อกแค่ thread ของมันเอง event loop จึงส่ง B ไปอีก thread ได้', en: 'time.sleep only blocks its own thread, so the event loop can send B to another thread.' },
      activeLines: [4],
      edge: v === 'blocking' ? undefined : ['b', where],
      nodes: {
        a: { tone: 'wait', text: { th: 'รอ 0.2s', en: 'waiting 0.2s' } },
        loop: { tone: v === 'blocking' ? 'err' : 'active', text: v === 'blocking' ? { th: 'ถูกบล็อก', en: 'blocked' } : { th: 'ว่าง', en: 'free' } },
        ...(v === 'sync' ? { pool: { tone: 'active' as const, text: { th: '2 threads', en: '2 threads' } } } : {}),
        b: { tone: v === 'blocking' ? 'wait' : 'active', text: v === 'blocking' ? { th: 'ยังเริ่มไม่ได้', en: 'can’t start' } : { th: 'start', en: 'start' } },
      },
      layers: [{ label: { th: 'ลำดับเหตุการณ์', en: 'Event order' }, value: v === 'blocking' ? 'start A' : 'start A → start B', changed: v !== 'blocking' }],
    },
    {
      id: 'finish',
      title: { th: 'ทั้งสองคำขอเสร็จ', en: 'Both requests finish' },
      why:
        v === 'blocking'
          ? { th: 'B เพิ่งได้เริ่มหลัง A จบ เวลารวมจึงเป็นราว 0.4 วินาทีแทน 0.2 เทสต์ยืนยันลำดับนี้ทุกรอบ', en: 'B only started after A finished, so total time is about 0.4 s instead of 0.2. The test confirms this order every run.' }
          : { th: 'ทั้งสองคำขอทับเวลากัน เวลารวมราว 0.2 วินาที เทสต์ยืนยันว่า B เริ่มก่อน A จบ', en: 'The requests overlapped, taking about 0.2 s in total. The test confirms B started before A ended.' },
      activeLines: [5, 6],
      edge: ['loop', 'a'],
      nodes: { a: { tone: 'ok', text: { th: '200', en: '200' } }, b: { tone: 'ok', text: { th: '200', en: '200' } }, loop: { tone: 'ok' }, ...(v === 'sync' ? { pool: { tone: 'ok' as const } } : {}) },
      layers: [
        { label: { th: 'ลำดับเหตุการณ์', en: 'Event order' }, value: order[v], changed: true },
        { label: { th: 'เวลารวมโดยประมาณ', en: 'Approx. total time' }, value: v === 'blocking' ? '≈ 0.4 s' : '≈ 0.2 s', changed: true },
      ],
      output: `events: ${order[v]}`,
    },
  ]
  return s
}

const lab: SeqLab = {
  id: 'fastapi-blocking',
  title: { th: 'งานบล็อกหนึ่งชิ้นใน async def', en: 'One blocking call inside async def' },
  badge: { th: 'แบบจำลอง · ลำดับตรงกับเทสต์ที่รันจริง', en: 'Simulation · order matches a recorded test run' },
  note: {
    th: 'แบบจำลองเพื่อการเรียน ลำดับเหตุการณ์ตรงกับเทสต์ที่รันจริงใน examples/fastapi/def-vs-async (FastAPI 0.168.4, Python 3.13) เวลาเป็นค่าประมาณ ไม่ใช่ผลวัด',
    en: 'Teaching model. The event order matches the recorded tests in examples/fastapi/def-vs-async (FastAPI 0.168.4, Python 3.13). Times are approximate, not measurements.',
  },
  nodes: [
    { id: 'a', label: { th: 'คำขอ A', en: 'Request A' } },
    { id: 'b', label: { th: 'คำขอ B', en: 'Request B' } },
    { id: 'loop', label: { th: 'event loop', en: 'Event loop' } },
    { id: 'pool', label: { th: 'threadpool', en: 'Threadpool' } },
  ],
  variants: [
    { id: 'blocking', label: { th: 'async def + time.sleep', en: 'async def + time.sleep' }, file: 'app.py', code: CODE.blocking },
    { id: 'awaiting', label: { th: 'async def + await', en: 'async def + await' }, file: 'app.py', code: CODE.awaiting },
    { id: 'sync', label: { th: 'def ธรรมดา', en: 'plain def' }, file: 'app.py', code: CODE.sync },
  ],
  steps,
  links: [{ href: 'https://fastapi.tiangolo.com/async/', label: { th: 'FastAPI · async', en: 'FastAPI · async' } }],
}

export default makeSequenceLab(lab)
