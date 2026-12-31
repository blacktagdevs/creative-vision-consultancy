import { useRef } from 'react'
import { Link } from 'react-router'
import type { Route } from './+types/home'
import { CtaBand } from '~/components/CtaBand'
import { Approach } from '~/components/Approach'
import { Framed } from '~/components/Framed'
import { HeroFilm } from '~/components/HeroFilm'
import { lines, rise, Wipe, Words } from '~/components/Motion'
import { SectionText } from '~/components/SectionText'
import { Testimonials } from '~/components/Testimonials'
import { getJson, type PortfolioItem, type Service, type Testimonial } from '~/lib/api'
import { pageMeta } from '~/lib/site'
import { ACCENT, accentOf } from '~/lib/accent'
import { sized } from '~/lib/image'
import { live } from '~/lib/live'
import { clamp, useTrack } from '~/lib/motion'
import { loadSections, sectionImage } from '~/lib/sections'
import { FALLBACK_IMAGES, serviceSummary } from '~/lib/services'

export const meta: Route.MetaFunction = () =>
  pageMeta(
    null,
    'Full-service wedding and event planning based in Atlanta and serving clients nationwide. Weddings, social celebrations, and corporate events, thoughtfully curated.',
    '/'
  )

// Content for the page: read at build time (prerender) and again in the browser.
async function load() {
  const [portfolio, reviews, sections, features] = await Promise.all([
    getJson<{ items: PortfolioItem[] }>('/portfolio'),
    getJson<{ testimonials: Testimonial[] }>('/testimonials'),
    loadSections(),
    getJson<{ services: Service[] }>('/home-features'),
  ])
  return {
    portfolio: portfolio.items.slice(0, 6),
    testimonials: reviews.testimonials,
    intro: sections.home_intro,
    approach: sections.home_approach,
    featured: features.services,
  }
}

export const loader = load

// In the browser: fetch again so visitors see edits made since the last build.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return live(load, serverLoader)
}
clientLoader.hydrate = true as const

// Direction A's editorial grid: two wide, three tall, one panoramic. Each slot
// is a 12-column span and an aspect ratio; on phones everything stacks.
const GRID_SLOTS = [
  'md:col-span-7 aspect-[4/3]',
  'md:col-span-5 aspect-[4/5]',
  'md:col-span-4 aspect-[3/4]',
  'md:col-span-4 aspect-[3/4]',
  'md:col-span-4 aspect-[3/4]',
  'md:col-span-12 aspect-[4/3] md:aspect-[21/9]',
]

