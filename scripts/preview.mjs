// Serves build/client the way GitHub Pages will: under BASE_PATH, directories
// answer with their index.html, "/about" redirects to "/about/", and anything
// missing gets 404.html with a 404 status. Run after `npm run build`.
// Also serves the design previews on Railway (`npm start`), so every response
// asks search engines to leave it alone; the live site doesn't use this.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const root = 'build/client'
const base = `/${(process.env.BASE_PATH || '/').replace(/^\/|\/$/g, '')}/`.replace('//', '/')
const port = Number(process.env.PORT || 4173)
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.png': 'image/png', '.woff2': 'font/woff2',
  '.data': 'text/x-script', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
}

// Safari only plays a video from a server that will send it part of the file.
function send(res, file, status = 200, range) {
  const size = existsSync(file) ? statSync(file).size : 0
  const part = status === 200 && /^bytes=(\d+)-(\d*)$/.exec(range || '')
  const start = part ? Number(part[1]) : 0
  const end = part && part[2] ? Math.min(Number(part[2]), size - 1) : size - 1
  if (part && start > end) return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end()
  createReadStream(file, part ? { start, end } : {})
    .on('open', function () {
      res.writeHead(part ? 206 : status, {
        'Accept-Ranges': 'bytes',
        ...(part && { 'Content-Range': `bytes ${start}-${end}/${size}` }),
        'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
        'X-Robots-Tag': 'noindex, nofollow',
        // Vite names everything in assets/ by its contents, so it can be kept.
        'Cache-Control': file.startsWith(join(root, 'assets')) ? 'public, max-age=31536000, immutable' : 'no-cache',
      })
      this.pipe(res)
    })
    .on('error', () => res.writeHead(500).end())
}

createServer((req, res) => {
  let path
  try {
    path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  } catch {
    return res.writeHead(400).end() // a malformed address, like "/%"
  }
  if (path === base.slice(0, -1)) return res.writeHead(301, { Location: base }).end()
  if (!path.startsWith(base)) return send(res, join(root, '404.html'), 404)

  const file = join(root, normalize(path.slice(base.length)).replace(/^(\.\.[/\\])+/, ''))
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) return res.writeHead(301, { Location: `${path}/` }).end()
    if (existsSync(join(file, 'index.html'))) return send(res, join(file, 'index.html'))
  } else if (existsSync(file)) {
    return send(res, file, 200, req.headers.range)
  }
  send(res, join(root, '404.html'), 404)
}).listen(port, () => console.log(`Preview: http://localhost:${port}${base}`))
