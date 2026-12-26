import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { CtaBand } from '~/components/CtaBand'
import { FilmStrip } from '~/components/FilmStrip'
import { lines, rise, Wipe, Words } from '~/components/Motion'
import { ACCENT, accentOf } from '~/lib/accent'
import { formatEventMonth, storyAndCredits } from '~/lib/format'
import type { GalleryData } from '~/lib/gallery-detail'
import { sized } from '~/lib/image'

// One gallery's page in the motion builds: her words beside the cover photo,
// which arrives from the card that was opened, then the photos in full.
export function LivingGalleryPage({ item, photos, next }: GalleryData) {
  const [open, setOpen] = useState<number | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const tone = ACCENT[accentOf(item.accent)]
  const nextTone = next ? ACCENT[accentOf(next.accent)] : null
  const { story, credits } = storyAndCredits(item.summary)
  const when = formatEventMonth(item.event_date)
  const facts = [
    ...(when ? [{ label: 'Date', value: when }] : []),
    ...(item.location ? [{ label: 'Venue', value: item.location }] : []),
    ...credits,
  ]

  return (
    <>
      <section className={`grid pt-[76px] md:min-h-[max(520px,88svh)] md:grid-cols-2 ${tone.bg}`}>
        <div className="gutter flex flex-col justify-between gap-12 py-8 md:py-12">
          <Link to="/gallery" viewTransition className={`w-fit py-2 text-[15px] ${tone.deep}`}>
            ← All galleries
          </Link>
          <div>
            <h1 className="text-[clamp(46px,6vw,96px)] leading-none" {...lines()}>
              <Words>{item.title}</Words>
            </h1>
            {story.length > 0 && (
              <div className="mt-6 max-w-[46ch] space-y-4 text-[17px] leading-[1.7] text-ink" {...rise(200)}>
                {story.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
            {facts.length > 0 && (
              <dl className="mt-8 max-w-[520px] text-[15px] leading-snug" {...rise(300)}>
                {facts.map((f) => (
                  <div key={f.label} className="grid grid-cols-[7.5rem_1fr] gap-4 border-t border-charcoal/15 py-3">
                    <dt className={tone.deep}>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
        <div className="relative max-md:h-[62svh]" style={{ viewTransitionName: 'gallery-photo' }}>
          {item.cover_url && (
            <img
              src={sized(item.cover_url, 'large')}
              alt={item.cover_alt || item.title}
              className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
              fetchPriority="high"
            />
          )}
        </div>
      </section>

      <section className="gutter py-12 lg:py-20">
        {/* CSS columns: a masonry that keeps each photo's own proportions. */}
        <ul className="mx-auto max-w-[1440px] columns-2 gap-3 lg:columns-3 lg:gap-6">
          {photos.map((p, i) => (
            <li key={p.id} className="mb-3 break-inside-avoid lg:mb-6">
              <button type="button" onClick={() => setOpen(i)} className="group block w-full overflow-hidden" aria-label={`Open photo ${i + 1}`}>
                <Wipe>
                  <img
                    src={sized(p.image_url, 'thumb')}
                    alt={p.alt || `${item.title}, photo ${i + 1}`}
                    width={p.width ?? undefined}
                    height={p.height ?? undefined}
                    className="h-auto w-full transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]"
                    loading={i < 3 ? 'eager' : 'lazy'}
                  />
                </Wipe>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {next && nextTone && (
        <Link to={`/gallery/${next.slug}`} className={`gutter group block py-16 text-center lg:py-24 ${nextTone.bg}`}>
          <span className={`block text-[15px] ${nextTone.deep}`}>Next</span>
          <span className="display mt-2 block text-[clamp(36px,5.4vw,80px)] leading-tight">
            {next.title}{' '}
            <span className="inline-block transition-transform duration-700 group-hover:translate-x-4" aria-hidden>
              →
            </span>
          </span>
        </Link>
      )}

      <CtaBand />
      <FilmStrip photos={photos} index={open} title={item.title} onClose={close} />
    </>
  )
}
