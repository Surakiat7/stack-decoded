---
title: Optimistic concurrency · Two editors, one row
summary: You leave the edit page open, someone else saves first, and when you hit save their change vanishes without anyone noticing. This lesson uses EF Core concurrency tokens to check the version at write time, answers 409 properly, and maps the version to PostgreSQL’s xmin.
objective.spot-lost-update: Explain how a lost update happens when nothing checks the version
objective.add-token: Add a concurrency token and read the SQL EF Core generates
objective.handle-conflict: Handle DbUpdateConcurrencyException with 409 and a reload instead of an overwriting retry
objective.postgres-xmin: Pick the versioning approach that fits your database (SQLite versus PostgreSQL)
keywords: optimistic concurrency, concurrency token, ConcurrencyCheck, Timestamp, row version, xmin, DbUpdateConcurrencyException, lost update, เขียนทับ, 409, EF Core
---

::::step{#problem}
## The situation

May opens the edit page for task 42. Meanwhile Non renames the same task and saves. May comes back, keeps typing, and saves. Both see “Saved”, but Non’s change is gone — and nobody knows until a customer asks.

::quiz{id="cs-conc-predict"}
::::

::::step{#explain}
## The short version

This differs from the concurrent claim in the PostgreSQL lesson: the two editors load and save in **separate requests at different times**. Database locks can’t help, because no transaction stays open while someone is typing.

:term[Optimistic concurrency]{id="optimistic-concurrency"} fixes it by remembering “which version did I read?” and checking at write time that the row is still that version :src[EF Core · Concurrency]{id="ef-concurrency"}:

1. Give the entity a concurrency token, such as `[ConcurrencyCheck] int Version`.
2. EF Core adds `AND "Version" = <the value read>` to the `WHERE` of every UPDATE.
3. If someone saved first, the version doesn’t match, the UPDATE affects 0 rows, and EF Core throws `DbUpdateConcurrencyException`.
4. The app answers :term[409]{id="status-409"} with the current values and lets the user decide :src[RFC 9110 · 409]{id="rfc9110-409"}.

:::deep
### Why “optimistic”

It bets that most of the time nobody edits at the same moment, so nothing is locked on read and the check happens on write. Pessimistic locking locks from the read onwards; that suits a short span inside one transaction, not a screen someone leaves open for minutes.
:::
::::

::::step{#visual}
## Step through it

Switch between no token and a token at the same step. Watch the UPDATE’s WHERE on the right and the final title in the table.

::lab{id="efcore-concurrency"}
::::

::::step{#example}
## A complete example

**Add the token.** This example uses SQLite, which has no automatic row version, so the app bumps it.

::code{file="examples/csharp/OptimisticConcurrency/TaskDb.cs" region="token" kind="runs"}

**Save and catch the conflict**, returning `Conflict` for the API layer to map to 409:

::code{file="examples/csharp/OptimisticConcurrency/TaskDb.cs" region="save" kind="runs"}

**The tests** use two DbContexts as two users on one database, and check both the save results and the title read back from the database.

::code{file="examples/csharp/OptimisticConcurrency/ConcurrencyTests.cs" region="tests" kind="runs"}

:::warn
The C# example has not been run on the machine that built this site (no .NET SDK installed there). The tests are set up to run in CI with `dotnet test` (net10.0, EF Core 10.0.16).
:::
::::

::::step{#use-case}
## How this fits Task Desk

Task Desk’s real database is PostgreSQL, which can use the `xmin` system column as the version — no extra column and no manual bump :src[Npgsql · Concurrency]{id="npgsql-concurrency"}:

```csharp kind=concept label=PostgreSQL_+_Npgsql
[Timestamp]
public uint Version { get; set; }
```

| Database | Approach | Who bumps the version |
|---|---|---|
| SQLite (this example) | `[ConcurrencyCheck] int Version` | the app |
| PostgreSQL + Npgsql | `[Timestamp] uint Version` → `xmin` | the database |

The API must hand the version to the client on read (in the body or an `ETag`) and take it back on edit. Otherwise the version you check is the edit request’s, not the one the user saw when they opened the page.
::::

::::step{#mistakes}
## Common mistakes

**1. Reloading the row in the edit request and checking against that.** The version always matches because you just read it. Use the version the client has held since it opened the page.

**2. Catching and retrying until it saves.** Same result as no token at all: the first editor’s work is lost.

**3. Using `byte[] RowVersion` on PostgreSQL.** That’s the SQL Server pattern. On Npgsql use a `uint` mapped to `xmin`.

**4. Answering 500 on a conflict.** Conflicts are normal in a multi-user system. A 409 that says what to do next is the right answer.
::::

::::step{#challenge}
## Your turn

::quiz{id="cs-conc-fix"}

Try it locally (.NET 10 SDK required): in `examples/csharp/OptimisticConcurrency`, run `dotnet test`. Then remove `[ConcurrencyCheck]` and predict which test fails.
::::

::::step{#review}
## Review practice

::quiz{id="cs-conc-review"}

:::deep
### Example comment

“If we retry SaveChanges right away without a reload, the first editor’s change is lost exactly as if there were no token. Could we answer 409 with the current values, let the user decide, and add a two-DbContext test that reads the title back?”

“ถ้า retry SaveChanges ทันทีโดยไม่ reload งานของคนที่บันทึกก่อนจะหายเหมือนตอนไม่มี token ครับ ขอเปลี่ยนเป็นตอบ 409 พร้อมค่าปัจจุบัน แล้วให้ผู้ใช้ตัดสินใจ และเพิ่มเทสต์สอง DbContext ที่อ่านชื่อกลับมาตรวจได้ไหมครับ”
:::
::::

::::step{#summary}
## Takeaways

- **The signal** — an edit page that can stay open, plus an UPDATE whose WHERE has only Id, means lost-update risk.
- **Fix** — give the entity a concurrency token and round-trip the version with the client.
- **On conflict** — 409 with the current values; never retry over it.
- **PostgreSQL** — `[Timestamp] uint` mapped to `xmin`.
::::
