import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useViewTransitionState } from 'react-router'
import { ACCENT, accentOf } from '~/lib/accent'
import type { GalleryWithPhotos, Photo } from '~/lib/api'
import { eventLine } from '~/lib/format'
import { sized } from '~/lib/image'
import { isCalm } from '~/lib/motion'

const FIRST = 350 // ms before the first change, so passing over a card does nothing
const EACH = 1300

// A gallery card that leafs through its own photos while it has the visitor's
// attention: under the mouse, focused, or in the middle of a phone's screen.
// It goes round once and rests on the cover. Opening it carries the photo over
// to the gallery's page (see motion.css).
export function LivingCard({ gallery: g, eager }: { gallery: GalleryWithPhotos; eager: boolean }) {
  const [playing, setPlaying] = useState(false)
  // The other photos aren't fetched until the card is first played.
  const [primed, setPrimed] = useState(false)
  const [at, setAt] = useState(0)
  const card = useRef<HTMLAnchorElement>(null)
  const imgs = useRef<(HTMLImageElement | null)[]>([])
  const to = `/gallery/${g.slug}`
  const moving = useViewTransitionState(to)

  const photos: Pick<Photo, 'id' | 'image_url' | 'alt'>[] = g.photos.length
    ? g.photos
    : g.cover_url
      ? [{ id: 'cover', image_url: g.cover_url, alt: g.cover_alt }]
      : []
  const count = photos.length

  const play = useCallback(() => {
    if (count < 2 || isCalm()) return
    setPrimed(true)
    setPlaying(true)
  }, [count])
  const rest = useCallback(() => {
    setPlaying(false)
    setAt(0)
  }, [])

  useEffect(() => {
    if (!playing) return
    let timer: ReturnType<typeof setTimeout>
    let live = true
    let i = 0
    const step = async () => {
      const next = (i + 1) % count
      // Never fade to a photo that hasn't arrived. One that can't load is skipped.
      const ok = await imgs.current[next]?.decode().then(() => true, () => false)
      if (!live) return
      i = next
      if (ok || next === 0) setAt(next)
      if (next === 0) return setPlaying(false)
      timer = setTimeout(step, ok ? EACH : 0)
    }
    timer = setTimeout(step, FIRST)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [playing, count])

  // No hover on a phone, so whichever card crosses the middle plays instead.
  useEffect(() => {
    if (!card.current || !window.matchMedia('(hover: none)').matches) return
    const middle = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : rest()), { rootMargin: '-50% 0px -50% 0px' })
    middle.observe(card.current)
    return () => middle.disconnect()
  }, [play, rest])

  const line = eventLine(g)
  return (
    <Link
      ref={card}
      to={to}
      viewTransition
      className="group block"
      onPointerEnter={(e) => e.pointerType === 'mouse' && play()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && rest()}
      onFocus={(e) => e.target.matches(':focus-visible') && play()}
      onBlur={rest}
    >
      <div
        className={`living-frame relative aspect-[4/5] overflow-hidden ${ACCENT[accentOf(g.accent)].bg}`}
        style={moving ? { viewTransitionName: 'gallery-photo' } : undefined}
      >
        {photos.slice(0, primed ? undefined : 1).map((p, i) => (
          <img
            key={p.id}
            ref={(el) => {
              imgs.current[i] = el
            }}
            src={sized(p.image_url, 'thumb')}
            // The card's name is its title; only the resting photo is described.
            alt={i === 0 ? p.alt || g.title : ''}
            className={i === at ? 'is' : ''}
            loading={eager || i > 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
      <h2 className="mt-5 text-[clamp(26px,2.4vw,34px)] leading-tight">{g.title}</h2>
      {line && <p className="mt-1.5 text-[14px] text-warm-gray-deep">{line}</p>}
    </Link>
  )
}
