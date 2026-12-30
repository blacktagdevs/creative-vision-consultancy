import { useState } from 'react'
import { Link } from 'react-router'
import type { Route } from './+types/faqs'
import { CapCounter } from '~/components/admin/CapCounter'
import { ConfirmDialog } from '~/components/admin/ConfirmDialog'
import { Notice } from '~/components/admin/Notice'
import { SectionEditor } from '~/components/admin/SectionEditor'
import { SortableList } from '~/components/admin/SortableList'
import { UnsavedChangesGuard } from '~/components/admin/UnsavedChangesGuard'
import { messageFor } from '~/components/admin/service/errors'
import { FaqEditor, NewFaqForm, type SectionNames } from '~/components/admin/faq/FaqEditor'
import { useUnsavedForms } from '~/lib/admin/dirty'
import { usePageSections } from '~/lib/admin/usePageSections'
import { useResourceList } from '~/lib/admin/useResourceList'
import type { AdminFaq, SectionKey } from '~/lib/admin/types'
import { FAQ_SECTIONS, type FaqSection } from '~/lib/sections'

export const meta: Route.MetaFunction = () => [
  { title: 'FAQ | CVC Admin' },
  { name: 'robots', content: 'noindex' },
]

// What the sections launched with; her own headings replace them once loaded.
const LAUNCH_NAMES: SectionNames = {
  general: 'General Information',
  planning: 'Planning & Services',
  booking: 'Investment & Booking',
  experience: 'The CVC Experience',
}

const WORDING: { key: SectionKey; heading: string; where: string }[] = [
  { key: 'faq_header', heading: 'Opening', where: 'The top of the page, with the photo.' },
  { key: 'faq_general', heading: 'First section', where: 'Its heading and the text under it.' },
  { key: 'faq_planning', heading: 'Second section', where: 'Its heading and the text under it.' },
  { key: 'faq_booking', heading: 'Third section', where: 'Its heading and the text under it.' },
  { key: 'faq_experience', heading: 'Fourth section', where: 'Its heading and the text under it.' },
  { key: 'faq_closing', heading: 'Closing', where: 'The colored band at the end, with the “Let’s Connect” button.' },
]

