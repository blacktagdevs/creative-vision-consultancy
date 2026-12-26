import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { CtaBand } from '~/components/CtaBand'
import { lines, rise, Wipe, Words } from '~/components/Motion'
import { Testimonials } from '~/components/Testimonials'
import type { PortfolioItem, Service } from '~/lib/api'
import { asset } from '~/lib/asset'
import { paragraphs } from '~/lib/format'
import { sized } from '~/lib/image'
import { clamp, isCalm, mix, smooth, useTrack } from '~/lib/motion'
import { sectionImage, type PageSection } from '~/lib/sections'
import { FALLBACK_IMAGES, serviceSummary } from '~/lib/services'
import type { HomeData } from '~/routes/home'

// Her first galleries each get a full screen; the next ones drift past the intro.
const PANELS = 4

// The "Into focus" home page. Everything she edits in the admin still feeds
// it: the intro's words and photo, her three service cards, her galleries.
export function FocusHome({ portfolio, testimonials, intro, featured }: HomeData) {
  return (
    <>
      <Opening />
      <Statement intro={intro} covers={portfolio.filter((p) => p.cover_url).slice(PANELS)} />
      {featured.length > 0 && <Practice services={featured} />}
      <Work items={portfolio.filter((p) => p.cover_url).slice(0, PANELS)} />
      <Testimonials items={testimonials} />
      <CtaBand />
    </>
  )
}

// A round window on the bride, ringed like her arch, that opens as the page is
// scrolled until the photo fills the screen and the sentence finishes.
function Opening() {
  const section = useRef<HTMLElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  const rings = useRef<SVGSVGElement>(null)
  const first = useRef<HTMLDivElement>(null)
  const second = useRef<HTMLParagraphElement>(null)

  useTrack(
    section,
    ({ top, height, vh }) => {
      const w = document.documentElement.clientWidth
      const small = w < 821
      const raw = isCalm() ? 0 : clamp(-top / (height - vh))
      const p = smooth(clamp(raw / 0.72))
      const cx = w * (small ? 0.5 : 0.52)
      const cy = vh * (small ? 0.4 : 0.5)
      const closed = small ? Math.min(w * 0.4, vh * 0.25) : Math.min(vh * 0.36, w * 0.225)
      const full = Math.hypot(Math.max(cx, w - cx), Math.max(cy, vh - cy)) + 4
      const r = mix(closed, full, p)
      const x = small ? 0 : mix(w * 0.225, 0, p)
      const y = small ? mix(vh * 0.3, 0, p) : 0

      if (lens.current) {
        lens.current.style.clipPath = `circle(${r}px at ${cx}px ${cy}px)`
        lens.current.style.transform = `translate3d(${x}px,${y}px,0)`
      }
      ;[...(rings.current?.children ?? [])].forEach((c, i) => {
        c.setAttribute('cx', String(cx + x))
        c.setAttribute('cy', String(cy + y))
        c.setAttribute('r', String(r + (i + 1) * mix(small ? 14 : 26, 150, p)))
      })
      if (first.current) {
        const o = clamp(1 - raw / 0.28)
        first.current.style.opacity = String(o)
        first.current.style.visibility = o ? 'visible' : 'hidden'
      }
      const b = clamp((raw - 0.55) / 0.25)
      lens.current?.style.setProperty('--shade', String(b))
      lens.current?.style.setProperty('--top', String(clamp(raw / 0.4)))
      if (second.current) {
        second.current.style.opacity = String(b)
        second.current.style.transform = `translateY(${(1 - smooth(b)) * 40}px)`
      }
    },
    true
  )

  return (
    <section ref={section} data-hero className="focus-opening bg-charcoal text-white">
      <div className="sticky top-0 h-svh min-h-[560px] overflow-hidden">
        <svg ref={rings} className="rings draw absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <circle pathLength="1" />
          <circle pathLength="1" />
          <circle pathLength="1" />
        </svg>
        <div ref={lens} className="focus-lens absolute inset-0">
          <img
            src={asset('/images/hero-floral-arch.webp')}
            alt="A bride beneath a ring arch covered in lavender and pink blooms"
            className="h-full w-full object-cover object-[50%_22%]"
            fetchPriority="high"
          />
        </div>
        <h1 className="sr-only">Transforming visions into extraordinary experiences.</h1>
        <div ref={first} className="gutter absolute inset-x-0 top-24 md:top-1/2 md:-translate-y-1/2">
          <p className="display text-[clamp(46px,7.3vw,120px)] leading-[0.98] md:max-w-[7ch]" aria-hidden {...lines()}>
            <Words>Transforming visions</Words>
            <span className="focus-calm"> into extraordinary experiences.</span>
          </p>
          <p className="mb-6 mt-5 max-w-[32ch] text-[17px] md:mb-8 md:mt-7" {...rise(500)}>
            Weddings, social celebrations and corporate events, planned in Atlanta and produced nationwide.
          </p>
          <div {...rise(650)}>
            <Link to="/inquire" className="btn-outline border-white [--fill:var(--color-petal)] hover:border-petal hover:text-charcoal">
              Inquire Here
            </Link>
          </div>
        </div>
        <p
          ref={second}
          aria-hidden
          className="display focus-second gutter absolute inset-x-0 bottom-[clamp(48px,9vh,96px)] text-[clamp(40px,7vw,108px)] leading-none"
        >
          <span className="block max-w-[11ch]">
            into <em className="text-petal">extraordinary</em> experiences.
          </span>
        </p>
      </div>
    </section>
  )
}

