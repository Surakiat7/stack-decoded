---
title: Optimistic concurrency · สองคนแก้แถวเดียวกัน
summary: เปิดหน้าแก้งานค้างไว้ อีกคนบันทึกไปก่อน พอคุณกดบันทึก งานของเขาก็หายโดยไม่มีใครรู้ บทนี้ใช้ concurrency token ของ EF Core ตรวจเวอร์ชันตอนเขียน ตอบ 409 ให้ถูก และแมปเวอร์ชันไปที่ xmin ของ PostgreSQL
objective.spot-lost-update: อธิบายได้ว่า lost update เกิดขึ้นอย่างไรเมื่อไม่มีการตรวจเวอร์ชัน
objective.add-token: เพิ่ม concurrency token แล้วอ่าน SQL ที่ EF Core สร้างได้
objective.handle-conflict: จัดการ DbUpdateConcurrencyException ด้วย 409 และการ reload แทนการ retry ทับ
objective.postgres-xmin: เลือกวิธีตรวจเวอร์ชันให้ตรงกับฐานข้อมูลที่ใช้ (SQLite กับ PostgreSQL)
keywords: optimistic concurrency, concurrency token, ConcurrencyCheck, Timestamp, row version, xmin, DbUpdateConcurrencyException, lost update, เขียนทับ, 409, EF Core
---

