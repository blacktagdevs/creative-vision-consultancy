// Turns build/client into the folder GitHub Pages serves.
//
// With a base path (the project URL, /creative-vision-consultancy/), React
// Router writes the prerendered pages one level down, in build/client/<base>/,
// while Vite leaves assets/, images/ and the SPA fallback at build/client/.
// Every URL already carries the base, and Pages serves the uploaded folder AT
// the base, so the pages just need lifting up beside the assets.
//
// GitHub Pages has no rewrite rules, so 404.html is a copy of the SPA
// fallback: /admin and any other path that wasn't prerendered loads the app,
// and React Router takes it from there (a real miss renders the site's 404).
//
// It also writes robots.txt and sitemap.xml. The sitemap lists exactly the
// pages this build prerendered, so published galleries come and go with it.
import { cpSync, existsSync, readdirSync, rmSync, copyFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

// The live domain; keep in step with SITE.url in app/lib/site.ts.
const SITE_URL = 'https://www.cvconsultancy.co'

const out = 'build/client'
const base = (process.env.BASE_PATH || '/').replace(/^\/|\/$/g, '')

if (base) {
  const nested = join(out, base)
  if (!existsSync(nested)) throw new Error(`Expected prerendered pages in ${nested}`)
  cpSync(nested, out, { recursive: true })
  rmSync(nested, { recursive: true })
}

copyFileSync(join(out, '__spa-fallback.html'), join(out, '404.html'))
// Skip Jekyll so files starting with "_" (like _root.data) are served as-is.
writeFileSync(join(out, '.nojekyll'), '')

// Every prerendered page is a folder with an index.html (the root's is
// build/client/index.html). The admin is never prerendered, so it can't
// appear here; robots.txt asks crawlers to stay out of it anyway.
function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return pages(path)
    return entry.name === 'index.html' ? [relative(out, dir).split(sep).join('/')] : []
  })
}
const urls = pages(out)
  .map((p) => (p ? `${SITE_URL}/${p}/` : `${SITE_URL}/`))
  .sort()
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`
)
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
console.log(`Assembled ${out} for GitHub Pages (base: /${base}${base ? '/' : ''}); sitemap lists ${urls.length} pages`)
