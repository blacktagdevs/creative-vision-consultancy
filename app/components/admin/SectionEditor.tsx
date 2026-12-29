import { useState, type FormEvent } from 'react'
import { Field, TextArea, TextInput } from '~/components/admin/Field'
import { ImageDropzone } from '~/components/admin/ImageDropzone'
import { Notice } from '~/components/admin/Notice'
import { messageFor } from '~/components/admin/service/errors'
import { ApiError, apiPatch } from '~/lib/admin/api'
import { useAdminContext } from '~/lib/admin/context'
import { useReportDirty, type DirtyReporter } from '~/lib/admin/dirty'
import type { AdminSection } from '~/lib/admin/types'
import { uploadImageFile } from '~/lib/admin/upload'
import { BUILT_IN, BUILT_IN_SECOND, hasPhoto } from '~/lib/sections'

// Mirror backend/src/lib/validation.js (FIELDS.sections).
type Point = { title: string; text: string }
type Values = {
  eyebrow: string
  title: string
  body: string
  image_url: string | null
  image_alt: string
  image2_url: string | null
  image2_alt: string
  items: Point[]
}
type Errors = Partial<Record<string, string>>

const fromSection = (s: AdminSection): Values => ({
  eyebrow: s.eyebrow ?? '',
  title: s.title,
  body: s.body,
  image_url: s.image_url,
  image_alt: s.image_alt ?? '',
  image2_url: s.image2_url,
  image2_alt: s.image2_alt ?? '',
  items: s.items,
})

const trimmed = (items: Point[]) => items.map((p) => ({ title: p.title.trim(), text: p.text.trim() }))
const samePoints = (a: Point[], b: Point[]) =>
  a.length === b.length && a.every((p, i) => p.title === b[i].title && p.text === b[i].text)

/** Only the fields that differ from what's saved, in the API's shape. */
function changedFields(v: Values, saved: AdminSection): Record<string, unknown> {
  const next = {
    eyebrow: v.eyebrow.trim() || null,
    title: v.title.trim(),
    body: v.body.trim(),
    image_url: v.image_url,
    image_alt: v.image_alt.trim() || null,
    image2_url: v.image2_url,
    image2_alt: v.image2_alt.trim() || null,
  }
  const patch: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(next)) {
    if (value !== (saved[key as keyof AdminSection] ?? null)) patch[key] = value
  }
  const items = trimmed(v.items)
  if (!samePoints(items, saved.items)) patch.items = items
  return patch
}

/* One fixed page section. She can change every word and the photo, but not
   remove the section: a heading and text are required, and taking her photo
   away puts the site's original back rather than leaving a gap. */
