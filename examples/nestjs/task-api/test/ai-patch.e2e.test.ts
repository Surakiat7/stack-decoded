// Proves what the review case claims about the AI patch, using the
// contract pipe the app already has globally.
import 'reflect-metadata'
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Module, type INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AiPatchTasksController } from '../src/ai-patch.controller'
import { contractPipe } from '../src/validation'

@Module({ controllers: [AiPatchTasksController] })
class AiModule {}

let app: INestApplication
before(async () => {
  const mod = await Test.createTestingModule({ imports: [AiModule] }).compile()
  app = mod.createNestApplication({ logger: false })
  app.useGlobalPipes(contractPipe())
  await app.init()
})
after(() => app.close())

// #region missing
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
// #endregion
