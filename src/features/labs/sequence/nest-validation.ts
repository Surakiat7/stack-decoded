// Every outcome here matches a test that ran: examples/nestjs/task-api/RESULTS.md
import type { SeqLab, SeqStep, Tone } from './types'
import { makeSequenceLab } from './sequence-lab'

type Input = 'valid' | 'blank' | 'number' | 'extra' | 'malformed'

const BODY: Record<Input, string> = {
  valid: '{"title":"  Ship release  "}',
  blank: '{"title":"   "}',
  number: '{"title":42}',
  extra: '{"title":"Ship","isAdmin":true}',
  malformed: '{"title": ',
}

const CODE = {
  default: ['// main.ts', 'app.useGlobalPipes(new ValidationPipe())', '', '// create-task.dto.ts', 'class CreateTaskDto {', '  @Transform(({ value }) => value.trim())', '  @IsString() @Validate(TitleLength)', '  title!: string', '}'],
  contract: [
    '// main.ts',
    'app.useGlobalPipes(new ValidationPipe({',
    '  whitelist: true, forbidNonWhitelisted: true,',
    '  transform: true,',
    '  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,',
    '}))',
    '// create-task.dto.ts',
    'class CreateTaskDto {',
    '  @Transform(({ value }) => value.trim())',
    '  @IsString() @Validate(TitleLength)',
    '  title!: string',
    '}',
  ],
}

