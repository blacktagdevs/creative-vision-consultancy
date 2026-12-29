import { useState } from 'react'
import type { Route } from './+types/faqs'
import { CapCounter } from '~/components/admin/CapCounter'
import { ConfirmDialog } from '~/components/admin/ConfirmDialog'
import { Notice } from '~/components/admin/Notice'
import { SortableList } from '~/components/admin/SortableList'
import { UnsavedChangesGuard } from '~/components/admin/UnsavedChangesGuard'
import { messageFor } from '~/components/admin/service/errors'
import { FaqEditor, NewFaqForm } from '~/components/admin/faq/FaqEditor'
import { useUnsavedForms } from '~/lib/admin/dirty'
import { useResourceList } from '~/lib/admin/useResourceList'
import type { AdminFaq } from '~/lib/admin/types'

export const meta: Route.MetaFunction = () => [
  { title: 'FAQ | CVC Admin' },
  { name: 'robots', content: 'noindex' },
]

export default function FaqsScreen() {
  const { items, count, limit, loading, error, notice, create, update, remove, reorder } =
    useResourceList<AdminFaq>('faqs')
  const [adding, setAdding] = useState(false)
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<AdminFaq | null>(null)
  const [deleting, setDeleting] = useState(false)
  // `limit` is 0 until the list loads, so only call it full once it has.
  const full = !loading && count >= limit

  // Each row (and the new-question form, as 'new') is its own form, so the
  // screen collects their unsaved edits to warn before she leaves, the way the
  // gallery and service editors do.
  const { anyUnsaved, report: reportDirty } = useUnsavedForms()

  function reorderList(ids: string[]) {
    setActionError('')
    reorder(ids).catch((err) => setActionError(messageFor(err)))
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
        The questions and answers on your FAQ page. Drag a row, or use Move up and Move down, to change their order.
      </p>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {loading ? (
          <p className="text-[14px] text-warm-gray-deep">Loading…</p>
        ) : (
          <CapCounter count={count} limit={limit} noun="questions" />
        )}
        <button
          type="button"
          onClick={() => setAdding(true)}
          disabled={loading || full || adding}
          className="inline-flex min-h-11 w-fit items-center justify-center bg-charcoal px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-ivory disabled:opacity-50"
        >
          Add question
        </button>
      </div>
      {full && (
        <p className="mt-3 text-[14px] text-ink">
          You’ve reached the limit of {limit} questions. Delete one to add another.
        </p>
      )}

      {(error || notice || actionError) && (
        <div className="mt-8 flex flex-col gap-3">
          {error && <Notice tone="error">{error}</Notice>}
          {notice && <Notice>{notice}</Notice>}
          {actionError && <Notice tone="error">{actionError}</Notice>}
        </div>
      )}

      <div className="mt-8">
        {!loading && items.length === 0 && !adding && (
          <p className="text-[15px] text-ink">No questions yet.</p>
        )}
        {items.length > 0 && (
          <SortableList
            items={items}
            getId={(item) => item.id}
            getLabel={(item) => item.question}
            onReorder={reorderList}
            renderItem={(item) => (
              <div className="border border-line bg-ivory p-4 md:p-6">
                <FaqEditor
                  item={item}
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

      {adding && (
        <div className="mt-6 border border-line bg-ivory-deep p-4 md:p-6">
          <NewFaqForm onCreate={create} onDone={() => setAdding(false)} onDirtyChange={reportDirty} />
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
