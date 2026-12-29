// Public read API. This is what the site's prerender reads at build time, so
// it only ever returns published rows, in the order the owner arranged them.
import { Router } from 'express'
import { query } from '../db.js'
import { SECTION_KEYS } from '../lib/validation.js'
import { wrap } from '../lib/http.js'
import { PHOTOS_SQL, portfolioListSql } from '../queries.js'

export const publicRouter = Router()

// Drafts and housekeeping columns stay out of public responses.
function publicService(s) {
  const { status: _s, created_at: _c, updated_at: _u, ...rest } = s
  return rest
}

function publicPortfolio(p) {
  const { status: _s, created_at: _c, updated_at: _u, cover_photo_id: _cp, ...rest } = p
  return rest
}

publicRouter.get('/services', wrap(async (_req, res) => {
  const { rows } = await query(
    `SELECT * FROM services WHERE status = 'published' ORDER BY sort_order, created_at`
  )
  res.json({ services: rows.map(publicService) })
}))

publicRouter.get('/portfolio', wrap(async (_req, res) => {
  const { rows } = await query(portfolioListSql(`p.status = 'published'`))
  res.json({ items: rows.map(publicPortfolio) })
}))

publicRouter.get('/portfolio/:slug', wrap(async (req, res) => {
  const { rows } = await query(portfolioListSql(`p.status = 'published' AND p.slug = $1`), [req.params.slug])
  if (!rows[0]) return res.status(404).json({ error: 'Not found' })
  const photos = await query(PHOTOS_SQL, [rows[0].id])
  res.json({ item: publicPortfolio(rows[0]), photos: photos.rows })
}))

publicRouter.get('/testimonials', wrap(async (_req, res) => {
  const { rows } = await query(
    `SELECT id, quote, attribution, event_label, sort_order
     FROM testimonials WHERE status = 'published' ORDER BY sort_order, created_at`
  )
  res.json({ testimonials: rows })
}))

publicRouter.get('/faqs', wrap(async (_req, res) => {
  const { rows } = await query(
    `SELECT id, section, question, answer FROM faqs WHERE status = 'published' ORDER BY sort_order, created_at`
  )
  res.json({ faqs: rows })
}))

// The home page's service cards: the services she picked, in card order.
// A slot that's empty or holds a draft is left out, so the page shows fewer.
publicRouter.get('/home-features', wrap(async (_req, res) => {
  const { rows } = await query(
    `SELECT s.* FROM home_features f JOIN services s ON s.id = f.service_id
     WHERE s.status = 'published' ORDER BY f.slot`
  )
  res.json({ services: rows.map(publicService) })
}))

// The fixed page sections, keyed by section: { home_intro: {...}, ... }. They
// have no draft state; what she saves is what the site shows.
publicRouter.get('/sections', wrap(async (_req, res) => {
  const { rows } = await query('SELECT key, eyebrow, title, body, image_url, image_alt, image2_url, image2_alt, items FROM page_sections')
  const sections = {}
  for (const { key, ...section } of rows) {
    if (SECTION_KEYS.includes(key)) sections[key] = section
  }
  res.json({ sections })
}))
