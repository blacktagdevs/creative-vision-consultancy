// Demo builds only (VITE_SAMPLE_CONTENT=1), never the live site. While she has
// few galleries published, this pads the list out to six so a design can be
// judged full. Her own galleries always come first. The photos are crops of
// the four she supplied; titles are neutral, and the text says it's a sample.
import type { Accent } from './accent'
import type { Photo, PortfolioItem, Testimonial } from './api'
import { SAMPLE_SLUGS } from './sample-slugs'

const files = import.meta.glob<string>('../../design/prototypes/img/*.webp', { eager: true, query: '?url', import: 'default' })
const url = (name: string) => files[`../../design/prototypes/img/${name}.webp`]

const SETS: [title: string, accent: Accent, photos: string[]][] = [
  ['Garden Arch', 'dusk', ['hero-floral-arch', 'florals', 'portrait', 'train', 'bouquet']],
  ['White Garden Roses', 'sage', ['couple-garden', 'roses', 'kiss', 'lapel']],
  ['Bridal Morning', 'champagne', ['bride-robe-smile', 'beading', 'ring', 'laugh']],
  ['By the Window', 'blush', ['bride-robe-window', 'light', 'tulle']],
  ['The First Look', 'clay', ['kiss', 'lapel', 'couple-garden', 'roses']],
  ['A Lilac Evening', 'dusk', ['florals', 'arch', 'train', 'bouquet']],
]

const SAMPLES = SETS.map(([title, accent, names], i) => {
  const slug = SAMPLE_SLUGS[i]
  const photos: Photo[] = names.map((n, k) => ({ id: `${slug}-${k}`, image_url: url(n), alt: null, width: null, height: null, sort_order: k }))
  const item: PortfolioItem = {
    id: slug, slug, title, accent, category: 'wedding', event_date: null, location: null,
    summary: 'Sample gallery. The description written for this event goes here, beside its cover photo.',
    sort_order: 1000 + i, cover_url: photos[0].image_url, cover_alt: null, cover_width: null, cover_height: null,
    photo_count: photos.length,
  }
  return { item, photos }
})

const SAMPLE_REVIEW: Testimonial = {
  id: 'sample-review',
  quote: 'A client’s own words go here, with room to be read.',
  attribution: 'Sample review',
  event_label: null,
}

export async function withSamples(path: string, get: () => Promise<unknown>): Promise<unknown> {
  const sample = SAMPLES.find((s) => path === `/portfolio/${s.item.slug}`)
  if (sample) return sample
  const real = await get()
  if (path === '/portfolio') {
    const { items } = real as { items: PortfolioItem[] }
    return { items: [...items, ...SAMPLES.slice(0, Math.max(0, SAMPLES.length - items.length)).map((s) => s.item)] }
  }
  if (path === '/testimonials' && !(real as { testimonials: Testimonial[] }).testimonials.length) {
    return { testimonials: [SAMPLE_REVIEW] }
  }
  return real
}
