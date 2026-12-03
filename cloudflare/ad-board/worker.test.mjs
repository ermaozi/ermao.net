import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.js'

test('an already committed like succeeds even if cleanup fails', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {})
  const id = '92d65b29-e95f-4103-af1f-845ec8644047'
  const row = { id, content: 'test note', color: 'mint', x: 3, y: 2, layer: 12,
    likes_count: 1, liked_by_me: 1, has_links: 0, created_at: '2026-12-03T00:00:00Z' }
  let batchCount = 0
  const response = await worker.fetch(new Request(`https://www.ermao.net/api/board/notes/${id}/like`, {
    method: 'POST', headers: { Origin: 'https://www.ermao.net', 'CF-Connecting-IP': '192.0.2.15' },
  }), {
    VISITOR_HASH_SECRET: 'fixture-'.repeat(5), TURNSTILE_SECRET: 'fixture',
    DB: {
      async batch() { batchCount++ },
      prepare(sql) {
        return {
          bind() { return this },
          async first() { return sql.includes('liked_by_me') ? row : { id } },
          async all() { throw new Error('cleanup fixture') },
        }
      },
    },
  })
  assert.equal(batchCount, 1)
  assert.equal(response.status, 200)
  const result = await response.json()
  assert.equal(result.data.note.likedByMe, true)
  assert.equal(warn.mock.callCount(), 1)
})
