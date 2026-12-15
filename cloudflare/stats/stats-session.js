// The only credential accepted by the report API is a session signed using
// the login key and a Worker-only signing secret. Neither that key nor Turnstile tokens go in a URL.
const COOKIE = '__Host-ermao_stats'
const MAX_AGE = 400 * 86400
const ACTION = 'stats_login'
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const REPORT = '/stats/api'
const LOGIN = REPORT + '/login'
const LOGOUT = REPORT + '/logout'
const STATUS = REPORT + '/session'
const encoder = new TextEncoder()
const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
}
const cookie = (value, age) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`
const cleared = { 'Set-Cookie': cookie('', 0) }
const reply = (status, code, headers, extra) => new Response(
  code ? JSON.stringify({ code, ...extra }) : null,
  { status, headers: { ...privateHeaders, ...(code && { 'Content-Type': 'application/json' }), ...headers } },
)
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('')
const bytes = hexString => Uint8Array.from(hexString.match(/../g), pair => parseInt(pair, 16))
const sign = (key, message) => crypto.subtle.sign('HMAC', key, encoder.encode(message))
const verify = (key, mac, message) => crypto.subtle.verify('HMAC', key, mac, encoder.encode(message))
function importKey(raw) {
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

// Knowing the login key alone must never allow minting a cookie. Rotating
// either secret invalidates every session without consulting a database.
async function sessionKey(signingSecret, loginKey) {
  const master = await importKey(encoder.encode(signingSecret))
  return importKey(await sign(master, 'ermao.stats.v1\0' + loginKey))
}

async function issue(key, origin, now) {
  const value = `v1.${now}.${hex(crypto.getRandomValues(new Uint8Array(16)))}`
  const signature = await sign(key, `session\0${origin}\0${value}`)
  return { 'Set-Cookie': cookie(value + '.' + hex(signature), MAX_AGE) }
}

async function sessionAge(request, key, origin, now) {
  const entries = (request.headers.get('Cookie') || '').split(';')
    .map(s => s.trim()).filter(s => s.startsWith(COOKIE + '='))
  if (entries.length !== 1) return null
  const parts = /^(v1\.([1-9]\d{8,10})\.[a-f0-9]{32})\.([a-f0-9]{64})$/.exec(entries[0].slice(COOKIE.length + 1))
  if (!parts) return null
  const age = now - Number(parts[2])
  if (age < -60 || age >= MAX_AGE) return null
  return await verify(key, bytes(parts[3]), `session\0${origin}\0${parts[1]}`) ? age : null
}

async function readLogin(request) {
  if (!request.body || Number(request.headers.get('Content-Length')) > 8192) return null
  // Limit chunked requests as well as requests carrying Content-Length.
  const reader = request.body.getReader()
  const buf = new Uint8Array(8192)
  let length = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      if (length + value.byteLength > buf.length) {
        await reader.cancel()
        return null
      }
      buf.set(value, length)
      length += value.byteLength
    }
    const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buf.subarray(0, length)))
    if (typeof body?.key !== 'string' || !body.key || body.key.length > 1024
      || typeof body.turnstileToken !== 'string' || !body.turnstileToken.trim()
      || body.turnstileToken.length > 2048) return null
    return body
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

async function verifyChallenge(token, hostname, secret, ip) {
  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(VERIFY_URL, {
      method: 'POST', body, signal: controller.signal, redirect: 'manual',
    })
    if (!response.ok) throw new Error('Siteverify unavailable')
    const result = await response.json()
    return result?.success === true && result.action === ACTION && result.hostname === hostname
  } finally {
    clearTimeout(timeout)
  }
}

// Return private response headers only for an authenticated GET /stats/api.
// Every other path exits here, before public CORS, parameters, KV or D1.
export async function authorizeStats(request, env, url) {
  const { pathname, origin, hostname } = url
  const suppliedOrigin = request.headers.get('Origin')
  const site = request.headers.get('Sec-Fetch-Site')
  if (url.protocol !== 'https:' || url.port || ![REPORT, LOGIN, LOGOUT, STATUS].includes(pathname)) {
    return reply(404, 'not_found')
  }
  const write = pathname === LOGIN || pathname === LOGOUT
  if (request.method !== (write ? 'POST' : 'GET')) {
    return reply(405, 'method_not_allowed', { Allow: write ? 'POST' : 'GET' })
  }
  if (((write || suppliedOrigin !== null) && suppliedOrigin !== origin)
    || (site && site !== 'same-origin')) return reply(403, 'wrong_origin')
  if (write && (url.search || request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')) {
    return reply(400, 'invalid_request')
  }
  if (pathname === LOGOUT) return reply(204, null, cleared)

  const secret = env.STATS_LOGIN_KEY
  const signingSecret = env.STATS_SESSION_SECRET
  const siteKey = env.STATS_TURNSTILE_SITE_KEY
  const challengeSecret = env.STATS_TURNSTILE_SECRET_KEY
  if (![secret, signingSecret, siteKey, challengeSecret].every(v => typeof v === 'string' && v.trim())
    || new Set([secret, signingSecret, siteKey, challengeSecret]).size !== 4
    || signingSecret.trim().length < 32 || secret.length > 1024 || !env.STATS_LOGIN_LIMITER?.limit) {
    return reply(503, 'not_configured')
  }
  const now = Math.floor(Date.now() / 1000)
  try {
    const key = await sessionKey(signingSecret, secret)
    if (pathname === LOGIN) {
      const ip = request.headers.get('CF-Connecting-IP')
      const limit = await env.STATS_LOGIN_LIMITER.limit({ key: 'stats-login:' + (ip || 'unknown') })
      if (!limit.success) return reply(429, 'too_many_attempts', { 'Retry-After': '60' })
      const body = await readLogin(request)
      if (!body) return reply(400, 'invalid_request')
      if (!await verifyChallenge(body.turnstileToken, hostname, challengeSecret, ip)) {
        return reply(403, 'challenge_failed')
      }
      // Web Crypto compares the MAC in native code. Login and session messages
      // have distinct prefixes, so a login value cannot be used as a session.
      const expected = await sign(key, 'login\0' + secret)
      if (!await verify(key, expected, 'login\0' + body.key)) return reply(401, 'invalid_key')
      return reply(204, null, await issue(key, origin, Math.floor(Date.now() / 1000)))
    }
    const age = await sessionAge(request, key, origin, now)
    if (age === null) {
      return reply(401, 'login_required', cleared, pathname === STATUS ? { siteKey } : undefined)
    }
    // Renew on active visits, without racing the two parallel report calls.
    const renewal = pathname === STATUS && age >= 86400 ? await issue(key, origin, now) : {}
    if (pathname === STATUS) return reply(204, null, renewal)
    return privateHeaders
  } catch {
    // Never log secrets, request bodies or siteverify responses.
    return reply(503, 'auth_unavailable')
  }
}
