import { lines, rise, Sentences } from '~/components/Motion'
import { paragraphs } from '~/lib/format'
import type { PageSection } from '~/lib/sections'

// The words of an editable page section: optional small label, heading, and
// text split into paragraphs on blank lines (as in the admin's text box).
export function SectionText({ section }: { section: PageSection }) {
  return (
    <>
      {section.eyebrow && <p className="label mb-6" {...rise()}>— {section.eyebrow}</p>}
      <h2 className="section-title" {...lines()}><Sentences text={section.title} /></h2>
      <div className="max-w-[50ch] space-y-6 text-[17px] leading-[1.75] text-ink" {...rise(200)}>
        {paragraphs(section.body).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </>
  )
}
