import test from 'node:test'
import assert from 'node:assert/strict'
import { domainIcon, browserIcon } from '../docs/.vuepress/plugins/stats/client/brand-names.mjs'
import { buildReportIcons } from '../docs/.vuepress/plugins/stats/report-icons.mjs'

test('domain marks respect DNS label boundaries, country variants and the most specific brand', () => {
  for (const [host, expected] of [
    ['www.google.com.hk', 'google'], ['Google.co.jp', 'google'], ['cn.bing.com', 'bing'],
    ['yandex.com.tr', 'yandex'], ['t.co', 'x'], ['github.com.', 'github'],
    ['search.brave.com', 'brave'], ['mp.weixin.qq.com', 'wechat'], ['news.qq.com', 'qq'],
    ['ermaozi.org', 'ermaozi'],
  ]) assert.equal(domainIcon(host), expected, host)
  for (const host of ['notgoogle.com', 'google.com.example.org', 'github.io', 'bad..bing.com',
    'https://www.google.com', 'unknown.example', 'x.com/#other', null]) {
    assert.equal(domainIcon(host), null)
  }
})

test('browser labels and unnamed remainder get distinct, local icons', () => {
  for (const label of ['Chrome', 'Safari', 'Firefox', 'Edge', 'WeChat', 'IE', 'Opera']) {
    assert.equal(browserIcon({ label }), label.toLowerCase())
  }
  assert.equal(browserIcon({ label: 'Other' }), 'browser')
  assert.equal(browserIcon({ label: 'unlisted client' }), 'browser')
  assert.equal(browserIcon({ remainder: true }), 'remaining')
})

test('the report sprite is self-contained and has no broken or duplicate references', () => {
  const svg = buildReportIcons()
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])
  const available = new Set(ids)
  assert.equal(available.size, ids.length)
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(available.has(ref), ref)
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|\bhref=|\bon\w+=|url\((?!#)/i)
  for (const name of ['chrome', 'safari', 'edge', 'wechat', 'firefox', 'opera', 'ie', 'browser',
    'remaining', 'github', 'google', 'bing', 'x', 'duckduckgo', 'yandex', 'ermaozi', 'brave', 'ecosia']) {
    assert.ok(available.has(name), name)
  }
})
