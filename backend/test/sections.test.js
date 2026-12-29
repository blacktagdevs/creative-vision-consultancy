// The fixed page sections: every page's opening, and more on the home, About
// and FAQ pages. She edits their wording and photos; there are always exactly
// these, so nothing can add or remove one.
//
// resetDb() leaves page_sections alone (migrations 003 and 005 to 007 seed it), so each test
// sets the fields it reads instead of relying on the launch copy.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { admin, api, useServer } from './helpers.js'

useServer()

const KEYS = [
  'home_intro', 'home_approach',
  'about_header', 'about_story', 'about_owner', 'about_culture',
  'services_header', 'gallery_header',
  'faq_header', 'faq_general', 'faq_planning', 'faq_booking', 'faq_experience', 'faq_closing',
  'inquire_header',
]
const POINTS = [1, 2, 3].map((n) => ({ title: `Point ${n}`, text: `Text ${n}` }))
const IMG = 'https://media.example.com/cvc/pages/a.jpg'

describe('page sections', () => {
  it('lists exactly the fixed sections, in page order', async () => {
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
      image2_url: null,
      image2_alt: null,
      items: [],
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
    assert.equal(res.body.sections.length, KEYS.length)
  })

  it('saves the three points of the approach section, trimmed and in order', async () => {
    const res = await admin('/sections/home_approach', {
      method: 'PATCH',
      body: { items: [{ title: ' Point 1 ', text: 'Text 1', extra: 'x' }, POINTS[1], POINTS[2]] },
    })
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.items, POINTS)
    assert.deepEqual((await api('/sections')).body.sections.home_approach.items, POINTS)
  })

  it('always has exactly three complete points', async () => {
    const save = (items) => admin('/sections/home_approach', { method: 'PATCH', body: { items } })
    await save(POINTS)
    for (const bad of [[], POINTS.slice(0, 2), [...POINTS, POINTS[0]], null, 'x', [null, null, null]]) {
      assert.equal((await save(bad)).status, 400, JSON.stringify(bad))
    }
    const blank = await save([POINTS[0], { title: 'No text', text: ' ' }, POINTS[2]])
    assert.equal(blank.status, 400)
    assert.match(blank.body.error, /Text of point 2 is required/)
    assert.deepEqual((await api('/sections')).body.sections.home_approach.items, POINTS)
  })

  it('keeps the two photos of the culture section apart', async () => {
    const second = 'https://media.example.com/cvc/pages/b.jpg'
    await admin('/sections/about_culture', { method: 'PATCH', body: { image_url: IMG, image2_url: second, image2_alt: 'Dancing' } })
    const res = await admin('/sections/about_culture', { method: 'PATCH', body: { image_url: null } })
    assert.equal(res.body.image_url, null)
    assert.equal(res.body.image2_url, second)
    assert.equal((await api('/sections')).body.sections.about_culture.image2_alt, 'Dancing')
    assert.equal((await admin('/sections/about_culture', { method: 'PATCH', body: { image2_url: 'http://x.com/a.jpg' } })).status, 400)
  })

  it('ignores points and second photos sent for a section without them', async () => {
    const res = await admin('/sections/about_story', { method: 'PATCH', body: { title: 'Story', items: POINTS, image2_url: IMG } })
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.items, [])
    assert.equal(res.body.image2_url, null)
  })
})
