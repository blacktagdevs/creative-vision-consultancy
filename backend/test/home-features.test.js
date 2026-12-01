// The home page's three service cards: she picks one of her services for each,
// and the public API hands back those services in card order.
import { beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { admin, api, newService, resetDb, useServer } from './helpers.js'

useServer()

async function makeService(name, overrides = {}) {
  const res = await admin('/services', { method: 'POST', body: newService({ name, status: 'published', ...overrides }) })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  return res.body
}

const pick = (service_ids) => admin('/home-features', { method: 'PUT', body: { service_ids } })

describe('home page service cards', () => {
  let a, b, c
  beforeEach(async () => {
    await resetDb()
    a = await makeService('Full Planning')
    b = await makeService('Executive Planning', { category: 'social_corporate' })
    c = await makeService('Consulting', { category: 'social_corporate' })
  })

  it('needs a session to read or change', async () => {
    assert.equal((await api('/admin/home-features')).status, 401)
    const res = await api('/admin/home-features', { method: 'PUT', body: { service_ids: [a.id, b.id, c.id] } })
    assert.equal(res.status, 401)
  })

  it('starts with three empty cards when nothing is picked', async () => {
    const res = await admin('/home-features')
    assert.deepEqual(res.body.service_ids, [null, null, null])
    assert.deepEqual((await api('/home-features')).body.services, [])
  })

  it('saves her picks and shows those services, in card order', async () => {
    assert.equal((await pick([c.id, a.id, b.id])).status, 200)
    assert.deepEqual((await admin('/home-features')).body.service_ids, [c.id, a.id, b.id])
    const pub = await api('/home-features')
    assert.deepEqual(pub.body.services.map((s) => s.name), ['Consulting', 'Full Planning', 'Executive Planning'])
    assert.equal(pub.body.services[0].status, undefined)
  })

  it('swaps two cards in one save', async () => {
    await pick([a.id, b.id, c.id])
    assert.equal((await pick([b.id, a.id, c.id])).status, 200)
    assert.deepEqual((await admin('/home-features')).body.service_ids, [b.id, a.id, c.id])
  })

  it('wants three different services that are on the website', async () => {
    const draft = await makeService('Draft', { status: 'draft' })
    assert.equal((await pick([a.id, b.id])).status, 400)
    assert.equal((await pick([a.id, a.id, b.id])).status, 400)
    assert.equal((await pick([a.id, b.id, null])).status, 400)
    assert.equal((await pick([a.id, b.id, draft.id])).status, 400)
    assert.equal((await pick([a.id, b.id, '00000000-0000-4000-8000-000000000000'])).status, 400)
    assert.deepEqual((await admin('/home-features')).body.service_ids, [null, null, null])
  })

  it('hides a card whose service is unpublished or deleted', async () => {
    await pick([a.id, b.id, c.id])
    await admin(`/services/${b.id}`, { method: 'PATCH', body: { status: 'draft' } })
    assert.equal((await admin(`/services/${c.id}`, { method: 'DELETE' })).status, 204)
    assert.deepEqual((await api('/home-features')).body.services.map((s) => s.name), ['Full Planning'])
    assert.deepEqual((await admin('/home-features')).body.service_ids, [a.id, b.id, null])
  })
})
