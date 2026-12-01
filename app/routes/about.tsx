import type { Route } from './+types/about'
import { CtaBand } from '~/components/CtaBand'
import { PageHeader } from '~/components/PageHeader'
import { SectionText } from '~/components/SectionText'
import { pageMeta } from '~/lib/site'
import { live } from '~/lib/live'
import { loadSections, sectionImage } from '~/lib/sections'

export const meta: Route.MetaFunction = () =>
  pageMeta(
    'About',
    'Creative Vision Consultancy is a full-service wedding and event management company based in Atlanta, serving weddings, social, and corporate events nationwide.',
    '/about'
  )

// The page's two sections are hers to edit (admin → About page): wording and
// photo, but always these two.
async function load() {
  const sections = await loadSections()
  return { story: sections.about_story, owner: sections.about_owner }
}

export const loader = load

// In the browser: fetch again so visitors see edits made since the last build.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return live(load, serverLoader)
}
clientLoader.hydrate = true as const

export default function About({ loaderData }: Route.ComponentProps) {
  const { story, owner } = loaderData
  const storyImage = sectionImage('about_story', story)
  const ownerImage = sectionImage('about_owner', owner)

  return (
    <>
      <PageHeader eyebrow="Our Story" title="About" lede="Care, precision, and respect for the story being told." />

      <section className="gutter mx-auto grid max-w-[1320px] items-center gap-10 py-14 md:grid-cols-2 lg:gap-24 lg:py-20">
        <div className="aspect-[4/5] overflow-hidden">
          {storyImage && <img src={storyImage.src} alt={storyImage.alt} className="h-full w-full object-cover" />}
        </div>
        <div>
          <SectionText section={story} />
        </div>
      </section>

      <section className="gutter bg-ivory-deep py-14 lg:py-20">
        <div className="mx-auto grid max-w-[1320px] items-center gap-10 md:grid-cols-2 lg:gap-24">
          <div className="md:order-2">
            {ownerImage ? (
              <div className="aspect-[4/5] overflow-hidden">
                <img src={ownerImage.src} alt={ownerImage.alt} className="h-full w-full object-cover" />
              </div>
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

      <CtaBand />
    </>
  )
}
