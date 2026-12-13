import assert from 'node:assert/strict'
import {test} from 'node:test'
import {summarizeTags,findRisingTag} from '../docs/.vuepress/plugins/stats/client/tag-summary.mjs'
test('tag totals count each view once per tag and recognize aliases without guessing tag names', () => {
  assert.deepEqual(summarizeTags([
    {path:'/article/a.html',current:6,previous:3},
    {path:'/article/a.html',current:6,previous:3},
    {path:'/blog/b/',current:7,previous:1},
    {path:'/missing/',current:40,previous:40},
  ], {'/article/a/':['VPN','vpn','网络'], '/blog/b/':['vpn']}), [
    {title:'VPN',current:13,previous:4,delta:9,supportingArticles:2,grossGain:9,largestGain:6},
    {title:'网络',current:6,previous:3,delta:3,supportingArticles:1,grossGain:3,largestGain:3},
  ])
})

test('there is no rising topic when dozens of overlapping tags come from only one viral article', () => {
  const tags = ['/half/', '/one/', '/spread/']
  const pageTags = {'/article/viral/': tags, '/article/second/': ['/half/'], '/article/third/': ['/spread/'], '/article/fourth/': ['/spread/']}
  const rows = summarizeTags([
    {path:'/article/viral/', current:50, previous:1},
    {path:'/article/second/', current:2, previous:1},
    {path:'/article/third/', current:20, previous:1},
    {path:'/article/fourth/', current:15, previous:1},
  ], pageTags)
  assert.equal(findRisingTag(rows)?.title, '/spread/')
  assert.equal(findRisingTag(rows.filter(t=>t.title !== '/spread/')), null)
})
