import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Service } from '~/lib/api'
import { isCalm } from '~/lib/motion'

// The services page's section menu. It sits under the page title, then stays
// under the header while the services scroll by, marking the one on screen. It
// is built from her services, so it follows whatever she adds, renames or hides.
// A band in the client's neutral, so it stands apart from the pale page and header.
//
// On a wide screen it's one line of links. Phones and tablets can't fit them,
// so there the band is a button naming the service on screen, and a tap drops
// down the whole list, the way the site's main menu does.
export function ServiceNav({ groups }: { groups: { label: string; services: Service[] }[] }) {
  const [current, setCurrent] = useState('')
  const [open, setOpen] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const slugs = groups.flatMap((g) => g.services.map((s) => s.slug)).join(' ')

  // The service being read: the last one whose top has passed the upper part of
  // the screen.
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const line = window.innerHeight * 0.4
      let found = ''
      for (const slug of slugs.split(' ')) {
        const el = document.getElementById(slug)
        if (el && el.getBoundingClientRect().top <= line) found = slug
      }
      setCurrent(found)
    }
    const queue = () => {
      frame ||= requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [slugs])

  useEffect(() => {
    const box = strip.current
    if (!box) return
    const link = box.querySelector<HTMLElement>('[aria-current]')
    const left = link ? link.offsetLeft + link.offsetWidth / 2 - box.clientWidth / 2 : 0
    box.scrollTo({ left, behavior: isCalm() ? 'auto' : 'smooth' })
  }, [current])

  // A tap anywhere else, or Escape, closes the list.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      nav.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = () => {
    // Before the band has reached the header there's little room below it, so
    // bring it up there first and the whole list fits.
    const el = nav.current
    if (!open && el) {
      const gap = el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).top)
      if (gap > 1) window.scrollBy({ top: gap, behavior: isCalm() ? 'auto' : 'smooth' })
    }
    setOpen(!open)
  }

  const reading = groups.flatMap((g) => g.services).find((s) => s.slug === current)

  return (
    <>
      {/* Takes the tap that closes the list, so it doesn't also press what's behind. */}
      {open && <div className="fixed inset-0 z-10 xl:hidden" aria-hidden />}
      <nav ref={nav} aria-label="Services on this page" className="sticky top-[var(--nav-h)] z-20 bg-sand">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="service-list"
          onClick={toggle}
          className="gutter flex min-h-14 w-full items-center justify-between gap-4 text-left text-[15px] focus-visible:outline-charcoal focus-visible:outline-offset-[-6px] xl:hidden"
        >
          <span className="truncate">
            {reading && <span className="sr-only">Jump to a service. Now showing: </span>}
            {reading ? shortName(reading.name) : 'Jump to a service'}
          </span>
          <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
            <path d="m2 5.5 6 6 6-6" />
          </svg>
        </button>
        {open && (
          <div
            id="service-list"
            className="gutter absolute inset-x-0 top-full grid max-h-[calc(100svh-var(--nav-h)-56px)] gap-x-10 gap-y-4 overflow-y-auto overscroll-contain border-t border-charcoal/15 bg-sand pb-6 pt-4 sm:grid-cols-2 xl:hidden"
          >
            {groups.map((g) => (
              <div key={g.label}>
                <p className="py-1.5 text-[11px] uppercase tracking-[0.22em] text-charcoal/80">{g.label}</p>
                <ul aria-label={g.label}>
                  {g.services.map((s) => {
                    const on = s.slug === current
                    return (
                      <li key={s.id}>
                        <Link
                          to={`#${s.slug}`}
                          aria-current={on ? 'true' : undefined}
                          onClick={() => setOpen(false)}
                          className={`-mx-3 flex min-h-11 items-center px-3 py-2 text-[16px] leading-snug focus-visible:outline-charcoal focus-visible:outline-offset-[-4px] ${
                            on ? 'bg-ivory text-charcoal' : ''
                          }`}
                        >
                          {shortName(s.name)}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
        <div ref={strip} className="relative hidden overflow-x-auto xl:block [mask-image:linear-gradient(90deg,transparent,#000_20px,#000_calc(100%-20px),transparent)] [scrollbar-width:none]">
          <div className="mx-auto flex w-max items-center px-4 sm:px-8">
            {groups.map((g, i) => (
              <ul key={g.label} aria-label={g.label} className={`flex ${i > 0 ? 'ml-4 border-l border-charcoal/25 pl-4' : ''}`}>
                {g.services.map((s) => {
                  const on = s.slug === current
                  return (
                    <li key={s.id}>
                      <Link
                        to={`#${s.slug}`}
                        aria-current={on ? 'true' : undefined}
                        className={`flex min-h-14 items-center whitespace-nowrap px-3 text-[14px] transition-colors focus-visible:outline-charcoal focus-visible:outline-offset-[-6px] ${
                          on ? 'bg-ivory text-charcoal' : 'hover:bg-ivory/40'
                        }`}
                      >
                        {shortName(s.name)}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ))}
          </div>
        </div>
      </nav>
    </>
  )
}

/** "Wedding Day Management (Month-of Coordination)" → "Wedding Day Management". The full name heads its section. */
const shortName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, '') || name
