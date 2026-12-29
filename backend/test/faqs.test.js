// The questions on /faq. They share the generic list routes, so this covers
// what is particular to them: what's required, what the public sees, the page's sections, the cap.
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { admin, api, newFaq, resetDb, useServer } from './helpers.js'
import { LIMITS } from '../src/config.js'

useServer()

const add = (overrides) => admin('/faqs', { method: 'POST', body: newFaq(overrides) })
const shown = async () => (await api('/faqs')).body.faqs.map((f) => f.question)

describe('faqs', () => {
  beforeEach(resetDb)

  it('needs a session to list or add', async () => {
    assert.equal((await api('/admin/faqs')).status, 401)
    assert.equal((await api('/admin/faqs', { method: 'POST', body: newFaq() })).status, 401)
  })

  it('needs a question and an answer', async () => {
    assert.match((await add({ question: ' ' })).body.error, /Question is required/)
    assert.match((await add({ answer: '' })).body.error, /Answer is required/)
    const { body: f } = await add()
    assert.equal((await admin(`/faqs/${f.id}`, { method: 'PATCH', body: { answer: '' } })).status, 400)
  })

  it('starts hidden, and shows only the question and answer once published', async () => {
    const { body: f } = await add()
    assert.equal(f.status, 'draft')
    assert.deepEqual(await shown(), [])
    await admin(`/faqs/${f.id}`, { method: 'PATCH', body: { status: 'published' } })
    assert.deepEqual((await api('/faqs')).body.faqs, [{ id: f.id, section: 'general', question: f.question, answer: f.answer }])
  })

  it('follows her order, and forgets deleted ones', async () => {
    const ids = []
    for (const question of ['A?', 'B?', 'C?']) ids.push((await add({ question, status: 'published' })).body.id)
    assert.deepEqual(await shown(), ['A?', 'B?', 'C?'])
    await admin('/faqs/order', { method: 'PUT', body: { ids: [ids[2], ids[0], ids[1]] } })
    assert.deepEqual(await shown(), ['C?', 'A?', 'B?'])
    assert.equal((await admin(`/faqs/${ids[0]}`, { method: 'DELETE' })).status, 204)
    assert.deepEqual(await shown(), ['C?', 'B?'])
  })

  it('sits in one of the page’s sections, and can move', async () => {
    const { body: f } = await add({ section: 'booking', status: 'published' })
    assert.equal(f.section, 'booking')
    const moved = await admin(`/faqs/${f.id}`, { method: 'PATCH', body: { section: 'experience' } })
    assert.equal(moved.body.section, 'experience')
    assert.equal((await api('/faqs')).body.faqs[0].section, 'experience')
    for (const section of ['elsewhere', null, '']) {
      assert.equal((await admin(`/faqs/${f.id}`, { method: 'PATCH', body: { section } })).status, 400)
    }
  })

  it('stops at the cap', async () => {
    for (let i = 0; i < LIMITS.faqs; i++) assert.equal((await add()).status, 201)
    const over = await add()
    assert.equal(over.status, 409)
    assert.equal(over.body.code, 'limit_reached')
  })
})
