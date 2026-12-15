// Run after vuepress build. No production requests, live credentials or CF widget required.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { mock } from 'node:test'
import { chromium } from 'playwright'
import worker from '../cloudflare/stats/worker.js'

const origin = 'https://www.ermao.net'
const root = resolve('docs/.vuepress/dist')
const cookieName = '__Host-ermao_stats'
const challenge = 'https://challenges.cloudflare.com/turnstile/v0/'
const db = new DatabaseSync(':memory:')
db.exec(await readFile('cloudflare/stats/schema.sql', 'utf8'))
const key = () => randomBytes(32).toString('hex')
const env = {
  VIEWS_DB: {
    prepare(sql) {
      return { bind(...args) { return { all: async () => ({ results: db.prepare(sql).all(...args) }) } } }
    },
  },
  STATS_LOGIN_KEY: key(),
  STATS_SESSION_SECRET: key(),
  STATS_TURNSTILE_SITE_KEY: 'fixture-site',
  STATS_TURNSTILE_SECRET_KEY: key(),
  STATS_LOGIN_LIMITER: { async limit() { return { success: true } } },
}

// This script is delivered only to the local Playwright fixture. Render an
// explicitly labelled test button, never an interactive production captcha.
function testWidget() {
  let widget
  window.turnstile = {
    ready(fn) { fn() },
    render(element, options) {
      if (options.action !== 'stats_login' || options.sitekey !== 'fixture-site') {
        throw new Error('Wrong Turnstile configuration')
      }
      widget = document.createElement('button')
      widget.type = 'button'
      widget.dataset.mockChallenge = ''
      widget.dataset.theme = options.theme
      widget.dataset.size = options.size
      widget.textContent = document.documentElement.lang.startsWith('en') ? '☐  Simulated verification' : '☐  模拟人机验证'
      widget.style.cssText = 'width:100%;min-height:64px;border:1px solid #8590aa60;border-radius:6px;background:#8899aa0c;color:inherit;cursor:pointer;font-size:14px'
      widget.onclick = () => {
        widget.disabled = true
        options.callback(crypto.randomUUID())
      }
      element.replaceChildren(widget)
      return 'test-widget'
    },
    reset() { widget.disabled = false },
    remove() { widget.remove() },
  }
  const onload = new URL(document.currentScript.src).searchParams.get('onload')
  if (onload) window[onload]()
}
let challengeLoads = 0
let reports = 0
let rejectToken = true
let blockReport = false
let blockScript = false
const consumed = new Set()
const profile = await mkdtemp(join(tmpdir(), 'ermao-stats-test-'))
const siteverify = mock.method(globalThis, 'fetch', async (url, init) => {
  const request = new Request(url, init)
  assert.equal(request.url, challenge + 'siteverify')
  const body = await request.formData()
  assert.equal(body.get('secret'), env.STATS_TURNSTILE_SECRET_KEY)
  const token = body.get('response')
  assert.ok(token && !consumed.has(token), 'Every login attempt needs a new token')
  consumed.add(token)
  return Response.json({ success: !rejectToken, action: 'stats_login', hostname: 'www.ermao.net' })
})
async function intercept(route) {
  const req = route.request()
  const url = new URL(req.url())
  if (url.origin + url.pathname === challenge + 'api.js') {
    if (blockScript) return route.abort('failed')
    challengeLoads++
    return route.fulfill({ contentType: 'application/javascript', body: '(' + testWidget.toString() + ')()' })
  }
  if (url.origin !== origin) return route.abort('blockedbyclient')
  if (url.pathname === '/stats/api' || url.pathname.startsWith('/stats/api/')) {
    if (url.pathname === '/stats/api') {
      reports++
      if (blockReport) return route.fulfill({ status: 403 })
    }
    const request = new Request(url, {
      method: req.method(), headers: { ...await req.allHeaders(), 'cf-connecting-ip': '192.0.2.18' },
      body: req.postDataBuffer() ?? undefined,
    })
    const response = await worker.fetch(request, env, { waitUntil() {} })
    return route.fulfill({
      status: response.status, headers: Object.fromEntries(response.headers), body: await response.text(),
    })
  }
  const path = join(root, decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '')
  if (!path.startsWith(root + sep)) return route.abort()
  try { return await route.fulfill({ path }) }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    return route.fulfill({ status: 404 })
  }
}

