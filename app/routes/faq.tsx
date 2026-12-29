import type { Route } from './+types/faq'
import { CtaBand } from '~/components/CtaBand'
import { rise } from '~/components/Motion'
import { PageHeader } from '~/components/PageHeader'
import { getJson, type Faq } from '~/lib/api'
import { paragraphs } from '~/lib/format'
import { live } from '~/lib/live'
import { pageMeta } from '~/lib/site'

export const meta: Route.MetaFunction = () =>
  pageMeta(
    'FAQ',
    'Answers about planning a wedding, social celebration or corporate event with Creative Vision Consultancy: services, pricing, consultations and how to begin.',
    '/faq'
  )

async function load() {
  try {
    return await getJson<{ faqs: Faq[] }>('/faqs')
  } catch (err) {
    // An API that hasn't had this feature deployed yet: no questions, not no page.
    if ((err as { status?: number }).status === 404) return { faqs: [] }
    throw err
  }
}

export const loader = load

// In the browser: fetch again so visitors see edits made since the last build.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return live(load, serverLoader)
}
clientLoader.hydrate = true as const

// Native <details>, so it opens without script, by keyboard, and when a visitor
// searches the page for words inside a closed answer. Several can be open.
export default function FaqPage({ loaderData }: Route.ComponentProps) {
  const { faqs } = loaderData
  return (
    <>
      <PageHeader eyebrow="Good to Know" title="FAQ" lede="The practical things, before we talk about the beautiful ones." />
      <section className="gutter mx-auto max-w-[900px] py-10 lg:py-16">
        {faqs.length === 0 ? (
          <p className="text-center text-warm-gray-deep">Questions and answers are on their way.</p>
        ) : (
          <div className="border-t border-line">
            {faqs.map((f) => (
              <div key={f.id} {...rise()}>
                <details className="faq group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                    <h2 className="text-[clamp(22px,2.4vw,28px)] leading-snug">{f.question}</h2>
                    <svg viewBox="0 0 16 16" className="mt-2.5 h-4 w-4 shrink-0 text-rose-deep" stroke="currentColor" strokeWidth="1.25" aria-hidden>
                      <path d="M0 8h16" />
                      <path d="M8 0v16" className="origin-center transition-transform duration-300 group-open:scale-y-0" />
                    </svg>
                  </summary>
                  <div className="max-w-[62ch] space-y-4 pb-8 pr-10 text-[16px] leading-[1.8] text-ink">
                    {paragraphs(f.answer).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                </details>
              </div>
            ))}
          </div>
        )}
      </section>
      <CtaBand title="Still have a question?" />
    </>
  )
}
