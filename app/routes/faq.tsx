import type { Route } from './+types/faq'
import { CtaBand } from '~/components/CtaBand'
import { lines, rise, Words } from '~/components/Motion'
import { PageHeader } from '~/components/PageHeader'
import { getJson, type Faq } from '~/lib/api'
import { paragraphs } from '~/lib/format'
import { live } from '~/lib/live'
import { FAQ_SECTIONS, loadSections, sectionImage, type PageSection } from '~/lib/sections'
import { pageMeta } from '~/lib/site'

export const meta: Route.MetaFunction = () =>
  pageMeta(
    'FAQ',
    'Answers about planning a wedding, social celebration or corporate event with Creative Vision Consultancy: services, pricing, consultations and how to begin.',
    '/faq'
  )

async function load() {
  const [{ faqs }, sections] = await Promise.all([getJson<{ faqs: Faq[] }>('/faqs'), loadSections()])
  return {
    header: sections.faq_header,
    closing: sections.faq_closing,
    // A section with no questions showing is left out. An API without sections
    // yet (before migration 006) gives one plain list.
    groups: sections.faq_general
      ? FAQ_SECTIONS.map((key) => ({
          key: key as string,
          heading: sections[`faq_${key}`],
          faqs: faqs.filter((f) => f.section === key),
        })).filter((g) => g.faqs.length > 0)
      : [{ key: 'all', heading: undefined, faqs }],
  }
}

export const loader = load

// In the browser: fetch again so visitors see edits made since the last build.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return live(load, serverLoader)
}
clientLoader.hydrate = true as const

// The client's layout: an opening with a photo, then her four sections, each
// with its heading on the left and its questions on the right. Every word is
// hers to edit (admin → FAQ).
export default function FaqPage({ loaderData }: Route.ComponentProps) {
  const { header, closing, groups } = loaderData
  return (
    <>
      {header ? <Opening section={header} /> : <PageHeader eyebrow="Good to Know" title="FAQ" />}
      <div className="gutter mx-auto max-w-[1320px] py-4 lg:py-8">
        {groups.map(({ key, heading, faqs }) => (
          <section
            key={key}
            className="grid gap-x-12 gap-y-5 border-b border-line py-10 last:border-0 md:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] lg:gap-x-20 lg:py-14"
          >
            {heading && (
              <div>
                <h2 className="text-balance text-[clamp(32px,3.2vw,44px)] leading-[1.1] md:max-w-[6em]">{heading.title}</h2>
                <div className="mt-4 max-w-[34ch] space-y-3 text-[16px] leading-[1.65] text-ink">
                  {paragraphs(heading.body).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <div className="mt-6 h-px w-12 bg-rose-deep" />
              </div>
            )}
            <div className={`divide-y divide-line ${heading ? 'md:-mt-3' : 'md:col-span-2'}`}>
              {faqs.map((f) => (
                <Question key={f.id} faq={f} level={heading ? 'h3' : 'h2'} />
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && <p className="py-16 text-center text-warm-gray-deep">Questions and answers are on their way.</p>}
      </div>
      <CtaBand title={closing?.title ?? 'Still have a question?'} text={closing?.body} action="Let’s Connect" />
    </>
  )
}

// The photo fades into the page behind the words; on a phone it sits above them.
function Opening({ section }: { section: PageSection }) {
  const image = sectionImage('faq_header', section)
  return (
    <section className="relative overflow-hidden border-b border-line bg-ivory-deep pt-[var(--nav-h)]">
      {image && (
        <img
          src={image.src}
          alt={image.alt}
          fetchPriority="high"
          className="h-[38svh] max-h-[340px] w-full object-cover [mask-image:linear-gradient(#000_70%,transparent)] md:absolute md:inset-y-0 md:right-0 md:h-full md:max-h-none md:w-[56%] md:[mask-image:linear-gradient(to_right,transparent,#000_45%)]"
        />
      )}
      <div className="gutter relative mx-auto flex max-w-[1320px] flex-col justify-center pb-12 pt-6 md:min-h-[440px] md:py-16 lg:min-h-[500px]">
        <div className="md:max-w-[50%]">
          {section.eyebrow && <p className="label mb-6" {...rise()}>{section.eyebrow}</p>}
          <h1 className="text-balance text-[clamp(44px,5.6vw,80px)] leading-[1.04]" {...lines(100)}>
            <Words>{section.title}</Words>
          </h1>
          <div className="mt-6 max-w-[44ch] space-y-4 text-[17px] leading-[1.7] text-ink" {...rise(300)}>
            {paragraphs(section.body).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// Native <details>, so it opens without script, by keyboard, and when a visitor
// searches the page for words inside a closed answer. Several can be open.
function Question({ faq, level: Heading }: { faq: Faq; level: 'h2' | 'h3' }) {
  return (
    <details className="faq group">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
        <Heading className="text-[clamp(22px,1.9vw,26px)] leading-snug">{faq.question}</Heading>
        <svg viewBox="0 0 16 16" className="mt-2 h-4 w-4 shrink-0 text-rose-deep" stroke="currentColor" strokeWidth="1.25" aria-hidden>
          <path d="M0 8h16" />
          <path d="M8 0v16" className="origin-center transition-transform duration-300 group-open:scale-y-0" />
        </svg>
      </summary>
      <div className="max-w-[62ch] space-y-4 pb-7 pr-10 text-[16px] leading-[1.8] text-ink">
        {paragraphs(faq.answer).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </details>
  )
}
