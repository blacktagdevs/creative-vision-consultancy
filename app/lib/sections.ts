// The fixed page sections the owner edits from the admin: two on the home page
// and three on About. There are always exactly these; she changes their wording
// and photos, not how many there are. Keys mirror migration 005 and SECTION_KEYS in backend/src/lib/validation.js.
import { asset } from './asset'
import { getJson } from './api'
import { sized } from './image'

export const SECTION_KEYS = ['home_intro', 'home_approach', 'about_story', 'about_owner', 'about_culture'] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

export interface PageSection {
  eyebrow: string | null
  title: string
  body: string
  /** null: the site's built-in photo for this section (see BUILT_IN). */
  image_url: string | null
  image_alt: string | null
  /** A second photo; only about_culture has one. */
  image2_url: string | null
  image2_alt: string | null
  /** Three short points; only home_approach has them. */
  items: { title: string; text: string }[]
}

/** The two sections added in migration 005 are missing until the API has run it. */

type Added = 'home_approach' | 'about_culture'
export type PageSections = Record<Exclude<SectionKey, Added>, PageSection> & Partial<Record<Added, PageSection>>

type Image = { src: string; alt: string }

/** The photo each section shows until she uploads her own. The owner's
    section has none: it shows a "Portrait coming soon" panel instead. */
export const BUILT_IN: Record<Exclude<SectionKey, 'home_approach'>, Image | null> = {
  home_intro: { src: asset('/images/bride-robe-window.webp'), alt: 'A bride in a tulle robe seated by a sunlit window' },
  about_story: {
    src: asset('/images/couple-garden.webp'),
    alt: 'A groom kissing his bride’s forehead as she holds a bouquet of white roses',
  },
  about_owner: null,
  about_culture: {
    src: asset('/images/tradition-couple.webp'),
    alt: 'A smiling couple in Ethiopian wedding dress, holding hands as they enter their reception',
  },
}
export const BUILT_IN_SECOND: Image = {
  src: asset('/images/tradition-dance.webp'),
  alt: 'Newlyweds dancing as guests in blue shower them with dollar bills',
}

export async function loadSections() {
  const { sections } = await getJson<{ sections: PageSections }>('/sections')
  return sections
}

/** The photo to show for a section: hers if she has set one, else the built-in. */
export function sectionImage(key: keyof typeof BUILT_IN, section: PageSection): Image | null {
  if (!section.image_url) return BUILT_IN[key]
  return { src: sized(section.image_url, 'large'), alt: section.image_alt || section.title }
}

/** The second photo of the section that has two. */
export function secondImage(section: PageSection): Image {
  if (!section.image2_url) return BUILT_IN_SECOND
  return { src: sized(section.image2_url, 'large'), alt: section.image2_alt || section.title }
}
