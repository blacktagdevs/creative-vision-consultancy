import { lines, rise, Words } from '~/components/Motion'
import { paragraphs } from '~/lib/format'
import { OPENINGS, sectionImage, type OpeningKey, type PageSection } from '~/lib/sections'

// How every inner page opens: her words on the left and a photo on the right
// that fades into the page behind them. On a phone the photo sits above. Every
// word and photo is hers to edit in the admin.
export function PageHeader({ page, section }: { page: OpeningKey; section?: PageSection }) {
  const { eyebrow, title, body } = section ?? OPENINGS[page]
  const image = sectionImage(page, section)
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
          {eyebrow && <p className="label mb-6" {...rise()}>{eyebrow}</p>}
          <h1 className="text-balance text-[clamp(44px,5.6vw,80px)] leading-[1.04]" {...lines(100)}>
            <Words>{title}</Words>
          </h1>
          <div className="mt-6 max-w-[44ch] space-y-4 text-pretty text-[17px] leading-[1.7] text-ink md:max-w-[min(44ch,88%)]" {...rise(300)}>
            {paragraphs(body).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
