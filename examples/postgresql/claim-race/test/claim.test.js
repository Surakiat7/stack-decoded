// Two connections race to claim task 42 under Read Committed.
// Ordering is forced with a rendezvous (wait until connection B is actually
// blocked on a lock, read from pg_stat_activity) — never with sleep.
//
// Needs a throwaway database: DATABASE_URL=postgres://.../claim_test node --test
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) throw new Error('Set DATABASE_URL to a throwaway database')

const OLD_SELECT = 'SELECT assignee_id FROM tasks WHERE id = $1 AND project_id = $2'
const OLD_UPDATE = 'UPDATE tasks SET assignee_id = $3 WHERE id = $1 AND project_id = $2 RETURNING id, assignee_id'
const SAFE_UPDATE = 'UPDATE tasks SET assignee_id = $3 WHERE id = $1 AND project_id = $2 AND assignee_id IS NULL RETURNING id, assignee_id'

const MAY = 11
const NON = 22
let admin

before(async () => {
  admin = new pg.Client({ connectionString: url })
  await admin.connect()
  await admin.query(`CREATE TABLE IF NOT EXISTS tasks (
    id integer PRIMARY KEY, project_id integer NOT NULL,
    title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 80), assignee_id integer NULL)`)
})
after(async () => {
  await admin.query('DROP TABLE IF EXISTS tasks')
  await admin.end()
})

async function reset() {
  await admin.query('DELETE FROM tasks')
  await admin.query("INSERT INTO tasks (id, project_id, title) VALUES (42, 7, 'Review checkout')")
}

async function connect() {
  const c = new pg.Client({ connectionString: url })
  await c.connect()
  const { rows } = await c.query('SELECT pg_backend_pid() AS pid')
  c.pid = rows[0].pid
  return c
}

/** Resolves once `pid` is waiting on a lock. Polls the catalog; the assertion does not depend on timing. */
async function waitUntilBlocked(pid) {
  for (let i = 0; i < 500; i++) {
    const { rows } = await admin.query("SELECT 1 FROM pg_stat_activity WHERE pid = $1 AND wait_event_type = 'Lock'", [pid])
    if (rows.length) return
    await new Promise((r) => setImmediate(r))
  }
  throw new Error(`backend ${pid} never blocked`)
}

// #region race
/**
 * first claims and holds its transaction open; second's write is started and
 * must block; then first commits or rolls back; then we observe the outcome.
 */
async function race({ guarded, rollback }) {
  await reset()
  const a = await connect()
  const b = await connect()
  try {
    await a.query('BEGIN')
    await b.query('BEGIN')
    if (!guarded) {
      // Both checks see the committed value: NULL.
      const ra = await a.query(OLD_SELECT, [42, 7])
      const rb = await b.query(OLD_SELECT, [42, 7])
      assert.equal(ra.rows[0].assignee_id, null)
      assert.equal(rb.rows[0].assignee_id, null)
    }
    const sql = guarded ? SAFE_UPDATE : OLD_UPDATE
    const first = await a.query(sql, [42, 7, MAY])
    assert.equal(first.rowCount, 1)

    const secondPending = b.query(sql, [42, 7, NON]) // not awaited: it must block
    await waitUntilBlocked(b.pid)

    // An independent reader still sees the committed (unclaimed) row.
    const peek = await admin.query('SELECT assignee_id FROM tasks WHERE id = 42')
    assert.equal(peek.rows[0].assignee_id, null)

    await a.query(rollback ? 'ROLLBACK' : 'COMMIT')
    const second = await secondPending
    await b.query('COMMIT')

    const { rows } = await admin.query('SELECT assignee_id FROM tasks WHERE id = 42')
    return { secondRows: second.rowCount, owner: rows[0].assignee_id }
  } finally {
    await a.end()
    await b.end()
  }
}

test('check-then-write: the second claim overwrites the first', async () => {
  const r = await race({ guarded: false, rollback: false })
  assert.equal(r.secondRows, 1)
  assert.equal(r.owner, NON) // May's claim was lost
})

test('guarded write: the second claim updates zero rows', async () => {
  const r = await race({ guarded: true, rollback: false })
  assert.equal(r.secondRows, 0)
  assert.equal(r.owner, MAY)
})

// #endregion

test('guarded write: if the first rolls back, the second wins', async () => {
  const r = await race({ guarded: true, rollback: true })
  assert.equal(r.secondRows, 1)
  assert.equal(r.owner, NON)
})

test('check-then-write with rollback: the second wins too', async () => {
  const r = await race({ guarded: false, rollback: true })
  assert.equal(r.secondRows, 1)
  assert.equal(r.owner, NON)
})

test('zero rows is ambiguous: claimed, missing, and wrong project look the same', async () => {
  await reset()
  await admin.query('UPDATE tasks SET assignee_id = $1 WHERE id = 42', [MAY])
  const claimed = await admin.query(SAFE_UPDATE, [42, 7, NON])
  const missing = await admin.query(SAFE_UPDATE, [999, 7, NON])
  const otherProject = await admin.query(SAFE_UPDATE, [42, 8, NON])
  assert.deepEqual([claimed.rowCount, missing.rowCount, otherProject.rowCount], [0, 0, 0])
  // The service must distinguish these with an authorized, project-scoped read
  // before choosing 409 (claimed) or 404 (missing / not visible).
})
