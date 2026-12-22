---
title: Borrowing · Read borrows, write borrows, and E0502
summary: There are two kinds of borrow — & for any number of readers, &mut for exactly one writer. This lesson shows why pushing to a Vec while holding a reference won’t compile, and how to look up a missing task without crashing.
objective.shared-vs-mut: Choose & or &mut based on what the function has to do
objective.fix-e0502: Read E0502 and fix it by reordering uses, not by cloning
objective.option-not-panic: Look up tasks with Option instead of an unwrap that crashes
keywords: borrow, borrowing, ยืมข้อมูล, ยืม, reference, ตัวอ้างอิง, &mut, E0502, cannot borrow as mutable, Option
---

::::step{#problem}
## The situation

Some Task Desk code grabs the first task’s title, appends a new task, then prints the saved title. In JavaScript that’s fine. Rust refuses to compile it. Predict why before reading on.

::quiz{id="rust-borrowing-predict"}
::::

::::step{#explain}
## The short version

Last lesson we used `&title` to :term[borrow]{id="borrow"} a value without taking ownership. Rust has two kinds of borrow :src[Rust Book 4.2]{id="rust-book-borrowing"}:

- `&T` — a read borrow; any number at once.
- `&mut T` — a write borrow; only one at a time, and no readers meanwhile.

This rule prevents a classic bug: when a `Vec` grows during `push`, it may move its whole buffer somewhere new. Any reference still pointing at the old spot would point at freed memory. Rust checks this at compile time.

A borrow lives from where it’s created **until its last use**, not until the closing brace. So most fixes are just reordering.

:::deep
### Where “until its last use” comes from

Modern Rust uses non-lexical lifetimes: it looks at where a reference is last used and ends the borrow there. Code that finishes with `first` before the `push` compiles, even though `first` is still in scope.
:::
::::

::::step{#visual}
## Step through it

Switch between the two versions and watch how long the borrow lives. The first stops at the compile check, because it doesn’t compile.

::lab{id="borrowing"}
::::

::::step{#example}
## A complete example

This file is meant to fail. Line 4 takes a read borrow, line 5 asks for a write borrow, and line 6 still uses the read borrow :src[E0502]{id="rust-e0502"}.

::code{file="examples/rust/task-desk-basics/compile-fail/E0502-push-while-borrowed.rs" kind="fails-to-compile"}

In Task Desk, each function picks its borrow from what it does. This one changes a title, so it takes `&mut Task`:

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="rename" kind="runs"}

The lookup returns `Option<&Task>`: “maybe there, maybe not, and if so you’re only borrowing it.” The returned reference can’t outlive `tasks`.

::code{file="examples/rust/task-desk-basics/src/lib.rs" region="find" kind="runs"}

The `find_returns_none_instead_of_panicking` test in `lib.rs` covers both found and not found. Run `cargo test` in `examples/rust/task-desk-basics`.
::::

::::step{#use-case}
## How this fits Task Desk

| Function | What it does | Takes |
|---|---|---|
| Count title length | reads | `&str` |
| Rename a task | edits in place | `&mut Task` |
| Find a task by id | reads, may miss | `&[Task]` → `Option<&Task>` |
| Create a task | keeps the title | `String` (owned) |

In a real API, `Option` pays off: `None` maps straight to a 404 instead of crashing the process with `unwrap()`.
::::

::::step{#mistakes}
## Common mistakes

**1. Fixing E0502 with `.clone()`.** It compiles, but if the goal was to change the value in the list, you’re now changing a copy — a silent bug. See the review case at the end.

**2. Calling `unwrap()` on a lookup.** Works in tests with ids that exist; crashes the moment a user sends one that doesn’t. Use `match` or `if let` and return 404.

**3. Thinking `let mut` is enough.** `mut` makes the variable changeable, but handing it to a function that edits it still needs an explicit `&mut`.

:::deep
### Working code vs production-ready code

| | Working | Production-ready |
|---|---|---|
| Lookup | `tasks.iter().find(...).unwrap()` | return `Option`, map to 404 |
| Edit | clone it out and edit | `iter_mut()`, edit in place |
| Evidence | test the return value | also read the list back |
:::
::::

::::step{#challenge}
## Your turn

::quiz{id="rust-borrowing-fix"}

Try it locally: make `E0502-push-while-borrowed.rs` compile without `clone`, then explain on which line the borrow ends.
::::

::::step{#review}
## Review practice

Same review case as the Ownership lesson: one line clones the task before editing it. Find out why the stored task never changes and which borrow should be used instead.

[Open the review case: fixing ownership with clone everywhere](/en/review/rust-clone-everywhere)
::::

::::step{#summary}
## Takeaways

- **The signal** — `cannot borrow ... as mutable because it is also borrowed as immutable`: find the last use of the read borrow and reorder.
- **Pick the borrow** — read with `&`, edit with `&mut`, take ownership only to keep it.
- **In review** — clone-then-modify deserves the question “do we mean to change the real thing or a copy?”

::quiz{id="rust-borrowing-recall"}
::::
