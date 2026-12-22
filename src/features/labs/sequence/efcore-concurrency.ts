// Mirrors examples/csharp/OptimisticConcurrency/ConcurrencyTests.cs (runs in CI).
import type { SeqLab, SeqStep } from './types'
import { makeSequenceLab } from './sequence-lab'

const SQL = {
  loose: ['-- what EF Core sends for each save (no token)', 'UPDATE "Tasks" SET "Title" = @p0, "Version" = @p1', 'WHERE "Id" = @p2;', '-- rows affected: 1, every time'],
  token: ['-- what EF Core sends for each save ([ConcurrencyCheck] Version)', 'UPDATE "Tasks" SET "Title" = @p0, "Version" = @p1', 'WHERE "Id" = @p2 AND "Version" = @p3;', '-- @p3 = the Version this context read', '-- rows affected: 0 → DbUpdateConcurrencyException'],
}

function steps(variant: string): SeqStep[] {
  const token = variant === 'token'
  return [
    {
      id: 'load',
      title: { th: 'เมย์กับนนท์เปิดงาน 42 ทั้งคู่', en: 'May and Non both load task 42' },
      why: { th: 'แต่ละคนมี DbContext ของตัวเอง ทั้งคู่อ่านได้ Title = "Review checkout" และ Version = 0 ทายก่อน: ถ้าทั้งคู่กดบันทึก ชื่อสุดท้ายจะเป็นของใคร?', en: 'Each has their own DbContext. Both read Title = "Review checkout" and Version = 0. Predict: if both save, whose title wins?' },
      activeLines: [],
      edge: ['db', 'may'],
      nodes: { may: { tone: 'active', text: { th: 'อ่าน v0', en: 'read v0' } }, non: { tone: 'active', text: { th: 'อ่าน v0', en: 'read v0' } }, db: { tone: 'active' } },
      layers: [
        { label: { th: 'แถวในฐานข้อมูล', en: 'Row in the database' }, value: 'Title="Review checkout", Version=0' },
        { label: { th: 'สิ่งที่แต่ละคนถืออยู่', en: 'What each editor holds' }, value: 'May: v0 · Non: v0', changed: true },
      ],
    },
    {
      id: 'first-save',
      title: { th: 'เมย์บันทึกก่อน', en: 'May saves first' },
      why: token
        ? { th: 'WHERE มีทั้ง Id และ Version = 0 ที่เมย์อ่านมา แถวยังเป็น v0 จึงตรง เปลี่ยน 1 แถว และ Version กลายเป็น 1', en: 'The WHERE has both Id and the Version = 0 May read. The row is still v0, so it matches: 1 row changes and Version becomes 1.' }
        : { th: 'WHERE มีแค่ Id จึงตรงเสมอ เปลี่ยน 1 แถว', en: 'The WHERE only has Id, so it always matches: 1 row changes.' },
      activeLines: token ? [2, 3, 4] : [2, 3],
      edge: ['may', 'db'],
      nodes: { may: { tone: 'ok', text: { th: 'บันทึกแล้ว', en: 'saved' } }, non: { tone: 'idle', text: { th: 'ยังถือ v0', en: 'still holds v0' } }, db: { tone: 'ok', text: { th: 'v1', en: 'v1' } } },
      layers: [
        { label: { th: 'แถวในฐานข้อมูล', en: 'Row in the database' }, value: 'Title="Review checkout v2", Version=1', changed: true },
        { label: { th: 'สิ่งที่แต่ละคนถืออยู่', en: 'What each editor holds' }, value: 'May: v1 · Non: v0 (stale)' },
      ],
      output: 'UPDATE … rows affected: 1',
    },
    {
      id: 'second-save',
      title: token ? { th: 'นนท์บันทึก: ไม่มีแถวตรงเงื่อนไข', en: 'Non saves: no row matches' } : { th: 'นนท์บันทึก: เขียนทับสำเร็จ', en: 'Non saves: the overwrite succeeds' },
      why: token
        ? { th: 'นนท์ส่ง Version = 0 ที่อ่านมา แต่แถวเป็น v1 แล้ว จึงเปลี่ยน 0 แถว EF Core เห็นว่าไม่มีแถวถูกแก้ แล้วโยน DbUpdateConcurrencyException', en: 'Non sends the Version = 0 they read, but the row is now v1, so 0 rows change. EF Core notices and throws DbUpdateConcurrencyException.' }
        : { th: 'ข้อมูลที่นนท์ถืออยู่เก่าแล้ว แต่ไม่มีอะไรตรวจ ชื่อของเมย์ถูกทับโดยไม่มีใครรู้ นี่คือ lost update', en: 'Non’s data is stale, but nothing checks. May’s title is overwritten and nobody is told. That’s a lost update.' },
      activeLines: token ? [3, 4, 5] : [2, 3, 4],
      edge: ['non', 'db'],
      nodes: {
        may: { tone: token ? 'ok' : 'err', text: token ? undefined : { th: 'งานหาย', en: 'edit lost' } },
        non: { tone: token ? 'wait' : 'ok', text: token ? { th: 'ชนกัน', en: 'conflict' } : { th: 'บันทึกแล้ว', en: 'saved' } },
        db: { tone: token ? 'ok' : 'err', text: token ? { th: 'v1 คงเดิม', en: 'v1 kept' } : { th: 'ถูกทับ', en: 'overwritten' } },
      },
      layers: [
        { label: { th: 'แถวในฐานข้อมูล', en: 'Row in the database' }, value: token ? 'Title="Review checkout v2", Version=1' : 'Title="Ship release", Version=1', changed: !token },
        { label: { th: 'ผลของนนท์', en: 'Non’s result' }, value: token ? 'DbUpdateConcurrencyException → 409' : 'Saved (200)', changed: true },
      ],
      output: token ? 'rows affected: 0 → DbUpdateConcurrencyException' : 'rows affected: 1',
      outputError: token,
    },
    {
      id: 'outcome',
      title: token ? { th: 'ตอบ 409 แล้วให้นนท์ตัดสินใจใหม่', en: 'Answer 409 and let Non decide again' } : { th: 'ทั้งคู่ได้ 200 แต่งานของเมย์หาย', en: 'Both got 200, but May’s edit is gone' },
      why: token
        ? { th: 'API ตอบ 409 พร้อมค่าปัจจุบัน นนท์เห็นว่าชื่อเปลี่ยนไปแล้ว จะบันทึกทับก็ต้องตั้งใจทำ เทสต์ AfterReloadTheSecondEditorCanRetryOnPurpose แสดงขั้นนี้', en: 'The API returns 409 with the current values. Non sees the title already changed, and overwriting it becomes a deliberate choice. AfterReloadTheSecondEditorCanRetryOnPurpose shows this step.' }
        : { th: 'ทั้งคู่ได้ 200 ชื่อสุดท้ายเป็นของคนที่บันทึกทีหลัง เทสต์ WithoutTokenTheSecondSaveSilentlyOverwrites ยืนยัน ลองสลับเป็นแบบมี token ที่ขั้นเดียวกัน', en: 'Both got 200 and the last writer wins. WithoutTokenTheSecondSaveSilentlyOverwrites confirms it. Switch to the token version at this step.' },
      activeLines: [],
      nodes: { may: { tone: token ? 'ok' : 'err' }, non: { tone: token ? 'active' : 'ok' }, db: { tone: 'ok' } },
      layers: [
        { label: { th: 'ชื่อสุดท้าย', en: 'Final title' }, value: token ? '"Review checkout v2" (May’s)' : '"Ship release" (Non’s; May’s edit lost)', changed: true },
        { label: { th: 'มีใครรู้ไหมว่าชนกัน', en: 'Did anyone learn of the conflict?' }, value: token ? 'Yes: Non got 409' : 'No', changed: true },
      ],
    },
  ]
}

