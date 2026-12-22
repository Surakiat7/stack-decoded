# claim-race

Stack Decoded · PostgreSQL 10. Two connections claim task 42 at the same time.

**Use a throwaway database.** The test creates and drops a `tasks` table.

```sh
createdb claim_test
npm install
DATABASE_URL=postgres://localhost/claim_test npm test
```

PowerShell:

```powershell
$env:DATABASE_URL = "postgres://localhost/claim_test"; npm test
```

What the tests prove (Read Committed, the PostgreSQL default):

| Test | Second claim | Final owner |
|---|---|---|
| check-then-write | updates 1 row | Non — May's claim is overwritten |
| guarded write | updates 0 rows | May |
| guarded write, first rolls back | updates 1 row | Non |
| check-then-write, first rolls back | updates 1 row | Non |

The ordering is forced by waiting until connection B shows up in
`pg_stat_activity` with `wait_event_type = 'Lock'` — not by sleeping.