function steps(variant: string, input: string): SeqStep[] {
  const v = variant === 'contract' ? 'contract' : 'default'
  const i = (Object.keys(BODY) as Input[]).includes(input as Input) ? (input as Input) : 'valid'
  const c = v === 'contract'
  const L = c ? { pipe: [2, 3, 4, 5], transform: [9], validate: [10] } : { pipe: [2], transform: [6], validate: [7] }
  const base = (n: Record<string, Tone>) => Object.fromEntries(Object.entries(n).map(([k, tone]) => [k, { tone }]))
  const send: SeqStep = {
    id: 'send',
    title: { th: 'ไคลเอนต์ส่ง POST /tasks', en: 'The client sends POST /tasks' },
    why: { th: 'ทายก่อน: body นี้จะได้รหัสตอบกลับอะไร และ controller จะเห็นค่าอะไร?', en: 'Predict first: which status will this body get, and what will the controller see?' },
    activeLines: [],
    edge: ['client', 'parser'],
    nodes: base({ client: 'active' }),
    layers: [{ label: { th: 'body ที่ส่งมา', en: 'Raw body' }, value: BODY[i], changed: true }],
  }
  if (i === 'malformed') {
    return [
      send,
      {
        id: 'parse',
        title: { th: 'อ่าน JSON ไม่ได้ ตอบ 400 ก่อนถึง pipe', en: 'JSON can’t be parsed: 400 before any pipe' },
        why: {
          th: 'body parser ของ Express หยุดตั้งแต่อ่าน JSON ไม่ออก ยังไม่ถึง ValidationPipe เลย ทั้งสองแบบจึงได้ 400 เหมือนกัน แยกให้ออกจาก JSON ที่อ่านได้แต่ข้อมูลผิดกติกา',
          en: 'Express’s body parser stops because it can’t read the JSON; ValidationPipe never runs. Both setups return 400. Keep this apart from readable JSON with invalid content.',
        },
        activeLines: [],
        edge: ['parser', 'client'],
        nodes: { client: { tone: 'err', text: { th: '400', en: '400' } }, parser: { tone: 'err', text: { th: 'parse error', en: 'parse error' } }, pipe: { tone: 'skip' }, controller: { tone: 'skip' } },
        layers: [
          { label: { th: 'body ที่ส่งมา', en: 'Raw body' }, value: BODY[i] },
          { label: { th: 'ผลลัพธ์', en: 'Result' }, value: '400 Bad Request', changed: true },
        ],
        output: '400 Bad Request',
        outputError: true,
      },
    ]
  }

  const parsed: Record<Input, string> = { valid: '{ title: "  Ship release  " }', blank: '{ title: "   " }', number: '{ title: 42 }', extra: '{ title: "Ship", isAdmin: true }', malformed: '' }
  const transformed: Record<Input, string> = { valid: '{ title: "Ship release" }', blank: '{ title: "" }', number: '{ title: 42 }', extra: c ? '{ title: "Ship" }  (isAdmin stripped)' : '{ title: "Ship", isAdmin: true }', malformed: '' }
  const fails = i === 'blank' || i === 'number' || (c && i === 'extra')
  const status = fails ? (c ? '422 Unprocessable Entity' : '400 Bad Request') : '201 Created'
  const reason: Record<Input, { th: string; en: string }> = {
    valid: { th: 'ผ่านทุกกฎ', en: 'every rule passes' },
    blank: { th: 'ตัดช่องว่างแล้วเหลือ 0 ตัวอักษร', en: 'trimmed to 0 characters' },
    number: { th: 'title ไม่ใช่ข้อความ', en: 'title is not a string' },
    extra: c ? { th: 'มีฟิลด์ isAdmin ที่ไม่ได้ประกาศ', en: 'isAdmin is not declared' } : { th: 'ไม่ได้ตั้งให้ตรวจฟิลด์ส่วนเกิน', en: 'extra fields aren’t checked' },
    malformed: { th: '', en: '' },
  }
  const controllerSees = !c && i === 'valid' ? '"  Ship release  "  (untrimmed: transform is off)' : !c && i === 'extra' ? '{ title: "Ship", isAdmin: true }' : c && i === 'valid' ? '"Ship release"' : i === 'extra' ? '"Ship"' : '—'

  return [
    send,
    {
      id: 'parse',
      title: { th: 'อ่าน JSON ได้ ส่งต่อให้ pipe', en: 'JSON parses; on to the pipe' },
      why: { th: 'body parser แปลงข้อความเป็น object ธรรมดา ยังไม่มีใครตรวจชนิดข้อมูล ชนิดใน TypeScript ไม่มีผลตอนรัน', en: 'The body parser turns text into a plain object. Nothing has checked types yet; TypeScript types don’t exist at run time.' },
      activeLines: [],
      edge: ['parser', 'pipe'],
      nodes: { client: { tone: 'idle' }, parser: { tone: 'ok' }, pipe: { tone: 'active' } },
      layers: [
        { label: { th: 'body ที่ส่งมา', en: 'Raw body' }, value: BODY[i] },
        { label: { th: 'object หลังอ่าน JSON', en: 'Parsed object' }, value: parsed[i], changed: true },
      ],
    },
    {
      id: 'transform',
      title: c ? { th: 'แปลงเป็น DTO ตัดช่องว่าง และตัดฟิลด์ส่วนเกิน', en: 'Build the DTO, trim, strip extra fields' } : { th: 'แปลงเป็น DTO เพื่อตรวจ (และตัดช่องว่าง)', en: 'Build a DTO to validate (and trim)' },
      why: c
        ? { th: '@Transform ตัดช่องว่างก่อนตรวจ whitelist ทำให้ฟิลด์ที่ไม่มี decorator ถูกตัด และเพราะ forbidNonWhitelisted จึงนับว่าผิดด้วย', en: '@Transform trims before validation. whitelist strips undecorated fields, and forbidNonWhitelisted turns them into an error.' }
        : { th: 'pipe สร้าง DTO เพื่อตรวจ @Transform จึงทำงานกับสำเนานี้ แต่ถ้าไม่ได้เปิด transform สิ่งที่ส่งให้ controller คือ object เดิมที่ยังไม่ตัดช่องว่าง', en: 'The pipe builds a DTO to validate, so @Transform runs on that copy. Without transform: true, the controller gets the original, untrimmed object.' },
      activeLines: L.transform,
      nodes: { parser: { tone: 'idle' }, pipe: { tone: 'active', text: { th: 'transform', en: 'transform' } } },
      layers: [
        { label: { th: 'object หลังอ่าน JSON', en: 'Parsed object' }, value: parsed[i] },
        { label: { th: 'DTO ที่ใช้ตรวจ', en: 'DTO used for validation' }, value: transformed[i], changed: true },
      ],
    },
    {
      id: 'validate',
      title: fails ? { th: `ไม่ผ่าน: ${reason[i].th}`, en: `Rejected: ${reason[i].en}` } : { th: `ผ่าน: ${reason[i].th}`, en: `Passes: ${reason[i].en}` },
      why: fails
        ? c
          ? { th: 'ตั้ง errorHttpStatusCode เป็น 422 ไว้ ผลจึงตรงสัญญา Task Desk', en: 'errorHttpStatusCode is set to 422, so the result matches the Task Desk contract.' }
          : { th: 'ValidationPipe ค่าเริ่มต้นตอบ 400 แต่สัญญาของ Task Desk กำหนด 422 สำหรับข้อมูลที่อ่านได้แต่ผิดกติกา ค่าเริ่มต้นของไลบรารีไม่ได้ตรงกับสัญญาของเราเสมอ', en: 'The default ValidationPipe answers 400, but the Task Desk contract says 422 for readable-but-invalid data. Library defaults don’t automatically match your contract.' }
        : !c && i === 'extra'
          ? { th: 'isAdmin หลุดผ่านไปถึง controller ถ้า controller เอา body ไปบันทึกทั้งก้อน ฟิลด์นี้จะเข้าไปด้วย', en: 'isAdmin slips through to the controller. If the controller stores the whole body, that field goes with it.' }
          : { th: 'ข้อมูลผ่านทุกกฎ ส่งต่อให้ controller', en: 'The data passes every rule and goes to the controller.' },
      activeLines: fails ? [...L.validate, ...(c ? [5] : [2])] : L.validate,
      edge: fails ? ['pipe', 'client'] : ['pipe', 'controller'],
      nodes: {
        pipe: { tone: fails ? 'err' : !c && i === 'extra' ? 'wait' : 'ok', text: fails ? { th: status.slice(0, 3), en: status.slice(0, 3) } : { th: 'ผ่าน', en: 'pass' } },
        controller: { tone: fails ? 'skip' : 'active' },
        client: { tone: fails ? 'err' : 'idle' },
      },
      layers: [
        { label: { th: 'DTO ที่ใช้ตรวจ', en: 'DTO used for validation' }, value: transformed[i] },
        { label: { th: 'ผลการตรวจ', en: 'Validation result' }, value: fails ? status : 'ok', changed: true },
      ],
      output: fails ? status : undefined,
      outputError: fails,
    },
    ...(fails
      ? []
      : [
          {
            id: 'respond',
            title: { th: 'controller สร้างงานแล้วตอบ 201', en: 'The controller creates the task: 201' },
            why:
              !c && i === 'valid'
                ? { th: 'สังเกตชื่องานที่ได้: ยังมีช่องว่างอยู่ เพราะไม่ได้เปิด transform ข้อนี้ยืนยันด้วยเทสต์ ‘the controller receives the untrimmed title’', en: 'Look at the stored title: it still has spaces, because transform is off. The test ‘the controller receives the untrimmed title’ confirms it.' }
                : { th: 'ผลนี้ตรงกับเทสต์ที่รันจริงใน examples/nestjs/task-api', en: 'This matches the test that ran in examples/nestjs/task-api.' },
            activeLines: [],
            edge: ['controller', 'client'] as [string, string],
            nodes: { controller: { tone: 'ok' as Tone }, client: { tone: 'ok' as Tone, text: { th: '201', en: '201' } } },
            layers: [
              { label: { th: 'controller ได้รับ', en: 'Controller receives' }, value: controllerSees, changed: true },
              { label: { th: 'ผลลัพธ์', en: 'Result' }, value: '201 Created' },
            ],
            output: `201 Created  title=${controllerSees.split('  ')[0]}`,
          },
        ]),
  ]
}

