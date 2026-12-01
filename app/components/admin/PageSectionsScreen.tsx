import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Notice } from '~/components/admin/Notice'
import { SectionEditor } from '~/components/admin/SectionEditor'
import { UnsavedChangesGuard } from '~/components/admin/UnsavedChangesGuard'
import { ApiError, apiGet } from '~/lib/admin/api'
import { useAdminContext } from '~/lib/admin/context'
import { useUnsavedForms, type DirtyReporter } from '~/lib/admin/dirty'
import type { AdminSection, SectionKey } from '~/lib/admin/types'

export type SectionSlot = { key: SectionKey; heading: string; where: string }

/* The editor for one public page's fixed sections (Home page, About page).
   Each section saves on its own; the screen warns before she leaves with any
   of them unsaved. There's no add or delete: the page always has these. */
export function PageSectionsScreen({
  title,
  intro,
  path,
  slots,
  after,
}: {
  title: string
  intro: string
  /** The public page, for the "View on website" link. */
  path: string
  slots: SectionSlot[]
  /** More editors below the sections, sharing the unsaved-changes warning. */
  after?: (report: DirtyReporter) => ReactNode
}) {
  const { token, onUnauthorized } = useAdminContext()
  const [sections, setSections] = useState<AdminSection[] | null>(null)
  const [error, setError] = useState('')
  const { anyUnsaved, report } = useUnsavedForms()

  useEffect(() => {
    let alive = true
    apiGet<{ sections: AdminSection[] }>('/admin/sections', token)
      .then((res) => alive && setSections(res.sections))
      .catch((err) => {
        if (!alive) return
        if (err instanceof ApiError && err.status === 401) return onUnauthorized()
        setError('Could not load this page’s sections. Try refreshing the page.')
      })
    return () => {
      alive = false
    }
  }, [token, onUnauthorized])

  const replace = (next: AdminSection) =>
    setSections((list) => list?.map((s) => (s.key === next.key ? next : s)) ?? null)

  return (
    <>
      <h1 className="text-[clamp(2.2rem,5vw,3.25rem)] leading-[1.05]">{title}</h1>
      <p className="mt-4 max-w-prose text-[16px] text-ink">{intro}</p>
      <p className="mt-4">
        <Link to={path} className="inline-flex min-h-11 items-center text-[14px] text-ink underline underline-offset-4 hover:text-charcoal">
          View on website
        </Link>
      </p>

      {error && (
        <div className="mt-8">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {!sections && !error && <p className="mt-8 text-[14px] text-warm-gray-deep">Loading…</p>}

      {sections && (
        <div className="mt-10 flex max-w-3xl flex-col gap-10">
          {slots.map((slot) => {
            const section = sections.find((s) => s.key === slot.key)
            if (!section) return null
            return (
              <SectionEditor
                key={slot.key}
                section={section}
                heading={slot.heading}
                where={slot.where}
                onSaved={replace}
                onDirtyChange={report}
              />
            )
          })}
          {after?.(report)}
        </div>
      )}

      <UnsavedChangesGuard when={anyUnsaved} />
    </>
  )
}
