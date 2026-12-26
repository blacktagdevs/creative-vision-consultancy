import { useRef } from 'react'
import { Wipe } from '~/components/Motion'
import { FOCUS } from '~/lib/design'
import { clamp, mix, smooth, useTrack } from '~/lib/motion'

// A cropped photo. In the Quiet build it unveils from below; in Into focus it
// opens from a round window to the full frame as it scrolls into view.
export function Framed({
  image,
  className = '',
  eager = false,
}: {
  image: { src: string; alt: string } | null
  className?: string
  eager?: boolean
}) {
  const frame = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  useTrack(frame, ({ top, height, vh }) => {
    if (!FOCUS || !lens.current) return
    // Round while it enters; fully open by the time it's centred.
    const p = smooth(clamp((vh * 0.78 - top) / (vh * 0.3 + height * 0.35)))
    lens.current.style.clipPath = p >= 1 ? 'none' : `circle(${mix(38, 80, p).toFixed(2)}% at 50% 45%)`
  })
  if (!image) return <div className={className} />
  const photo = (
    <img src={image.src} alt={image.alt} className="h-full w-full object-cover" loading={eager ? 'eager' : 'lazy'} />
  )
  return (
    <div ref={frame} className={`overflow-hidden ${className}`}>
      {FOCUS ? (
        <div ref={lens} className="h-full">
          {photo}
        </div>
      ) : (
        <Wipe>{photo}</Wipe>
      )}
    </div>
  )
}
