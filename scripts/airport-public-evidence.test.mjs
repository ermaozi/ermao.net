import assert from 'node:assert/strict'
import test from 'node:test'
import { checkFlyBit, jobSummary } from './airport-public-evidence.mjs'

const claim = '注册即可免费试用 2G'
const html = body => new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
const checkText = body => checkFlyBit(async () => html(body))

test('one anonymous GET of the exact navigation URL, with no follow-up requests', async () => {
  const calls = []
  const report = await checkFlyBit(async (url, options) => {
    calls.push({ url, options })
    return html('<h1>FlyBit</h1><p>活动推广返佣 40%，注册即可<b>免费试用</b>&nbsp;2G</p><a href="/invite?secret">入口</a>')
  })
  assert.equal(calls.length, 1)
  const [{ url, options }] = calls
  assert.equal(url, 'https://goflybit.com/')
  assert.deepEqual(options, {
    method: 'GET', redirect: 'manual', credentials: 'omit', referrerPolicy: 'no-referrer', signal: options.signal,
  })
  assert.ok(options.signal instanceof AbortSignal)
  assert.equal(report.status, 'matched')
  assert.equal(report.statement, claim)
  assert.match(jobSummary(report), /未执行网页脚本、注册、试用或核价/)
  assert.doesNotMatch(JSON.stringify(report) + jobSummary(report), /invite|secret/)
})

test('a changed allowance, monthly plan or withdrawn offer requires review', async () => {
  for (const body of [
    '注册即可免费试用 12G', claim + 'B/月', claim + '/月', claim + 'B', claim + ' 已取消',
    '注册即可试用 2G', '注册即可非免费试用 2G', '取消「' + claim + '」',
    '<p>' + claim + '</p><p>试用活动已取消</p>', '<p>非免费</p><p>' + claim + '</p>',
    '<p>注册即可免费</p><p>试用 2G</p>', '原文仅供参考，' + claim, '',
  ]) {
    const report = await checkText(body)
    assert.equal(report.status, 'manual_review', body)
    assert.match(jobSummary(report), /人工复核/)
  }
})

test('hidden text, metadata, scripts and HTML comments cannot establish the claim', async () => {
  for (const fragment of [
    '<head><title>TEXT</title></head>', '<!-- TEXT -->', '<meta content="TEXT">', '<img alt="TEXT">',
    '<style>TEXT</style>', '<script>TEXT</script>', '<template>TEXT</template>', '<noscript>TEXT</noscript>',
    '<div hidden><div>example</div><p>TEXT</p></div>', '<span aria-hidden="true">TEXT</span>',
    '<p style="display: none !important">TEXT</p>', '<p class="sr-only">TEXT</p>',
  ]) {
    assert.equal((await checkText(fragment.replace('TEXT', claim))).status, 'manual_review', fragment)
  }
})

test('redirects, HTTP errors, non-HTML, oversized bodies and timeouts never retry or disclose remote data', async () => {
  for (const request of [
    () => Response.redirect('https://example.invalid/private'),
    () => new Response(claim, { status: 503, headers: { 'Content-Type': 'text/html' } }),
    () => new Response(claim),
    () => new Response(claim, { headers: { 'Content-Type': 'text/html', 'Content-Length': '10000000' } }),
    () => html('<p>' + claim + '</p>' + ' '.repeat(512 * 1024)),
    () => { throw new DOMException('private', 'TimeoutError') },
  ]) {
    let calls = 0
    const report = await checkFlyBit(async () => { calls += 1; return request() })
    assert.equal(calls, 1)
    assert.equal(report.status, 'manual_review')
    assert.match(jobSummary(report), /人工复核/)
    assert.doesNotMatch(JSON.stringify(report) + jobSummary(report), /private|example\.invalid/)
  }
})
