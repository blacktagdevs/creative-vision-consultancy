// The fixed page sections: the home page's "A Full-Service Studio" section and
// the About page's two. She edits their wording and photo; there are always
// exactly these three, so nothing can add or remove one.
//
// resetDb() leaves page_sections alone (migration 003 seeds it), so each test
// sets the fields it reads instead of relying on the launch copy.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { admin, api, useServer } from './helpers.js'

useServer()

const KEYS = ['home_intro', 'about_story', 'about_owner']
const IMG = 'https://media.example.com/cvc/pages/a.jpg'

describe('page sections', () => {
  it('lists exactly the three sections, in page order', async () => {
    const res = await admin('/sections')
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.sections.map((s) => s.key), KEYS)
  })

  it('needs a session to list or edit', async () => {
    assert.equal((await api('/admin/sections')).status, 401)
    const res = await api('/admin/sections/home_intro', { method: 'PATCH', body: { title: 'x' } })
    assert.equal(res.status, 401)
  })

  it('saves only the fields sent, and the public API shows them', async () => {
    await admin('/sections/about_owner', { method: 'PATCH', body: { body: 'First.\n\nSecond.' } })
    const res = await admin('/sections/about_owner', {
      method: 'PATCH',
      body: { title: 'Meet Ada', image_url: IMG, image_alt: 'Ada in her studio' },
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.title, 'Meet Ada')
    assert.equal(res.body.body, 'First.\n\nSecond.')

    const pub = await api('/sections')
    assert.equal(pub.status, 200)
    assert.deepEqual(Object.keys(pub.body.sections).sort(), [...KEYS].sort())
    assert.deepEqual(pub.body.sections.about_owner, {
      eyebrow: pub.body.sections.about_owner.eyebrow,
      title: 'Meet Ada',
      body: 'First.\n\nSecond.',
      image_url: IMG,
      image_alt: 'Ada in her studio',
    })
  })

  it('goes back to the built-in photo when hers is removed', async () => {
    await admin('/sections/home_intro', { method: 'PATCH', body: { image_url: IMG } })
    const res = await admin('/sections/home_intro', { method: 'PATCH', body: { image_url: null } })
    assert.equal(res.status, 200)
    assert.equal(res.body.image_url, null)
  })

  it('keeps a heading and text, and lets the small label go', async () => {
    assert.equal((await admin('/sections/about_story', { method: 'PATCH', body: { title: '  ' } })).status, 400)
    assert.equal((await admin('/sections/about_story', { method: 'PATCH', body: { body: '' } })).status, 400)
    const res = await admin('/sections/about_story', { method: 'PATCH', body: { eyebrow: '' } })
    assert.equal(res.status, 200)
    assert.equal(res.body.eyebrow, null)
  })

  it('refuses a photo that was not uploaded', async () => {
    const res = await admin('/sections/home_intro', { method: 'PATCH', body: { image_url: 'http://example.com/x.jpg' } })
    assert.equal(res.status, 400)
  })

  it('cannot add or remove a section', async () => {
    assert.equal((await admin('/sections/new_one', { method: 'PATCH', body: { title: 'x' } })).status, 404)
    assert.equal((await admin('/sections', { method: 'POST', body: { key: 'x', title: 'x', body: 'x' } })).status, 404)
    assert.equal((await admin('/sections/about_owner', { method: 'DELETE' })).status, 404)
    const res = await admin('/sections')
    assert.equal(res.body.sections.length, 3)
  })
})
