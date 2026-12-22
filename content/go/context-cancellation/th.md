---
title: context, deadline และ cancellation · เมื่อผู้เรียกเลิกรอ
summary: ผู้ใช้ปิดแท็บไปแล้ว แต่ query ยังกินการเชื่อมต่อฐานข้อมูลต่อจนครบ บทนี้ไล่ให้เห็นว่าสัญญาณยกเลิกเดินทางผ่าน context อย่างไร ตั้ง deadline ให้ถูก แปลง error เป็นรหัสตอบกลับ และเทสต์โดยไม่ใช้ sleep
objective.pass-ctx: ส่ง r.Context() ต่อไปถึงชั้นฐานข้อมูล และตั้ง deadline ทับได้ถูกวิธี
objective.map-ctx-errors: แยก context.Canceled กับ context.DeadlineExceeded แล้วตอบให้ตรงสัญญา
objective.test-without-sleep: เขียนเทสต์การยกเลิกที่บังคับลำดับเอง ไม่พึ่งเวลา
keywords: context, ctx, context canceled, context deadline exceeded, context.Background, WithTimeout, cancellation, ยกเลิก, deadline, timeout, net/http, 504
---

::::step{#problem}
## เจอในงานจริง

หน้ารายการงานช้าเป็นบางช่วง ผู้ใช้กดรีเฟรชซ้ำหลายรอบ แต่ละรอบสร้างคำขอใหม่ ส่วนคำขอเก่าที่ไม่มีใครรอผลแล้วก็ยังค้นฐานข้อมูลต่อ จนการเชื่อมต่อในพูลหมด ระบบยิ่งช้าลงไปอีก

::quiz{id="go-ctx-predict"}
::::

::::step{#explain}
## อธิบายสั้น ๆ

:term[context]{id="context"} คือค่าที่ส่งต่อตามสายการเรียก เพื่อบอกว่า “ยังต้องการผลอยู่ไหม” และ “ต้องเสร็จภายในเมื่อไร” :src[package context]{id="go-context"}

- `net/http` ยกเลิก `r.Context()` เมื่อการเชื่อมต่อของผู้เรียกปิด หรือเมื่อ handler กลับ :src[Request.Context]{id="go-http-request-context"}
- `context.WithTimeout(parent, d)` สร้าง context ลูกที่ถูกยกเลิกเมื่อแม่ถูกยกเลิก **หรือ** เมื่อครบ :term[deadline]{id="deadline"} แล้วแต่อย่างไหนมาก่อน
- ฟังก์ชันที่รับ `ctx` ควรหยุดเมื่อ `ctx.Done()` ปิด แล้วคืน `ctx.Err()` ซึ่งเป็น `context.Canceled` หรือ `context.DeadlineExceeded`
- `database/sql` มีเมธอดที่รับ context เช่น `QueryContext` เพื่อยกเลิก query ที่กำลังทำ :src[Canceling database operations]{id="go-cancel-ops"}

สัญญาณ :term[การยกเลิก]{id="cancellation"} เดินทางได้เฉพาะตามสาย context เดียวกัน ถ้ากลางทางมีใครสร้าง `context.Background()` ใหม่ สายก็ขาดตรงนั้น
::::

::::step{#visual}
## ดูภาพทีละขั้น

เลือกเหตุการณ์ระหว่างค้น แล้วสลับระหว่างส่ง `r.Context()` ต่อกับใช้ `context.Background()` ดูว่า store หยุดหรือทำต่อ

::lab{id="go-cancel"}
::::

::::step{#example}
## ตัวอย่างที่ทำให้ครบ

**store ที่ฟังสัญญาณ** ใช้ `select` รอระหว่างผลจากฐานข้อมูลกับ `ctx.Done()` ในตัวอย่างนี้ store จะเสร็จก็ต่อเมื่อเทสต์สั่ง `Release` จึงควบคุมลำดับได้โดยไม่ต้องหน่วงเวลา

::code{file="examples/go/context-cancel/store.go" region="find" kind="runs"}

**handler ที่ส่ง context ต่อ** และแปลง error ให้ตรงสัญญา

::code{file="examples/go/context-cancel/handler.go" region="handler" kind="runs"}

**เทสต์** ยกเลิกผู้เรียก รอให้ handler กลับ แล้วค่อยเปิดประตูให้ store เสร็จ ถ้านับได้ 0 แปลว่าหยุดเพราะ context จริง

::code{file="examples/go/context-cancel/handler_test.go" region="tests" kind="runs"}

:::warn
ตัวอย่าง Go ยังไม่ได้รันในเครื่องที่สร้างเว็บนี้ เพราะไม่ได้ติดตั้ง Go ไว้ เทสต์ถูกตั้งให้รันใน CI ด้วย `go test -race ./...` ดูวิธีรันเองได้ใน `examples/go/context-cancel`
:::
::::

::::step{#use-case}
## ใช้กับ Task Desk อย่างไร

| ผลจาก store | ความหมาย | ตอบ |
|---|---|---|
| `nil` | ได้ข้อมูล | 200 |
| `context.DeadlineExceeded` | ฐานข้อมูลช้าเกินที่ตกลง | 504 |
| `context.Canceled` | ผู้เรียกไปแล้ว | ไม่ต้องตอบ และไม่ควร log เป็น error |
| error อื่น | ผิดพลาดจริง | 500 |

ใช้ `errors.Is` เสมอ เพราะ error อาจถูกห่อมาหลายชั้น การเทียบด้วย `==` จะพลาดเมื่อมีการห่อ
::::

::::step{#mistakes}
## ข้อผิดพลาดที่เจอบ่อย

**1. สร้าง `context.Background()` กลางคำขอ** มักทำเพื่อให้ log เงียบลงหรือเพื่อ “ไม่ให้งานโดนยกเลิก” แต่ผลคืองานที่ไม่มีใครรอกินทรัพยากรต่อ ดูโจทย์ในห้องรีวิว

**2. ลืม `defer cancel()`** timer ของ `WithTimeout` จะค้างจนครบเวลา `go vet` เตือนเรื่องนี้ได้

**3. ฟังก์ชันรับ ctx แต่ไม่ได้ใช้** การรับพารามิเตอร์ไม่ได้ทำให้หยุดเอง ต้องส่งต่อให้ `QueryContext` หรือเช็ก `ctx.Done()` ใน loop ที่ทำงานนาน

**4. เทสต์ด้วย `time.Sleep`** ผลขึ้นกับความเร็วเครื่อง ให้ใช้ channel บังคับลำดับแบบตัวอย่าง

:::deep
### ทำไมไม่เก็บ context ไว้ใน struct

เอกสารของ package context แนะนำให้ส่ง ctx เป็นพารามิเตอร์ตัวแรกของแต่ละฟังก์ชัน แทนการเก็บไว้ใน struct เพราะ context ผูกกับคำขอหนึ่งครั้ง ถ้าเก็บไว้ใน struct ที่อยู่นานกว่า จะเผลอใช้ context ของคำขอเก่ากับงานใหม่ได้
:::
::::

::::step{#challenge}
## ลองทำเอง

::quiz{id="go-ctx-fix"}

ลองในเครื่อง (ต้องติดตั้ง Go): เข้า `examples/go/context-cancel` แล้วรัน `go test -race ./...` จากนั้นลองเปลี่ยน `GetTask` ให้ใช้ `context.Background()` ทายก่อนว่าเทสต์ไหนจะพัง
::::

::::step{#review}
## ฝึกรีวิว

AI เปลี่ยนไปใช้ `context.Background()` เพื่อให้ log เงียบลง เทสต์ 504 กับ 200 ยังผ่าน คุณจะตอบว่าอะไร?

[เปิดโจทย์รีวิว: เปลี่ยนเป็น context.Background()](/th/review/go-background-context)
::::

::::step{#summary}
## สรุปเพื่อกลับมาใช้

- **สัญญาณ** เห็น `context.Background()` หรือ `context.TODO()` ใน handler = สายการยกเลิกอาจขาด
- **เขียนให้ถูก** `ctx, cancel := context.WithTimeout(r.Context(), d)` ตามด้วย `defer cancel()` แล้วส่ง `ctx` ต่อถึงชั้นฐานข้อมูล
- **หลักฐานที่ต้องขอ** เทสต์ที่ยกเลิกระหว่างทำงานและตรวจว่างานไม่ได้ทำจนจบ

::quiz{id="go-ctx-recall"}
::::
