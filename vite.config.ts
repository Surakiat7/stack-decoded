import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Every public page in both languages, from the validated content manifest
 * (written by `pnpm content:build`, which runs before `vite build`).
 * Personal pages (/saved) are prerendered as an empty shell and fill in from
 * the browser after hydration.
 */
function staticPages() {
  const read = (f: string) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [])
  const lessons: { track: string; id: string; status: string }[] = read('src/generated/manifest.json')
  const reviews: { id: string }[] = read('src/generated/review-index.json')
  const tracks = ['rust', 'nestjs', 'go', 'csharp', 'fastapi', 'postgresql']
  const paths = [
    '',
    '/learn',
    ...tracks.map((t) => `/learn/${t}`),
    ...lessons.filter((l) => l.status === 'verified').map((l) => `/learn/${l.track}/${l.id}`),
    '/lab/task-claim',
    '/review',
    ...reviews.map((r) => `/review/${r.id}`),
    '/glossary',
    '/search',
    '/saved',
  ]
  return ['/', ...['th', 'en'].flatMap((lang) => paths.map((p) => `/${lang}${p}`))].map((path) => ({ path, prerender: { enabled: true } }))
}

// Start owns route generation; no separate TanStack Router plugin is added,
// so the route tree is generated exactly once.
export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  define: {
    // Unset until a production domain is confirmed (see .env.example).
    __SITE_ORIGIN__: JSON.stringify(process.env.SITE_ORIGIN ?? ''),
  },
  plugins: [
    tanstackStart({
      // Anchors (#step) point into pages that are already listed; don't render them twice.
      prerender: { enabled: true, crawlLinks: true, failOnError: true, filter: ({ path }) => !path.includes('#') },
      pages: staticPages(),
    }),
    viteReact(),
    tailwindcss(),
  ],
})
