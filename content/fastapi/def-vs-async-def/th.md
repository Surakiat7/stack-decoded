---
title: def กับ async def · งานบล็อกชิ้นเดียวทำให้ API ช้าทั้งตัว
summary: เปลี่ยน endpoint เป็น async def แล้ว API กลับช้าลงทั้งระบบ เพราะข้างในยังมีงานที่บล็อก event loop บทนี้ไล่ให้เห็นว่าเกิดอะไรขึ้น เลือก def หรือ async def ให้ถูก และพิสูจน์ด้วยลำดับเหตุการณ์จากเทสต์ที่รันจริง
objective.predict-blocking: ทายได้ว่าคำขอที่สองจะเริ่มเมื่อไรเมื่อมีงานบล็อกใน async def
objective.choose-def-or-async: เลือก def หรือ async def จากไลบรารีที่ใช้จริง
objective.prove-with-order: พิสูจน์การทำงานพร้อมกันด้วยลำดับเหตุการณ์ ไม่ใช่เวลาที่วัดได้
keywords: async def, def, event loop, threadpool, time.sleep, asyncio, blocking, บล็อก, ช้าทั้งระบบ, requests, httpx, await
---

::::step{#problem}
## เจอในงานจริง

ทีมเปลี่ยน endpoint สร้างรายงานเป็น `async def` เพราะได้ยินมาว่า “async เร็วกว่า” หลัง deploy คนที่เปิดหน้าอื่นระหว่างมีคนสร้างรายงานบ่นว่าเว็บค้าง ทั้งที่ endpoint อื่นไม่ได้แก้อะไรเลย

::quiz{id="fastapi-predict"}
::::

::::step{#explain}
## อธิบายสั้น ๆ

FastAPI แยกการรัน endpoint ตามวิธีประกาศ :src[FastAPI · async]{id="fastapi-async"}

- **`async def`** รันบน :term[event loop]{id="event-loop"} เธรดเดียวที่สลับงานกันทำ งานจะสลับได้ก็ต่อเมื่อเจอ `await` กับสิ่งที่รอได้จริง
- **`def` ธรรมดา** FastAPI ส่งไปรันใน :term[threadpool]{id="threadpool"} แล้วรอผล event loop จึงว่างรับคำขออื่น

ปัญหาเกิดเมื่อเอางานที่บล็อก เช่น `time.sleep`, `requests.get` หรือไดรเวอร์ฐานข้อมูลแบบ sync มาใส่ใน `async def` งานนั้นจะยึด event loop ไว้ทั้งตัว คำขออื่นทุกคำขอต้องรอ

**กฎสั้น ๆ: ใช้ `async def` เมื่อทุกอย่างข้างในรอได้ด้วย `await` ถ้ายังมีไลบรารีแบบบล็อก ให้ใช้ `def`**
::::

::::step{#visual}
## ดูภาพทีละขั้น

สลับสามแบบที่ขั้นเดียวกัน แล้วดูว่าคำขอ B เริ่มได้ตอนไหน ลำดับในภาพตรงกับเทสต์ที่รันจริง

::lab{id="fastapi-blocking"}
::::

::::step{#example}
## ตัวอย่างที่ทำให้ครบ

ทั้งสาม endpoint ทำงานช้า 0.2 วินาทีเหมือนกัน และบันทึกว่าเริ่มกับจบตอนไหน

**async def ที่มีงานบล็อก**

::code{file="examples/fastapi/def-vs-async/app.py" region="blocking" kind="runs"}

**async def ที่รอด้วย await**

::code{file="examples/fastapi/def-vs-async/app.py" region="awaiting" kind="runs"}

**def ธรรมดา (รันใน threadpool)**

::code{file="examples/fastapi/def-vs-async/app.py" region="threadpool" kind="runs"}

**เทสต์** ส่งสองคำขอพร้อมกันผ่าน `httpx.ASGITransport` :src[FastAPI · Testing]{id="fastapi-testing"} แล้วตรวจแค่ **ลำดับ** ของเหตุการณ์ ไม่ตรวจเวลา เพราะเวลาเปลี่ยนตามความเร็วเครื่อง

::code{file="examples/fastapi/def-vs-async/test_app.py" region="tests" kind="runs"}

:::note
ผลที่บันทึกจากการรัน: `pytest` ใน `examples/fastapi/def-vs-async` ผ่าน 3 จาก 3 ข้อ รันติดกัน 5 รอบผ่านทุกรอบ (FastAPI 0.168.4, Python 3.13) รายละเอียดใน `RESULTS.md`
:::
::::

::::step{#use-case}
## ใช้กับ Task Desk อย่างไร

| งานใน endpoint | ประกาศเป็น |
|---|---|
| เรียกฐานข้อมูลด้วยไดรเวอร์ async (เช่น asyncpg) | `async def` + `await` |
| เรียก HTTP ด้วย `httpx.AsyncClient` | `async def` + `await` |
| เรียก `requests`, ไดรเวอร์ sync หรือคำนวณหนักแบบสั้น ๆ | `def` |
| ผสมกัน และยังเปลี่ยนไลบรารีไม่ได้ | `def` ไปก่อน แล้วค่อยย้ายทีละส่วน |

:::deep
### ทำไมไม่ใช้ async def ไปหมดแล้วห่อด้วย thread

ทำได้ เช่นเรียกงานบล็อกผ่าน `run_in_threadpool` ของ Starlette แต่ต้องจำห่อทุกจุด พลาดจุดเดียว loop ก็ค้าง การประกาศ `def` ทั้งฟังก์ชันอ่านง่ายและพลาดยากกว่าสำหรับ endpoint ที่บล็อกทั้งตัว ส่วนงานคำนวณหนักนาน ๆ ไม่ควรอยู่ใน request เลย ควรย้ายไปคิวงานเบื้องหลัง
:::
::::

::::step{#mistakes}
## ข้อผิดพลาดที่เจอบ่อย

**1. เชื่อว่า async def เร็วกว่าเสมอ** มันช่วยเรื่องรอได้หลายงานพร้อมกัน แต่ถ้าข้างในบล็อก กลับแย่กว่า def

**2. ใส่ await หน้าฟังก์ชันที่ไม่ใช่ async** `await requests.get(...)` จะ error ทันที เพราะไม่ใช่ awaitable

**3. เทสต์ทีละคำขอแล้วสรุปว่าไม่มีปัญหา** endpoint ที่บล็อก loop ตอบถูกทุกครั้งถ้าส่งทีละคำขอ ต้องส่งพร้อมกันอย่างน้อยสองคำขอ

**4. ใช้เวลาเป็นเกณฑ์ในเทสต์** `assert elapsed < 0.3` พังบน CI ที่งานเยอะ ให้ตรวจลำดับเหตุการณ์แทน
::::

::::step{#challenge}
## ลองทำเอง

::quiz{id="fastapi-choose"}

ลองในเครื่อง: ใน `examples/fastapi/def-vs-async` สร้าง virtualenv แล้วรัน

```shell kind=runs
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pytest -v
```

บน Windows ใช้ `.venv\Scripts\python` แทน `.venv/bin/python` จากนั้นลองเปลี่ยน `time.sleep` ใน endpoint แรกเป็น `await asyncio.sleep` ทายก่อนว่าเทสต์ไหนจะพัง
::::

::::step{#review}
## ฝึกรีวิว

AI เปลี่ยน endpoint สร้างรายงานจาก `async def` เป็น `def` เพิ่ม timeout และ `raise_for_status` โค้ดยาวขึ้นนิดหน่อย ควรอนุมัติไหม? ระวังอย่าคิดว่าโค้ดจาก AI ต้องผิดเสมอ

[เปิดโจทย์รีวิว: เปลี่ยน async def เป็น def](/th/review/fastapi-def-fix)
::::

::::step{#summary}
## สรุปเพื่อกลับมาใช้

- **สัญญาณ** API ช้าทั้งระบบตอนมี endpoint เดียวทำงานหนัก = อาจมีงานบล็อกอยู่ใน async def
- **เลือกให้ถูก** ทุกอย่างข้างใน await ได้ → `async def` ยังมีงานบล็อก → `def`
- **หลักฐานที่ต้องขอ** เทสต์สองคำขอพร้อมกันที่ตรวจลำดับเหตุการณ์

::quiz{id="fastapi-recall"}
::::
