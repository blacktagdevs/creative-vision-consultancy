// The motion layer: reveals as things come into view, and values that follow
// the scroll. No library. The hidden start states live in app/motion.css and
// apply only while <html> has the class "m", which root.tsx sets before first
// paint and never sets for visitors who ask for reduced motion.
import { useEffect, useRef, type RefObject } from 'react'
import { MOTION } from './design'

export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs in <head>. If the app never starts, everything is shown after 4s. */
export const MOTION_BOOT = `if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var h=document.documentElement;h.classList.add('m');setTimeout(function(){window.__cvc||h.classList.remove('m')},4000)}`

// Which line each word of a heading landed on, so lines rise one after another.
function numberLines(el: Element) {
  let line = -1
  let top = -Infinity
  el.querySelectorAll<HTMLElement>('.wd').forEach((w) => {
    if (w.offsetTop > top + 8) {
      line++
      top = w.offsetTop
    }
    w.style.setProperty('--l', String(line))
  })
}

/**
 * Marks [data-r], [data-lines] and .wipe elements inside `root` with data-in
 * the first time they're seen. An attribute rather than a class, so React
 * re-rendering a className can't hide something that has already appeared.
 */
export function useReveals(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current
    ;(window as unknown as { __cvc?: boolean }).__cvc = true
    if (!MOTION || !el || isCalm()) return

    const known = new WeakSet<Element>()
    const show = (target: Element) => {
      if (target.matches('[data-r], [data-lines]')) target.setAttribute('data-in', '')
      target.querySelectorAll(':scope > .wipe').forEach((w) => w.setAttribute('data-in', ''))
    }
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Already scrolled past (a restored scroll position) counts as seen.
          if (!e.isIntersecting && e.boundingClientRect.bottom > 0) continue
          show(e.target)
          seen.unobserve(e.target)
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    )
    const watch = (target: Element | null) => {
      if (!target || known.has(target)) return
      known.add(target)
      seen.observe(target)
    }
    const scan = () => {
      el.querySelectorAll('[data-lines]').forEach((h) => {
        if (!known.has(h)) numberLines(h)
        watch(h)
      })
      el.querySelectorAll('[data-r]').forEach(watch)
      // clip-path hides a wipe from the observer, so its parent is watched.
      el.querySelectorAll('.wipe').forEach((w) => watch(w.parentElement))
    }

    let live = true
    const changes = new MutationObserver(scan)
    const start = () => {
      if (!live) return
      scan()
      changes.observe(el, { childList: true, subtree: true })
    }
    // Lines are measured, so wait for the heading font (but not for long).
    Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 800))]).then(start, start)
    return () => {
      live = false
      seen.disconnect()
      changes.disconnect()
    }
  }, [root])
}

// ---- Scroll-linked values ----

export interface Box {
  top: number
  height: number
  vh: number
}
interface Track {
  el: HTMLElement
  fn: (box: Box) => void
  now: number | null
}
const tracks = new Set<Track>()
let running = false

// Eased a little, so a mouse wheel's jumps don't look stepped.
function frame() {
  let busy = false
  const vh = window.innerHeight
  const calm = isCalm()
  for (const t of tracks) {
    const r = t.el.getBoundingClientRect()
    if (r.bottom < -vh || r.top > vh * 2) continue
    t.now ??= r.top
    const gap = r.top - t.now
    t.now = calm || Math.abs(gap) < 0.4 ? r.top : t.now + gap * 0.16
    if (t.now !== r.top) busy = true
    t.fn({ top: t.now, height: r.height, vh })
  }
  running = busy
  if (busy) requestAnimationFrame(frame)
}
function wake() {
  if (running) return
  running = true
  requestAnimationFrame(frame)
}

/**
 * Calls `fn` with the element's position whenever the page scrolls or resizes.
 * Skipped for reduced motion unless `always` is set.
 */
export function useTrack(ref: RefObject<HTMLElement | null>, fn: (box: Box) => void, always = false) {
  const latest = useRef(fn)
  latest.current = fn
  useEffect(() => {
    const el = ref.current
    if (!MOTION || !el || (!always && isCalm())) return
    const track: Track = { el, fn: (box) => latest.current(box), now: null }
    if (tracks.size === 0) {
      window.addEventListener('scroll', wake, { passive: true })
      window.addEventListener('resize', wake)
    }
    tracks.add(track)
    wake()
    return () => {
      tracks.delete(track)
      if (tracks.size === 0) {
        window.removeEventListener('scroll', wake)
        window.removeEventListener('resize', wake)
      }
    }
  }, [ref, always])
}
