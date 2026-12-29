import type { ReactNode } from 'react'
import { Sentences } from '~/components/Motion'
import { paragraphs } from '~/lib/format'
import type { PageSection } from '~/lib/sections'

// "The CVC Approach", after the services on the home page: a heading, a line of
// text and three points, all hers to edit (admin → Home page). The icons belong
// to the first, second and third place, not to the wording. Still, like the services above
// it, so nothing moves while either is on screen.
export function Approach({ section }: { section: PageSection }) {
  return (
    <section className="gutter bg-charcoal py-16 text-center text-ivory lg:py-24">
      <div className="mx-auto max-w-[1320px]">
        {section.eyebrow && (
          <p className="label mb-6 text-rose">
            {section.eyebrow}
          </p>
        )}
        <h2 className="mx-auto text-balance text-[clamp(32px,3.6vw,50px)] leading-[1.1]">
          <Sentences text={section.title} />
        </h2>
        <div className="mx-auto mt-6 max-w-[62ch] space-y-4 text-balance text-[17px] leading-[1.75] text-ivory/85">
          {paragraphs(section.body).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <ul className="mx-auto mt-12 grid max-w-md divide-y divide-ivory/20 md:mt-16 md:max-w-none md:grid-cols-3 md:divide-x md:divide-y-0">
          {section.items.map((item, i) => (
            <li key={i} className="py-9 first:pt-0 last:pb-0 md:px-8 md:py-2 md:first:pt-2 md:last:pb-2 lg:px-12">
              <div>
                <svg viewBox="0 0 24 24" className="mx-auto h-11 w-11 text-rose" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[i]}
                </svg>
                <h3 className="mt-5 text-[26px] leading-tight">{item.title}</h3>
                <p className="mx-auto mt-3 max-w-[34ch] text-[16px] leading-[1.7] text-ivory/85">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// A calendar, hands clasped in a heart (from Lucide, ISC licence), a checklist.
const ICONS: ReactNode[] = [
  <path key="plan" d="M4 5h16v15.5H4zM4 9.5h16M8 3v3.5M16 3v3.5M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01M16 16.5h.01" />,
  <path
    key="people"
    d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7ZM12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66M18 15l-2-2M15 18l-2-2"
  />,
  <path key="detail" d="M4.5 3h15v18h-15zM7.5 7.5l1 1 1.75-2M7.5 12l1 1 1.75-2M7.5 16.5l1 1 1.75-2M13 7.75h3.5M13 12.25h3.5M13 16.75h3.5" />,
]
