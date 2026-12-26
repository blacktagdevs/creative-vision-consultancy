import { useCallback, useEffect, useRef, useState } from 'react'
import type { Photo } from '~/lib/api'
import { sized } from '~/lib/image'
import { isCalm } from '~/lib/motion'

/** The largest size of this shape that fits the viewer. */
const roomFor = (ratio: number) => ({ aspectRatio: ratio, width: `min(80vw, calc((100dvh - 110px) * ${ratio.toFixed(4)}))` })

// The photo viewer in the motion builds: a full-screen strip that slides, with
// the neighbouring photos in view at the edges. Swipe, scroll, arrow keys or
// buttons. A native <dialog>, like Lightbox, for focus and Escape.
export function FilmStrip({
  photos,
  index,
  title,
  onClose,
}: {
  photos: Photo[]
  index: number | null
  title: string
  onClose: () => void
}) {
  const box = useRef<HTMLDialogElement>(null)
  const film = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const open = index !== null

  const go = useCallback((n: number, behavior: ScrollBehavior) => {
    const f = film.current
    if (!f || !f.children.length) return
    const count = f.children.length
    const x = f.children[(n + count) % count] as HTMLElement
    f.scrollTo({ left: x.offsetLeft + x.offsetWidth / 2 - f.clientWidth / 2, behavior })
  }, [])
  const slide = (n: number) => go(n, isCalm() ? 'instant' : 'smooth')

  useEffect(() => {
    const d = box.current
    if (!d) return
    if (index === null) {
      if (d.open) d.close()
      return
    }
    if (!d.open) d.showModal()
    setAt(index)
    go(index, 'instant')
  }, [index, go])

  const mark = () => {
    const f = film.current
    if (!f) return
    const middle = f.scrollLeft + f.clientWidth / 2
    let best = 0
    let distance = Infinity
    ;[...f.children].forEach((c, i) => {
      const x = c as HTMLElement
      const d = Math.abs(x.offsetLeft + x.offsetWidth / 2 - middle)
      if (d < distance) {
        distance = d
        best = i
      }
    })
    setAt(best)
  }

  return (
    <dialog
      ref={box}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        e.preventDefault()
        slide(at + (e.key === 'ArrowRight' ? 1 : -1))
      }}
      aria-label={`${title} photos`}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-charcoal p-0 text-ivory backdrop:bg-black/60"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="gutter flex items-center justify-between py-2.5 text-[15px]">
            <span aria-live="polite">
              {at + 1} of {photos.length}
            </span>
            <span className="flex">
              {photos.length > 1 && (
                <>
                  <button type="button" onClick={() => slide(at - 1)} aria-label="Previous photo" className="min-h-11 min-w-11">
                    ←
                  </button>
                  <button type="button" onClick={() => slide(at + 1)} aria-label="Next photo" className="min-h-11 min-w-11">
                    →
                  </button>
                </>
              )}
              <button type="button" onClick={onClose} className="-mr-3 ml-3 min-h-11 px-3" autoFocus>
                Close
              </button>
            </span>
          </div>
          <div ref={film} onScroll={mark} className="film relative flex min-h-0 flex-1 gap-3 overflow-x-auto pb-6 sm:gap-5">
            {photos.map((p, i) => (
              <figure key={p.id} className={`grid h-full flex-none place-items-center ${i === at ? 'is' : ''}`}>
                <img
                  src={sized(p.image_url, 'large')}
                  alt={p.alt || `${title}, photo ${i + 1}`}
                  // Sized before it loads, so the strip opens on the right photo
                  // and doesn't shift under it.
                  style={p.width && p.height ? roomFor(p.width / p.height) : undefined}
                  onLoad={() => p.width === null && index !== null && go(index, 'instant')}
                  loading={Math.abs(i - at) < 3 ? 'eager' : 'lazy'}
                  className="h-auto max-h-[calc(100dvh-110px)] w-auto max-w-[80vw] object-contain"
                />
              </figure>
            ))}
          </div>
        </div>
      )}
    </dialog>
  )
}
