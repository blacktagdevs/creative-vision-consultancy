import type { Route } from './+types/about'
import { CtaBand } from '~/components/CtaBand'
import { Framed } from '~/components/Framed'
import { PageHeader } from '~/components/PageHeader'
import { SectionText } from '~/components/SectionText'
import { pageMeta } from '~/lib/site'
import { live } from '~/lib/live'
import { loadSections, secondImage, sectionImage } from '~/lib/sections'

export const meta: Route.MetaFunction = () =>
  pageMeta(
    'About',
    'Creative Vision Consultancy is a full-service wedding and event management company based in Atlanta, serving weddings, social, and corporate events nationwide.',
    '/about'
  )

// The page's three sections are hers to edit (admin → About page): wording and
// photos, but always these three.
async function load() {
  const sections = await loadSections()
  return { story: sections.about_story, owner: sections.about_owner, culture: sections.about_culture }
}

export const loader = load

// In the browser: fetch again so visitors see edits made since the last build.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return live(load, serverLoader)
}
clientLoader.hydrate = true as const

export default function About({ loaderData }: Route.ComponentProps) {
  const { story, owner, culture } = loaderData
  const storyImage = sectionImage('about_story', story)
  const ownerImage = sectionImage('about_owner', owner)

  return (
    <>
      <PageHeader eyebrow="Our Story" title="About" lede="Care, precision, and respect for the story being told." />

      <section className="gutter mx-auto grid max-w-[1320px] items-center gap-10 py-14 md:grid-cols-2 lg:gap-24 lg:py-20">
        <Framed className="aspect-[4/5]" image={storyImage} eager />
        <div>
          <SectionText section={story} />
        </div>
      </section>

      <section className="gutter bg-ivory-deep py-14 lg:py-20">
        <div className="mx-auto grid max-w-[1320px] items-center gap-10 md:grid-cols-2 lg:gap-24">
          <div className="md:order-2">
            {ownerImage ? (
              <Framed className="aspect-[4/5]" image={ownerImage} />
            ) : (
              // Until she uploads a portrait in the admin.
              <div className="flex aspect-[4/5] items-end bg-rose/30 p-6">
                <span className="label text-warm-gray-deep">Portrait coming soon</span>
              </div>
            )}
          </div>
          <div>
            <SectionText section={owner} />
          </div>
        </div>
      </section>

      {culture && (
        <section className="gutter mx-auto grid max-w-[1320px] items-center gap-10 py-14 md:grid-cols-2 lg:gap-24 lg:py-20">
          <div>
            <SectionText section={culture} />
          </div>
          <div className="grid gap-4 md:gap-6">
            <Framed className="aspect-[4/3]" image={sectionImage('about_culture', culture)} />
            <Framed className="aspect-[4/3]" image={secondImage(culture)} />
          </div>
        </section>
      )}

      <CtaBand />
    </>
  )
}
