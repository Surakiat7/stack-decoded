// Fetches every source URL. A 2xx/3xx answer stamps checkedAt with today's
// date; anything else leaves the old value and is reported. Network failures
// are reported separately from HTTP errors so a flaky connection is not
// mistaken for a dead link.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'content', 'sources', 'sources.json')
const sources: { id: string; url: string; checkedAt: string | null }[] = JSON.parse(readFileSync(file, 'utf8'))
const today = new Date().toISOString().slice(0, 10)

const broken: string[] = []
const unreachable: string[] = []
await Promise.all(
  sources.map(async (s) => {
    try {
      const res = await fetch(s.url, { redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'stack-decoded-source-check' } })
      if (res.ok) s.checkedAt = today
      else broken.push(`${res.status} ${s.id} ${s.url}`)
    } catch (e) {
      unreachable.push(`${s.id} ${s.url} (${(e as Error).message})`)
    }
  }),
)

writeFileSync(file, JSON.stringify(sources, null, 2) + '\n')
for (const b of broken) console.error(`broken      ${b}`)
for (const u of unreachable) console.error(`unreachable ${u}`)
console.log(`${sources.length - broken.length - unreachable.length}/${sources.length} sources reachable on ${today}`)
if (broken.length) process.exit(1)
