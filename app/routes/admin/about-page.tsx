import type { Route } from './+types/about-page'
import { PageSectionsScreen } from '~/components/admin/PageSectionsScreen'

export const meta: Route.MetaFunction = () => [
  { title: 'About page | CVC Admin' },
  { name: 'robots', content: 'noindex' },
]

export default function AboutPageScreen() {
  return (
    <PageSectionsScreen
      title="About page"
      intro="The About page always has these three sections. Change any of their words, and add your own photos."
      path="/about"
      slots={[
        { key: 'about_story', heading: 'Our story', where: 'First section, with the photo on the left.' },
        { key: 'about_owner', heading: 'Meet the owner', where: 'Second section, with your portrait on the right.' },
        { key: 'about_culture', heading: 'Culture and traditions', where: 'Third section, with two photos stacked on the right.' },
      ]}
    />
  )
}