const lab: SeqLab = {
  id: 'efcore-concurrency',
  title: { th: 'สองคนแก้แถวเดียวกัน ใครชนะ', en: 'Two editors, one row. Who wins?' },
  badge: { th: 'แบบจำลอง · ตามเทสต์ใน CI', en: 'Simulation · mirrors the CI tests' },
  note: {
    th: 'แบบจำลองเพื่อการเรียน SQL ด้านขวาเป็นรูปแบบโดยย่อ ไม่ใช่ log จริง เทสต์ใน examples/csharp/OptimisticConcurrency รันใน CI ยังไม่ได้รันในเครื่องที่สร้างเว็บนี้',
    en: 'Teaching model. The SQL on the right is abridged, not a captured log. The tests in examples/csharp/OptimisticConcurrency run in CI; they have not been run on the machine that built this site.',
  },
  nodes: [
    { id: 'may', label: { th: 'เมย์', en: 'May' } },
    { id: 'non', label: { th: 'นนท์', en: 'Non' } },
    { id: 'db', label: { th: 'ฐานข้อมูล', en: 'Database' } },
  ],
  variants: [
    { id: 'loose', label: { th: 'ไม่มี concurrency token', en: 'No concurrency token' }, file: 'SQL sent by EF Core', code: SQL.loose },
    { id: 'token', label: { th: 'มี [ConcurrencyCheck] Version', en: 'With [ConcurrencyCheck] Version' }, file: 'SQL sent by EF Core', code: SQL.token },
  ],
  steps,
  links: [
    { href: 'https://learn.microsoft.com/en-us/ef/core/saving/concurrency', label: { th: 'EF Core · Concurrency', en: 'EF Core · Concurrency' } },
    { href: 'https://www.npgsql.org/efcore/modeling/concurrency.html', label: { th: 'Npgsql · xmin', en: 'Npgsql · xmin' } },
  ],
}

export default makeSequenceLab(lab)
