import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import handler from './worker.js'

const origin = 'https://www.ermao.net'
const report = '/stats/api?view=dashboard&period=today&detail=1'
const session = '/stats/api/session'
const signIn = '/stats/api/login'
const signOut = '/stats/api/logout'
const clientIP = '192.0.2.42'
const token = 'turnstile-fixture-token'
const valid = { success: true, hostname: 'www.ermao.net', action: 'stats_login' }
const postHeaders = { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': clientIP }
const randomKey = () => randomBytes(32).toString('hex')
const cached = { total: 1234 }
const day = 86400

function fixture(t) {
  const limit = t.mock.fn(async () => ({ success: true }))
  const verify = t.mock.method(globalThis, 'fetch', async () => Response.json(valid))
  const get = t.mock.fn(async () => cached)
  const prepare = t.mock.fn(() => assert.fail('Unexpected database query'))
  const env = {
    STATS_LOGIN_KEY: randomKey(),
    STATS_SESSION_SECRET: randomKey(),
    STATS_TURNSTILE_SITE_KEY: 'fixture-public',
    STATS_TURNSTILE_SECRET_KEY: randomKey(),
    STATS_LOGIN_LIMITER: { limit },
    VIEWS_KV: { get }, VIEWS_DB: { prepare }
  }
  const send = (path, options = {}) => handler.fetch(new Request(new URL(path, origin), options), env, {})
  const read = (path, cookie, headers) => send(path, { headers: { ...(cookie && { Cookie: cookie }), ...headers } })
  const post = (path, data, headers) => send(path, {
    method: 'POST', headers: { ...postHeaders, ...headers }, body: JSON.stringify(data)
  })
  const login = (fields, headers) => post(signIn, {
    key: env.STATS_LOGIN_KEY, turnstileToken: token, ...fields
  }, headers)
  const noDataReads = () => {
    assert.equal(get.mock.callCount(), 0)
    assert.equal(prepare.mock.callCount(), 0)
  }
  return { env, limit, verify, get, prepare, send, read, post, login, noDataReads }
}

function checkPrivate(res, status) {
  assert.equal(res.status, status)
  assert.equal(res.headers.get('Cache-Control'), 'private, no-store')
  assert.equal(res.headers.get('Cross-Origin-Resource-Policy'), 'same-origin')
  assert.equal(res.headers.has('Access-Control-Allow-Origin'), false)
}

function sessionCookie(res) {
  checkPrivate(res, 204)
  const header = res.headers.get('Set-Cookie')
  assert.match(header, /^__Host-ermao_stats=[^;]+;/)
  assert.doesNotMatch(header, /Domain=/i)
  for (const attr of ['Path=/', 'Secure', 'HttpOnly', 'SameSite=Strict', 'Max-Age=' + 400 * day]) {
    assert.ok(header.split('; ').includes(attr), attr)
  }
  return header.split(';')[0]
}

async function rejected(res, status, code) {
  checkPrivate(res, status)
  assert.deepEqual(await res.json(), { code })
  assert.equal(res.headers.has('Set-Cookie'), false)
}

test('the private API requires a signed cookie before parsing dates, checking KV or querying D1', async t => {
  const { env, read, verify, noDataReads } = fixture(t)
  const start = await read(session)
  checkPrivate(start, 401)
  assert.deepEqual(await start.json(), { code: 'login_required', siteKey: env.STATS_TURNSTILE_SITE_KEY })
  for (const url of [report, '/stats/api?from=bad', '/stats/api']) {
    const res = await read(url, 'CF_Authorization=fixture', {
      Authorization: 'Bearer ' + env.STATS_LOGIN_KEY,
      'Cf-Access-Jwt-Assertion': 'fixture'
    })
    checkPrivate(res, 401)
    assert.deepEqual(await res.json(), { code: 'login_required' })
  }
  assert.equal(verify.mock.callCount(), 0)
  noDataReads()
})

test('legacy routes, untrusted hosts and non-HTTPS origins cannot serve the private report', async t => {
  const { read, login, noDataReads } = fixture(t)
  const cookie = sessionCookie(await login())
  for (const path of ['/stats', '/api/stats/stats', '/stats/api/unknown',
    'https://other.example/stats/api', 'https://other.example/stats/api/session',
    'http://www.ermao.net/stats/api', 'https://www.ermao.net:8443/stats/api']) {
    assert.equal((await read(path, cookie)).status, 404, path)
  }
  checkPrivate(await read('https://ermao.net' + report, cookie), 401)
  noDataReads()
})

test('missing or empty Worker settings fail closed even with a previously issued cookie', async t => {
  const { env, login, read, noDataReads } = fixture(t)
  const cookie = sessionCookie(await login())
  for (const k of ['STATS_LOGIN_KEY', 'STATS_SESSION_SECRET', 'STATS_TURNSTILE_SECRET_KEY', 'STATS_TURNSTILE_SITE_KEY', 'STATS_LOGIN_LIMITER']) {
    const original = env[k]
    env[k] = k === 'STATS_LOGIN_LIMITER' ? undefined : '  '
    for (const path of [session, report]) await rejected(await read(path, cookie), 503, 'not_configured')
    await rejected(await login(), 503, 'not_configured')
    env[k] = original
  }
  noDataReads()
})

test('login and logout require same-origin JSON POST, reports reject cross-origin requests', async t => {
  const { send, read, post, login, verify, noDataReads } = fixture(t)
  const cookie = sessionCookie(await login())
  for (const path of [signIn, signOut]) {
    checkPrivate(await read(path, cookie), 405)
    checkPrivate(await send(path, { method: 'POST', headers: { 'Content-Type': 'application/json' } }), 403)
    for (const headers of [{ Origin: 'https://ermao.net' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
      await rejected(await post(path, {}, { Cookie: cookie, ...headers }), 403, 'wrong_origin')
    }
    checkPrivate(await post(path + '?key=fixture', {}), 400)
    checkPrivate(await post(path, {}, { 'Content-Type': 'text/plain' }), 400)
  }
  for (const path of [report, session]) {
    checkPrivate(await read(path, cookie, { Origin: 'https://other.example' }), 403)
    checkPrivate(await read(path, cookie, { 'Sec-Fetch-Site': 'same-site' }), 403)
    checkPrivate(await send(path, { method: 'OPTIONS' }), 405)
    checkPrivate(await post(path, {}), 405)
  }
  assert.equal(verify.mock.callCount(), 1)
  noDataReads()
})

test('missing, malformed and oversized credentials are rejected before contacting Turnstile', async t => {
  const { send, login, verify } = fixture(t)
  for (const fields of [{ key: undefined }, { key: {} }, { key: 'x'.repeat(1025) },
    { turnstileToken: undefined }, { turnstileToken: ' ' }, { turnstileToken: 'x'.repeat(2049) },
    { extra: 'x'.repeat(8192) }]) {
    await rejected(await login(fields), 400, 'invalid_request')
  }
  await rejected(await send(signIn, { method: 'POST', headers: postHeaders, body: '{' }), 400, 'invalid_request')
  assert.equal(verify.mock.callCount(), 0)
})

test('rate limiting is keyed by the connecting IP and precedes verification', async t => {
  const { limit, login, verify } = fixture(t)
  limit.mock.mockImplementationOnce(async () => ({ success: false }))
  const blocked = await login()
  await rejected(blocked, 429, 'too_many_attempts')
  assert.equal(blocked.headers.get('Retry-After'), '60')
  assert.ok(limit.mock.calls[0].arguments[0].key.endsWith(clientIP))
  limit.mock.mockImplementationOnce(async () => { throw new Error('unavailable') })
  await rejected(await login(), 503, 'auth_unavailable')
  assert.equal(verify.mock.callCount(), 0)
})

test('Siteverify must confirm success, the requested hostname and the stats login action', async t => {
  const { verify, login } = fixture(t)
  for (const result of [{ success: false, 'error-codes': ['timeout-or-duplicate'] },
    { success: 'true' }, { hostname: 'ermao.net' }, { action: 'other' }, { action: undefined }]) {
    verify.mock.mockImplementationOnce(async () => Response.json({ ...valid, ...result }))
    await rejected(await login(), 403, 'challenge_failed')
  }
  await rejected(await login({ key: 'wrong' }), 401, 'invalid_key')
  assert.equal(verify.mock.callCount(), 6)
})

test('Siteverify outages, timeouts and malformed responses do not grant access or leak errors', async t => {
  const { verify, login, env } = fixture(t)
  for (const failure of [
    async () => Response.redirect('https://example.org/unexpected', 302),
    async () => new Response(null, { status: 502 }),
    async () => { throw new DOMException(env.STATS_TURNSTILE_SECRET_KEY, 'AbortError') },
    async () => new Response('not json')
  ]) {
    verify.mock.mockImplementationOnce(failure)
    await rejected(await login(), 503, 'auth_unavailable')
  }
})

test('a verified login issues a persistent host-only cookie and keeps private cache hits private', async t => {
  const { login, env, verify, read, get, prepare } = fixture(t)
  const cookie = sessionCookie(await login())
  const request = new Request(...verify.mock.calls[0].arguments)
  assert.equal(request.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
  assert.equal(request.method, 'POST')
  assert.equal(request.redirect, 'manual')
  assert.deepEqual(Object.fromEntries(await request.formData()), {
    secret: env.STATS_TURNSTILE_SECRET_KEY, response: token, remoteip: clientIP
  })
  for (const value of [token, env.STATS_LOGIN_KEY, env.STATS_SESSION_SECRET, env.STATS_TURNSTILE_SECRET_KEY]) {
    assert.ok(!cookie.includes(value))
  }
  const sessionResult = await read(session, cookie)
  checkPrivate(sessionResult, 204)
  assert.equal(sessionResult.headers.has('Set-Cookie'), false)
  const reportResult = await read(report, 'other=1; ' + cookie, { Origin: origin })
  checkPrivate(reportResult, 200)
  assert.equal(reportResult.headers.get('X-Stats-Cache'), 'HIT')
  assert.deepEqual(await reportResult.json(), cached)
  assert.equal(get.mock.callCount(), 1)
  assert.equal(prepare.mock.callCount(), 0)
  assert.equal(verify.mock.callCount(), 1)
})

test('tampered, malformed and duplicate session cookies never reach storage', async t => {
  const { login, read, noDataReads } = fixture(t)
  const cookie = sessionCookie(await login())
  const altered = cookie.slice(0, -1) + (cookie.endsWith('0') ? '1' : '0')
  for (const bad of [altered, cookie + '; ' + cookie, cookie + '.extra', '__Host-ermao_stats=invalid']) {
    checkPrivate(await read(report, bad), 401)
  }
  noDataReads()
})

test('rotating the Worker login key rejects every previous cookie on the next request', async t => {
  const { env, login, read, noDataReads } = fixture(t)
  const oldKey = env.STATS_LOGIN_KEY
  const cookies = [sessionCookie(await login()), sessionCookie(await login())]
  assert.notEqual(...cookies)
  env.STATS_LOGIN_KEY = randomKey()
  for (const old of cookies) {
    checkPrivate(await read(session, old), 401)
    checkPrivate(await read(report, old), 401)
  }
  await rejected(await login({ key: oldKey }), 401, 'invalid_key')
  checkPrivate(await read(session, sessionCookie(await login())), 204)
  noDataReads()
})

test('session signing also requires an independent Worker-only secret', async t => {
  const { env, login, read, noDataReads } = fixture(t)
  const cookie = sessionCookie(await login())
  env.STATS_SESSION_SECRET = env.STATS_LOGIN_KEY
  checkPrivate(await login(), 503)
  env.STATS_SESSION_SECRET = 'too short'
  checkPrivate(await read(session, cookie), 503)
  env.STATS_SESSION_SECRET = randomKey()
  checkPrivate(await read(report, cookie), 401)
  checkPrivate(await read(session, sessionCookie(await login())), 204)
  noDataReads()
})

test('active sessions renew after a day without a second challenge and expire at the server boundary', async t => {
  const { login, read, verify } = fixture(t)
  const start = Date.parse('2026-12-15T00:00:00Z')
  let now = start
  t.mock.method(Date, 'now', () => now)
  const original = sessionCookie(await login())
  now += (day - 1) * 1000
  assert.equal((await read(session, original)).headers.has('Set-Cookie'), false)
  now += 1000
  const renewed = sessionCookie(await read(session, original))
  assert.notEqual(renewed, original)
  now = start + 400 * day * 1000
  checkPrivate(await read(session, original), 401)
  checkPrivate(await read(report, original), 401)
  checkPrivate(await read(session, renewed), 204)
  assert.equal(verify.mock.callCount(), 1)
})

test('logout expires the same cookie and allows a new challenge on this browser', async t => {
  const { post, login, read, verify } = fixture(t)
  const res = await post(signOut, {}, { Cookie: sessionCookie(await login()) })
  checkPrivate(res, 204)
  assert.match(res.headers.get('Set-Cookie'), /^__Host-ermao_stats=; Path=\/; Max-Age=0; Secure; HttpOnly; SameSite=Strict$/)
  checkPrivate(await read(session), 401)
  assert.equal(verify.mock.callCount(), 1)
})
