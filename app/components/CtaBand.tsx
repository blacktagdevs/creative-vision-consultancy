import { useRef } from 'react'
import { Link } from 'react-router'
import { lines, rise, Words } from '~/components/Motion'
import { FOCUS } from '~/lib/design'
import { clamp, smooth, useTrack } from '~/lib/motion'

export function CtaBand({ title = 'Let’s create something unforgettable.' }: { title?: string }) {
  return (
    <section
      className={`gutter relative overflow-hidden bg-charcoal text-center text-ivory ${FOCUS ? 'py-32 sm:py-52' : 'py-16 sm:py-24'}`}
    >
      {FOCUS && <Arch />}
      <h2 className="relative mx-auto mb-8 max-w-[18ch] text-[clamp(38px,5vw,68px)] leading-[1.1]" {...lines()}>
        <Words>{title}</Words>
      </h2>
      <div className="relative" {...rise(300)}>
        <Link to="/inquire" className="btn-outline border-ivory [--fill:var(--color-ivory)] hover:bg-ivory hover:text-charcoal">
          Begin Your Inquiry
        </Link>
      </div>
    </section>
  )
}

// Into focus: her ring arch, drawn as the closing section arrives.
function Arch() {
  const box = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  useTrack(box, ({ top, vh }) => {
    const p = clamp((vh - top) / (vh * 0.95))
    ;[...(svg.current?.children ?? [])].forEach((c, i) => {
      ;(c as SVGElement).style.strokeDashoffset = String(1 - smooth(clamp(p * 1.7 - i * 0.13)))
    })
  })
  return (
    <div ref={box} className="absolute inset-0" aria-hidden>
      <svg
        ref={svg}
        className="rings absolute left-1/2 top-1/2 aspect-square w-[max(1300px,120vw)] -translate-x-1/2 -translate-y-1/2 opacity-60"
        viewBox="0 0 1000 1000"
        strokeWidth="0.75"
      >
        {[170, 235, 300, 365, 430, 495].map((r, i) => (
          <circle key={r} cx="500" cy="500" r={r} pathLength="1" strokeDasharray="1" transform={`rotate(${-90 + i * 28} 500 500)`} />
        ))}
      </svg>
    </div>
  )
}
