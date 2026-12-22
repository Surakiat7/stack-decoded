---
title: DTOs and ValidationPipe · Types don’t check real data
summary: TypeScript says title is a string, yet a client can send a number and it still gets in. This lesson separates compile-time types from runtime values, configures ValidationPipe to match the Task Desk contract, and backs every claim with a recorded test run.
objective.types-vs-runtime: Explain why TypeScript types don’t stop bad data arriving at run time
objective.configure-pipe: Configure ValidationPipe for 422, rejecting extra fields, and handing the controller trimmed values
objective.count-scalars: Measure title length in Unicode scalar values and test it with Thai text and emoji
objective.spot-skipped-validation: Spot places where validation is silently skipped, such as body: any
keywords: DTO, ValidationPipe, class-validator, whitelist, forbidNonWhitelisted, transform, 422, type assertion, as any, ตรวจข้อมูล, validation
---

::::step{#problem}
## The situation

The web app always sends `title` as a string, so everything looks fine — until another team’s script sends `{"title": 42, "done": true}`. The system stores a task whose title is a number and that’s already closed at creation, even though the TypeScript clearly says `title: string`.

::quiz{id="nest-dto-predict"}
::::

::::step{#explain}
## The short version

**TypeScript types disappear after compilation.** At run time there’s only JavaScript, and incoming values can be anything :src[TypeScript · Narrowing]{id="ts-narrowing"}. Validation has to happen at run time.

NestJS does that with a :term[DTO]{id="dto"} that is a **real class** (not an interface), decorated with class-validator rules, checked by :term[ValidationPipe]{id="validation-pipe"} before the controller runs :src[NestJS · Pipes]{id="nest-pipes"} :src[NestJS · Validation]{id="nest-validation"}.

The pipe’s defaults differ from the Task Desk contract in three ways, and a recorded test run confirms each one:

| Concern | Default | Task Desk contract | Option |
|---|---|---|---|
| Status for invalid data | 400 | :term[422]{id="status-422"} | `errorHttpStatusCode` |
| Extra fields | pass through | rejected | `whitelist` + `forbidNonWhitelisted` |
| What the controller gets | the original object (untrimmed) | the transformed DTO | `transform` |

:::deep
### Why separate 400 and 422

400 is for requests that can’t be read, like malformed JSON. 422 is for requests that can be read but whose content breaks the rules :src[RFC 9110 · 422]{id="rfc9110-422"}. The split tells the client whether to fix how it sends or what it sends. Malformed JSON never reaches ValidationPipe; the body parser has already answered 400.
:::
::::

::::step{#visual}
## Step through it

Pick a request body and watch what each layer does to it. You can switch between defaults and contract settings at the same step. Every outcome matches a recorded test.

::lab{id="nest-validation"}
::::

::::step{#example}
## A complete example

**The DTO** trims with `@Transform` before validation, then checks length with a custom rule.

::code{file="examples/nestjs/task-api/src/create-task.dto.ts" region="dto" kind="runs"}

**The length rule.** The contract counts :term[Unicode scalar values]{id="unicode-scalar"}. `[...value]` iterates by code point, so an emoji counts as 1, whereas `value.length` counts UTF-16 units and says 2.

::code{file="examples/nestjs/task-api/src/create-task.dto.ts" region="title-rule" kind="runs"}

**Two pipes**, compared by the same test suite:

::code{file="examples/nestjs/task-api/src/validation.ts" region="default" kind="runs"}

::code{file="examples/nestjs/task-api/src/validation.ts" region="contract" kind="runs"}

**The controller** takes `body: CreateTaskDto` and picks what to store.

::code{file="examples/nestjs/task-api/src/tasks.controller.ts" region="create" kind="runs"}

:::note
Recorded run: `npm test` in `examples/nestjs/task-api` passed 14 of 14 tests (NestJS 12.7.4, class-validator 0.15.1, Node 22). Details in `RESULTS.md`.
:::
::::

::::step{#use-case}
## How this fits Task Desk

This suite is the `POST /tasks` contract in runnable form. Whenever you upgrade NestJS or class-validator, run it first: it tells you whether the library defaults still behave the way you assume.

| Sent | Defaults | Contract settings |
|---|---|---|
| `{"title":"  Ship release  "}` | 201, title still padded | 201, title `Ship release` |
| `{"title":"   "}` | 400 | 422 |
| `{"title":42}` | 400 | 422 |
| `{"title":"Ship","isAdmin":true}` | 201 | 422 |
| `{"title": ` (broken JSON) | 400 | 400 |

Boundary cases that always need a test: 80 characters pass, 81 fail; “ที่” counts as 3; an emoji counts as 1.
::::

::::step{#mistakes}
## Common mistakes

**1. Using an interface as the DTO.** Interfaces vanish at run time like any other type, so ValidationPipe has nothing to check. It must be a class.

**2. Taking `body: any` or `body: object`.** The pipe can’t tell which class to validate against and silently skips, even when installed globally. The review case’s test proves `{ title: 42 }` gets 201.

**3. Treating `as` as validation.** A :term[type assertion]{id="type-assertion"} only tells TypeScript to trust you. Nothing is checked at run time.

**4. Trusting `@MaxLength` without testing Thai text or emoji.** A library may count differently from your contract. Write boundary tests before you rely on it.

:::deep
### Working vs production-ready

| | Working | Production-ready |
|---|---|---|
| Parameter type | `body: any` | `body: CreateTaskDto` (a class) |
| Fields stored | `...body` | `{ title: body.title }` |
| Error messages | return an error object with 201 | customise in `exceptionFactory`, still 422 |
| Evidence | typecheck passes | e2e tests that send bad data for real |
:::
::::

::::step{#challenge}
## Your turn

::quiz{id="nest-dto-config"}

Try it locally: in `examples/nestjs/task-api`, add a test that sends `{"title": "ok", "done": true}` through the contract pipe. Predict the result, then run `npm test`.
::::

::::step{#review}
## Review practice

An AI refactors the controller to “return a friendly error message” by taking the body as `any` and asserting it to the DTO. Typecheck passes. Would you approve?

[Open the review case: taking the body as any and asserting it](/en/review/nest-type-assertion)
::::

::::step{#summary}
## Takeaways

- **The signal** — `any`, `as`, `object`, or an interface on a parameter that receives outside data means there may be no runtime check.
- **Configure** `whitelist`, `forbidNonWhitelisted`, `transform`, and `errorHttpStatusCode` to match your team’s contract.
- **Evidence to ask for** — e2e tests that send wrong types, extra fields, and boundary values through the real route.

::quiz{id="nest-dto-recall"}
::::
