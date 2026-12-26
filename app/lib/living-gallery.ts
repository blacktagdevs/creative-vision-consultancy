import { getJson, type GalleryWithPhotos, type Photo, type PortfolioItem } from './api'

/** How many photos a card leafs through. */
const PER_CARD = 5

/** Every published gallery with its first few photos, cover first. */
export async function loadLivingGallery(): Promise<GalleryWithPhotos[]> {
  const { items } = await getJson<{ items: PortfolioItem[] }>('/portfolio')
  return Promise.all(
    items.map(async (item) => {
      // One gallery that can't be read still gets its card, with just its cover.
      const photos = await getJson<{ photos: Photo[] }>(`/portfolio/${encodeURIComponent(item.slug)}`)
        .then((d) => d.photos)
        .catch(() => [])
      const rest = photos.filter((p) => p.image_url !== item.cover_url)
      const cover = photos.find((p) => p.image_url === item.cover_url)
      return { ...item, photos: (cover ? [cover, ...rest] : rest).slice(0, PER_CARD) }
    })
  )
}
