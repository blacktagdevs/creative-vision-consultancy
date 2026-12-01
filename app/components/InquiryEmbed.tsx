import { useEffect, useRef } from 'react'
import { INQUIRY } from '~/lib/site'

// The inquiry step. Which of the two shapes this takes is still being decided
// with the client: Dubsado's hosted form (the embed she sent) or a link to
// book a discovery call. Flip INQUIRY.mode in lib/site.ts.
export function InquiryEmbed() {
  if (INQUIRY.mode === 'discovery-call' && INQUIRY.discoveryCallUrl) {
    return (
      <div className="text-center">
        <a href={INQUIRY.discoveryCallUrl} className="btn-outline border-charcoal hover:bg-charcoal hover:text-ivory">
          Book a Discovery Call
        </a>
      </div>
    )
  }
  return <DubsadoForm />
}

const RESIZER_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/iframe-resizer/3.5.14/iframeResizer.min.js'

type Resizer = (opts: object, target: HTMLIFrameElement) => unknown

// Loads iframe-resizer once, however many times the visitor opens Inquire.
let resizerScript: Promise<Resizer | undefined> | null = null
function loadResizer(): Promise<Resizer | undefined> {
  const w = window as unknown as { iFrameResize?: Resizer }
  if (w.iFrameResize) return Promise.resolve(w.iFrameResize)
  resizerScript ??= new Promise((resolve) => {
    const s = document.createElement('script')
    s.src = RESIZER_SRC
    s.async = true
    s.onload = () => resolve(w.iFrameResize)
    s.onerror = () => {
      resizerScript = null // try again next time; the form still works at its minimum height
      resolve(undefined)
    }
    document.head.appendChild(s)
  })
  return resizerScript
}

function DubsadoForm() {
  const frame = useRef<HTMLIFrameElement>(null)

  // Dubsado's snippet: iframe-resizer grows the frame to fit the form, so the
  // page scrolls as one instead of a box scrolling inside it.
  //
  // The effect must return nothing but its cleanup. It used to return what
  // iFrameResize returns (an array), which React then called as the cleanup
  // when she left the page; on a second visit to Inquire, once the script was
  // already loaded, that threw and showed the "We hit a snag" page.
  useEffect(() => {
    const el = frame.current
    let left = false
    loadResizer().then((resize) => {
      if (!left && el && resize) resize({ checkOrigin: false }, el)
    })
    // Nothing else to tear down: the next visit's frame takes over the old one's
    // entry in the resizer (same id). This only stops a slow script load from
    // setting up a page the visitor has already left.
    return () => {
      left = true
    }
  }, [])

  return (
    <iframe
      ref={frame}
      id="dubsado-inquiry"
      title="Inquiry form"
      src={INQUIRY.dubsadoFormUrl}
      className="block min-h-[750px] w-full border-0"
      loading="lazy"
    />
  )
}
