---
title: DTO กับ ValidationPipe · ชนิดข้อมูลไม่ได้ตรวจข้อมูลจริง
summary: TypeScript บอกว่า title เป็น string แต่ไคลเอนต์ส่งตัวเลขมาก็ยังผ่าน บทนี้แยกชนิดข้อมูลตอนเขียนออกจากค่าจริงตอนรัน ตั้ง ValidationPipe ให้ตรงสัญญา Task Desk และพิสูจน์ทุกข้อด้วยเทสต์ที่รันจริง
objective.types-vs-runtime: อธิบายได้ว่าทำไมชนิด TypeScript ไม่กันข้อมูลผิดที่ส่งมาตอนรัน
objective.configure-pipe: ตั้ง ValidationPipe ให้ได้ 422 ปฏิเสธฟิลด์ส่วนเกิน และส่งค่าที่ตัดช่องว่างแล้วให้ controller
objective.count-scalars: ตรวจความยาวชื่อเป็น Unicode scalar value และทดสอบด้วยอักษรไทยกับอีโมจิ
objective.spot-skipped-validation: หาจุดที่การตรวจถูกข้ามไปเงียบ ๆ เช่น body: any
keywords: DTO, ValidationPipe, class-validator, whitelist, forbidNonWhitelisted, transform, 422, type assertion, as any, ตรวจข้อมูล, validation
---

