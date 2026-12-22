---
title: ติดตั้ง rustup และ Cargo
summary: เตรียมเครื่องให้คอมไพล์ Rust ได้บน macOS, Windows หรือ Linux แล้วสร้างโปรเจกต์แรกด้วย Cargo พร้อมรู้ว่าเมื่อไรควรใช้ cargo check และเมื่อไรใช้ cargo run
objective.install-verify: ติดตั้ง Rust แล้วยืนยันได้ด้วย rustc --version และ cargo --version
objective.check-vs-run: อธิบายได้ว่า cargo check ต่างจาก cargo run อย่างไร และควรใช้ตอนไหน
objective.read-common-errors: แก้อาการที่เจอบ่อยหลังติดตั้ง เช่น หาคำสั่งไม่เจอ หรือไม่มี linker
keywords: rustup, cargo, ติดตั้ง rust, install rust, cargo check, cargo run, linker not found, link.exe, command not found
---

::::step{#problem}
## เจอในงานจริง

ทีมจะเริ่มเขียน Task API ด้วย Rust คุณติดตั้งตามที่ AI บอก แต่พอสั่ง `cargo run` ครั้งแรกกลับเจอ `linker not found` หรือพิมพ์ `cargo` แล้วเครื่องบอกว่าไม่รู้จักคำสั่ง บทนี้พาติดตั้งให้ครบในครั้งเดียว และบอกว่าแต่ละอาการแปลว่าอะไร

::quiz{id="rust-install-predict"}

:::note
ถ้ายังไม่อยากติดตั้งอะไร ข้ามไปบท Ownership ได้เลย ภาพจำลองในบทนั้นใช้แค่เบราว์เซอร์ บทนี้จำเป็นเมื่ออยากรันตัวอย่างในเครื่องเท่านั้น
:::
::::

::::step{#explain}
## อธิบายสั้น ๆ

ติดตั้ง Rust ผ่าน **rustup** ตัวจัดการ :term[ชุดเครื่องมือ]{id="toolchain"} ที่ติดตั้งให้ทั้ง `rustc` (:term[คอมไพเลอร์]{id="compiler"}) และ :term[Cargo]{id="cargo"} (ตัวจัดการโปรเจกต์) :src[Rust Book 1.1]{id="rust-book-install"}

Rust ต้องใช้ **linker** โปรแกรมที่ประกอบผลการคอมไพล์เป็นไฟล์ที่รันได้ ซึ่ง rustup ไม่ได้แถมมา บน macOS ได้จาก Xcode Command Line Tools บน Windows ได้จาก Visual Studio Build Tools บน Linux ได้จาก GCC หรือ Clang ส่วนใหญ่ error หลังติดตั้งมาจากขาดตัวนี้
::::

::::step{#visual}
## ภาพรวมของคำสั่ง Cargo

| คำสั่ง | ตรวจโค้ด | สร้างไฟล์โปรแกรม | รันโปรแกรม | ใช้ตอนไหน |
|---|---|---|---|---|
| `cargo check` | ✓ | — | — | แก้โค้ดถี่ ๆ อยากรู้ว่ายังคอมไพล์ผ่าน |
| `cargo build` | ✓ | ✓ | — | อยากได้ไฟล์โปรแกรมใน `target/debug/` |
| `cargo run` | ✓ | ✓ | ✓ | อยากเห็นผลลัพธ์จริง |
| `cargo test` | ✓ | ✓ (ไฟล์เทสต์) | รันเทสต์ | ยืนยันพฤติกรรม |

`cargo check` มักเร็วกว่า `cargo build` เพราะข้ามขั้นสร้างไฟล์โปรแกรม :src[Rust Book 1.3]{id="rust-book-hello-cargo"}
::::

::::step{#example}
## ติดตั้งทีละขั้น

:::os{name="macos"}
1) ติดตั้ง linker (ถ้ามีอยู่แล้วตัวติดตั้งจะบอกเอง)

```shell kind=runs
xcode-select --install
```

2) ติดตั้ง rustup แล้วเลือกค่าเริ่มต้น (กด Enter) ใช้ได้ทั้ง Intel และ Apple Silicon

```shell kind=runs
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```
:::

:::os{name="windows"}
1) เปิด [rust-lang.org/tools/install](https://www.rust-lang.org/tools/install) แล้วดาวน์โหลด `rustup-init.exe` :src[Install Rust]{id="rustup-install"}

2) ระหว่างติดตั้ง ถ้าระบบขอให้ติดตั้ง Visual Studio ให้ยอมรับ ส่วนนี้คือ linker และไลบรารีที่ต้องใช้คอมไพล์

3) ติดตั้งเสร็จแล้ว **ปิด PowerShell เดิมแล้วเปิดใหม่** เพื่อให้เห็น PATH ใหม่
:::

:::os{name="linux"}
1) ติดตั้ง C compiler ที่ใช้เป็น linker ตัวอย่างบน Ubuntu หรือ Debian

```shell kind=runs
sudo apt install build-essential
```

2) ติดตั้ง rustup

```shell kind=runs
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```
:::

**ตรวจว่าติดตั้งสำเร็จ** เปิด terminal ใหม่แล้วสั่ง

```shell kind=runs
rustc --version
cargo --version
```

ควรเห็นบรรทัดแบบ `rustc x.y.z (abcabcabc yyyy-mm-dd)` ตัวเลขขึ้นกับรุ่นที่ติดตั้ง

**สร้างโปรเจกต์แรก** วางไว้ในโฟลเดอร์ที่ใช้เก็บงาน เช่น `~/code` หรือ `C:\code`

