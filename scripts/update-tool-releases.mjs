// Run node scripts/update-tool-releases.mjs before publishing an updated guide.
// The page renders the checked-in snapshot, even without network access.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const file = new URL('../docs/.vuepress/data/tool-releases.json', import.meta.url)
const catalog = JSON.parse(await readFile(file, 'utf8'))

async function get(url) {
  const result = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!result.ok) throw new Error(url + ' returned ' + result.status)
  return result.json()
}
function release(version, published) {
  assert.match(version, /^v?\d+(?:\.\d+){1,4}$/)
  const stamp = Date.parse(published)
  assert.ok(Number.isFinite(stamp) && stamp <= Date.now())
  // Use the same calendar day as a reader in mainland China.
  const date = new Date(stamp + 8 * 3600000).toISOString().slice(0, 10)
  return { version, date }
}

for (const [name, entry] of Object.entries(catalog)) {
  if (entry.repo) {
    const item = await get('https://api.github.com/repos/' + entry.repo + '/releases/latest')
    assert.ok(!item.draft && !item.prerelease && item.assets.length)
    assert.ok(item.html_url.startsWith('https://github.com/' + entry.repo + '/releases/tag/'))
    // sing-box publishes a core and Android client together. Check the APK, too.
    if (name === 'sfa') assert.ok(item.assets.some(a => /^SFA-.*\.apk$/.test(a.name)))
    entry.github = release(item.tag_name, item.published_at)
  }
  if (entry.app) {
    const id = entry.app.split('/id')[1]
    const { results } = await get('https://itunes.apple.com/lookup?country=us&id=' + id)
    const item = results.find(r => String(r.trackId) === id)
    assert.ok(item && item.trackViewUrl.startsWith('https://apps.apple.com/us/app/' + entry.app))
    entry.ios = release(item.version, item.currentVersionReleaseDate)
  }
  console.log(name, entry.github ?? '', entry.ios ?? '')
}
// Do not leave a partially refreshed file if a source is unavailable.
await writeFile(file, JSON.stringify(catalog, null, 2) + '\n')
