import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
const read = p => readFileSync(new URL('../'+p, import.meta.url),'utf8')
const zh = 'docs/blog/翻墙工具/'
const en = 'docs/en/blog/access-tools/'
test('Shadowrocket minimum requirements agree across both guides and tool cards',()=>{
 const zhGuide=read(zh+'Shadowrocket新手使用教程.md'),enGuide=read(en+'Shadowrocket新手使用教程.md'),cards=read('docs/.vuepress/data/tool-guide.ts')
 assert.match(zhGuide,/iOS 15 或 iPadOS 15/)
 assert.match(enGuide,/minimum of iOS\/iPadOS 15/)
 assert.match(enGuide,/version \*\*2\.2\.94\*\*/)
 assert.match(cards,/当前版本要求 iOS\/iPadOS 15/)
 for(const s of [zhGuide,enGuide,cards]) assert.doesNotMatch(s,/iOS 13|iPadOS 13/)
})
test('Bettbox and Karing installation instructions include current platform requirements',()=>{
 const bett=read(zh+'bettbox-android-quick-settings.md'),karing=read(zh+'karing.md')
 assert.match(bett,/Android 8\.0/)
 assert.doesNotMatch(bett,/Android 7\.0/)
 assert.match(bett,/https:\/\/github\.com\/appshubcc\/Bettbox\/releases\/latest/)
 assert.match(karing,/macOS 13/)
 const releases=JSON.parse(read('docs/.vuepress/data/tool-releases.json'))
 assert.ok(releases.karing.github.version.startsWith('v1.'))
 assert.notEqual(releases.karing.github.version,releases.karing.ios.version)
 assert.match(karing,/https:\/\/github\.com\/KaringX\/karing\/releases\/tag\/v1\.2\.29\.3210/)
})
test('FlyBit historical prices are explicitly dated and YunJing uses separate units',()=>{
 const fly=read('docs/blog/机场推荐/2026/机场推荐flybit.md'),flyEn=read('docs/en/blog/proxy-reviews/2026/机场推荐flybit.md'),yj=read('docs/blog/机场推荐/2026/机场推荐云镜.md')
 assert.match(fly,/2026 年 3 月 2 日的记录价/)
 assert.match(fly,/并非当前结算报价/)
 assert.match(flyEn,/not current checkout quotes/)
 assert.match(yj,/FlyBit 历史档 128G/)
 assert.match(yj,/FlyBit 历史档 256G/)
 assert.doesNotMatch(yj,/FlyBit 一包 128 GiB|FlyBit 一包 256 GiB/)
 assert.match(yj,/<YunjingUsage \/>/)
 for(const s of [fly,flyEn]) assert.match(s,/https:\/\/goflybit\.com\/#\/register\?code=7h1NCdM7/)
 assert.match(yj,/https:\/\/invite\.yunjingvip\.com\/#\/register\?code=0d1FfEoV/)
})
