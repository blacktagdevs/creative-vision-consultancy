import type { Route } from './+types/home-page'
import { PageSectionsScreen } from '~/components/admin/PageSectionsScreen'
import { ServiceCardsEditor } from '~/components/admin/ServiceCardsEditor'

export const meta: Route.MetaFunction = () => [
  { title: 'Home page | CVC Admin' },
  { name: 'robots', content: 'noindex' },
]

export default function HomePageScreen() {
  return (
    <PageSectionsScreen
      title="Home page"
      intro="Change the words and photo of the section under the large opening photo, and choose which services the three cards show. The rest of the home page fills itself from your galleries and testimonials."
      path="/"
      slots={[
        {
          key: 'home_intro',
          heading: 'A Full-Service Studio',
          where: 'Under the large opening photo, with the “Our Story” link.',
        },
      ]}
      after={(report) => <ServiceCardsEditor onDirtyChange={report} />}
    />
  )
}
