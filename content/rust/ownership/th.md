---
title: Ownership · ใครเป็นเจ้าของ String
summary: ส่งชื่องานเข้าฟังก์ชันแล้วใช้ต่อไม่ได้ เพราะ Rust ย้ายความเป็นเจ้าของไปแล้ว บทนี้ไล่ให้เห็นว่าเกิดอะไรขึ้นในหน่วยความจำ และเลือกได้ว่าเมื่อไรควรย้าย ยืม หรือ clone
objective.predict-move: ทายได้ว่าบรรทัดไหนทำให้ตัวแปรใช้ไม่ได้ ก่อนกดคอมไพล์
objective.choose-borrow-clone: เลือกระหว่างย้าย ยืม และ clone จากสิ่งที่ฟังก์ชันต้องใช้จริง
objective.fix-e0382: อ่าน error[E0382] แล้วแก้ที่ต้นเหตุ ไม่ใช่ใส่ clone ปิดปาก
keywords: ownership, move, ความเป็นเจ้าของ, ย้ายค่าแล้วใช้ซ้ำ, ย้ายค่า, E0382, borrow of moved value, use after move, clone
---

::::step{#problem}
## เจอในงานจริง

เพื่อนในทีมให้ AI ช่วยเขียนส่วนบันทึกงาน Task Desk โค้ดดูปกติดี แต่ `cargo build` ไม่ผ่าน และขึ้นว่า `error[E0382]: borrow of moved value: title` คนที่มาจาก JavaScript มักงงตรงนี้ เพราะ JS ส่งค่าเข้าฟังก์ชันแล้วยังใช้ตัวแปรเดิมต่อได้เสมอ

ก่อนอ่านคำอธิบาย ลองทายจากโค้ดเล็ก ๆ นี้ก่อน

::quiz{id="rust-ownership-predict"}
::::

::::step{#explain}
## อธิบายสั้น ๆ

Rust มี :term[ความเป็นเจ้าของ]{id="ownership"} อยู่สามข้อ :src[Rust Book 4.1]{id="rust-book-ownership"}

1. ค่าทุกค่ามีเจ้าของ
2. ในหนึ่งช่วงเวลา มีเจ้าของได้แค่คนเดียว
3. เจ้าของหมด :term[ขอบเขต]{id="scope"} เมื่อไร ค่านั้นถูกคืนหน่วยความจำ

`String` แบ่งเป็นสองส่วน ส่วนแรกคือตัวชี้ (ptr) ความยาว (len) และความจุ (capacity) อยู่ในตัวแปร อีกส่วนคือตัวข้อความที่อยู่ใน :term[heap]{id="heap"}

พอเขียน `let task_title = title;` Rust คัดลอกแค่ ptr, len, capacity มาให้ `task_title` แล้วถือว่า `title` ใช้ไม่ได้อีก เรียกว่า :term[move]{id="move"} ตัวข้อความใน heap ยังอยู่ที่เดิม แค่เปลี่ยนเจ้าของ

ถ้าแค่อยากอ่าน ให้ :term[ยืม]{id="borrow"} ด้วย `&title` แต่ถ้าต้องการข้อความอีกชุดที่แยกกันจริง ๆ ค่อย :term[clone]{id="clone"}

:::deep
### ทำไมไม่คัดลอกตัวชี้แล้วให้ใช้ได้ทั้งคู่

ถ้าสองตัวแปรชี้ไปที่ข้อความก้อนเดียวกัน พอทั้งคู่หมดขอบเขต Rust จะคืนหน่วยความจำก้อนเดียวกันสองครั้ง เรียกว่า double free ซึ่งทำให้ข้อมูลเสียหายหรือเปิดช่องโหว่ได้ Rust จึงเลือกให้ตัวแปรเดิมใช้ไม่ได้ทันที ทำให้มีคนคืนหน่วยความจำแค่คนเดียวเสมอ

ชนิดข้อมูลขนาดคงที่ที่อยู่บน stack ทั้งก้อน เช่น `i32` หรือ `bool` ไม่เป็นแบบนี้ เพราะมี trait `Copy` การกำหนดค่าจึงคัดลอกทั้งค่า และตัวแปรเดิมยังใช้ได้
:::
::::

::::step{#visual}
## ดูภาพทีละขั้น

เลือกวิธีส่งค่า แล้วไล่ทีละบรรทัด ซ้ายคือตัวแปรใน `main` ขวาคือข้อความใน heap ลองเปิดบรรทัดสุดท้ายแล้วดูว่าภาพหยุดตรงไหน

::lab{id="ownership"}

:::sim
ภาพนี้เป็นแบบจำลองเชิงแนวคิด ไม่ได้รันคอมไพเลอร์จริง ถ้าโค้ดคอมไพล์ไม่ผ่าน ภาพจะหยุดที่ขั้นตรวจโค้ด ไม่แสดงว่าโปรแกรมรันไปบางส่วนแล้ว
:::
::::

::::step{#example}
## ตัวอย่างที่ทำให้ครบ

ไฟล์ทั้งหมดอยู่ใน `examples/rust/task-desk-basics` ลองรันเองด้วย `cargo run --bin ownership`

**ย้าย (move)** สังเกตบรรทัดที่ 5 ตรงนี้ `title` หมดสิทธิ์แล้ว ส่วนบรรทัดที่ 7 ถูกปิดไว้

::code{file="examples/rust/task-desk-basics/src/bin/ownership.rs" region="move" kind="runs"}

**ยืม (borrow)** `&title` สร้างตัวอ้างอิงที่ชี้ไปหา `title` โดยไม่เอาความเป็นเจ้าของไป :src[Rust Book 4.2]{id="rust-book-borrowing"} จึงพิมพ์ได้ทั้งสองบรรทัด

::code{file="examples/rust/task-desk-basics/src/bin/ownership.rs" region="borrow" kind="runs"}

**clone** ได้ข้อความชุดใหม่ใน heap อีกก้อน แลกกับการจองหน่วยความจำและคัดลอกเพิ่ม

::code{file="examples/rust/task-desk-basics/src/bin/ownership.rs" region="clone" kind="runs"}

ถ้าเปิดบรรทัดที่ถูกปิดไว้ในแบบแรก คอมไพเลอร์จะหยุดก่อนรัน ไฟล์นี้ตั้งใจให้คอมไพล์ไม่ผ่าน

::code{file="examples/rust/task-desk-basics/compile-fail/E0382-use-after-move.rs" kind="fails-to-compile"}

ข้อความที่ได้จะหน้าตาประมาณนี้ (ตัวอย่างจาก Rust Book ใช้ชื่อตัวแปร `s1` ส่วนของคุณจะชี้ตำแหน่งในไฟล์ของคุณ) อ่านจากล่างขึ้นบน: ตรงไหนถูกใช้หลังย้าย → ย้ายไปตอนไหน → ทำไมถึงย้าย :src[E0382]{id="rust-e0382"}

```text kind=partial label=ตัวอย่าง_output_จาก_Rust_Book
error[E0382]: borrow of moved value: `s1`
 --> src/main.rs:5:16
  |
2 |     let s1 = String::from("hello");
  |         -- move occurs because `s1` has type `String`, which does not implement the `Copy` trait
3 |     let s2 = s1;
  |              -- value moved here
4 |
5 |     println!("{s1}, world!");
  |                ^^ value borrowed here after move
```
::::

::::step{#use-case}
## ใช้กับ Task Desk อย่างไร

ตอนสร้างงานใหม่ งานควรเป็นเจ้าของชื่อของตัวเอง เพราะชื่อต้องอยู่ไปพร้อมกับงาน ฟังก์ชันนี้จึงรับ `String` และย้ายเข้ามาเก็บ

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="take" kind="runs"}

ส่วนฟังก์ชันที่แค่อ่าน เช่น นับความยาวชื่อก่อนบันทึก ควรรับ `&str` คนเรียกจะได้ใช้ข้อความต่อได้

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="read" kind="runs"}

กฎง่าย ๆ ที่ใช้ตอนออกแบบ signature คือ **ถ้าฟังก์ชันต้องเก็บค่าไว้หลังคืนค่า ให้รับแบบเป็นเจ้าของ ถ้าแค่อ่านระหว่างทำงาน ให้ยืม**

:::deep
### ทำไมนับ chars แทน len

`len()` คืนจำนวนไบต์ UTF-8 ส่วน `chars().count()` นับ :term[Unicode scalar value]{id="unicode-scalar"} คำว่า “งาน” มี 3 ตัวแต่กิน 9 ไบต์ และ “ที่” นับได้ 3 ค่าแม้ตาเห็นเป็นช่องเดียว สัญญาของ Task Desk กำหนดให้นับความยาวชื่อเป็น scalar value เทสต์ใน `lib.rs` จึงตรวจทั้งสองแบบไว้คู่กัน
:::
::::

::::step{#mistakes}
## ข้อผิดพลาดที่เจอบ่อย

**1. ใส่ `.clone()` ทุกจุดที่คอมไพเลอร์บ่น** AI ชอบแก้ E0382 แบบนี้เพราะทำให้คอมไพล์ผ่านเร็วที่สุด โค้ดทำงานได้ แต่คัดลอกข้อมูลที่ไม่จำเป็น และซ่อนคำถามจริงว่า “ใครควรเป็นเจ้าของ”

โค้ดที่ทำงานได้ แต่คัดลอกทุกชื่อแค่เพื่ออ่าน:

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="summary-bad" kind="runs"}

ผลเหมือนกัน แต่ยืมแทน (เทสต์ `summaries_match` ยืนยันว่าผลลัพธ์ตรงกัน):

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="summary-good" kind="runs"}

**2. คิดว่า `let b = a` คัดลอกเสมอ** จริงสำหรับ `i32` แต่ไม่จริงสำหรับ `String`, `Vec` หรือ struct ที่ไม่มี `Copy`

**3. ย้ายค่าเข้าฟังก์ชันที่แค่อ่าน** ทำให้คนเรียกต้อง clone ก่อนส่งทุกครั้ง แก้ที่ signature ของฟังก์ชันดีกว่าแก้ที่ทุกจุดที่เรียก

:::warn
clone ไม่ได้ผิดเสมอไป ถ้าต้องมีข้อมูลสองชุดที่แก้แยกกันได้จริง หรือต้องส่งให้อีก thread ที่ต้องเป็นเจ้าของเอง clone คือคำตอบที่ถูก ให้ถามก่อนว่าต้องมีเจ้าของสองชุดจริงไหม
:::
::::

::::step{#challenge}
## ลองทำเอง

โจทย์นี้มีเฉลยที่คอมไพล์ผ่านมากกว่าหนึ่งแบบ แต่มีแบบเดียวที่ตรงทุกเงื่อนไข ลองใช้คำใบ้ก่อนเปิดเฉลย

::quiz{id="rust-ownership-fix"}

อยากลองในเครื่อง ไฟล์ต้นฉบับคือ `examples/rust/task-desk-basics/compile-fail/E0382-moved-into-function.rs` สั่ง `rustc` กับไฟล์นี้แล้วจะเห็น E0382 ลองแก้ให้ผ่านโดยไม่ใช้ `clone`

::code{file="examples/rust/task-desk-basics/compile-fail/E0382-moved-into-function.rs" kind="fails-to-compile"}
::::

::::step{#review}
## ฝึกรีวิว

AI เสนอ patch ที่แก้ E0382 ทั้งไฟล์ด้วยการใส่ `.clone()` เทสต์ผ่านหมด คุณจะอนุมัติไหม? ลองคอมเมนต์รายบรรทัดในห้องรีวิวก่อนเปิดเฉลย

[เปิดโจทย์รีวิว: แก้ ownership ด้วย clone ทุกจุด](/th/review/rust-clone-everywhere)

ระหว่างรีวิว ให้แยกสองเรื่องออกจากกัน

- **ความถูกต้อง** ผลลัพธ์ตรงไหม (เทสต์ตอบได้)
- **เจตนา** ฟังก์ชันนี้ต้องเป็นเจ้าของจริงไหม (เทสต์มักตอบไม่ได้ ต้องอ่าน signature)
::::

::::step{#summary}
## สรุปเพื่อกลับมาใช้

- **สัญญาณที่ควรจำ** เห็น `value moved here` ให้ถามว่าฟังก์ชันหรือตัวแปรที่รับค่าไป จำเป็นต้องเป็นเจ้าของจริงไหม
- **ตรวจตอนทำงานจริง** อ่าน signature ก่อน ถ้ารับ `String` แต่แค่อ่าน ให้เปลี่ยนเป็น `&str` ถ้ามี `.clone()` ให้ถามว่าต้องมีข้อมูลสองชุดจริงหรือเปล่า
- **ภาษาที่ใช้คุยกับทีม** “ตรงนี้ save แค่อ่านชื่อ เปลี่ยนเป็นรับ `&str` ได้ไหมครับ จะได้ไม่ต้อง clone ตอนเรียก”

::quiz{id="rust-ownership-recall"}
::::
