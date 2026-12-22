---
title: Context, deadlines, and cancellation · When the caller stops waiting
summary: The user closed the tab, yet the query keeps holding a database connection until it finishes. This lesson follows the cancellation signal through context, sets deadlines correctly, maps errors to status codes, and tests it all without sleep.
objective.pass-ctx: Pass r.Context() down to the database layer and add a deadline on top correctly
objective.map-ctx-errors: Tell context.Canceled from context.DeadlineExceeded and respond per the contract
objective.test-without-sleep: Write cancellation tests that force their own ordering instead of relying on time
keywords: context, ctx, context canceled, context deadline exceeded, context.Background, WithTimeout, cancellation, ยกเลิก, deadline, timeout, net/http, 504
---

::::step{#problem}
## The situation

The task list is slow at times. Users hit refresh again and again; each refresh is a new request, while the old ones — which nobody is waiting on anymore — keep querying the database until the connection pool runs dry and everything gets even slower.

::quiz{id="go-ctx-predict"}
::::

::::step{#explain}
## The short version

A :term[context]{id="context"} is a value passed down the call chain that says “is the result still wanted?” and “by when must it be done?” :src[package context]{id="go-context"}

- `net/http` cancels `r.Context()` when the caller’s connection closes or when the handler returns :src[Request.Context]{id="go-http-request-context"}.
- `context.WithTimeout(parent, d)` makes a child context that is cancelled when its parent is, **or** when the :term[deadline]{id="deadline"} passes, whichever comes first.
- A function taking `ctx` should stop when `ctx.Done()` closes and return `ctx.Err()`: either `context.Canceled` or `context.DeadlineExceeded`.
- `database/sql` has context-aware methods such as `QueryContext` to cancel an in-flight query :src[Canceling database operations]{id="go-cancel-ops"}.

The :term[cancellation]{id="cancellation"} signal only travels along one context chain. If someone creates a fresh `context.Background()` halfway down, the chain breaks right there.
::::

::::step{#visual}
## Step through it

Pick what happens mid-query, then switch between passing `r.Context()` and using `context.Background()`. Watch whether the store stops or keeps going.

::lab{id="go-cancel"}
::::

::::step{#example}
## A complete example

**A store that listens.** It `select`s between the database result and `ctx.Done()`. In this example the store only finishes when the test calls `Release`, so the test controls ordering without any delay.

::code{file="examples/go/context-cancel/store.go" region="find" kind="runs"}

**A handler that passes the context down** and maps errors per the contract:

::code{file="examples/go/context-cancel/handler.go" region="handler" kind="runs"}

**The tests** cancel the caller, wait for the handler to return, and only then open the gate. A count of 0 means the work really stopped because of the context.

::code{file="examples/go/context-cancel/handler_test.go" region="tests" kind="runs"}

:::warn
The Go example has not been run on the machine that built this site (Go isn’t installed there). The tests are set up to run in CI with `go test -race ./...`. See `examples/go/context-cancel` to run them yourself.
:::
::::

::::step{#use-case}
## How this fits Task Desk

| Store result | Meaning | Respond |
|---|---|---|
| `nil` | got the data | 200 |
| `context.DeadlineExceeded` | the database was slower than agreed | 504 |
| `context.Canceled` | the caller is gone | nothing, and don’t log it as an error |
| any other error | a real failure | 500 |

Always use `errors.Is`: errors may be wrapped several layers deep, and `==` misses wrapped errors.
::::

::::step{#mistakes}
## Common mistakes

**1. Creating `context.Background()` mid-request.** Usually done to quiet the logs or to “stop work getting cancelled”. The result is work nobody wants, still consuming resources. See the review case.

**2. Forgetting `defer cancel()`.** The `WithTimeout` timer lingers until it fires. `go vet` can warn about this.

**3. Taking ctx and not using it.** Accepting the parameter doesn’t stop anything. Pass it to `QueryContext`, or check `ctx.Done()` inside long loops.

**4. Testing with `time.Sleep`.** The result depends on machine speed. Force the order with channels, as in the example.

:::deep
### Why not store a context in a struct

The context package docs recommend passing ctx as the first parameter of each function rather than storing it in a struct. A context belongs to one request; keep it in a longer-lived struct and you can end up using an old request’s context for new work.
:::
::::

::::step{#challenge}
## Your turn

::quiz{id="go-ctx-fix"}

Try it locally (Go required): in `examples/go/context-cancel`, run `go test -race ./...`. Then change `GetTask` to use `context.Background()` and predict which test fails.
::::

::::step{#review}
## Review practice

An AI switches to `context.Background()` to quiet the logs. The 504 and 200 tests still pass. What do you say?

[Open the review case: switching to context.Background()](/en/review/go-background-context)
::::

::::step{#summary}
## Takeaways

- **The signal** — `context.Background()` or `context.TODO()` inside a handler means the cancellation chain may be broken.
- **Write it right** — `ctx, cancel := context.WithTimeout(r.Context(), d)` plus `defer cancel()`, and pass `ctx` all the way to the database.
- **Evidence to ask for** — a test that cancels mid-work and asserts the work did not complete.

::quiz{id="go-ctx-recall"}
::::
