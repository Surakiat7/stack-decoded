---
title: Install rustup and Cargo
summary: Get a machine that compiles Rust on macOS, Windows, or Linux, create a first project with Cargo, and know when to reach for cargo check versus cargo run.
objective.install-verify: Install Rust and confirm it with rustc --version and cargo --version
objective.check-vs-run: Explain how cargo check differs from cargo run and when to use each
objective.read-common-errors: Fix the usual post-install problems, like a missing command or a missing linker
keywords: rustup, cargo, ติดตั้ง rust, install rust, cargo check, cargo run, linker not found, link.exe, command not found
---

::::step{#problem}
## The situation

Your team is about to write the Task API in Rust. You followed an AI's install steps, but the first `cargo run` says `linker not found`, or typing `cargo` gives "command not found". This lesson gets the install right in one pass and tells you what each symptom means.

::quiz{id="rust-install-predict"}

:::note
Don't want to install anything yet? Skip to the Ownership lesson — its simulation runs in the browser. You only need this lesson to run the examples locally.
:::
::::

::::step{#explain}
## The short version

You install Rust through **rustup**, a :term[toolchain]{id="toolchain"} manager that installs `rustc` (the :term[compiler]{id="compiler"}) and :term[Cargo]{id="cargo"} (the project tool) :src[Rust Book 1.1]{id="rust-book-install"}.

Rust also needs a **linker** — the program that assembles compiled output into something runnable — and rustup doesn't ship one. macOS gets it from the Xcode Command Line Tools, Windows from Visual Studio Build Tools, Linux from GCC or Clang. Most post-install errors come from this piece being missing.
::::

::::step{#visual}
## Cargo commands at a glance

| Command | Checks code | Builds an executable | Runs it | When |
|---|---|---|---|---|
| `cargo check` | ✓ | — | — | Quick edit loops: does it still compile? |
| `cargo build` | ✓ | ✓ | — | You want the binary in `target/debug/` |
| `cargo run` | ✓ | ✓ | ✓ | You want to see the real output |
| `cargo test` | ✓ | ✓ (test binary) | runs tests | Confirm behaviour |

`cargo check` is usually faster than `cargo build` because it skips producing an executable :src[Rust Book 1.3]{id="rust-book-hello-cargo"}.
::::

::::step{#example}
## Install step by step

:::os{name="macos"}
1) Install the linker (the installer tells you if it's already there).

```shell kind=runs
xcode-select --install
```

2) Install rustup and accept the defaults (press Enter). Works on Intel and Apple Silicon.

```shell kind=runs
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```
:::

:::os{name="windows"}
1) Open [rust-lang.org/tools/install](https://www.rust-lang.org/tools/install) and download `rustup-init.exe` :src[Install Rust]{id="rustup-install"}.

2) If the installer asks to install Visual Studio, accept: that's the linker and native libraries needed to compile.

3) When it finishes, **close PowerShell and open a new window** so it sees the new PATH.
:::

:::os{name="linux"}
1) Install a C compiler to act as the linker. On Ubuntu or Debian:

```shell kind=runs
sudo apt install build-essential
```

2) Install rustup.

```shell kind=runs
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```
:::

**Check it worked.** Open a new terminal and run:

```shell kind=runs
rustc --version
cargo --version
```

You should see a line like `rustc x.y.z (abcabcabc yyyy-mm-dd)`; the numbers depend on your version.

**Create a first project** in the folder where you keep code, such as `~/code` or `C:\code`:

```shell kind=runs
cargo new hello-cargo
cd hello-cargo
cargo run
```

Cargo creates `Cargo.toml` and `src/main.rs` (plus a Git repository). The generated `main.rs` looks like this:

::code{file="examples/rust/hello-cargo/src/main.rs" kind="runs"}

If `cargo run` succeeds, the last line is `Hello, world!`. The lines before it are Cargo reporting what it compiled and ran; the exact wording varies a little between versions.

:::deep
### What's in Cargo.toml

::code{file="examples/rust/hello-cargo/Cargo.toml" kind="runs"}

`edition` picks which set of language rules applies. `cargo new` writes the newest edition your Cargo knows. Stack Decoded's examples use `2021` so they also build on machines with an older install.
:::
::::

::::step{#use-case}
## How this fits Task Desk

Every Rust lesson's code lives under `examples/rust/`, one Cargo project per folder. Inside a folder, `cargo test` shows the tests pass and `cargo run --bin name` runs the example a lesson refers to.

While you learn, make `cargo check` your default and switch to `cargo run` when you want to see output. It keeps the edit-and-see loop short.
::::

::::step{#mistakes}
## Common symptoms

| Symptom | Likely cause | Fix |
|---|---|---|
| `cargo: command not found` or `cargo : The term 'cargo' is not recognized` | The old terminal hasn't loaded the new PATH | Open a new terminal; inspect with `echo $PATH` or `echo $env:Path` |
| ``error: linker `cc` not found`` | No C compiler on Linux or macOS | Install `build-essential` or run `xcode-select --install` |
| ``error: linker `link.exe` not found`` | Visual Studio Build Tools missing on Windows | Re-run the installer and install the Visual Studio C++ components |
| The program never exits | It's waiting for input or it's a server | Press `Ctrl+C` to stop it |

**Update or uninstall** with `rustup update` and `rustup self uninstall`.

:::warn
Only copy install commands from official sources (rust-lang.org or the Rust Book). A `curl ... | sh` command runs a script from the internet with your permissions.
:::
::::

::::step{#challenge}
## Your turn

::quiz{id="rust-install-check-run"}

Try it locally: open `src/main.rs`, delete the `;` at the end of the `println!` line, and run `cargo check`. Read which line the error points to. Put it back and run `cargo run` again.
::::

::::step{#review}
## Review practice

An AI suggests adding this to the team guide: "If cargo isn't found, reinstall Rust." How would you respond?

Write a short comment before reading the example below.

:::deep
### Example comment

"Before reinstalling, could we try a new terminal and check PATH first? This is almost always an already-open terminal using the old PATH. Reinstalling takes longer and may not fix it."
:::
::::

::::step{#summary}
## Takeaways

- **Install** with rustup, plus the linker for your OS (Xcode CLT, Visual Studio Build Tools, or GCC/Clang).
- **Verify** in a new terminal with `rustc --version` and `cargo --version`.
- **Daily use** — `cargo check` while editing, `cargo run` to see output, `cargo test` before you push.
- **Main symptoms** — command not found → PATH; linker not found → install a C toolchain.
::::
