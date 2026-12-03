import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.js'

const url = 'https://www.ermao.net/api/claude-env-check'
const env = { PROXYCHECK_API_KEY: 'fixture' }

test('HEAD returns without invoking either the cache or the risk provider', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected upstream') })
  const response = await worker.fetch(new Request(url, { method: 'HEAD',
    headers: { 'CF-Connecting-IP': '192.0.2.1' } }), env, {})
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.equal(await response.text(), '')
  assert.equal(fetchMock.mock.callCount(), 0)
})

test('GET time limit includes reading the upstream body', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const oldCaches = globalThis.caches
  globalThis.caches = { default: { async match() { return undefined } } }
  t.after(() => { globalThis.caches = oldCaches })
  let start
  const reading = new Promise(resolve => { start = resolve })
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => ({
    ok: true,
    json() {
      start()
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }))
    },
  }))
  const pending = worker.fetch(new Request(url, { headers: { 'CF-Connecting-IP': '192.0.2.1' } }), env, {})
  await reading
  t.mock.timers.tick(4500)
  const response = await pending
  assert.equal(response.status, 200)
  assert.equal((await response.json()).riskStatus, 'unavailable')
})
