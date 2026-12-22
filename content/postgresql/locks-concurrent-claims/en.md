---
title: One task, two successful claims
summary: Code that reads first and writes if the task is free passes every test, yet loses the first claim when two people click together. This lesson steps through PostgreSQL at Read Committed, moves the check into the UPDATE, and proves it with a two-connection test.
objective.predict-overwrite: Predict what check-then-write does when two requests arrive together
objective.guard-the-write: Move the condition into the UPDATE and explain why the database re-checks after waiting
objective.prove-with-two-connections: Write a test that forces the ordering with a rendezvous, not sleep
objective.map-zero-rows: Map zero updated rows to 409 or 404 without leaking what the caller can’t see
keywords: รับงานพร้อมกัน, กดรับงานพร้อมกัน, race condition, lost update, overwrite, Read Committed, row lock, FOR UPDATE, deadlock, 409, assignee_id IS NULL, concurrent claim
---

::::step{#problem}
## The situation

Two days after shipping “claim task”, a bug report arrives: “I claimed it, but now someone else’s name is on it.” The logs show both people got `200 OK`. Every test passes and the code looks right: read first, write only if nobody has claimed it.

Task 42 in project 7 is unassigned. May and Non are both allowed to claim it. The rule: the first claim must never be overwritten.

::quiz{id="pg-claim-predict"}
::::

::::step{#explain}
## The short version

PostgreSQL defaults to :term[Read Committed]{id="read-committed"}: each statement sees data committed before that statement began :src[PostgreSQL · Read Committed]{id="pg-read-committed"}.

1. **A plain SELECT locks nothing.** Both requests read `NULL` and both decide they can claim. That’s a check-then-act :term[race condition]{id="race-condition"}.
2. **An UPDATE locks the row.** Whoever writes first makes the other wait until the first :term[transaction]{id="transaction"} commits or rolls back (a :term[row lock]{id="row-lock"}).
3. **After the wait, the database re-checks the WHERE against the latest row.** If the WHERE only checks `id` and `project_id`, the row still matches and the second request overwrites. If it also says `assignee_id IS NULL`, the latest row no longer matches and the second request updates zero rows.

Point 3 is the whole lesson: **waiting doesn’t prevent the overwrite; the condition inside the write does.**

:::deep
### If the first writer rolls back

If the first transaction rolls back, its change never happened. The waiting request works against the original, still-free row, so it claims the task in either version. The lab lets you try this. Don’t generalise it to other isolation levels: at Repeatable Read or Serializable, the second request gets a serialization error instead and must retry.
:::
::::

::::step{#visual}
## Step through it

Left: the two requests. Middle: the row in the table. Right: each person’s outcome. Predict before every step, switch approaches without resetting, swap who goes first, and try a rollback.

::lab{id="task-claim"}
::::

::::step{#example}
## A complete example

**Before: check, then write.** Parameters come from the driver (`$1`, `$2`, `$3`); never build SQL by concatenating strings.

::code{file="examples/postgresql/claim-race/sql/claim-check-then-write.sql" region="old" kind="runs"}

**After: guard the write.** The condition lives in the same statement as the write, with no separate SELECT to decide :src[UPDATE … RETURNING]{id="pg-update"}.

::code{file="examples/postgresql/claim-race/sql/claim-guarded.sql" region="safe" kind="runs"}

**Prove it with a test.** The test opens two connections, lets the first write and hold its transaction open, starts the second write without awaiting it, then waits until `pg_stat_activity` shows the second one really is waiting on a lock. Only then does it commit or roll back the first, and finally it reads the owner back on an independent connection.

::code{file="examples/postgresql/claim-race/test/claim.test.js" region="race" kind="runs"}

:::note
This test needs a separate, throwaway PostgreSQL database because it creates and drops a `tasks` table. How to run it is in `examples/postgresql/claim-race/README.md`. In Stack Decoded it runs in CI; the lab above is a simulation of the same behaviour, not a live database.
:::
::::

::::step{#use-case}
## How this fits Task Desk

`POST /projects/{projectId}/tasks/{id}/claim` must answer per the contract:

| Situation | UPDATE result | Then | Status |
|---|---|---|---|
| Free task, caller authorized | 1 row | return the `RETURNING` data | 200 |
| Someone already claimed it | 0 rows | project-scoped read finds it assigned | :term[409]{id="status-409"} |
| Missing, or outside the project | 0 rows | project-scoped read finds nothing visible | 404 |

**Careful with zero rows.** The UPDATE alone can’t tell “claimed by someone else” from “gone” or “outside your scope”. Always check permissions and project scope on the server, and don’t use 409 for everything :src[RFC 9110 · 409]{id="rfc9110-409"}.

:::deep
### The alternative: SELECT … FOR UPDATE

If the app must check several things before writing, lock the row at read time with `FOR UPDATE` inside one transaction :src[SELECT · FOR UPDATE]{id="pg-select-for-update"}.

::code{file="examples/postgresql/claim-race/sql/claim-for-update.sql" region="for-update" kind="concept"}

The trade-off: more round trips to the database and a longer-held lock (including the app’s thinking time). If the app calls another service meanwhile, everyone waiting waits with it. The guarded UPDATE finishes in one round trip and holds the lock for the shortest time.
:::
::::

::::step{#mistakes}
## Common mistakes

**1. Wrapping it in BEGIN/COMMIT and calling it safe.** A transaction makes statements succeed or fail together, but a plain SELECT at Read Committed still doesn’t lock the row. The same interleaving still happens.

**2. Testing one request at a time.** “Claim a free task → 200” and “claim a taken task → 409” both pass, yet nothing makes two requests overlap. You need two connections and forced ordering.

**3. Using sleep to force the order.** The test passes or fails depending on machine speed. Wait until the other side is actually blocked on the lock.

**4. Answering 409 for every zero-row result.** It can reveal that a task exists in someone else’s project.

:::deep
### Where deadlocks come from

If transaction A locks task 42 then asks for task 43, while B locks 43 then asks for 42, both wait forever. PostgreSQL detects this and aborts one with `deadlock detected` :src[Explicit Locking]{id="pg-explicit-locking"}. The usual prevention: always lock multiple rows in the same order (say, by `id`) and keep transactions short. Claiming one task with a guarded UPDATE can’t deadlock, because it only locks one row.
:::
::::

::::step{#challenge}
## Your turn

::quiz{id="pg-claim-begin-commit"}

See it for yourself: in the lab pick “Check, then write”, go to step 3, and imagine a `BEGIN` on the first line. Which step’s outcome changes?
::::

::::step{#review}
## Review practice

An AI proposes a `claimTask` function that reads first and then writes, uses parameterized queries throughout, and has tests for three cases. Comment line by line and decide before you reveal the answer.

[Open the review case: check the task is free, then write](/en/review/postgres-check-then-write)

A sentence you can use with your team today: “Two callers can both see an unclaimed task. Could we check for a null assignee in the update and cover the race with two requests?”
::::

::::step{#summary}
## Takeaways

- **The signal** — a SELECT used to decide, followed by an UPDATE without that same condition, means a gap between check and write.
- **The main fix** — put the condition in the write’s `WHERE` and look at the row count.
- **Evidence to ask for** — a two-connection test with a rendezvous that reads the owner back after commit.
- **Answer per the contract** — zero rows → scoped read → 409 or 404.

::quiz{id="pg-claim-recall"}
::::
