import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Field, Select } from '~/components/admin/Field'
import { Notice } from '~/components/admin/Notice'
import { messageFor } from '~/components/admin/service/errors'
import { ApiError, apiGet, apiPut } from '~/lib/admin/api'
import { useAdminContext } from '~/lib/admin/context'
import { useReportDirty, type DirtyReporter } from '~/lib/admin/dirty'
import type { AdminService, ListResponse } from '~/lib/admin/types'
import { sized } from '~/lib/image'
import { CATEGORY_LABEL, FALLBACK_IMAGES, serviceSummary } from '~/lib/services'

type Picks = (string | null)[]

/* The three service cards on the home page. She chooses which service each
   card shows; its name, wording and photo come from that service, so she
   changes those on the Services screen. All three save together, which lets
   her swap two cards in one go. */
export function ServiceCardsEditor({ onDirtyChange }: { onDirtyChange?: DirtyReporter }) {
  const { token, onUnauthorized } = useAdminContext()
  const [services, setServices] = useState<AdminService[] | null>(null)
  const [saved, setSaved] = useState<Picks>([null, null, null])
  const [picks, setPicks] = useState<Picks>([null, null, null])
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.all([
      apiGet<ListResponse<AdminService>>('/admin/services', token),
      apiGet<{ service_ids: Picks }>('/admin/home-features', token),
    ])
      .then(([list, features]) => {
        if (!alive) return
        setServices(list.items)
        setSaved(features.service_ids)
        setPicks(features.service_ids)
      })
      .catch((err) => {
        if (!alive) return
        if (err instanceof ApiError && err.status === 401) return onUnauthorized()
        setLoadError('Could not load the service cards. Try refreshing the page.')
      })
    return () => {
      alive = false
    }
  }, [token, onUnauthorized])

  const dirty = picks.some((id, i) => id !== saved[i])
  useReportDirty('service-cards', dirty, onDirtyChange)

  const byId = new Map((services ?? []).map((s) => [s.id, s]))
  const published = (services ?? []).filter((s) => s.status === 'published')
  const complete = picks.every((id) => id && byId.get(id)?.status === 'published')

  function choose(slot: number, id: string) {
    setPicks((p) => p.map((v, i) => (i === slot ? id || null : v)))
    setJustSaved(false)
    setError('')
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!complete) return setError('Pick a service for every card.')
    setSaving(true)
    setError('')
    try {
      const res = await apiPut<{ service_ids: Picks }>('/admin/home-features', { service_ids: picks }, token)
      setSaved(res.service_ids)
      setPicks(res.service_ids)
      setJustSaved(true)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onUnauthorized()
      setError(messageFor(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="service-cards" className="border border-line bg-ivory p-5 md:p-8">
      <h2 id="service-cards" className="text-[28px] leading-tight">
        Services
      </h2>
      <p className="mt-2 text-[14px] text-warm-gray-deep">
        The three cards further down the page. Choose which of your services each one shows. A card uses that
        service’s name, the first paragraph of its description, and its photo, so you change those on the{' '}
        <Link to="/admin/services" className="underline underline-offset-4 hover:text-charcoal">
          Services
        </Link>{' '}
        screen.
      </p>

      {loadError && (
        <div className="mt-6">
          <Notice tone="error">{loadError}</Notice>
        </div>
      )}
      {!services && !loadError && <p className="mt-6 text-[14px] text-warm-gray-deep">Loading…</p>}

      {services && (
        <form onSubmit={save} noValidate className="mt-8 flex flex-col gap-8">
          {published.length < 3 && (
            <Notice tone="info">
              Only {published.length} of your services {published.length === 1 ? 'is' : 'are'} showing on the website.
              Show at least three to fill every card.
            </Notice>
          )}

          <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
            {picks.map((id, slot) => {
              const service = id ? byId.get(id) : undefined
              const hiddenNow = saved[slot] !== null && saved[slot] === id && service?.status !== 'published'
              const missing = saved[slot] === null && id === null
              const image = service?.image_url
                ? sized(service.image_url, 'thumb')
                : FALLBACK_IMAGES[slot % FALLBACK_IMAGES.length].src
              return (
                <li key={slot} className="flex flex-col gap-4">
                  <Field label={`Card ${slot + 1}`}>
                    <Select value={id ?? ''} onChange={(e) => choose(slot, e.target.value)} disabled={saving}>
                      <option value="">Choose a service…</option>
                      {(['wedding', 'social_corporate'] as const).map((cat) => (
                        <optgroup key={cat} label={CATEGORY_LABEL[cat]}>
                          {services
                            .filter((s) => s.category === cat)
                            .map((s) => {
                              const onCard = picks.findIndex((p, i) => p === s.id && i !== slot)
                              const note =
                                s.status !== 'published' ? ' (hidden on website)' : onCard >= 0 ? ` (on card ${onCard + 1})` : ''
                              return (
                                <option key={s.id} value={s.id} disabled={s.status !== 'published' || onCard >= 0}>
                                  {s.name}
                                  {note}
                                </option>
                              )
                            })}
                        </optgroup>
                      ))}
                    </Select>
                  </Field>

                  {(hiddenNow || missing) && (
                    <Notice tone="info">
                      {missing
                        ? 'This card is empty, so the website leaves it out. Choose a service for it.'
                        : 'This card is hidden on the website because its service is hidden. Show the service again or choose another.'}
                    </Notice>
                  )}

                  {service && (
                    <div aria-hidden className="flex flex-col gap-2">
                      <img src={image} alt="" className="aspect-[3/4] w-full object-cover" />
                      <p className="display text-[20px] leading-tight text-charcoal">{service.name}</p>
                      <p className="line-clamp-3 text-[13px] leading-relaxed text-warm-gray-deep">{serviceSummary(service)}</p>
                    </div>
                  )}
                </li>
              )
            })}
          </ol>

          {error && <Notice tone="error">{error}</Notice>}
          {justSaved && <Notice tone="success">Saved</Notice>}
          <div>
            <button
              type="submit"
              disabled={!dirty || saving}
              className="min-h-11 bg-charcoal px-8 py-4 text-[11px] uppercase tracking-[0.25em] text-ivory disabled:opacity-40"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
