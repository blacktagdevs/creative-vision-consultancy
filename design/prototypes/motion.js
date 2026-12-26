// The whole motion layer: no library, about 2 KB. On the live site this becomes
// one <Reveal> component and one useScrollProgress hook.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
if (!calm) document.documentElement.classList.add('m')
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))

// Wrap each word so a heading can rise line by line. Text stays real text.
function split(el) {
  const walk = (node) => {
    for (const c of [...node.childNodes]) {
      if (c.nodeType === 1) { walk(c); continue }
      if (c.nodeType !== 3) continue
      const out = document.createDocumentFragment()
      for (const part of c.data.split(/(\s+)/)) {
        if (!part) continue
        if (/^\s+$/.test(part)) { out.append(' '); continue }
        const w = document.createElement('span'), i = document.createElement('span')
        w.className = 'wd'; i.textContent = part; w.append(i); out.append(w)
      }
      c.replaceWith(out)
    }
  }
  walk(el)
}
function numberLines(el) {
  let line = -1, top = -1e9
  for (const w of el.querySelectorAll('.wd')) {
    if (w.offsetTop > top + 8) { line++; top = w.offsetTop }
    w.style.setProperty('--l', line)
  }
}

const seen = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
// clip-path hides a wipe from the observer, so its parent is watched instead.
const wipes = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) {
    e.target.querySelectorAll(':scope > .wipe').forEach((w) => w.classList.add('in'))
    wipes.unobserve(e.target)
  }
}, { threshold: 0.15 })

function watch(root = document) {
  root.querySelectorAll('[data-lines]').forEach((el) => { split(el); numberLines(el); seen.observe(el) })
  root.querySelectorAll('[data-r]').forEach((el) => seen.observe(el))
  root.querySelectorAll('.wipe').forEach((el) => wipes.observe(el.parentElement))
}

// Scroll-linked values, eased a little so a mouse wheel doesn't look stepped.
const tracks = []
function track(el, fn) { tracks.push({ el, fn, now: null }) }
let running = false
function frame() {
  let busy = false
  const vh = innerHeight
  for (const t of tracks) {
    const r = t.el.getBoundingClientRect()
    if (r.bottom < -vh || r.top > vh * 2) continue
    if (t.now === null) t.now = r.top
    const gap = r.top - t.now
    t.now = calm || Math.abs(gap) < 0.4 ? r.top : t.now + gap * 0.16
    if (t.now !== r.top) busy = true
    t.fn({ top: t.now, height: r.height, vh })
  }
  running = busy
  if (busy) requestAnimationFrame(frame)
}
const wake = () => { if (!running) { running = true; requestAnimationFrame(frame) } }
addEventListener('scroll', wake, { passive: true })
addEventListener('resize', wake)

// Drifts a photo inside its frame: <div data-drift="8"> is 8% of its height.
function drift() {
  if (calm) return
  document.querySelectorAll('[data-drift]').forEach((el) => {
    const amt = +el.dataset.drift
    track(el.parentElement, ({ top, height, vh }) => {
      const p = clamp((top + height) / (vh + height)) - 0.5
      el.style.transform = `translate3d(0,${(-p * amt).toFixed(2)}%,0) scale(${1 + Math.abs(amt) / 100})`
    })
  })
}
function start() { watch(); drift(); wake() }
;(document.fonts?.ready ?? Promise.resolve()).then(start)
