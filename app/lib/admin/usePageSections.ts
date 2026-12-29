import { useCallback, useEffect, useState } from 'react'
import { ApiError, apiGet } from './api'
import { useAdminContext } from './context'
import type { AdminSection } from './types'

/** Every page's fixed sections, for the screens that edit them. `sections` is null until loaded. */
export function usePageSections() {
  const { token, onUnauthorized } = useAdminContext()
  const [sections, setSections] = useState<AdminSection[] | null>(null)
  const [error, setError] = useState('')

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

  /** Puts a section just saved in place of the old one. */
  const replace = useCallback(
    (next: AdminSection) => setSections((list) => list?.map((s) => (s.key === next.key ? next : s)) ?? null),
    []
  )
  return { sections, error, replace }
}
