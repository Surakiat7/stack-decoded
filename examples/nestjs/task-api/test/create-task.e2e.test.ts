import 'reflect-metadata'
import { test, before, after, describe } from 'node:test'
import assert from 'node:assert/strict'
import { Test } from '@nestjs/testing'
import type { INestApplication, ValidationPipe } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module'
import { contractPipe, defaultPipe } from '../src/validation'

async function makeApp(pipe: ValidationPipe) {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = mod.createNestApplication({ logger: false })
  app.useGlobalPipes(pipe)
  await app.init()
  return app
}

describe('default ValidationPipe (no options)', () => {
  let app: INestApplication
  before(async () => {
    app = await makeApp(defaultPipe())
  })
  after(() => app.close())

  test('blank title is rejected, but with 400, not the 422 the contract asks for', async () => {
    const res = await request(app.getHttpServer()).post('/tasks').send({ title: '   ' })
    assert.equal(res.status, 400)
  })

  test('unknown fields are accepted silently', async () => {
    const res = await request(app.getHttpServer()).post('/tasks').send({ title: 'Ship', isAdmin: true })
    assert.equal(res.status, 201)
  })

  test('the controller receives the untrimmed title (transform is off)', async () => {
    const res = await request(app.getHttpServer()).post('/tasks').send({ title: '  Ship release  ' })
    assert.equal(res.status, 201)
    assert.equal(res.body.title, '  Ship release  ')
  })
})

describe('contract ValidationPipe', () => {
  let app: INestApplication
  before(async () => {
    app = await makeApp(contractPipe())
  })
  after(() => app.close())
  const post = (body: object) => request(app.getHttpServer()).post('/tasks').send(body)

  test('valid title → 201 with a server id, trimmed', async () => {
    const res = await post({ title: '  Ship release  ' })
    assert.equal(res.status, 201)
    assert.equal(res.body.title, 'Ship release')
    assert.equal(typeof res.body.id, 'number')
  })

  test('blank after trimming → 422', async () => {
    assert.equal((await post({ title: '   ' })).status, 422)
  })

  test('wrong type → 422', async () => {
    assert.equal((await post({ title: 42 })).status, 422)
  })

  test('unknown field → 422', async () => {
    assert.equal((await post({ title: 'Ship', isAdmin: true })).status, 422)
  })

  test('malformed JSON is a different failure: 400 from the body parser', async () => {
    const res = await request(app.getHttpServer()).post('/tasks').set('content-type', 'application/json').send('{"title": ')
    assert.equal(res.status, 400)
  })

  test('length counts Unicode scalar values: 80 Thai chars ok, 81 rejected', async () => {
    assert.equal((await post({ title: 'ก'.repeat(80) })).status, 201)
    assert.equal((await post({ title: 'ก'.repeat(81) })).status, 422)
  })

  test('combining marks count separately: "ที่" x26 = 78 scalars ok, x27 = 81 rejected', async () => {
    assert.equal((await post({ title: 'ที่'.repeat(26) })).status, 201)
    assert.equal((await post({ title: 'ที่'.repeat(27) })).status, 422)
  })

  test('an emoji outside the BMP counts once (2 UTF-16 units)', async () => {
    const title = '🐛'.repeat(80) // 160 UTF-16 units, 80 scalar values
    assert.equal(title.length, 160)
    assert.equal((await post({ title })).status, 201)
  })
})
