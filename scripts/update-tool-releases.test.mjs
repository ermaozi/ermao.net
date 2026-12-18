import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { appleRelease, githubRelease, refresh, requiredAssets } from './update-tool-releases.mjs'

const snapshot = JSON.parse(readFileSync(new URL('../docs/.vuepress/data/tool-releases.json', import.meta.url), 'utf8'))
const now = Date.parse('2026-12-18T10:00:00Z')
const previous = { version: 'v1.9.9', date: '2026-12-16', publishedAt: '2026-12-16T00:00:00Z' }
const tool = { repo: 'KaringX/karing', github: previous, app: 'karing/id6472431552', ios: { ...previous, version: '1.9.9' } }

function fixture(repo, version, published, names) {
  const base = 'https://github.com/' + repo + '/releases/'
  return {
    tag_name: version, html_url: base + 'tag/' + version, published_at: published,
    draft: false, prerelease: false,
    assets: names.map(name => ({
      name, size: 100, state: 'uploaded', browser_download_url: base + 'download/' + version + '/' + name,
    })),
  }
}

const github = fixture(tool.repo, 'v1.10.0', '2026-12-17T16:03:05Z', [
  'karing_1.10.0_windows_x64.exe', 'karing_1.10.0_macos_universal.dmg',
  'karing_1.10.0_linux_amd64.deb', 'karing_1.10.0_android_arm64-v8a.apk',
])
const iphone = {
  kind: 'software', trackId: 6472431552, version: '1.10.0', currentVersionReleaseDate: '2026-12-17T15:59:59Z',
  trackViewUrl: 'https://apps.apple.com/us/app/karing-ios/id6472431552?uo=4',
}
const official = async url => {
  if (url === 'https://api.github.com/repos/KaringX/karing/releases/latest') return github
  assert.equal(url, 'https://itunes.apple.com/lookup?country=us&id=6472431552')
  return { results: [iphone] }
}

test('independent stores, numeric versions, Beijing midnight, safe rename and a no-op second run', async () => {
  const old = { karing: tool }
  const first = await refresh(old, official, now)
  assert.deepEqual(first.failed, [])
  assert.equal(first.changed.length, 2)
  assert.equal(first.catalog.karing.github.date, '2026-12-18')
  assert.equal(first.catalog.karing.ios.date, '2026-12-17')
  assert.equal(first.catalog.karing.app, 'karing-ios/id6472431552')
  assert.equal(old.karing.github.version, 'v1.9.9')
  const next = await refresh(first.catalog, official, now)
  assert.deepEqual(next.changed, [])
  assert.deepEqual(next.failed, [])
  assert.deepEqual(next.catalog, first.catalog)
})

test('one failed source preserves its last verified link, version and date without freezing other channels', async () => {
  const result = await refresh({ karing: tool }, async url => {
    if (url.startsWith('https://api.github.com/')) throw new Error('HTTP 503')
    return official(url)
  }, now)
  assert.equal(result.failed.length, 1)
  assert.deepEqual(result.catalog.karing.github, previous)
  assert.equal(result.catalog.karing.ios.version, '1.10.0')
  const failed = await refresh({ karing: tool }, async () => ({}), now)
  assert.equal(failed.failed.length, 2)
  assert.deepEqual(failed.changed, [])
  assert.deepEqual(failed.catalog.karing, tool)
})

test('reject drafts, previews, downgrades, invalid timestamps, incomplete or off-site packages', () => {
  for (const patch of [
    { draft: true }, { prerelease: true }, { tag_name: 'v1.11.0-beta1' },
    { published_at: '2026-12-19T01:00:00Z' }, { published_at: '2026-12-15T01:00:00Z' },
    { published_at: null }, { html_url: 'https://github.com/other/karing/releases/tag/v1.10.0' },
    { assets: github.assets.slice(1) },
    ...[{ size: 0 }, { state: 'open' }, { browser_download_url: 'https://example.org/installer.exe' }]
      .map(data => ({ assets: [{ ...github.assets[0], ...data }, ...github.assets.slice(1)] })),
  ]) assert.throws(() => githubRelease('karing', tool, { ...github, ...patch }, now))
  assert.throws(() => githubRelease('karing', tool, { ...github, tag_name: 'v1.9.8' }, now), /backwards/)
  for (const patch of [
    { kind: 'ebook' }, { trackId: 1 }, { version: '1.8' },
    { trackViewUrl: 'https://apps.apple.com.evil.example/us/app/karing/id6472431552' },
    { trackViewUrl: 'https://apps.apple.com/us/app/karing/id64724315521' },
    { trackViewUrl: 'https://apps.apple.com/uk/app/karing/id6472431552' },
  ]) assert.throws(() => appleRelease(tool, [{ ...iphone, ...patch }], now))
})

test('each GitHub project has package guards, including standard Android builds', () => {
  for (const [id, entry] of Object.entries(snapshot)) {
    if (!entry.repo) continue
    const { version, publishedAt } = entry.github
    const names = requiredAssets(id, version)
    assert.ok(names.length, id)
    const item = fixture(entry.repo, version, publishedAt, names)
    assert.deepEqual(githubRelease(id, entry, item, Date.parse(publishedAt)), entry.github)
  }
  assert.ok(requiredAssets('sfa', 'v1.14.9').includes('SFA-1.14.9-universal.apk'))
  assert.ok(requiredAssets('v2rayng', '2.3.15').includes('v2rayNG_2.3.15_universal.apk'))
  assert.throws(() => requiredAssets('unknown', 'v2.0.0'))
})
