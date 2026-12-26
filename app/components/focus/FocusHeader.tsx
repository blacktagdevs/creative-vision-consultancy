import { useRef } from 'react'
import { lines, rise, Words } from '~/components/Motion'
import type { PageHeaderProps } from '~/components/PageHeader'
import { clamp, mix, useTrack } from '~/lib/motion'

// Into focus, inner pages: the home page's round window again, smaller, hanging
// off the edge of a plum block. It widens slightly as the page scrolls away.
export function FocusHeader({ title, lede, image }: PageHeaderProps) {
  const section = useRef<HTMLElement>(null)
  const photo = useRef<HTMLDivElement>(null)
  useTrack(section, ({ top, height }) => {
    const p = clamp(-top / height)
    if (photo.current) photo.current.style.transform = `translate3d(0,${(p * 60).toFixed(1)}px,0) scale(${mix(1, 1.1, p).toFixed(3)})`
  })
  return (
    <section
      ref={section}
      data-hero
      className="gutter relative grid min-h-[min(640px,82svh)] items-end gap-10 overflow-hidden bg-charcoal pb-12 pt-28 text-white md:grid-cols-[minmax(0,1fr)_auto] md:pb-20 md:pt-32"
    >
      <div className="relative z-10 max-md:order-2">
        <h1 className="text-[clamp(60px,10vw,160px)] leading-[0.95]" {...lines(100)}>
          <Words>{title}</Words>
        </h1>
        {lede && (
          <p className="mt-7 max-w-[46ch] text-[17px] leading-[1.7] text-white/85" {...rise(350)}>
            {lede}
          </p>
        )}
      </div>
      {image && (
        <div className="relative aspect-square w-[min(58vw,300px)] self-center max-md:ml-auto md:mr-[4vw] md:w-[clamp(260px,31vw,460px)]">
          <svg strokeWidth="0.22" className="rings draw absolute -inset-[20%] h-[140%] w-[140%]" viewBox="0 0 140 140" aria-hidden>
            {[54, 60, 67].map((r) => (
              <circle key={r} cx="70" cy="70" r={r} pathLength="1" />
            ))}
          </svg>
          <div className="relative h-full overflow-hidden rounded-full">
            <div ref={photo} className="h-full">
              <img src={image.src} alt={image.alt} className="arrive h-full w-full object-cover" fetchPriority="high" />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
