import type { Route } from './+types/inquire-page'
import { PageSectionsScreen } from '~/components/admin/PageSectionsScreen'

export const meta: Route.MetaFunction = () => [
  { title: 'Inquire page | CVC Admin' },
  { name: 'robots', content: 'noindex' },
]

export default function InquirePageScreen() {
  return (
    <PageSectionsScreen
      title="Inquire page"
      intro="Change the words and photo at the top of the Inquire page. The form below it is managed in Dubsado."
      path="/inquire"
      slots={[
        { key: 'inquire_header', heading: 'Top of the page', where: 'The first thing visitors see, with the photo on the right.' },
      ]}
    />
  )
}
