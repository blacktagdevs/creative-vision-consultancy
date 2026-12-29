import { useState, type FormEvent } from 'react'
import { Field, Select, TextArea, TextInput } from '~/components/admin/Field'
import { Notice } from '~/components/admin/Notice'
import { ShowOnSiteToggle } from '~/components/admin/ShowOnSiteToggle'
import { useReportDirty, type DirtyReporter } from '~/lib/admin/dirty'
import type { AdminFaq } from '~/lib/admin/types'
import { FAQ_SECTIONS, type FaqSection } from '~/lib/sections'
import { messageFor } from '~/components/admin/service/errors'

// Mirror backend/src/lib/validation.js (FIELDS.faqs).
type Values = { question: string; answer: string; section: FaqSection }
type Errors = Partial<Record<keyof Values, string>>
/** What each section of the page is called, as she has it now. */
export type SectionNames = Record<FaqSection, string>

const fromItem = (f: AdminFaq): Values => ({ question: f.question, answer: f.answer, section: f.section })

function validate(v: Values): Errors {
  const errors: Errors = {}
  if (!v.question.trim()) errors.question = 'Add the question.'
  if (!v.answer.trim()) errors.answer = 'Add the answer.'
  return errors
}

const payload = (v: Values) => ({ question: v.question.trim(), answer: v.answer.trim(), section: v.section })

/** Only the fields that differ from the saved question. */
function changedFields(v: Values, saved: AdminFaq): Partial<Values> {
  const next = payload(v)
  const patch: Partial<Values> = {}
  if (next.question !== saved.question) patch.question = next.question
  if (next.answer !== saved.answer) patch.answer = next.answer
  if (next.section !== saved.section) patch.section = next.section
  return patch
}

function FaqFields({
  values,
  errors,
  names,
  onChange,
  autoFocus = false,
}: {
  values: Values
  errors: Errors
  names: SectionNames
  onChange: (patch: Partial<Values>) => void
  /** The new-question form opens below the list; focusing it also scrolls it into view. */
  autoFocus?: boolean
}) {
  return (
    <>
      <Field label="Question" error={errors.question}>
        <TextInput maxLength={200} autoFocus={autoFocus} value={values.question} onChange={(e) => onChange({ question: e.target.value })} />
      </Field>
      <Field label="Answer" error={errors.answer} hint="A blank line starts a new paragraph.">
        <TextArea rows={5} maxLength={2000} value={values.answer} onChange={(e) => onChange({ answer: e.target.value })} />
      </Field>
      <Field label="Section">
        <Select value={values.section} onChange={(e) => onChange({ section: e.target.value as FaqSection })}>
          {FAQ_SECTIONS.map((key) => (
            <option key={key} value={key}>
              {names[key]}
            </option>
          ))}
        </Select>
      </Field>
    </>
  )
}

/* One question and answer as an inline editor. Save is only on while this row has
   changes, so the owner can see at a glance which rows are unsaved. */
export function FaqEditor({
  item,
  names,
  busy,
  onSave,
  onShown,
  onDelete,
  onDirtyChange,
}: {
  item: AdminFaq
  names: SectionNames
  busy: boolean
  onSave: (patch: Record<string, unknown>) => Promise<void>
  onShown: (next: boolean) => void
  onDelete: () => void
  onDirtyChange?: DirtyReporter
}) {
  const [values, setValues] = useState<Values>(() => fromItem(item))
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const dirty = Object.keys(changedFields(values, item)).length > 0
  useReportDirty(item.id, dirty, onDirtyChange)

  const change = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }))
    setJustSaved(false)
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    setError('')
    if (Object.keys(found).length > 0) return
    const patch = changedFields(values, item)
    if (Object.keys(patch).length === 0) return
    setSaving(true)
    try {
      await onSave(patch)
      setJustSaved(true)
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-5">
      <FaqFields values={values} errors={errors} names={names} onChange={change} />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <ShowOnSiteToggle checked={item.status === 'published'} disabled={busy || saving} onChange={onShown} />
        <div className="flex items-center gap-6">
          {justSaved && (
            <span role="status" className="text-[14px] text-ink">
              Saved
            </span>
          )}
          <button
            type="submit"
            disabled={!dirty || saving}
            className="min-h-11 border border-charcoal px-5 py-3 text-[11px] uppercase tracking-[0.25em] text-charcoal transition-colors hover:bg-ivory-deep disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="min-h-11 text-[14px] text-warm-gray-deep underline underline-offset-4 hover:text-charcoal"
          >
            Delete
            <span className="sr-only"> question: {item.question}</span>
          </button>
        </div>
      </div>
    </form>
  )
}

/* The "new question" row, opened from the section it will sit in. */
export function NewFaqForm({
  section,
  names,
  onCreate,
  onDone,
  onDirtyChange,
}: {
  section: FaqSection
  names: SectionNames
  onCreate: (body: object) => Promise<unknown>
  onDone: () => void
  onDirtyChange?: DirtyReporter
}) {
  const [values, setValues] = useState<Values>({ question: '', answer: '', section })
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // Anything typed counts until it's added (the form then closes) or cancelled.
  useReportDirty('new', !saving && Boolean(values.question.trim() || values.answer.trim()), onDirtyChange)

  async function add(e: FormEvent) {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    setError('')
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      await onCreate({ ...payload(values), status: 'draft' })
      onDone()
    } catch (err) {
      setError(messageFor(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={add} noValidate className="flex flex-col gap-5">
      <div>
        <h3 className="text-[24px] leading-tight">New question</h3>
        <p className="mt-2 text-[14px] text-ink">It starts hidden. Turn on Show on website when you’re ready.</p>
      </div>
      <FaqFields
        values={values}
        errors={errors}
        names={names}
        onChange={(patch) => setValues((v) => ({ ...v, ...patch }))}
        autoFocus
      />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onDone}
          disabled={saving}
          className="min-h-11 border border-warm-gray px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-charcoal transition-colors hover:bg-ivory-deep disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 bg-charcoal px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-ivory disabled:opacity-50"
        >
          {saving ? 'Adding…' : 'Add question'}
        </button>
      </div>
    </form>
  )
}
