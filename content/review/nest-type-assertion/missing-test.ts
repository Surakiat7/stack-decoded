test('a number title is stored, even with the contract pipe installed', async () => {
  const res = await request(app.getHttpServer()).post('/ai/tasks').send({ title: 42 })
  assert.equal(res.status, 201)
  assert.equal(res.body.title, 42)
})

test('extra fields are stored as-is', async () => {
  const res = await request(app.getHttpServer()).post('/ai/tasks').send({ title: 'Ship', isAdmin: true, done: true })
  assert.equal(res.status, 201)
  assert.equal(res.body.isAdmin, true)
})

test('a blank title gets 201 with an error body instead of 422', async () => {
  const res = await request(app.getHttpServer()).post('/ai/tasks').send({ title: '' })
  assert.equal(res.status, 201)
  assert.deepEqual(res.body, { error: 'title is required' })
})
