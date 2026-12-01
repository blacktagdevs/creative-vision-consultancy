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
import { BUILT_IN } from '~/lib/sections'

// Mirror backend/src/lib/validation.js (FIELDS.sections).
type Values = { eyebrow: string; title: string; body: string; image_url: string | null; image_alt: string }
type Errors = Partial<Record<'title' | 'body', string>>

const fromSection = (s: AdminSection): Values => ({
  eyebrow: s.eyebrow ?? '',
  title: s.title,
  body: s.body,
  image_url: s.image_url,
  image_alt: s.image_alt ?? '',
})

/** Only the fields that differ from what's saved, in the API's shape. */
function changedFields(v: Values, saved: AdminSection): Record<string, unknown> {
  const next = {
    eyebrow: v.eyebrow.trim() || null,
    title: v.title.trim(),
    body: v.body.trim(),
    image_url: v.image_url,
    image_alt: v.image_alt.trim() || null,
  }
  const patch: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(next)) {
    if (value !== (saved[key as keyof AdminSection] ?? null)) patch[key] = value
  }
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
  const [photoError, setPhotoError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const dirty = Object.keys(changedFields(values, section)).length > 0
  useReportDirty(section.key, dirty, onDirtyChange)
  const builtIn = BUILT_IN[section.key]
  const headingId = `section-${section.key}`

  const change = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }))
    setJustSaved(false)
  }

  // Uploaded now, but only on the website once Save is pressed.
  async function addPhoto(files: File[]) {
    setUploading(true)
    setPhotoError('')
    try {
      const { url } = await uploadImageFile(files[0], 'pages', token)
      change({ image_url: url })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onUnauthorized()
      setPhotoError(messageFor(err))
    } finally {
      setUploading(false)
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const found: Errors = {}
    if (!values.title.trim()) found.title = 'Add a heading.'
    if (!values.body.trim()) found.body = 'Add some text.'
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
        <Field label="Small label" hint="The short line above the heading. Leave blank to hide it.">
          <TextInput maxLength={80} value={values.eyebrow} onChange={(e) => change({ eyebrow: e.target.value })} />
        </Field>
        <Field label="Heading" error={errors.title}>
          <TextInput maxLength={120} value={values.title} onChange={(e) => change({ title: e.target.value })} />
        </Field>
        <Field label="Text" error={errors.body} hint="A blank line starts a new paragraph.">
          <TextArea rows={8} maxLength={2000} value={values.body} onChange={(e) => change({ body: e.target.value })} />
        </Field>

        <div className="flex flex-col gap-4">
          <p className="text-[14px] text-charcoal">Photo</p>
          {!values.image_url && (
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
          <ImageDropzone
            previewUrl={values.image_url}
            busy={uploading}
            disabled={saving}
            onFiles={addPhoto}
            onReject={setPhotoError}
            onRemove={() => change({ image_url: null })}
          />
          {photoError && <Notice tone="error">{photoError}</Notice>}
          {values.image_url && (
            <Field label="Photo description" hint="Describes the photo for people who can’t see it. Leave blank to use the heading.">
              <TextInput maxLength={300} value={values.image_alt} onChange={(e) => change({ image_alt: e.target.value })} />
            </Field>
          )}
        </div>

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