// Her intro, large, lighting up word by word as it's read, with photos
// drifting past at different speeds.
function Statement({ intro, covers }: { intro: PageSection; covers: PortfolioItem[] }) {
  const section = useRef<HTMLElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const photos = useRef<HTMLDivElement>(null)
  const image = sectionImage('home_intro', intro)

  useTrack(text, ({ top, height, vh }) => {
    const p = clamp((vh * 0.82 - top) / (height + vh * 0.28))
    const words = text.current!.querySelectorAll('.wd')
    words.forEach((w, i) => w.toggleAttribute('data-lit', i / words.length < p))
  })
  useTrack(section, ({ top, height, vh }) => {
    if (!photos.current || window.innerWidth < 821) return
    ;[...photos.current.children].forEach((c, i) => {
      const el = c as HTMLElement
      el.style.transform = `translate3d(0,${((top + height / 2 - vh / 2) * SPEED[i]).toFixed(1)}px,0)`
    })
  })

  const floats = [
    image ?? { src: asset('/images/beading.webp'), alt: 'Beaded detail on a bridal robe' },
    cover(covers[0]) ?? { src: asset('/images/roses.webp'), alt: 'A bouquet of white garden roses' },
    cover(covers[1]) ?? { src: asset('/images/florals.webp'), alt: 'Pink roses and larkspur' },
    { src: asset('/images/ring.webp'), alt: 'A bride’s hand and engagement ring' },
  ]
  return (
    <section ref={section} className="gutter relative py-28 md:py-[clamp(140px,16vw,250px)]">
      <div ref={text} className="statement relative z-10 mx-auto max-w-[min(860px,100%)] text-center md:max-w-[min(860px,56vw)]">
        <h2 className="mb-10 text-[clamp(20px,1.7vw,26px)] text-rose-deep">{intro.title}</h2>
        <div className="display space-y-[0.7em] text-[clamp(25px,3.1vw,46px)] leading-[1.3]">
          {paragraphs(intro.body).map((p, i) => (
            <p key={i}>
              <Words>{p}</Words>
            </p>
          ))}
        </div>
        <Link to="/about" className="link-underline mt-12 inline-block">
          Our Story →
        </Link>
      </div>
      <div ref={photos} className="mt-14 grid grid-cols-2 gap-3 md:contents">
        {floats.map((f, i) => (
          <div key={i} className={`will-change-transform md:absolute ${PLACE[i]}`}>
            <Wipe>
              <img src={f.src} alt={f.alt} className="h-full w-full object-cover" loading="lazy" />
            </Wipe>
          </div>
        ))}
      </div>
    </section>
  )
}
const cover = (p?: PortfolioItem) => p && { src: sized(p.cover_url!, 'thumb'), alt: p.cover_alt || p.title }
const SPEED = [-0.1, 0.12, 0.08, -0.14]
const PLACE = [
  'aspect-[3/4] md:left-[3%] md:top-[11%] md:w-[15vw]',
  'aspect-[3/4] md:aspect-[4/5] md:right-[3%] md:top-[15%] md:w-[16vw]',
  'aspect-square md:bottom-[9%] md:left-[5%] md:w-[15vw]',
  'aspect-square md:aspect-[3/4] md:bottom-[7%] md:right-[7%] md:w-[13vw]',
]

