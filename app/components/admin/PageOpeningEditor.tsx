import { Notice } from '~/components/admin/Notice'
import { SectionEditor } from '~/components/admin/SectionEditor'
import { UnsavedChangesGuard } from '~/components/admin/UnsavedChangesGuard'
import { useUnsavedForms } from '~/lib/admin/dirty'
import { usePageSections } from '~/lib/admin/usePageSections'
import type { OpeningKey } from '~/lib/sections'

/* The top of a public page (label, heading, text and photo), for the end of
   the screen that lists what's on that page. */
export function PageOpeningEditor({ page, name }: { page: OpeningKey; name: string }) {
  const { sections, error, replace } = usePageSections()
  const { anyUnsaved, report } = useUnsavedForms()
  const section = sections?.find((s) => s.key === page)
  if (!section && !error) return null
  return (
    <div className="mt-16 max-w-3xl border-t border-line pt-10">
      {error && <Notice tone="error">{error}</Notice>}
      {section && (
        <SectionEditor
          section={section}
          heading={`Top of the ${name} page`}
          where="The first thing visitors see, with the photo on the right."
          onSaved={replace}
          onDirtyChange={report}
        />
      )}
      <UnsavedChangesGuard when={anyUnsaved} />
    </div>
  )
}