export default function Home({ loaderData }: Route.ComponentProps) {
  const { portfolio, testimonials, intro, approach, featured } = loaderData
  const introImage = sectionImage('home_intro', intro)
  const hero = useRef<HTMLElement>(null)
  const heroFilm = useRef<HTMLDivElement>(null)
  // The hero film drifts more slowly than the page.
  useTrack(hero, ({ top, vh }) => {
    if (heroFilm.current) heroFilm.current.style.transform = `translate3d(0,${(clamp(-top / vh) * 18).toFixed(2)}%,0)`
  })
  return (
    <>
      {/* HERO — a clip from a wedding film. The words sit low and left on a
          gradient, clear of the faces. The top scrim keeps the blended nav
          legible against a bright sky. */}
      <section ref={hero} data-hero className="relative h-svh min-h-[620px] overflow-hidden bg-charcoal">
        <div ref={heroFilm} className="h-full w-full">
          <HeroFilm />
        </div>
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 via-45% to-transparent to-75% md:bg-gradient-to-tr md:from-black/80 md:via-black/40 md:via-35% md:to-transparent md:to-65%" />
        {/* On computers the words run over white jackets and dresses. */}
        <div className="absolute inset-0 hidden bg-gradient-to-r from-black/25 via-black/20 via-30% to-transparent to-50% md:block" />
        <div className="gutter absolute inset-x-0 bottom-0 pb-14 text-white sm:pb-20 lg:pb-24">
          <p className="label mb-6 text-white/85" {...rise(300)}>Atlanta · Nationwide</p>
          <h1 className="max-w-[13ch] text-[clamp(42px,6.5vw,92px)] lg:text-[clamp(52px,5.1vw,92px)] leading-[1.04]" {...lines(350)}>
            <Words>
              Transforming visions into <em className="text-rose">extraordinary</em> experiences.
            </Words>
          </h1>
          <div {...rise(900)}>
            <Link to="/inquire" className="btn-outline mt-10 border-white/60 [--fill:#fff] [--on-fill:var(--color-charcoal)] hover:border-white hover:bg-white hover:text-charcoal sm:mt-12">
              Inquire Here
            </Link>
          </div>
        </div>
      </section>

      {/* INTRO — wording and photo are hers to edit (admin → Home page). Still,
          like the services below it, at her request. */}
      <section className="gutter mx-auto grid max-w-[1320px] items-center gap-10 py-16 md:grid-cols-2 lg:gap-24 lg:py-24">
        <div>
          <SectionText section={intro} still />
          <Link to="/about" className="link-underline mt-6 inline-block [animation:none]!">
            Our Story →
          </Link>
        </div>
        <Framed className="aspect-[4/5]" image={introImage} eager still />
      </section>

      {/* SERVICES — three of her services, picked in admin → Home page. Each
          card takes its name, wording and photo from the service itself. She
          asked for this section to stay still, so nothing here moves, and its
          photos load with the page rather than popping in. */}
      {featured.length > 0 && (
        <section className="gutter bg-ivory-deep py-16 lg:py-24">
          <div className="mx-auto max-w-[1320px]">
            <p className="label mb-6">— Services</p>
            <h2 className="section-title">A practice built around presence and precision.</h2>
            <div className="mt-10 grid gap-12 md:grid-cols-3 md:gap-10">
              {featured.map((s, i) => {
                const image = s.image_url
                  ? { src: sized(s.image_url, 'thumb'), alt: s.name }
                  : FALLBACK_IMAGES[i % FALLBACK_IMAGES.length]
                return (
                  <Link key={s.id} to={`/services#${s.slug}`} className="group block">
                    <div className="mb-7 aspect-[3/4] overflow-hidden">
                      <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
                    </div>
                    <h3 className="mb-3 text-[28px]">{s.name}</h3>
                    <p className="mb-5 line-clamp-3 text-[14px] leading-[1.7] text-warm-gray-deep">{serviceSummary(s)}</p>
                    <span className="link-underline [animation:none]!">View Details →</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {approach && <Approach section={approach} />}

      {/* TESTIMONIALS — above the gallery, at the client's request */}
      <Testimonials items={testimonials} />

      {/* PORTFOLIO */}
      {portfolio.length > 0 && (
        <section className="pb-16 pt-2 lg:pb-24 lg:pt-4">
          <div className="gutter mx-auto flex max-w-[1320px] flex-wrap items-end justify-between gap-6">
            <div>
              <p className="label mb-6">— Selected Work</p>
              <h2 className="section-title mb-0" {...lines()}>
                <Words>A selection of recent celebrations.</Words>
              </h2>
            </div>
            <Link to="/gallery" className="link-underline">
              View the Gallery →
            </Link>
          </div>
          <div className="gutter mt-10 grid gap-4 md:grid-cols-12 md:gap-6">
            {portfolio.map((p, i) => (
              <Link key={p.id} to={`/gallery/${p.slug}`} className={`group relative overflow-hidden ${ACCENT[accentOf(p.accent)].bg} ${GRID_SLOTS[i]}`}>
                {p.cover_url && (
                  <Wipe delay={(i % 3) * 120}>
                    <img
                      src={sized(p.cover_url, 'thumb')}
                      alt={p.cover_alt || p.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </Wipe>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent p-5 pt-16 text-white md:opacity-0 md:transition-opacity md:duration-500 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                  <span className="display text-[22px]">{p.title}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CtaBand />
    </>
  )
}
