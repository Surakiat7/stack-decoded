---
title: def versus async def · One blocking call slows the whole API
summary: You switch an endpoint to async def and the entire API gets slower, because something inside still blocks the event loop. This lesson shows what happens, how to choose def or async def correctly, and proves it with event order from a recorded test run.
objective.predict-blocking: Predict when a second request starts if async def contains blocking work
objective.choose-def-or-async: Choose def or async def based on the libraries you actually call
objective.prove-with-order: Prove concurrency with event order, not measured time
keywords: async def, def, event loop, threadpool, time.sleep, asyncio, blocking, บล็อก, whole API slow, requests, httpx, await
---

::::step{#problem}
## The situation

The team switched the report endpoint to `async def` because “async is faster.” After the deploy, anyone browsing other pages while a report is being built says the site freezes — even though no other endpoint changed.

::quiz{id="fastapi-predict"}
::::

::::step{#explain}
## The short version

FastAPI runs an endpoint differently depending on how it’s declared :src[FastAPI · async]{id="fastapi-async"}:

- **`async def`** runs on the :term[event loop]{id="event-loop"}, a single thread that switches between tasks. It can only switch when it hits an `await` on something genuinely awaitable.
- **Plain `def`** is run in a :term[threadpool]{id="threadpool"} and awaited, so the event loop stays free for other requests.

The trouble starts when blocking work — `time.sleep`, `requests.get`, a sync database driver — sits inside `async def`. It holds the event loop hostage and every other request waits.

**Short rule: use `async def` when everything inside can be awaited. If anything still blocks, use `def`.**
::::

::::step{#visual}
## Step through it

Switch between the three variants at the same step and watch when request B gets to start. The order matches the recorded tests.

::lab{id="fastapi-blocking"}
::::

::::step{#example}
## A complete example

All three endpoints do the same 0.2 seconds of slow work and record when they start and end.

**async def with a blocking call**

::code{file="examples/fastapi/def-vs-async/app.py" region="blocking" kind="runs"}

**async def that awaits**

::code{file="examples/fastapi/def-vs-async/app.py" region="awaiting" kind="runs"}

**Plain def (runs in the threadpool)**

::code{file="examples/fastapi/def-vs-async/app.py" region="threadpool" kind="runs"}

**The tests** send two requests together through `httpx.ASGITransport` :src[FastAPI · Testing]{id="fastapi-testing"} and check only the **order** of events, never the time, because time depends on the machine.

::code{file="examples/fastapi/def-vs-async/test_app.py" region="tests" kind="runs"}

:::note
Recorded run: `pytest` in `examples/fastapi/def-vs-async` passed 3 of 3, five runs in a row (FastAPI 0.168.4, Python 3.13). Details in `RESULTS.md`.
:::
::::

::::step{#use-case}
## How this fits Task Desk

| Work inside the endpoint | Declare it as |
|---|---|
| Database calls with an async driver (e.g. asyncpg) | `async def` + `await` |
| HTTP calls with `httpx.AsyncClient` | `async def` + `await` |
| `requests`, a sync driver, or short CPU work | `def` |
| A mix you can’t migrate yet | `def` for now, then migrate piece by piece |

:::deep
### Why not async def everywhere, wrapping blocking calls in a thread?

You can, for example with Starlette’s `run_in_threadpool`, but you must remember to wrap every call; miss one and the loop stalls. Declaring the whole function as `def` is easier to read and harder to get wrong for an endpoint that blocks throughout. Long CPU-heavy work shouldn’t live in a request at all; move it to a background queue.
:::
::::

::::step{#mistakes}
## Common mistakes

**1. Believing async def is always faster.** It helps you wait on many things at once, but if something inside blocks, it’s worse than def.

**2. Putting await in front of a non-async function.** `await requests.get(...)` fails immediately; it isn’t awaitable.

**3. Testing one request at a time and calling it fine.** A loop-blocking endpoint answers correctly every time if you only send one request. Send at least two together.

**4. Asserting on time.** `assert elapsed < 0.3` breaks on a busy CI box. Check the order of events instead.
::::

::::step{#challenge}
## Your turn

::quiz{id="fastapi-choose"}

Try it locally: in `examples/fastapi/def-vs-async`, create a virtualenv and run:

```shell kind=runs
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pytest -v
```

On Windows use `.venv\Scripts\python` instead of `.venv/bin/python`. Then change `time.sleep` in the first endpoint to `await asyncio.sleep` and predict which test fails.
::::

::::step{#review}
## Review practice

An AI switches the report endpoint from `async def` to `def` and adds a timeout and `raise_for_status`. The code gets a little longer. Should you approve? Don’t assume AI code is always wrong.

[Open the review case: switching async def to def](/en/review/fastapi-def-fix)
::::

::::step{#summary}
## Takeaways

- **The signal** — the whole API slows down whenever one endpoint is busy: look for blocking work inside async def.
- **Choose correctly** — everything awaitable → `async def`; anything blocking → `def`.
- **Evidence to ask for** — a two-request test that checks event order.

::quiz{id="fastapi-recall"}
::::