const lab: SeqLab = {
  id: 'nest-validation',
  title: { th: 'body หนึ่งก้อน ผ่าน ValidationPipe อย่างไร', en: 'How one body travels through ValidationPipe' },
  badge: { th: 'แบบจำลอง · ผลตรงกับเทสต์ที่รันจริง', en: 'Simulation · outcomes match a recorded test run' },
  note: {
    th: 'แบบจำลองเพื่อการเรียน ผลลัพธ์แต่ละกรณีตรงกับเทสต์ที่รันจริงใน examples/nestjs/task-api (ดู RESULTS.md: NestJS 12.7.4, class-validator 0.15.1)',
    en: 'Teaching model. Each outcome matches a test that ran in examples/nestjs/task-api (see RESULTS.md: NestJS 12.7.4, class-validator 0.15.1).',
  },
  nodes: [
    { id: 'client', label: { th: 'ไคลเอนต์', en: 'Client' } },
    { id: 'parser', label: { th: 'body parser', en: 'Body parser' } },
    { id: 'pipe', label: { th: 'ValidationPipe', en: 'ValidationPipe' } },
    { id: 'controller', label: { th: 'Controller', en: 'Controller' } },
  ],
  variants: [
    { id: 'default', label: { th: 'ค่าเริ่มต้น', en: 'Defaults' }, file: 'main.ts · create-task.dto.ts', code: CODE.default },
    { id: 'contract', label: { th: 'ตั้งตามสัญญา', en: 'Contract settings' }, file: 'main.ts · create-task.dto.ts', code: CODE.contract },
  ],
  input: {
    id: 'body',
    label: { th: 'body ที่ส่ง', en: 'Request body' },
    options: [
      { id: 'valid', label: { th: 'ชื่อมีช่องว่างหน้าหลัง', en: 'Title with spaces around it' } },
      { id: 'blank', label: { th: 'ชื่อมีแต่ช่องว่าง', en: 'Title of only spaces' } },
      { id: 'number', label: { th: 'ส่งตัวเลขแทนชื่อ', en: 'A number instead of a title' } },
      { id: 'extra', label: { th: 'แนบฟิลด์ isAdmin มาด้วย', en: 'An extra isAdmin field' } },
      { id: 'malformed', label: { th: 'JSON เสียรูป', en: 'Malformed JSON' } },
    ],
  },
  steps,
  links: [
    { href: 'https://docs.nestjs.com/techniques/validation', label: { th: 'NestJS · Validation', en: 'NestJS · Validation' } },
    { href: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.21', label: { th: 'RFC 9110 · 422', en: 'RFC 9110 · 422' } },
  ],
}

export default makeSequenceLab(lab)
