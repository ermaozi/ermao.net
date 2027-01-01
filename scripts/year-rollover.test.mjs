import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = p => readFileSync(p,'utf8')
test('current-year public titles, meta and homepage H1 match 2027',()=>{
  for(const p of ['docs/index.md','docs/en/index.md','docs/airport.md','docs/en/airport.md','docs/blog/机场推荐/vpn.md','docs/en/blog/proxy-reviews/vpn.md']) {
    assert.match(read(p), /^title:.*2027/m)
    assert.doesNotMatch(read(p),/^title:.*2026/m)
  }
  const hero=read('docs/.vuepress/components/SeoRouteHeading.vue')
  assert.match(hero, /2027年机场VPN评测与科学上网教程/)
  assert.match(hero,/Access Guides for 2027/)
})
test('New Year coupon issue has fresh creation and update time in both languages; all links remain canonical',()=>{
  for (const [p,url] of [['docs/blog/文档/各大机场优惠券汇总.md','/article/23w1svxa/'],['docs/en/blog/guides/各大机场优惠券汇总.md','/en/article/23w1svxa/']]) {
    const s=read(p)
    assert.match(s,/^createTime: '2027\/01\/01 21:11:10'$/m)
    assert.match(s,/^updateTime: '2027\/01\/01 21:11:10'$/m)
    assert.ok(s.includes('permalink: '+url))
    assert.match(s,/^title:.*34/m)
  }
})
test('historic incident dates and previous FAQ anchors remain intact',()=>{
  assert.match(read('docs/blog/新闻/2026年四月份各大机场断线详解.md'),/^title: 2026年四月/m)
  assert.match(read('docs/blog/跑路机场/机场跑路汇总.md'),/2026-06-09/)
  assert.match(read('docs/blog/机场推荐/vpn.md'),/id="_2026年翻墙机场怎么选最稳"/)
  assert.match(read('docs/en/blog/proxy-reviews/vpn.md'),/id="how-should-i-choose-a-more-reliable-proxy-service-in-2026"/)
})
