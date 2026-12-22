// Serves dist/client exactly like a plain static host would: /a/b → /a/b/index.html,
// hashed assets cached for a year, HTML revalidated on every visit, 404 otherwise.
// Used by `pnpm preview` and the Playwright tests, so they test the built files,
// not the dev server.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

const ROOT = join(process.cwd(), 'dist', 'client')
const PORT = Number(process.env.PORT ?? 4173)
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x')
  const safe = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '')
  let file = join(ROOT, safe)
  if (!file.startsWith(ROOT)) {
    res.writeHead(400).end()
    return
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) {
    res.writeHead(404, { 'content-type': TYPES['.html']! })
    res.end('<!doctype html><html lang="th"><meta charset="utf-8"><title>404 · Stack Decoded</title><p>ไม่พบหน้านี้ · Page not found</p><p><a href="/th">ไทย</a> · <a href="/en">English</a></p>')
    return
  }
  const ext = extname(file)
  res.writeHead(200, {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': file.includes(`${join('dist', 'client', 'assets')}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  res.end(readFileSync(file))
}).listen(PORT, () => console.log(`static preview on http://localhost:${PORT}`))
