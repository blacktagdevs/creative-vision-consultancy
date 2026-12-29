import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Service } from '~/lib/api'
import { isCalm } from '~/lib/motion'

// The services page's section menu. It sits under the page title, then stays
// under the header while the services scroll by, marking the one on screen. It
// is built from her services, so it follows whatever she adds, renames or hides.
// Where the names don't fit on one line it slides sideways, keeping the marked
// one in view.
export function ServiceNav({ groups }: { groups: { label: string; services: Service[] }[] }) {
  const [current, setCurrent] = useState('')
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

  return (
    <nav aria-label="Services on this page" className="sticky top-[var(--nav-h)] z-20 border-b border-line bg-ivory/95 backdrop-blur-sm">
      <div ref={strip} className="relative overflow-x-auto [mask-image:linear-gradient(90deg,transparent,#000_20px,#000_calc(100%-20px),transparent)] [scrollbar-width:none]">
        <div className="mx-auto flex w-max items-center px-4 sm:px-8">
          {groups.map((g, i) => (
            <ul key={g.label} aria-label={g.label} className={`flex ${i > 0 ? 'ml-3 border-l border-line pl-3' : ''}`}>
              {g.services.map((s) => {
                const on = s.slug === current
                return (
                  <li key={s.id}>
                    <Link
                      to={`#${s.slug}`}
                      aria-current={on ? 'true' : undefined}
                      className={`flex min-h-12 items-center whitespace-nowrap px-3 text-[13px] transition-colors hover:text-charcoal ${
                        on ? 'text-charcoal shadow-[inset_0_-2px_0_var(--color-rose-deep)]' : 'text-warm-gray-deep'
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
  )
}

/** "Wedding Day Management (Month-of Coordination)" → "Wedding Day Management". The full name heads its section. */
const shortName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, '') || name
