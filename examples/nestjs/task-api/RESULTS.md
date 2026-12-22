# Recorded test run

Run on 2026-12-22 with Node v22.23.5 on Windows 11.

| Package | Version |
|---|---|
| @nestjs/common | 12.7.4 |
| @nestjs/core | 12.7.4 |
| @nestjs/platform-express | 12.7.4 |
| class-validator | 0.15.1 |
| class-transformer | 0.5.1 |
| typescript | 5.9.3 |

Command: `npm test` (14 tests, 14 passed). The three `ai/tasks` tests document the bugs in the AI patch from the review case `nest-type-assertion`.

```text
ok 1 - a number title is stored, even with the contract pipe installed
ok 2 - extra fields are stored as-is
ok 3 - a blank title gets 201 with an error body instead of 422
    ok 1 - blank title is rejected, but with 400, not the 422 the contract asks for
    ok 2 - unknown fields are accepted silently
    ok 3 - the controller receives the untrimmed title (transform is off)
    ok 1 - valid title → 201 with a server id, trimmed
    ok 2 - blank after trimming → 422
    ok 3 - wrong type → 422
    ok 4 - unknown field → 422
    ok 5 - malformed JSON is a different failure: 400 from the body parser
    ok 6 - length counts Unicode scalar values: 80 Thai chars ok, 81 rejected
    ok 7 - combining marks count separately: "ที่" x26 = 78 scalars ok, x27 = 81 rejected
    ok 8 - an emoji outside the BMP counts once (2 UTF-16 units)
```
