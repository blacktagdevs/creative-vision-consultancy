// The fixed page sections the owner edits from the admin: the home page's
// "A Full-Service Studio" section and the About page's two. There are always
// exactly these; she changes their wording and photo, not how many there are.
// Keys mirror migration 003 and SECTION_KEYS in backend/src/lib/validation.js.
import { asset } from './asset'
import { getJson } from './api'
import { sized } from './image'

export const SECTION_KEYS = ['home_intro', 'about_story', 'about_owner'] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

export interface PageSection {
  eyebrow: string | null
  title: string
  body: string
  /** null: the site's built-in photo for this section (see BUILT_IN). */
  image_url: string | null
  image_alt: string | null
}

export type PageSections = Record<SectionKey, PageSection>

/** The photo each section shows until she uploads her own. The owner's
    section has none: it shows a "Portrait coming soon" panel instead. */
export const BUILT_IN: Record<SectionKey, { src: string; alt: string } | null> = {
  home_intro: { src: asset('/images/bride-robe-window.webp'), alt: 'A bride in a tulle robe seated by a sunlit window' },
  about_story: {
    src: asset('/images/couple-garden.webp'),
    alt: 'A groom kissing his bride’s forehead as she holds a bouquet of white roses',
  },
  about_owner: null,
}

export async function loadSections() {
  const { sections } = await getJson<{ sections: PageSections }>('/sections')
  return sections
}

/** The photo to show for a section: hers if she has set one, else the built-in. */
export function sectionImage(key: SectionKey, section: PageSection): { src: string; alt: string } | null {
  if (!section.image_url) return BUILT_IN[key]
  return { src: sized(section.image_url, 'large'), alt: section.image_alt || section.title }
}
