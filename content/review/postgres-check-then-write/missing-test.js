// Excerpt from examples/postgresql/claim-race/test/claim.test.js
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
