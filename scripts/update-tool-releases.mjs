// Only public release metadata is read. No installers or release notes are executed.
import assert from 'node:assert/strict'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const file = fileURLToPath(new URL('../docs/.vuepress/data/tool-releases.json', import.meta.url))

// Representative packages from the tutorials, one or more per supported OS.
// A core, signature, legacy-only build or source archive is not an Android client.
export function requiredAssets(id, tag) {
  const v = tag.replace(/^v/, '')
  switch (id) {
    case 'verge':
      return ['x64-setup.exe', 'arm64-setup.exe', 'x64.dmg', 'aarch64.dmg', 'amd64.deb', 'arm64.deb']
        .map(s => 'Clash.Verge_' + v + '_' + s)
    case 'meta':
      return ['universal', 'arm64-v8a', 'armeabi-v7a'].map(s => 'cmfa-' + v + '-meta-' + s + '-release.apk')
    case 'clashmi':
    case 'karing':
      return ['windows_x64.exe', 'macos_universal.dmg', 'linux_amd64.deb', 'android_arm64-v8a.apk']
        .map(s => id + '_' + v + '_' + s)
    case 'v2rayn':
      return ['windows-64.zip', 'windows-arm64.zip', 'macos-64.dmg', 'macos-arm64.dmg', 'linux-64.deb']
        .map(s => 'v2rayN-' + s)
    case 'v2rayng':
      return ['arm64-v8a', 'universal', 'armeabi-v7a'].map(s => 'v2rayNG_' + v + '_' + s + '.apk')
    case 'flclash':
    case 'bettbox': {
      const packages = ['windows-amd64-setup.exe', 'macos-arm64.dmg', 'macos-amd64.dmg', 'linux-amd64.deb']
      if (id === 'flclash') return [...packages, 'android-arm64.apk'].map(s => 'FlClash-' + v + '-' + s)
      return [...packages, 'android-universal.apk', 'android-arm64-v8a.apk'].map(s => 'Bettbox-' + v + '-' + s)
    }
    case 'hiddify':
      return ['Windows-Setup-x64.exe', 'MacOS.dmg', 'Debian-x64.deb', 'Android-arm64.apk', 'Android-universal.apk']
        .map(s => 'Hiddify-' + s)
    case 'sfa':
      return ['arm64-v8a', 'universal', 'legacy-android-5-universal'].map(s => 'SFA-' + v + '-' + s + '.apk')
    default: throw new Error('Missing package checks for this client')
  }
}

function release(version, publishedAt, previous, now) {
  assert.match(version, /^v?\d{1,8}(?:\.\d{1,8}){1,4}$/, 'Unrecognized release version')
  assert.match(publishedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/, 'Missing official publication time')
  const stamp = Date.parse(publishedAt)
  assert.ok(stamp <= now && new Date(stamp).toISOString() === publishedAt.replace('Z', '.000Z'), 'Invalid publication time')
  // Do not roll a channel back on a stale API response or an upstream rollback.
  const parts = v => v.replace(/^v/, '').split('.').map(Number)
  const before = parts(previous.version)
  const after = parts(version)
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const diff = (after[i] ?? 0) - (before[i] ?? 0)
    assert.ok(diff >= 0, 'Version went backwards')
    if (diff > 0) break
  }
  const date = new Date(stamp + 8 * 3600000).toISOString().slice(0, 10)
  assert.ok(date >= previous.date && (!previous.publishedAt || publishedAt >= previous.publishedAt), 'Publication time went backwards')
  return { version, date, publishedAt }
}

export function githubRelease(id, entry, item, now = Date.now()) {
  const base = 'https://github.com/' + entry.repo + '/releases/'
  assert.ok(item.draft === false && item.prerelease === false, 'Not a stable release')
  const next = release(item.tag_name, item.published_at, entry.github, now)
  assert.equal(item.html_url, base + 'tag/' + next.version, 'Unexpected release source')
  const assets = new Set(item.assets.filter(a => a.state === 'uploaded' && a.size > 0
    && a.browser_download_url === base + 'download/' + next.version + '/' + a.name).map(a => a.name))
  for (const name of requiredAssets(id, next.version))
    assert.ok(assets.has(name), 'Missing official package ' + name)
  return next
}

export function appleRelease(entry, results, now = Date.now()) {
  const id = entry.app.split('/id')[1]
  const item = results.find(row => String(row.trackId) === id)
  assert.ok(item && item.kind === 'software', 'App Store ID missing')
  // Slugs can change. Only follow the same numeric ID in the US storefront.
  const url = new URL(item.trackViewUrl)
  const app = url.pathname.slice('/us/app/'.length)
  assert.ok(url.origin === 'https://apps.apple.com' && url.pathname.startsWith('/us/app/')
    && /^[a-zA-Z0-9.-]+\/id\d+$/.test(app) && app.endsWith('/id' + id), 'Unexpected App Store URL')
  return { app, ios: release(item.version, item.currentVersionReleaseDate, entry.ios, now) }
}

async function get(url) {
  const headers = { 'User-Agent': 'ermao.net-tool-releases', Accept: 'application/json' }
  if (url.startsWith('https://api.github.com/') && process.env.GITHUB_TOKEN)
    headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(20000) })
      if (result.ok) return await result.json()
      if (result.status !== 429 && result.status < 500) throw new Error('HTTP ' + result.status)
      if (attempt === 2) throw new Error('HTTP ' + result.status)
    }
    catch (error) {
      if (attempt === 2 || error.message.startsWith('HTTP ')) throw error
    }
    await delay(1000 * 2 ** attempt)
  }
}

// Each storefront is independent. Keep a failed channel exactly as last verified.
export async function refresh(previous, request = get, now = Date.now()) {
  const catalog = structuredClone(previous)
  const failed = []
  const changed = []
  for (const [id, entry] of Object.entries(catalog)) {
    for (const channel of ['github', 'ios']) {
      if (!entry[channel]) continue
      try {
        const before = JSON.stringify(entry)
        if (channel === 'github') {
          assert.match(entry.repo, /^[\w-]+\/[\w.-]+$/)
          const item = await request('https://api.github.com/repos/' + entry.repo + '/releases/latest')
          entry.github = githubRelease(id, entry, item, now)
        }
        else {
          assert.match(entry.app, /^[a-zA-Z0-9.-]+\/id\d+$/)
          const data = await request('https://itunes.apple.com/lookup?country=us&id=' + entry.app.split('/id')[1])
          Object.assign(entry, appleRelease(entry, data.results, now))
        }
        if (before !== JSON.stringify(entry)) changed.push(id + '/' + channel + ' ' + entry[channel].version)
      }
      catch (error) {
        failed.push(id + '/' + channel + ' ' + error.message.split('\n')[0].slice(0, 140))
      }
    }
  }
  return { catalog, changed, failed }
}

async function main() {
  const { catalog, changed, failed } = await refresh(JSON.parse(await readFile(file, 'utf8')))
  console.log(changed.length ? 'Updated: ' + changed.join(', ') : 'No release changes')
  for (const reason of failed) console.error('Keeping previous release for ' + reason)
  if (changed.length && !process.argv.includes('--check')) {
    const temp = file + '.' + process.pid + '.tmp'
    try {
      await writeFile(temp, JSON.stringify(catalog, null, 2) + '\n', { flag: 'wx' })
      await rename(temp, file)
    }
    finally {
      await rm(temp, { force: true })
    }
  }
  if (failed.length) process.exitCode = 2
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
