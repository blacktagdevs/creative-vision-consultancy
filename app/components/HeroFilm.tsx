import { useEffect, useRef, useState } from 'react'
import { asset } from '~/lib/asset'
import { isCalm } from '~/lib/motion'

// The home page's opening film: three upright clips side by side, or one filling
// the screen on phones and upright tablets. They're silent loops of about 2 MB
// in all, kept in public/video with a still of each one's first frame. To change
// a clip, replace its .mp4 (H.264, 720 x 1280, no sound) and its .webp still,
// then run scripts/hero-loops.sh.
const PANELS = [
  { name: 'left', alt: 'A bride and groom beside a lake, her veil lifting in the wind' },
  { name: 'middle', alt: 'The couple kissing beneath a floral arch as their bridesmaids applaud' },
  { name: 'right', alt: 'The couple reflected in a mirror framed with flowers and their wedding party' },
]
// Phones and upright tablets, where three strips would be too thin. The
// opposite of the md:landscape: classes below.
const ONE = '(max-width: 767.98px), (orientation: portrait)'
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='

const film = (name: string) => asset(`/video/${name}.mp4`)
const loop = (name: string) => asset(`/video/${name}-loop.webp`)
const still = (name: string) => asset(`/video/${name}.webp`)

export function HeroFilm() {
  // The stills are in the page from the start; the clips are chosen in the
  // browser, so a phone never downloads the three it doesn't show. Visitors who
  // ask for less motion, or less data, keep the stills.
  const [clips, setClips] = useState<string[]>([])
  useEffect(() => {
    const data = (navigator as { connection?: { saveData?: boolean } }).connection
    if (isCalm() || data?.saveData) return
    const one = window.matchMedia(ONE)
    const choose = () => setClips(one.matches ? ['tall'] : PANELS.map((p) => p.name))
    choose()
    one.addEventListener('change', choose)
    return () => one.removeEventListener('change', choose)
  }, [])

  return (
    <div className="arrive flex h-full w-full gap-1">
      {PANELS.map((p, i) => (
        <div key={p.name} className={`relative h-full min-w-0 flex-1 ${i ? 'hidden md:landscape:block' : ''}`}>
          <picture>
            <source media={ONE} srcSet={i ? NOTHING : still('tall')} />
            <img src={still(p.name)} alt={p.alt} className="h-full w-full object-cover" fetchPriority="high" />
          </picture>
          {clips[i] && <Clip key={clips[i]} name={clips[i]} />}
        </div>
      ))}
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
