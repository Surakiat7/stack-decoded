---
title: Ownership · Who owns the String?
summary: You pass a task title into a function and suddenly can't use it again — Rust moved ownership. This lesson shows what happens in memory and how to choose between moving, borrowing, and cloning.
objective.predict-move: Predict which line makes a variable unusable before you compile
objective.choose-borrow-clone: Choose between move, borrow, and clone based on what the function actually needs
objective.fix-e0382: Read error[E0382] and fix the cause instead of silencing it with clone
keywords: ownership, move, ความเป็นเจ้าของ, ย้ายค่าแล้วใช้ซ้ำ, E0382, borrow of moved value, use after move, clone
---

::::step{#problem}
## The situation

A teammate asked an AI to write the Task Desk save path. The code looks fine, but `cargo build` fails with `error[E0382]: borrow of moved value: title`. If you come from JavaScript this is confusing: in JS you can pass a value into a function and keep using the variable.

Before reading on, make a prediction from this small snippet.

::quiz{id="rust-ownership-predict"}
::::

::::step{#explain}
## The short version

Rust has three :term[ownership]{id="ownership"} rules :src[Rust Book 4.1]{id="rust-book-ownership"}:

1. Every value has an owner.
2. There is exactly one owner at a time.
3. When the owner goes out of :term[scope]{id="scope"}, the value is dropped.

A `String` has two parts: a pointer (ptr), a length (len) and a capacity stored in the variable, plus the text itself on the :term[heap]{id="heap"}.

`let task_title = title;` copies only ptr, len and capacity into `task_title` and marks `title` unusable. That's a :term[move]{id="move"}. The heap text doesn't go anywhere; only the owner changes.

If you only need to read, :term[borrow]{id="borrow"} with `&title`. If you genuinely need a second, independent copy, :term[clone]{id="clone"}.

:::deep
### Why not copy the pointer and keep both usable?

If two variables pointed at the same text, both would free that memory when they went out of scope — a double free, which corrupts memory or opens security holes. Rust invalidates the old variable instead, so exactly one owner frees the memory.

Fixed-size values that live entirely on the stack, like `i32` or `bool`, behave differently: they implement `Copy`, so assignment copies the whole value and the original stays usable.
:::
::::

::::step{#visual}
## Step through it

Pick how the value is passed, then step line by line. The left side is the variables in `main`; the right side is the text on the heap. Enable the last line and see where the picture stops.

::lab{id="ownership"}

:::sim
This is a conceptual model, not a real compiler run. When the code doesn't compile, the model stops at the compile check — it never pretends the program ran partway.
:::
::::

::::step{#example}
## A complete example

All files live in `examples/rust/task-desk-basics`. Run it yourself with `cargo run --bin ownership`.

**Move.** Look at line 5: this is where `title` loses ownership. Line 7 is commented out.

::code{file="examples/rust/task-desk-basics/src/bin/ownership.rs" region="move" kind="runs"}

**Borrow.** `&title` creates a reference to `title` without taking ownership :src[Rust Book 4.2]{id="rust-book-borrowing"}, so both lines print.

::code{file="examples/rust/task-desk-basics/src/bin/ownership.rs" region="borrow" kind="runs"}

**Clone.** You get a second buffer on the heap, at the cost of an allocation and a copy.

::code{file="examples/rust/task-desk-basics/src/bin/ownership.rs" region="clone" kind="runs"}

Un-comment the last line of the first version and the compiler stops before anything runs. This file is meant to fail:

::code{file="examples/rust/task-desk-basics/compile-fail/E0382-use-after-move.rs" kind="fails-to-compile"}

The message looks roughly like this (this sample from the Rust Book uses `s1`; yours points at your own file). Read it bottom-up: where it was used after the move → where it moved → why it moved :src[E0382]{id="rust-e0382"}.

```text kind=partial label=Sample_output_from_the_Rust_Book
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
## Where this shows up in Task Desk

A new task should own its title — the title lives as long as the task does. So this function takes a `String` and moves it in.

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="take" kind="runs"}

A function that only reads, like checking the title length before saving, should take `&str` so the caller keeps the text.

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="read" kind="runs"}

A rule of thumb for signatures: **if the function keeps the value after it returns, take ownership; if it only reads while it runs, borrow.**

:::deep
### Why count chars instead of len

`len()` returns UTF-8 bytes; `chars().count()` counts :term[Unicode scalar values]{id="unicode-scalar"}. “งาน” is 3 chars but 9 bytes, and “ที่” counts as 3 even though you see one cluster. The Task Desk contract measures title length in scalar values, so the tests in `lib.rs` check both side by side.
:::
::::

::::step{#mistakes}
## Common mistakes

**1. Adding `.clone()` wherever the compiler complains.** AI assistants love this fix because it compiles fastest. The code works, but it copies data for no reason and hides the real question: who should own this?

Works, but copies every title just to read it:

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="summary-bad" kind="runs"}

Same result, borrowing instead (the `summaries_match` test checks the outputs are equal):

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="summary-good" kind="runs"}

**2. Assuming `let b = a` always copies.** True for `i32`, false for `String`, `Vec`, or any struct without `Copy`.

**3. Moving into a function that only reads.** Every caller then has to clone before calling. Fix the function's signature, not every call site.

:::warn
clone isn't always wrong. If you truly need two copies that change independently, or you hand data to another thread that must own it, clone is the right answer. Ask first whether two owners are really needed.
:::
::::

::::step{#challenge}
## Your turn

More than one answer compiles, but only one meets every condition. Try the hints before revealing.

::quiz{id="rust-ownership-fix"}

To try it locally, the file is `examples/rust/task-desk-basics/compile-fail/E0382-moved-into-function.rs`. Run `rustc` on it to see E0382, then make it compile without `clone`.

::code{file="examples/rust/task-desk-basics/compile-fail/E0382-moved-into-function.rs" kind="fails-to-compile"}
::::

::::step{#review}
## Review practice

An AI proposes a patch that fixes every E0382 in a file by adding `.clone()`. All tests pass. Would you approve it? Comment line by line in the review room before you reveal the answer.

[Open the review case: fixing ownership with clone everywhere](/en/review/rust-clone-everywhere)

While reviewing, keep two questions apart:

- **Correctness** — is the output right? (Tests can answer this.)
- **Intent** — does this function really need ownership? (Tests usually can't; read the signature.)
::::

::::step{#summary}
## Takeaways

- **The signal** — when you see `value moved here`, ask whether whatever received the value really needs to own it.
- **What to check at work** — read the signature first. Taking `String` but only reading? Make it `&str`. See `.clone()`? Ask whether two copies are actually needed.
- **How to say it in review** — “save only reads the title. Could it take `&str` so callers don't need to clone?”

::quiz{id="rust-ownership-recall"}
::::
