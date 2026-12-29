import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Testimonial } from '~/lib/api'
import { isCalm } from '~/lib/motion'

const SWIPE = 45 // px a finger must travel to turn the page

/** Long enough to read a review: about 200 words a minute, and never under 5s. */
const readingTime = (quote: string) => Math.max(5000, 2500 + quote.split(/\s+/).length * 300)

// Reviews on a sliding track that goes round and round: it moves by itself, and
// visitors can swipe it, use the arrows or pick a dot, after which it carries on
// from there. It waits only while it's off screen or a keyboard is in it, and
// stops when they press pause. A resting mouse doesn't hold it: it fills the
// width of the page, so it would hardly ever move. It never starts for visitors
// who ask for reduced motion.
export function Testimonials({ items }: { items: Testimonial[] }) {
  const [at, setAt] = useState(0)
  const [auto, setAuto] = useState(false)
  const [held, setHeld] = useState(true)
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const start = useRef<number | null>(null)
  const n = items.length
  const many = n > 1
  const now = n ? at % n : 0
  const quote = items[now]?.quote ?? ''

  useEffect(() => {
    if (many && !isCalm()) setAuto(true)
  }, [many])

  // Held while off screen or in use from the keyboard.
  useEffect(() => {
    const el = root.current
    if (!el || !many) return
    let seen = false
    const update = () => setHeld(!seen || !!el.querySelector(':focus-visible'))
    const look = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      update()
    }, { threshold: 0.5 })
    look.observe(el)
    // focusout fires before focus has moved, so look again just after.
    const later = () => setTimeout(update)
    const events = ['focusin', 'focusout'] as const
    events.forEach((name) => el.addEventListener(name, later))
    return () => {
      look.disconnect()
      events.forEach((name) => el.removeEventListener(name, later))
    }
  }, [many])

  useEffect(() => {
    if (!auto || held) return
    const timer = setTimeout(() => setAt((i) => i + 1), readingTime(quote))
    return () => clearTimeout(timer)
  }, [auto, held, at, quote])

  if (n === 0) return null

  // The track needs five slides, so the one that travels from one end to the
  // other always does it out of sight. Fewer reviews than that are repeated.
  const slides = many ? Array.from({ length: n * Math.ceil(5 / n) }, (_, k) => k) : [0]
  const total = slides.length
  const go = (to: number) => setAt(((to % total) + total) % total)

  const drag = (px: number | null) => {
    if (!track.current) return
    track.current.style.transition = px === null ? '' : 'none'
    track.current.style.transform = px === null ? '' : `translateX(${px}px)`
  }
  const onDown = (e: PointerEvent) => {
    if (many && e.pointerType !== 'mouse') start.current = e.clientX
  }
  const onMove = (e: PointerEvent) => {
    if (start.current !== null) drag(e.clientX - start.current)
  }
  const onEnd = (e: PointerEvent) => {
    if (start.current === null) return
    const moved = e.type === 'pointerup' ? e.clientX - start.current : 0
    start.current = null
    drag(null)
    if (Math.abs(moved) > SWIPE) go(at + (moved < 0 ? 1 : -1))
  }

  return (
    <section ref={root} className="overflow-hidden py-16 text-center sm:py-24" aria-roledescription="carousel" aria-label="Client reviews">
      <p className="label mb-8">— Kind Words</p>
      <div
        ref={track}
        className="mx-auto grid w-[84vw] max-w-[860px] touch-pan-y transition-transform duration-500"
        aria-live={auto ? 'off' : 'polite'}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onEnd}
        onPointerCancel={onEnd}
      >
        {slides.map((k) => {
          const t = items[k % n]
          const half = Math.floor(total / 2)
          const from = ((k - at + half) % total + total) % total - half
          return (
            <figure
              key={k}
              role="group"
              aria-roledescription="slide"
              aria-label={`${(k % n) + 1} of ${n}`}
              inert={from !== 0}
              className={`col-start-1 row-start-1 flex flex-col justify-center px-3 transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.19,0.72,0.21,1)] sm:px-10 ${
                from === 0 ? '' : Math.abs(from) === 1 ? 'opacity-0 lg:opacity-25' : 'opacity-0'
              }`}
              style={{ transform: `translateX(${from * 100}%)` }}
            >
              <blockquote className={`display italic leading-[1.4] ${sizeFor(t.quote)}`}>“{t.quote}”</blockquote>
              <figcaption className="label mt-8 leading-relaxed">
                — {t.attribution}
                {t.event_label ? `, ${t.event_label}` : ''}
              </figcaption>
            </figure>
          )
        })}
      </div>

      {many && (
        <div className="mt-8 flex items-center justify-center gap-1 text-charcoal">
          <Control label="Previous review" onClick={() => go(at - 1)} d="M19 12H5m6-6-6 6 6 6" />
          <div className="flex">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(at + i - now)}
                aria-label={`Review ${i + 1} of ${n}`}
                aria-current={i === now ? 'true' : undefined}
                className="px-1.5 py-4"
              >
                <span className={`block h-1.5 rounded-full transition-all duration-500 ${i === now ? 'w-6 bg-charcoal' : 'w-1.5 bg-warm-gray/50'}`} />
              </button>
            ))}
          </div>
          <Control label="Next review" onClick={() => go(at + 1)} d="M5 12h14m-6-6 6 6-6 6" />
          <Control
            label={auto ? 'Pause reviews' : 'Play reviews'}
            onClick={() => setAuto((a) => !a)}
            d={auto ? 'M9 7v10M15 7v10' : 'M9 6.5v11l8.5-5.5z'}
          />
        </div>
      )}
    </section>
  )
}

/** Short praise is set large; a long review steps down so it stays readable. */
const sizeFor = (quote: string) =>
  quote.length > 420 ? 'text-[clamp(18px,1.7vw,22px)]' : quote.length > 180 ? 'text-[clamp(21px,2.3vw,29px)]' : 'text-[clamp(26px,3.3vw,42px)]'

function Control({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-11 w-11 place-items-center transition-opacity hover:opacity-60">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  )
}