export default function FaqsScreen() {
  const { items, count, limit, loading, error, notice, create, update, remove, reorder } =
    useResourceList<AdminFaq>('faqs')
  const { sections, error: sectionsError, replace } = usePageSections()
  const [adding, setAdding] = useState<FaqSection | null>(null)
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<AdminFaq | null>(null)
  const [deleting, setDeleting] = useState(false)
  // `limit` is 0 until the list loads, so only call it full once it has.
  const full = !loading && count >= limit
  const names = Object.fromEntries(
    FAQ_SECTIONS.map((key) => [key, sections?.find((s) => s.key === `faq_${key}`)?.title ?? LAUNCH_NAMES[key]])
  ) as SectionNames
  const inSection = (key: FaqSection) => items.filter((f) => f.section === key)

  // Each row (and the new-question form, as 'new') is its own form, so the
  // screen collects their unsaved edits to warn before she leaves, the way the
  // gallery and service editors do.
  const { anyUnsaved, report: reportDirty } = useUnsavedForms()

  // The API keeps one order for all questions, so a section's new order is sent
  // with the other sections around it.
  function reorderSection(key: FaqSection, ids: string[]) {
    setActionError('')
    reorder(FAQ_SECTIONS.flatMap((k) => (k === key ? ids : inSection(k).map((f) => f.id)))).catch((err) => setActionError(messageFor(err)))
  }

  async function setShown(item: AdminFaq, shown: boolean) {
    setActionError('')
    setBusyId(item.id)
    try {
      await update(item.id, { status: shown ? 'published' : 'draft' })
    } catch (err) {
      setActionError(messageFor(err))
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await remove(toDelete.id)
    } catch (err) {
      setActionError(messageFor(err))
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  return (
    <>
      <h1 className="text-[clamp(2.2rem,5vw,3.25rem)] leading-[1.05]">FAQ</h1>
      <p className="mt-4 max-w-prose text-[16px] text-ink">
        The questions on your FAQ page, in its four sections. Drag a question, or use Move up and Move down, to change
        the order within a section. To move one to another section, change its Section and save. The page’s headings and
        photo are at the end of this screen.
      </p>
      <p className="mt-4">
        <Link to="/faq" className="inline-flex min-h-11 items-center text-[14px] text-ink underline underline-offset-4 hover:text-charcoal">
          View on website
        </Link>
      </p>

      <div className="mt-6">
        {loading ? (
          <p className="text-[14px] text-warm-gray-deep">Loading…</p>
        ) : (
          <CapCounter count={count} limit={limit} noun="questions" />
        )}
      </div>
      {full && (
        <p className="mt-3 text-[14px] text-ink">
          You’ve reached the limit of {limit} questions. Delete one to add another.
        </p>
      )}

      {(error || sectionsError || notice || actionError) && (
        <div className="mt-8 flex flex-col gap-3">
          {error && <Notice tone="error">{error}</Notice>}
          {sectionsError && <Notice tone="error">{sectionsError}</Notice>}
          {notice && <Notice>{notice}</Notice>}
          {actionError && <Notice tone="error">{actionError}</Notice>}
        </div>
      )}

      {!loading &&
        !error &&
        FAQ_SECTIONS.map((key) => {
          const list = inSection(key)
          return (
            <section key={key} aria-labelledby={`faq-${key}`} className="mt-12 border-t border-line pt-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 id={`faq-${key}`} className="text-[30px] leading-tight">
                  {names[key]}
                </h2>
                <button
                  type="button"
                  onClick={() => setAdding(key)}
                  disabled={full || adding !== null}
                  className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center bg-charcoal px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-ivory disabled:opacity-50"
                >
                  Add question
                  <span className="sr-only"> to {names[key]}</span>
                </button>
              </div>
              <div className="mt-6">
                {list.length === 0 && adding !== key && (
                  <p className="text-[15px] text-ink">No questions here, so the website leaves this section out.</p>
                )}
                {list.length > 0 && (
                  <SortableList
                    items={list}
                    getId={(item) => item.id}
                    getLabel={(item) => item.question}
                    onReorder={(ids) => reorderSection(key, ids)}
                    renderItem={(item) => (
                      <div className="border border-line bg-ivory p-4 md:p-6">
                        <FaqEditor
                          item={item}
                          names={names}
                          busy={busyId === item.id}
                          onSave={async (patch) => {
                            await update(item.id, patch)
                          }}
                          onShown={(shown) => setShown(item, shown)}
                          onDelete={() => setToDelete(item)}
                          onDirtyChange={reportDirty}
                        />
                      </div>
                    )}
                  />
                )}
              </div>
              {adding === key && (
                <div className="mt-6 border border-line bg-ivory-deep p-4 md:p-6">
                  <NewFaqForm
                    section={key}
                    names={names}
                    onCreate={create}
                    onDone={() => setAdding(null)}
                    onDirtyChange={reportDirty}
                  />
                </div>
              )}
            </section>
          )
        })}

      {sections && (
        <div className="mt-16 border-t border-line pt-10">
          <h2 className="text-[clamp(1.9rem,4vw,2.5rem)] leading-tight">Page headings and photo</h2>
          <div className="mt-8 flex max-w-3xl flex-col gap-10">
            {WORDING.map((slot) => {
              const section = sections.find((s) => s.key === slot.key)
              if (!section) return null
              return (
                <SectionEditor
                  key={slot.key}
                  section={section}
                  heading={slot.heading}
                  where={slot.where}
                  onSaved={replace}
                  onDirtyChange={reportDirty}
                />
              )
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this question?"
        body={toDelete ? `“${toDelete.question}” and its answer will be removed. This can’t be undone.` : ''}
        confirmLabel="Delete question"
        tone="danger"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
      <UnsavedChangesGuard when={anyUnsaved} />
    </>
  )
}