// Her three services. One round photo follows whichever is being read.
function Practice({ services }: { services: Service[] }) {
  const list = useRef<HTMLUListElement>(null)
  const [{ at, was }, setAt] = useState({ at: 0, was: -1 })
  const pick = (n: number) => setAt((s) => (s.at === n ? s : { at: n, was: s.at }))

  useTrack(
    list,
    ({ vh }) => {
      let best = 0
      let nearest = Infinity
      ;[...(list.current?.children ?? [])].forEach((li, i) => {
        const r = li.getBoundingClientRect()
        const d = Math.abs(r.top + r.height / 2 - vh * 0.48)
        if (d < nearest) {
          nearest = d
          best = i
        }
      })
      pick(best)
    },
    true
  )

  const photo = (s: Service, i: number) =>
    s.image_url ? sized(s.image_url, 'large') : FALLBACK_IMAGES[i % FALLBACK_IMAGES.length].src
  return (
    <section className="gutter bg-lilac py-20 md:py-32">
      <div className="mx-auto max-w-[1320px]">
        <h2 className="mb-12 max-w-[18ch] text-[clamp(34px,4vw,56px)] leading-[1.1]" {...lines()}>
          <Words>A practice built around presence and precision.</Words>
        </h2>
        <div className="grid gap-[clamp(32px,7vw,110px)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="max-md:hidden">
            <div className="eye sticky top-[16vh] aspect-square h-[min(68vh,36vw)] max-w-full overflow-hidden rounded-full" aria-hidden>
              {services.map((s, i) => (
                <img key={s.id} src={photo(s, i)} alt="" className={i === at ? 'is' : i === was ? 'was' : ''} />
              ))}
            </div>
          </div>
          <div>
            <ul ref={list} className="served">
              {services.map((s, i) => (
                <li key={s.id} className={`border-b border-charcoal/25 ${i === at ? 'is' : ''}`} onPointerEnter={(e) => e.pointerType === 'mouse' && pick(i)}>
                  <Link to={`/services#${s.slug}`} className="block py-8 md:py-14">
                    <h3 className="text-[clamp(36px,4.8vw,72px)] leading-[1.05]">{s.name}</h3>
                    <p className="mt-4 max-w-[52ch] text-[16px] leading-[1.7] text-ink">{serviceSummary(s)}</p>
                    <img src={photo(s, i)} alt="" className="mt-5 aspect-[4/3] w-full object-cover md:hidden" loading="lazy" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/services" className="link-underline mt-10 inline-block">
              All Services →
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

// Her first galleries, a screen each. Every photo slides over the last, which
// sinks back a little.
function Work({ items }: { items: PortfolioItem[] }) {
  if (items.length === 0) return null
  return (
    <section aria-label="Selected work" className="relative">
      {items.map((p, i) => (
        <Panel key={p.id} item={p} last={i === items.length - 1} />
      ))}
      <div className="gutter relative bg-ivory py-16 text-center md:py-24">
        <Link to="/gallery" className="display group text-[clamp(30px,4vw,56px)] leading-tight">
          See every celebration{' '}
          <span className="inline-block transition-transform duration-700 group-hover:translate-x-4" aria-hidden>
            →
          </span>
        </Link>
      </div>
    </section>
  )
}

function Panel({ item: p, last }: { item: PortfolioItem; last: boolean }) {
  // The slot stays put in the page while the panel inside it sticks, so its
  // position says how far the next photo has come over this one.
  const panel = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLDivElement>(null)
  useTrack(marker, ({ top, vh }) => {
    if (last || !inner.current) return
    const over = clamp(-top / vh)
    inner.current.style.transform = `scale(${1 + 0.1 * over})`
    inner.current.style.opacity = String(1 - 0.45 * over)
  })
  return (
    <>
      <div ref={marker} className="h-0" aria-hidden />
      <div ref={panel} className="sticky top-0 h-svh min-h-[520px] overflow-hidden bg-charcoal text-white">
        <Link to={`/gallery/${p.slug}`} viewTransition className="group block h-full">
          <div ref={inner} className="absolute inset-0" style={{ '--shade': 1 } as CSSProperties}>
            <img
              src={sized(p.cover_url!, 'large')}
              alt={p.cover_alt || p.title}
              className="h-full w-full object-cover object-[50%_25%]"
              loading="lazy"
            />
          </div>
          <span className="absolute inset-0 bg-gradient-to-t from-[rgb(40_14_34/0.72)] to-[rgb(40_14_34/0.1)] to-60%" />
          <span className="gutter absolute inset-x-0 bottom-[clamp(40px,8vh,84px)] flex flex-wrap items-end justify-between gap-6">
            <span className="display max-w-[11ch] text-[clamp(44px,7.4vw,116px)] leading-[0.98]">{p.title}</span>
            <span className="link-underline mb-3 text-white">See the gallery →</span>
          </span>
        </Link>
      </div>
    </>
  )
}
