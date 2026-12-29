// Which look this build has. Set at build time with VITE_DESIGN:
//   unset    the site as it has been
//   quiet    the same layouts with motion, and the living gallery
// Only the public pages change; the admin looks the same in both.
export const MOTION = import.meta.env.VITE_DESIGN === 'quiet'
