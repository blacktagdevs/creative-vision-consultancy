// Which look this build has. Set at build time with VITE_DESIGN:
//   unset    the site as it has been
//   quiet    the same layouts with motion, and the living gallery
//   focus    "Into focus": its own home page, page headers and plum and lilac
//            palette, plus the same motion and living gallery
// Only the public pages change; the admin looks the same in all three.
export type Design = 'current' | 'quiet' | 'focus'

const wanted = import.meta.env.VITE_DESIGN
export const DESIGN: Design = wanted === 'quiet' || wanted === 'focus' ? wanted : 'current'
export const MOTION = DESIGN !== 'current'
export const FOCUS = DESIGN === 'focus'
