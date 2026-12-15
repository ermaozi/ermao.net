import assert from 'node:assert/strict'
import test from 'node:test'
import { comparePrices, permitted, readRegion } from './airport-public-prices.mjs'

const plans = [
  ['每月-128G', 15, '128.00 GiB'], ['每月-192G', 22, '192.00 GiB'],
  ['每月-256G', 28, '256.00 GiB'], ['每月-512G', 52, '512.00 GiB'],
  ['不限时-128G', 36, '128.00 GiB'], ['不限时-256G', 68, '256.00 GiB'],
  ['不限时-512G', 128, '512.00 GiB'], ['不限时-1024G', 238, '1.00 TiB'],
]
const headings = plans.map(([name]) => '👑 ' + name)
const text = plans.map(([name, price, quota], index) => [
  headings[index], '¥', price + '.00', name.startsWith('每月') ? '/ 月付' : '/ 按流量（不限时）', quota + ' 流量', '其他周期',
].join('\n')).join('\n')

test('only the exact public subscription region and its visible headings are read', async () => {
  const report = await readRegion({
    getByRole(role, options) {
      assert.equal(role, 'region')
      assert.deepEqual(options, { name: '订阅套餐', exact: true })
      return {
        locator(selector) {
          assert.equal(selector, 'h3:visible')
          return { nth: () => ({ waitFor: async () => {} }), allInnerTexts: async () => headings }
        },
        innerText: async () => text,
      }
    },
  })
  assert.equal(report.status, 'matched')
  assert.doesNotMatch(JSON.stringify(report), /其他周期|👑/)
})

test('missing, duplicate, extra, changed or unavailable plans require review, never echo remote text', () => {
  for (const titles of [[], headings.slice(1), [...headings, 'secret'], [...headings.slice(1), headings[1]]]) {
    assert.equal(comparePrices(titles, text).status, 'manual_review')
  }
  for (const changed of [
    text.replace('15.00', '115.00'), text.replace('月付', '季付'), text.replace('128.00', '12.00'),
    text.replace('1.00 TiB', '1.00 GiB'), text.replace('按流量（不限时）', '月付'),
    text.replace('其他周期', '已下架'), text.replace('36.00', 'secret'), text.replace('¥', '$'),
  ]) {
    const report = comparePrices(headings, changed)
    assert.equal(report.status, 'manual_review')
    assert.doesNotMatch(JSON.stringify(report), /secret|👑/)
  }
})

test('only anonymous GET navigation to the exact root and same-origin resources qualify', () => {
  const root = 'https://888.fastfastfast.buzz/'
  assert.ok(permitted(root, 'GET', 'document'))
  assert.ok(permitted(root + 'app.js', 'GET', 'script'))
  for (const url of ['https://example.invalid/', 'https://user@888.fastfastfast.buzz/', root + 'login', root + 'download']) {
    assert.equal(permitted(url, 'GET', 'fetch'), false)
  }
  assert.equal(permitted(root + '?code=123', 'GET', 'document'), false)
  assert.equal(permitted(root, 'POST', 'xhr'), false)
  assert.equal(permitted(root, 'GET', 'websocket'), false)
})
