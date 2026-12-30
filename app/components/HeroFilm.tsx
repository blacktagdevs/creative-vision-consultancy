import { useEffect, useRef, useState } from 'react'
import { asset } from '~/lib/asset'
import { isCalm } from '~/lib/motion'

// The home page's opening film: one clip that fills the screen, cut wide for
// computers and upright for phones and upright tablets. Silent loops of 2 to 3
// MB, kept in public/video with a still of the first frame. To change one,
// replace its .mp4 (H.264, no sound; wide 1440 x 808, tall 720 x 1280) and its
// .webp still, then run scripts/hero-loops.sh.
const ALT = 'A bride and groom beside a lake, her veil lifting in the wind'
const UPRIGHT = '(max-width: 767.98px), (orientation: portrait)'

const film = (name: string) => asset(`/video/${name}.mp4`)
const loop = (name: string) => asset(`/video/${name}-loop.webp`)
const still = (name: string) => asset(`/video/${name}.webp`)

export function HeroFilm() {
  // The still is in the page from the start; the clip is chosen in the browser,
  // so nobody downloads the one they don't see. Visitors who ask for less
  // motion, or less data, keep the still.
  const [clip, setClip] = useState<'wide' | 'tall' | null>(null)
  useEffect(() => {
    const data = (navigator as { connection?: { saveData?: boolean } }).connection
    if (isCalm() || data?.saveData) return
    const upright = window.matchMedia(UPRIGHT)
    const choose = () => setClip(upright.matches ? 'tall' : 'wide')
    choose()
    upright.addEventListener('change', choose)
    return () => upright.removeEventListener('change', choose)
  }, [])

  return (
    <div className="arrive relative h-full w-full">
      <picture>
        <source media={UPRIGHT} srcSet={still('tall')} />
        <img src={still('wide')} alt={ALT} className="h-full w-full object-cover" fetchPriority="high" />
      </picture>
      {clip && <Clip key={clip} name={clip} />}
    </div>
  )
}

// Stays invisible over its still until it is really playing. Safari won't start
// a video by itself when an iPhone or Mac is saving battery (Low Power Mode), or
// when its owner has turned autoplay off. Then the clip is shown as a moving
// image instead, which isn't held back; it's only downloaded in that case. The
// next tap or key press, or coming back to the page, tries the video again.
function Clip({ name }: { name: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [moving, setMoving] = useState(false)
  useEffect(() => {
    const video = ref.current
    if (!video) return
    video.muted = true // React leaves this out of the markup; autoplay needs it
    let visible = false
    const start = () => {
      if (!visible || !video.paused) return
      video.play().catch((err: Error) => {
        if (err.name === 'NotAllowedError') setBlocked(true)
      })
    }
    // Rest while the hero is scrolled out of sight.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
      else video.pause()
    })
    seen.observe(video)
    const again = ['touchend', 'click', 'keydown', 'pageshow', 'visibilitychange']
    again.forEach((name) => window.addEventListener(name, start))
    return () => {
      seen.disconnect()
      again.forEach((name) => window.removeEventListener(name, start))
    }
  }, [])
  const fill = 'absolute inset-0 h-full w-full object-cover'
  return (
    <>
      {blocked && !playing && (
        <img src={loop(name)} alt="" onLoad={() => setMoving(true)} className={`${fill} ${moving ? '' : 'opacity-0'}`} />
      )}
      <video
        ref={ref}
        src={film(name)}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setPlaying(true)}
        className={`${fill} ${playing ? '' : 'opacity-0'}`}
      />
    </>
  )
}