```shell kind=runs
cargo new hello-cargo
cd hello-cargo
cargo run
```

Cargo สร้าง `Cargo.toml` และ `src/main.rs` ให้ (พร้อม Git repository) ไฟล์ `main.rs` ที่ได้มีหน้าตาแบบนี้

::code{file="examples/rust/hello-cargo/src/main.rs" kind="runs"}

ถ้า `cargo run` สำเร็จ บรรทัดสุดท้ายจะเป็น `Hello, world!` บรรทัดก่อนหน้าคือ Cargo รายงานว่าคอมไพล์และรันอะไร รูปแบบข้อความอาจต่างกันเล็กน้อยตามรุ่น

:::deep
### ใน Cargo.toml มีอะไร

::code{file="examples/rust/hello-cargo/Cargo.toml" kind="runs"}

`edition` บอกว่าใช้กติกาภาษารุ่นไหน `cargo new` จะใส่รุ่นล่าสุดที่ Cargo ของคุณรู้จัก ตัวอย่างใน Stack Decoded ใช้ `2021` เพื่อให้รันได้กับเครื่องที่ติดตั้งไว้นานแล้วด้วย
:::
::::

::::step{#use-case}
## ใช้กับ Task Desk อย่างไร

ตัวอย่างโค้ดทุกบทของวิชา Rust อยู่ในโฟลเดอร์ `examples/rust/` แต่ละโฟลเดอร์คือโปรเจกต์ Cargo หนึ่งตัว เข้าไปในโฟลเดอร์แล้วสั่ง `cargo test` เพื่อดูว่าเทสต์ผ่าน หรือ `cargo run --bin ชื่อ` เพื่อรันตัวอย่างที่บทเรียนอ้างถึง

ระหว่างเรียน ให้ใช้ `cargo check` เป็นค่าเริ่มต้น แล้วค่อย `cargo run` ตอนอยากเห็นผล จะทำให้รอบแก้แล้วดูผลสั้นลง
::::

::::step{#mistakes}
## อาการที่เจอบ่อย

| อาการ | สาเหตุที่น่าจะเป็น | วิธีแก้ |
|---|---|---|
| `cargo: command not found` หรือ `cargo : The term 'cargo' is not recognized` | terminal เดิมยังไม่ได้โหลด PATH ใหม่ | ปิดแล้วเปิด terminal ใหม่ ตรวจด้วย `echo $PATH` หรือ `echo $env:Path` |
| ``error: linker `cc` not found`` | Linux หรือ macOS ยังไม่มี C compiler | ติดตั้ง `build-essential` หรือรัน `xcode-select --install` |
| ``error: linker `link.exe` not found`` | Windows ยังไม่มี Visual Studio Build Tools | รันตัวติดตั้งอีกครั้งแล้วเลือกติดตั้ง Visual Studio ส่วน C++ |
| โปรแกรมค้างไม่จบ | โปรแกรมรอรับข้อมูลหรือเป็น server | กด `Ctrl+C` เพื่อหยุด |

**อัปเดตหรือถอนการติดตั้ง** ใช้ `rustup update` เพื่ออัปเดต และ `rustup self uninstall` เพื่อถอนออกทั้งหมด

:::warn
อย่าคัดลอกคำสั่งติดตั้งจากแหล่งที่ไม่รู้จัก ให้ใช้คำสั่งจากเว็บทางการ (rust-lang.org หรือ Rust Book) เท่านั้น เพราะคำสั่งแบบ `curl ... | sh` จะรันสคริปต์จากอินเทอร์เน็ตด้วยสิทธิ์ของคุณ
:::
::::

::::step{#challenge}
## ลองทำเอง

::quiz{id="rust-install-check-run"}

ลองในเครื่อง: เปิด `src/main.rs` ลบเครื่องหมาย `;` ท้ายบรรทัด `println!` แล้วสั่ง `cargo check` อ่านว่า error ชี้บรรทัดไหน จากนั้นใส่กลับแล้วสั่ง `cargo run` อีกครั้ง
::::

::::step{#review}
## ฝึกรีวิว

AI เสนอให้เพิ่มขั้นในคู่มือทีมว่า “ถ้า cargo หาไม่เจอ ให้ติดตั้งซ้ำ” คุณจะตอบว่าอะไร?

ลองเขียนคอมเมนต์สั้น ๆ ก่อนอ่านตัวอย่างด้านล่าง

:::deep
### ตัวอย่างคอมเมนต์

“ก่อนติดตั้งซ้ำ ลองเปิด terminal ใหม่แล้วเช็ก PATH ก่อนดีไหมครับ อาการนี้ส่วนใหญ่มาจาก terminal ที่เปิดค้างไว้ยังใช้ PATH เก่า การติดตั้งซ้ำใช้เวลานานกว่าและอาจไม่แก้ปัญหา”
:::
::::

::::step{#summary}
## สรุปเพื่อกลับมาใช้

- **ติดตั้ง** ใช้ rustup และติดตั้ง linker ตามระบบ (Xcode CLT, Visual Studio Build Tools, หรือ GCC/Clang)
- **ตรวจ** เปิด terminal ใหม่แล้วสั่ง `rustc --version` กับ `cargo --version`
- **ใช้ทุกวัน** `cargo check` ระหว่างแก้โค้ด `cargo run` ตอนอยากเห็นผล `cargo test` ก่อนส่งงาน
- **อาการหลัก** หาคำสั่งไม่เจอ → PATH, linker not found → ติดตั้ง C toolchain
::::