::::step{#problem}
## เจอในงานจริง

หน้าเว็บส่ง `title` เป็นข้อความเสมอ ทุกอย่างดูปกติ จนวันหนึ่งสคริปต์ของอีกทีมส่ง `{"title": 42, "done": true}` มา ระบบบันทึกงานที่ชื่อเป็นตัวเลขและปิดไปแล้วตั้งแต่สร้าง ทั้งที่ใน TypeScript เขียนชัดว่า `title: string`

::quiz{id="nest-dto-predict"}
::::

::::step{#explain}
## อธิบายสั้น ๆ

**ชนิด TypeScript หายไปหลังคอมไพล์** ตอนรันเหลือแค่ JavaScript ค่าที่ส่งมาจะเป็นอะไรก็ได้ :src[TypeScript · Narrowing]{id="ts-narrowing"} การตรวจข้อมูลจึงต้องเกิดตอนรัน

NestJS ทำแบบนี้ด้วย :term[DTO]{id="dto"} ที่เป็น **class จริง** (ไม่ใช่ interface) ติด decorator จาก class-validator แล้วให้ :term[ValidationPipe]{id="validation-pipe"} ตรวจก่อนเข้า controller :src[NestJS · Pipes]{id="nest-pipes"} :src[NestJS · Validation]{id="nest-validation"}

ค่าเริ่มต้นของ pipe มีสามเรื่องที่ไม่ตรงสัญญา Task Desk และเทสต์ที่รันจริงยืนยันทั้งสามข้อ

| เรื่อง | ค่าเริ่มต้น | สัญญา Task Desk | option |
|---|---|---|---|
| รหัสเมื่อข้อมูลผิด | 400 | :term[422]{id="status-422"} | `errorHttpStatusCode` |
| ฟิลด์ส่วนเกิน | ปล่อยผ่าน | ปฏิเสธ | `whitelist` + `forbidNonWhitelisted` |
| ค่าที่ controller ได้ | object เดิม (ยังไม่ตัดช่องว่าง) | DTO ที่แปลงแล้ว | `transform` |

:::deep
### ทำไม 400 กับ 422 ต้องแยกกัน

400 ใช้กับคำขอที่อ่านไม่ออก เช่น JSON เสียรูป ส่วน 422 ใช้กับคำขอที่อ่านได้แต่ข้อมูลผิดกติกา :src[RFC 9110 · 422]{id="rfc9110-422"} การแยกแบบนี้ช่วยให้ไคลเอนต์รู้ว่าต้องแก้รูปแบบการส่ง หรือแก้ค่าที่กรอก JSON เสียรูปไม่ถึง ValidationPipe เลย body parser ตอบ 400 ไปก่อนแล้ว
:::
::::

::::step{#visual}
## ดูภาพทีละขั้น

เลือก body ที่ส่ง แล้วดูว่าแต่ละชั้นทำอะไรกับข้อมูล สลับระหว่างค่าเริ่มต้นกับแบบตั้งตามสัญญาที่ขั้นเดียวกันได้ ผลทุกกรณีตรงกับเทสต์ที่รันจริง

::lab{id="nest-validation"}
::::

::::step{#example}
## ตัวอย่างที่ทำให้ครบ

**DTO** ตัดช่องว่างด้วย `@Transform` ก่อนตรวจ แล้วตรวจความยาวด้วยกฎที่เขียนเอง

::code{file="examples/nestjs/task-api/src/create-task.dto.ts" region="dto" kind="runs"}

**กฎความยาว** สัญญากำหนดให้นับเป็น :term[Unicode scalar value]{id="unicode-scalar"} `[...value]` วนตาม code point จึงนับอีโมจิเป็น 1 ขณะที่ `value.length` นับหน่วย UTF-16 ซึ่งได้ 2

::code{file="examples/nestjs/task-api/src/create-task.dto.ts" region="title-rule" kind="runs"}

**pipe สองแบบ** ใช้เทียบในเทสต์ชุดเดียวกัน

::code{file="examples/nestjs/task-api/src/validation.ts" region="default" kind="runs"}

::code{file="examples/nestjs/task-api/src/validation.ts" region="contract" kind="runs"}

**controller** รับ `body: CreateTaskDto` และเลือกฟิลด์ที่จะบันทึกเอง

::code{file="examples/nestjs/task-api/src/tasks.controller.ts" region="create" kind="runs"}

:::note
ผลที่บันทึกจากการรัน: `npm test` ใน `examples/nestjs/task-api` ผ่าน 14 จาก 14 เทสต์ (NestJS 12.7.4, class-validator 0.15.1, Node 22) รายละเอียดอยู่ใน `RESULTS.md`
:::
::::

::::step{#use-case}
## ใช้กับ Task Desk อย่างไร

เทสต์ชุดนี้คือสัญญาของ `POST /tasks` ในรูปที่รันได้ ทุกครั้งที่อัปเกรด NestJS หรือ class-validator ให้รันเทสต์นี้ก่อน เพราะเป็นตัวบอกว่าค่าเริ่มต้นของไลบรารียังตรงกับที่เราคาดไหม

| ส่ง | ค่าเริ่มต้น | ตั้งตามสัญญา |
|---|---|---|
| `{"title":"  Ship release  "}` | 201 ชื่อยังมีช่องว่าง | 201 ชื่อ `Ship release` |
| `{"title":"   "}` | 400 | 422 |
| `{"title":42}` | 400 | 422 |
| `{"title":"Ship","isAdmin":true}` | 201 | 422 |
| `{"title": ` (JSON เสีย) | 400 | 400 |

กรณีขอบเขตที่ต้องมีเทสต์เสมอ: 80 ตัวผ่าน 81 ตัวไม่ผ่าน, “ที่” นับ 3 ค่า, อีโมจินับ 1 ค่า
::::

::::step{#mistakes}
## ข้อผิดพลาดที่เจอบ่อย

**1. ใช้ interface เป็น DTO** interface หายไปตอนรันเหมือนชนิดอื่น ValidationPipe จึงไม่มีอะไรให้ตรวจ ต้องเป็น class

**2. รับ `body: any` หรือ `body: object`** pipe จะไม่รู้ว่าต้องตรวจกับคลาสไหน แล้วข้ามไปเงียบ ๆ แม้จะติดตั้งไว้ทั้งแอป เทสต์ในโจทย์รีวิวพิสูจน์แล้วว่า `{ title: 42 }` ได้ 201

**3. ใช้ `as` แล้วคิดว่าตรวจแล้ว** :term[type assertion]{id="type-assertion"} แค่บอก TypeScript ให้เชื่อ ไม่มีการตรวจตอนรันเลย

**4. เชื่อ `@MaxLength` โดยไม่ทดสอบกับข้อความไทยหรืออีโมจิ** ไลบรารีอาจนับต่างจากสัญญา ให้เขียนเทสต์ค่าขอบเขตก่อนเชื่อ

:::deep
### Working vs production-ready

| | Working | Production-ready |
|---|---|---|
| ชนิดพารามิเตอร์ | `body: any` | `body: CreateTaskDto` (class) |
| ฟิลด์ที่บันทึก | `...body` | `{ title: body.title }` |
| ข้อความ error | คืน object error ด้วย 201 | ปรับข้อความที่ `exceptionFactory` แต่ยังตอบ 422 |
| หลักฐาน | typecheck ผ่าน | เทสต์ e2e ที่ส่งข้อมูลผิดจริง |
:::
::::

::::step{#challenge}
## ลองทำเอง

::quiz{id="nest-dto-config"}

ลองในเครื่อง: ใน `examples/nestjs/task-api` เพิ่มเทสต์ที่ส่ง `{"title": "ok", "done": true}` กับ pipe ตามสัญญา ทายก่อนว่าได้อะไร แล้วรัน `npm test`
::::

::::step{#review}
## ฝึกรีวิว

AI ปรับ controller ให้ “ตอบข้อความ error ที่อ่านง่าย” โดยรับ body เป็น `any` แล้ว `as` เป็น DTO typecheck ผ่าน คุณจะอนุมัติไหม?

[เปิดโจทย์รีวิว: รับ body ด้วย any แล้ว as เป็น DTO](/th/review/nest-type-assertion)
::::

::::step{#summary}
## สรุปเพื่อกลับมาใช้

- **สัญญาณ** เห็น `any`, `as`, `object` หรือ interface ตรงพารามิเตอร์ที่รับข้อมูลจากภายนอก = อาจไม่มีการตรวจตอนรัน
- **ตั้งค่า** `whitelist`, `forbidNonWhitelisted`, `transform` และ `errorHttpStatusCode` ให้ตรงสัญญาของทีม
- **หลักฐานที่ต้องขอ** เทสต์ e2e ที่ส่งค่าผิดชนิด ฟิลด์ส่วนเกิน และค่าขอบเขต ผ่านเส้นทางจริง

::quiz{id="nest-dto-recall"}
::::
