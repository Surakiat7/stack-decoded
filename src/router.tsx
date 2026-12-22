import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { NotFound, ErrorView } from './components/status-pages'

// Every query value in this app is a short string (mode, step, scenario…), so
// plain URLSearchParams keep shareable links readable: ?step=lock&rollback=1
// instead of the router's default JSON encoding (?rollback=%221%22).
const parseSearch = (search: string) => Object.fromEntries(new URLSearchParams(search))
const stringifySearch = (search: Record<string, unknown>) => {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(search)) if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  const s = params.toString()
  return s ? `?${s}` : ''
}

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    // Preload a route's code when the pointer rests on a link, not for every link on screen.
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: ErrorView,
    parseSearch,
    stringifySearch,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