::::step{#problem}
## เจอในงานจริง

เมย์เปิดหน้าแก้ชื่องาน 42 ไว้ ระหว่างนั้นนนท์เปลี่ยนชื่องานเดียวกันแล้วบันทึก เมย์กลับมาพิมพ์ต่อแล้วกดบันทึก ทั้งคู่เห็นข้อความ “บันทึกสำเร็จ” แต่ชื่อที่นนท์แก้หายไป ไม่มีใครรู้จนลูกค้าถาม

::quiz{id="cs-conc-predict"}
::::

::::step{#explain}
## อธิบายสั้น ๆ

ปัญหานี้ต่างจากการกดรับงานพร้อมกันในบท PostgreSQL ตรงที่สองคนโหลดและบันทึก **คนละคำขอ คนละเวลา** ล็อกในฐานข้อมูลช่วยไม่ได้ เพราะไม่มี transaction ไหนเปิดค้างระหว่างที่ผู้ใช้กำลังพิมพ์

:term[Optimistic concurrency]{id="optimistic-concurrency"} แก้ด้วยการจำว่า “ฉันอ่านเวอร์ชันไหนมา” แล้วตอนเขียนให้ตรวจว่าแถวยังเป็นเวอร์ชันนั้น :src[EF Core · Concurrency]{id="ef-concurrency"}

1. ใส่ concurrency token ให้ entity เช่น `[ConcurrencyCheck] int Version`
2. EF Core จะเพิ่ม `AND "Version" = <ค่าที่อ่านมา>` ใน `WHERE` ของ UPDATE ทุกครั้ง
3. ถ้ามีคนบันทึกไปก่อน เวอร์ชันไม่ตรง UPDATE เปลี่ยน 0 แถว EF Core โยน `DbUpdateConcurrencyException`
4. แอปตอบ :term[409]{id="status-409"} พร้อมค่าปัจจุบัน แล้วให้ผู้ใช้ตัดสินใจ :src[RFC 9110 · 409]{id="rfc9110-409"}

:::deep
### ทำไมเรียกว่า optimistic

เพราะเดาไว้ก่อนว่าส่วนใหญ่ไม่มีใครแก้ชนกัน จึงไม่ล็อกอะไรตอนอ่าน แล้วค่อยตรวจตอนเขียน ต่างจาก pessimistic locking ที่ล็อกไว้ตั้งแต่อ่าน ซึ่งเหมาะกับช่วงสั้น ๆ ใน transaction เดียว ไม่เหมาะกับหน้าจอที่ผู้ใช้เปิดค้างเป็นนาที
:::
::::

::::step{#visual}
## ดูภาพทีละขั้น

สลับระหว่างไม่มีกับมี token ที่ขั้นเดียวกัน ดู WHERE ของ UPDATE ทางขวา และชื่อสุดท้ายในตาราง

::lab{id="efcore-concurrency"}
::::

::::step{#example}
## ตัวอย่างที่ทำให้ครบ

**ใส่ token** ตัวอย่างนี้ใช้ SQLite ซึ่งไม่มีเวอร์ชันแถวอัตโนมัติ แอปจึงต้องเพิ่มค่าเอง

::code{file="examples/csharp/OptimisticConcurrency/TaskDb.cs" region="token" kind="runs"}

**บันทึกแล้วจับความขัดแย้ง** คืนผลเป็น `Conflict` ให้ชั้น API แปลงเป็น 409

::code{file="examples/csharp/OptimisticConcurrency/TaskDb.cs" region="save" kind="runs"}

**เทสต์** ใช้สอง DbContext แทนผู้ใช้สองคนบนฐานข้อมูลเดียวกัน ตรวจทั้งผลการบันทึกและชื่อที่อ่านกลับมาจากฐานข้อมูล

::code{file="examples/csharp/OptimisticConcurrency/ConcurrencyTests.cs" region="tests" kind="runs"}

:::warn
ตัวอย่าง C# ยังไม่ได้รันในเครื่องที่สร้างเว็บนี้ เพราะไม่ได้ติดตั้ง .NET SDK ไว้ เทสต์ถูกตั้งให้รันใน CI ด้วย `dotnet test` (net10.0, EF Core 10.0.16)
:::
::::

::::step{#use-case}
## ใช้กับ Task Desk อย่างไร

ฐานข้อมูลจริงของ Task Desk คือ PostgreSQL ใช้คอลัมน์ระบบ `xmin` เป็นเวอร์ชันได้ ไม่ต้องเพิ่มคอลัมน์และไม่ต้องเพิ่มค่าเอง :src[Npgsql · Concurrency]{id="npgsql-concurrency"}

```csharp kind=concept label=PostgreSQL_+_Npgsql
[Timestamp]
public uint Version { get; set; }
```

| ฐานข้อมูล | วิธีที่ใช้ | ใครเพิ่มเวอร์ชัน |
|---|---|---|
| SQLite (ตัวอย่างนี้) | `[ConcurrencyCheck] int Version` | แอป |
| PostgreSQL + Npgsql | `[Timestamp] uint Version` → `xmin` | ฐานข้อมูล |

API ต้องส่งเวอร์ชันให้ไคลเอนต์ตอนอ่าน (เช่นใน body หรือ `ETag`) และรับกลับมาตอนแก้ ไม่งั้นเวอร์ชันที่ตรวจจะเป็นของคำขอแก้ ไม่ใช่ของตอนที่ผู้ใช้เปิดหน้า
::::

::::step{#mistakes}
## ข้อผิดพลาดที่เจอบ่อย

**1. โหลดแถวใหม่ในคำขอแก้แล้วตรวจกับค่านั้น** เวอร์ชันจะตรงเสมอ เพราะเพิ่งอ่านมา ต้องใช้เวอร์ชันที่ไคลเอนต์ถือตั้งแต่เปิดหน้า

**2. catch แล้ว retry ทับจนสำเร็จ** ได้ผลเหมือนไม่มี token เลย งานของคนแรกหายเหมือนเดิม

**3. ใช้ `byte[] RowVersion` กับ PostgreSQL** เป็นรูปแบบของ SQL Server บน Npgsql ใช้ `uint` ที่แมปกับ `xmin`

**4. ตอบ 500 เมื่อชนกัน** ความขัดแย้งเป็นเหตุการณ์ปกติของระบบหลายผู้ใช้ ควรได้ 409 ที่บอกว่าต้องทำอะไรต่อ
::::

::::step{#challenge}
## ลองทำเอง

::quiz{id="cs-conc-fix"}

ลองในเครื่อง (ต้องมี .NET 10 SDK): เข้า `examples/csharp/OptimisticConcurrency` แล้วรัน `dotnet test` จากนั้นลบ `[ConcurrencyCheck]` ออก ทายก่อนว่าเทสต์ไหนจะพัง
::::

::::step{#review}
## ฝึกรีวิว

::quiz{id="cs-conc-review"}

:::deep
### ตัวอย่างคอมเมนต์

“ถ้า retry SaveChanges ทันทีโดยไม่ reload งานของคนที่บันทึกก่อนจะหายเหมือนตอนไม่มี token ครับ ขอเปลี่ยนเป็นตอบ 409 พร้อมค่าปัจจุบัน แล้วให้ผู้ใช้ตัดสินใจ และเพิ่มเทสต์สอง DbContext ที่อ่านชื่อกลับมาตรวจได้ไหมครับ”

“If we retry SaveChanges right away without a reload, the first editor’s change is lost exactly as if there were no token. Could we answer 409 with the current values, let the user decide, and add a two-DbContext test that reads the title back?”
:::
::::

::::step{#summary}
## สรุปเพื่อกลับมาใช้

- **สัญญาณ** หน้าแก้ไขที่เปิดค้างได้ + UPDATE ที่ WHERE มีแค่ Id = เสี่ยง lost update
- **แก้** ใส่ concurrency token ให้ entity และส่งเวอร์ชันไปกลับกับไคลเอนต์
- **ตอบเมื่อชน** 409 พร้อมค่าปัจจุบัน ไม่ retry ทับ
- **PostgreSQL** ใช้ `[Timestamp] uint` ที่แมปกับ `xmin`
::::