export function SectionEditor({
  section,
  heading,
  where,
  onSaved,
  onDirtyChange,
}: {
  section: AdminSection
  /** What to call this section on the screen, e.g. "Our story". */
  heading: string
  /** Where it sits on the page, so she knows which one this is. */
  where: string
  onSaved: (next: AdminSection) => void
  onDirtyChange?: DirtyReporter
}) {
  const { token, onUnauthorized } = useAdminContext()
  const [values, setValues] = useState<Values>(() => fromSection(section))
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [uploads, setUploads] = useState(0)
  const uploading = uploads > 0
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const dirty = Object.keys(changedFields(values, section)).length > 0
  useReportDirty(section.key, dirty, onDirtyChange)
  const headingId = `section-${section.key}`
  // On the FAQ page only the opening has a small label.
  const hasLabel = !section.key.startsWith('faq_') || section.key === 'faq_header'
  const shortText = section.key.startsWith('faq_') || section.key.endsWith('_header')

  const change = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }))
    setJustSaved(false)
  }

  const changePoint = (index: number, patch: Partial<Point>) =>
    change({ items: values.items.map((p, i) => (i === index ? { ...p, ...patch } : p)) })
  const onUploading = (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1))

  async function save(e: FormEvent) {
    e.preventDefault()
    const found: Errors = {}
    if (!values.title.trim()) found.title = 'Add a heading.'
    if (!values.body.trim()) found.body = 'Add some text.'
    values.items.forEach((p, i) => {
      if (!p.title.trim()) found[`title${i}`] = 'Add a heading.'
      if (!p.text.trim()) found[`text${i}`] = 'Add some text.'
    })
    setErrors(found)
    setError('')
    if (Object.keys(found).length > 0) return
    const patch = changedFields(values, section)
    if (Object.keys(patch).length === 0) return
    setSaving(true)
    try {
      const next = await apiPatch<AdminSection>(`/admin/sections/${section.key}`, patch, token)
      onSaved(next)
      setValues(fromSection(next))
      setJustSaved(true)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onUnauthorized()
      setError(messageFor(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby={headingId} className="border border-line bg-ivory p-5 md:p-8">
      <h2 id={headingId} className="text-[28px] leading-tight">
        {heading}
      </h2>
      <p className="mt-2 text-[14px] text-warm-gray-deep">{where}</p>

      <form onSubmit={save} noValidate className="mt-8 flex flex-col gap-6">
        {hasLabel && (
          <Field label="Small label" hint="The short line above the heading. Leave blank to hide it.">
            <TextInput maxLength={80} value={values.eyebrow} onChange={(e) => change({ eyebrow: e.target.value })} />
          </Field>
        )}
        <Field label="Heading" error={errors.title}>
          <TextInput maxLength={120} value={values.title} onChange={(e) => change({ title: e.target.value })} />
        </Field>
        <Field label="Text" error={errors.body} hint="A blank line starts a new paragraph.">
          <TextArea rows={shortText ? 3 : 8} maxLength={2000} value={values.body} onChange={(e) => change({ body: e.target.value })} />
        </Field>

        {values.items.map((p, i) => (
          <fieldset key={i} className="flex flex-col gap-4 border-t border-line pt-6">
            <legend className="sr-only">Point {i + 1}</legend>
            <Field label={`Point ${i + 1} heading`} error={errors[`title${i}`]}>
              <TextInput maxLength={80} value={p.title} onChange={(e) => changePoint(i, { title: e.target.value })} />
            </Field>
            <Field label={`Point ${i + 1} text`} error={errors[`text${i}`]}>
              <TextArea rows={2} maxLength={300} value={p.text} onChange={(e) => changePoint(i, { text: e.target.value })} />
            </Field>
          </fieldset>
        ))}

        {hasPhoto(section.key) && (
          <SectionPhoto
            label={section.key === 'about_culture' ? 'Top photo' : 'Photo'}
            builtIn={BUILT_IN[section.key]}
            url={values.image_url}
            alt={values.image_alt}
            disabled={saving}
            onUploading={onUploading}
            onUrl={(image_url) => change({ image_url })}
            onAlt={(image_alt) => change({ image_alt })}
          />
        )}
        {section.key === 'about_culture' && (
          <SectionPhoto
            label="Bottom photo"
            builtIn={BUILT_IN_SECOND}
            url={values.image2_url}
            alt={values.image2_alt}
            disabled={saving}
            onUploading={onUploading}
            onUrl={(image2_url) => change({ image2_url })}
            onAlt={(image2_alt) => change({ image2_alt })}
          />
        )}

        {error && <Notice tone="error">{error}</Notice>}
        {justSaved && <Notice tone="success">Saved</Notice>}
        <div>
          <button
            type="submit"
            disabled={!dirty || saving || uploading}
            className="min-h-11 bg-charcoal px-8 py-4 text-[11px] uppercase tracking-[0.25em] text-ivory disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  )
}

/* One of a section's photos. Uploaded as soon as it's chosen, but only on the
   website once the section is saved. */
function SectionPhoto({
  label,
  builtIn,
  url,
  alt,
  disabled,
  onUploading,
  onUrl,
  onAlt,
}: {
  label: string
  /** What the website shows until she adds her own; null for the owner's portrait. */
  builtIn: { src: string } | null
  url: string | null
  alt: string
  disabled: boolean
  onUploading: (busy: boolean) => void
  onUrl: (url: string | null) => void
  onAlt: (alt: string) => void
}) {
  const { token, onUnauthorized } = useAdminContext()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function add(files: File[]) {
    setBusy(true)
    onUploading(true)
    setError('')
    try {
      onUrl((await uploadImageFile(files[0], 'pages', token)).url)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onUnauthorized()
      setError(messageFor(err))
    } finally {
      setBusy(false)
      onUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[14px] text-charcoal">{label}</p>
      {!url && (
        <div className="flex items-center gap-4 text-[14px] text-ink">
          {builtIn ? (
            <>
              <img src={builtIn.src} alt="" className="h-20 w-16 shrink-0 object-cover" />
              <span>The website shows this original photo until you add your own.</span>
            </>
          ) : (
            <span>The website shows a “Portrait coming soon” panel until you add a photo.</span>
          )}
        </div>
      )}
      <ImageDropzone previewUrl={url} busy={busy} disabled={disabled} onFiles={add} onReject={setError} onRemove={() => onUrl(null)} />
      {error && <Notice tone="error">{error}</Notice>}
      {url && (
        <Field label={`${label} description`} hint="Describes the photo for people who can’t see it. Leave blank to use the heading.">
          <TextInput maxLength={300} value={alt} onChange={(e) => onAlt(e.target.value)} />
        </Field>
      )}
    </div>
  )
}
