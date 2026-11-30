import { useCallback, useEffect, useState } from 'react'

// For screens made of several small forms (testimonial rows, page sections):
// each form reports whether it has unsaved edits, and the screen warns before
// she leaves while any of them do (see UnsavedChangesGuard).

/** Tells the screen whether one form has unsaved edits. Pass a stable function: it's an effect dependency. */
export type DirtyReporter = (key: string, dirty: boolean) => void

/** In a form: reports `dirty` under `key` while mounted, and clears it on unmount. */
export function useReportDirty(key: string, dirty: boolean, report?: DirtyReporter) {
  useEffect(() => report?.(key, dirty), [key, dirty, report])
  useEffect(() => () => report?.(key, false), [key, report])
}

/** In the screen: which forms have unsaved edits, and the reporter to hand them. */
export function useUnsavedForms() {
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set())
  const report: DirtyReporter = useCallback((key, dirty) => {
    setUnsaved((prev) => {
      if (prev.has(key) === dirty) return prev
      const next = new Set(prev)
      if (dirty) next.add(key)
      else next.delete(key)
      return next
    })
  }, [])
  return { anyUnsaved: unsaved.size > 0, report }
}
