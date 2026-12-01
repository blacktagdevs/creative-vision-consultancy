// Shared by the Services page and the home page's service cards.
import type { Service, ServiceCategory } from './api'
import { asset } from './asset'
import { paragraphs } from './format'

export const CATEGORY_LABEL: Record<ServiceCategory, string> = {
  wedding: 'Weddings',
  social_corporate: 'Social & Corporate',
}

/** Shown when a service has no photo of its own. Callers rotate through them so neighbours differ. */
export const FALLBACK_IMAGES = [
  { src: asset('/images/couple-garden.webp'), alt: 'Bride and groom embracing in a garden' },
  { src: asset('/images/bride-robe-smile.webp'), alt: 'A bride smiling in a beaded tulle robe' },
  { src: asset('/images/hero-floral-arch.webp'), alt: 'A bride beneath a floral arch' },
  { src: asset('/images/bride-robe-window.webp'), alt: 'A bride seated by a sunlit window' },
]

/** The first paragraph of a service's description: the short version for a card. */
export function serviceSummary(s: Pick<Service, 'description'>): string {
  return paragraphs(s.description)[0] ?? ''
}