let context
const errors = []
const cookie = async () => (await context.cookies(origin)).find(c => c.name === cookieName)
async function open(path = '/stats/', width = 1440) {
  context = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'],
    viewport: { width, height: width === 390 ? 844 : 900 }, serviceWorkers: 'block',
    colorScheme: width === 390 ? 'dark' : 'light', locale: path.startsWith('/en/') ? 'en-US' : 'zh-CN',
  })
  context.setDefaultTimeout(10000)
  await context.route('**/*', intercept)
  const page = context.pages()[0] || await context.newPage()
  page.on('pageerror', err => errors.push(err.message))
  await page.goto(origin + path)
  return page
}
const ready = page => page.locator('.stats-access [data-mock-challenge]:enabled').waitFor()
const submit = page => page.locator('.stats-access button[type="submit"]')
const input = page => page.locator('.stats-access input[type="password"]')
const report = page => page.locator('.stats-overview .total-value strong')
const apiResponse = (page, path) => page.waitForResponse(r => new URL(r.url()).pathname === '/stats/api' + path)
async function attempt(page, secret, expected) {
  await ready(page)
  await input(page).fill(secret)
  assert.ok(await submit(page).isDisabled(), 'Do not send the key before human verification')
  await page.locator('[data-mock-challenge]').click()
  const login = apiResponse(page, '/login')
  await submit(page).click()
  assert.equal((await login).status(), expected)
  if (expected === 204) await report(page).waitFor()
  else await ready(page)
}
async function capture(page, width) {
  await ready(page)
  assert.ok(!await page.locator('.stats-overview').count())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.STATS_SCREENSHOT_DIR) {
    await page.evaluate(async () => { await document.fonts.ready; document.activeElement.blur() })
    await page.screenshot({ path: join(process.env.STATS_SCREENSHOT_DIR, 'login-' + width + '.png'), animations: 'disabled' })
  }
}

try {
  let page = await open()
  await capture(page, 1440)
  await page.locator('[data-mock-challenge]').click()
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
  await page.locator('[data-mock-challenge][data-theme="dark"]:enabled').waitFor()
  await input(page).fill('fixture-check')
  assert.ok(await submit(page).isDisabled(), 'Changing theme discards the previous widget token')
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'))
  await page.locator('[data-mock-challenge][data-theme="light"]:enabled').waitFor()
  await attempt(page, env.STATS_LOGIN_KEY, 403)
  rejectToken = false
  await attempt(page, key(), 401)
  assert.equal(await cookie(), undefined)
  assert.equal(reports, 0)
  await attempt(page, env.STATS_LOGIN_KEY, 204)
  assert.equal(consumed.size, 3)
  const session = await cookie()
  assert.ok(session?.secure && session.httpOnly && session.sameSite === 'Strict')
  assert.ok(session.expires > Date.now() / 1000 + 390 * 86400)
  assert.ok(!session.value.includes(env.STATS_LOGIN_KEY))
  assert.equal(await page.evaluate(secret => [
    location.href, document.cookie, JSON.stringify(localStorage), JSON.stringify(sessionStorage),
  ].some(value => value.includes(secret) || value.includes('__Host-ermao_stats')), env.STATS_LOGIN_KEY), false)
  const before = challengeLoads
  await context.close()

  // Restart the browser process with the same temporary profile, no storage injection.
  page = await open('/en/stats/')
  await report(page).waitFor()
  assert.equal(challengeLoads, before)
  assert.equal(consumed.size, 3)
  assert.ok(await page.getByRole('button', { name: 'Today', exact: true }).isVisible())
  env.STATS_LOGIN_KEY = key()
  const expired = apiResponse(page, '')
  await page.getByRole('button', { name: 'Refresh statistics', exact: true }).click()
  assert.equal((await expired).status(), 401)
  await ready(page)
  assert.equal(await page.locator('.stats-overview').count(), 0)
  assert.equal(await cookie(), undefined)
  await attempt(page, env.STATS_LOGIN_KEY, 204)
  // If an edge rule still denies reports with a valid session, stop and let
  // the user retry instead of remounting and immediately fetching in a loop.
  blockReport = true
  await page.getByRole('button', { name: 'Refresh statistics', exact: true }).click()
  await page.locator('.stats-access [role="alert"]').waitFor()
  assert.equal(await page.locator('.stats-overview').count(), 0)
  blockReport = false
  await page.getByRole('button', { name: 'Retry', exact: true }).click()
  await report(page).waitFor()
  const logout = apiResponse(page, '/logout')
  await page.locator('.stats-logout').click()
  assert.equal((await logout).status(), 204)
  await ready(page)
  assert.equal(await cookie(), undefined)
  await context.close()

  const beforeRestart = reports
  blockScript = true
  page = await open('/stats/', 390)
  await page.locator('.challenge-error').waitFor()
  assert.ok(await submit(page).isDisabled())
  blockScript = false
  await page.locator('.challenge-error button').click()
  await ready(page)
  assert.equal(await page.locator('[data-mock-challenge]').getAttribute('data-size'), 'flexible')
  await capture(page, 390)
  assert.equal(reports, beforeRestart)
  assert.deepEqual(errors, [])
  console.log('Stats authentication passed: simulated Turnstile, wrong key, persistent login, key rotation, logout, Chinese and English.')
} finally {
  await context?.close()
  siteverify.mock.restore()
  db.close()
  await rm(profile, { recursive: true, force: true })
}
