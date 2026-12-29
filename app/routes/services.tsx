import { Link } from 'react-router'
import type { Route } from './+types/services'
import { CtaBand } from '~/components/CtaBand'
import { Framed } from '~/components/Framed'
import { lines, rise, Words } from '~/components/Motion'
import { PageHeader } from '~/components/PageHeader'
import { ServiceNav } from '~/components/ServiceNav'
import { getJson, type Service, type ServiceCategory } from '~/lib/api'
import { formatPrice, paragraphs } from '~/lib/format'
import { pageMeta } from '~/lib/site'
import { sized } from '~/lib/image'
import { live } from '~/lib/live'
import { CATEGORY_LABEL, FALLBACK_IMAGES } from '~/lib/services'

export const meta: Route.MetaFunction = () =>
  pageMeta(
    'Services',
    'Wedding full planning, partial planning, and month-of coordination, plus social and corporate event planning and one-on-one consulting.',
    '/services'
  )

async function load() {
  const { services } = await getJson<{ services: Service[] }>('/services')
  return { services }
}

export const loader = load

// In the browser: fetch again so visitors see edits made since the last build.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return live(load, serverLoader)
}
clientLoader.hydrate = true as const

const CATEGORIES: { key: ServiceCategory; id: string; label: string; title: string }[] = [
  { key: 'wedding', id: 'weddings', label: '— Weddings', title: 'For the day you’ve imagined.' },
  { key: 'social_corporate', id: 'social-corporate', label: '— Social & Corporate Events', title: 'Beyond the aisle.' },
]

export default function Services({ loaderData }: Route.ComponentProps) {
  const { services } = loaderData
  const groups = CATEGORIES.map((c) => ({ ...c, services: services.filter((s) => s.category === c.key) })).filter(
    (g) => g.services.length > 0
  )
  let imageIndex = 0

  return (
    <>
      <PageHeader
        eyebrow="Our Practice"
        title="Services"
        lede="Thoughtfully structured packages for weddings, social, and corporate events. Pricing reflects starting investment — final scope is tailored to each celebration."
      />

      {/* Wraps the menu and the services, so the menu lets go when they end. */}
      <div>
        {services.length > 2 && (
          <ServiceNav groups={groups.map((g) => ({ label: CATEGORY_LABEL[g.key], services: g.services }))} />
        )}
        {groups.map((cat, ci) => (
          <div key={cat.key}>
            {ci > 0 && <div className="mx-auto my-6 h-px w-20 bg-rose" />}
            <section id={cat.id} className="scroll-mt-[calc(var(--nav-h)+49px)] px-4 pb-4 pt-14 text-center sm:pt-20">
              <p className="label mb-5">{cat.label}</p>
              <h2 className="text-[clamp(44px,6vw,80px)] leading-none" {...lines()}>
                <Words>{cat.title}</Words>
              </h2>
            </section>
            {cat.services.map((s, i) => {
              const fallback = FALLBACK_IMAGES[imageIndex++ % FALLBACK_IMAGES.length]
              return (
                <ServiceTier
                  key={s.id}
                  service={s}
                  number={i + 1}
                  flip={i % 2 === 1}
                  image={s.image_url ? { src: sized(s.image_url, 'thumb'), alt: s.name } : fallback}
                />
              )
            })}
          </div>
        ))}
      </div>

      <CtaBand title="Not sure which is right for you?" />
    </>
  )
}

function ServiceTier({
  service: s,
  number,
  flip,
  image,
}: {
  service: Service
  number: number
  flip: boolean
  image: { src: string; alt: string }
}) {
  return (
    <article
      id={s.slug}
      className="gutter mx-auto grid max-w-[1320px] scroll-mt-[calc(var(--nav-h)+49px)] items-center gap-10 py-10 md:grid-cols-2 md:gap-16 md:py-14 lg:gap-24"
    >
      <Framed className={`aspect-[4/5] ${flip ? 'md:order-2' : ''}`} image={image} />
      <div>
        <p className="display mb-4 text-[18px] italic text-rose-deep">
          {String(number).padStart(2, '0')} · {s.name}
        </p>
        <h3 className="mb-7 text-[clamp(34px,4vw,56px)] leading-[1.05]" {...lines()}>
          <Words>{s.name}</Words>
        </h3>
        <div className="max-w-[52ch] space-y-5 text-[16px] leading-[1.8] text-ink" {...rise(200)}>
          {paragraphs(s.description).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {s.bullets.length > 0 && (
          <div className="mt-8 max-w-[52ch]">
            {s.bullets_heading && <p className="label mb-2">{s.bullets_heading}</p>}
            <ul>
              {s.bullets.map((b) => (
                <li key={b} className="display border-b border-line py-3.5 text-[19px]">
                  <span className="text-rose" aria-hidden>
                    —{' '}
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
        )}

        {s.closing_note && (
          <p className="display mt-7 max-w-[52ch] text-[16px] italic text-warm-gray-deep">{s.closing_note}</p>
        )}

        {s.price_from_cents !== null && (
          <p className="mt-8 flex max-w-[52ch] items-baseline gap-3 border-t border-line pt-7">
            <span className="label">{s.price_prefix}</span>
            <span className="display text-[28px] font-normal">{formatPrice(s.price_from_cents)}</span>
          </p>
        )}

        <Link
          to={`/inquire?service=${encodeURIComponent(s.slug)}`}
          className="btn-outline mt-9 border-charcoal hover:bg-charcoal hover:text-ivory"
        >
          Inquire Here
        </Link>
      </div>
    </article>
  )
}
