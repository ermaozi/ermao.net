import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import handler from './worker.js'

const origin = 'https://www.ermao.net'

// Authenticate through the Worker itself. Only Turnstile's network call is simulated.
export async function loginToStats(t, bindings) {
  const env = {
    ...bindings,
    STATS_LOGIN_KEY: randomBytes(32).toString('hex'),
    STATS_SESSION_SECRET: randomBytes(32).toString('hex'),
    STATS_TURNSTILE_SITE_KEY: 'fixture-site',
    STATS_TURNSTILE_SECRET_KEY: 'fixture-secret',
    STATS_LOGIN_LIMITER: { async limit() { return { success: true } } }
  }
  const ctx = { waitUntil() {} }
  const verify = t.mock.method(globalThis, 'fetch', async (input, init) => {
    const request = new Request(input, init)
    assert.equal(request.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.equal(request.method, 'POST')
    return Response.json({ success: true, action: 'stats_login', hostname: 'www.ermao.net' })
  })
  let login
  try {
    login = await handler.fetch(new Request(origin + '/stats/api/login', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
      body: JSON.stringify({ key: env.STATS_LOGIN_KEY, turnstileToken: 'fixture-token' })
    }), env, ctx)
    assert.equal(login.status, 204)
    assert.equal(verify.mock.callCount(), 1)
  } finally {
    verify.mock.restore()
  }

  const cookie = login.headers.get('Set-Cookie')?.split(';')[0]
  assert.ok(cookie, 'Login must issue a session cookie')
  return query => handler.fetch(new Request(origin + '/stats/api?' + query, {
    headers: { Cookie: cookie }
  }), env, ctx)
}
