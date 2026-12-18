import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import matter from 'gray-matter'
import { require as tsRequire } from 'tsx/cjs/api'

const { tools, devices, channels } = tsRequire('../docs/.vuepress/data/tool-guide.ts', import.meta.url)
const sources = new URL('../docs/blog/翻墙工具/', import.meta.url)
const pages = readdirSync(sources)
  .filter(name => name.endsWith('.md'))
  .map(name => matter(readFileSync(new URL(name, sources), 'utf8')))

test('each client links to its own local guide and shares its release data', () => {
  assert.equal(new Set(tools.map(tool => tool.id)).size, tools.length)
  assert.equal(new Set(tools.map(tool => tool.guide[1])).size, tools.length)
  for (const { id, guide, icon, steps } of tools) {
    assert.ok(existsSync(new URL('../docs/.vuepress/public/img/fanqiang-tools/' + icon, import.meta.url)), icon)
    const guides = pages.filter(page => page.data.permalink === guide[1])
    assert.equal(guides.length, 1, guide[1])
    const { data, content } = guides[0]
    assert.equal(data.pageClass, 'reader-page', id)
    assert.ok(content.includes(`<ToolGuideHeader tool="${id}" />`), id)
    assert.ok(content.includes('import ToolGuideHeader from '), id)
    assert.equal(steps.length, 3, id)
    assert.ok(data.updateTime >= data.createTime, id)
  }
})

test('filtered downloads match device support and official release channels', () => {
  for (const { id, platforms } of tools) {
    for (const os of ['', ...devices.filter(device => platforms.includes(device))]) {
      const builds = channels(id, os)
      assert.ok(builds.length, id + ' ' + os)
      for (const { href, version, date, publishedAt, published } of builds) {
        const store = new URL(href).hostname === 'apps.apple.com'
        if (os) assert.equal(store, os === 'iPhone / iPad', id)
        if (store) assert.match(href, /^https:\/\/apps\.apple\.com\/us\/app\/[\w.-]+\/id\d+$/)
        else {
          assert.match(href, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases\/tag\/v?\d+(?:\.\d+)+$/)
          assert.equal(href.split('/').at(-1), version)
        }
        const local = new Date(Date.parse(publishedAt) + 8 * 3600000).toISOString()
        assert.equal(date, local.slice(0, 10))
        assert.equal(published, '北京时间 ' + date + ' ' + local.slice(11, 16))
        assert.ok(channels(id, '').some(build => build.href === href && build.publishedAt === publishedAt))
      }
    }
  }
})

test('illustrated guides keep their local screenshots, labels and source links together', () => {
  const root = new URL('../docs/.vuepress/public/img/fanqiang-tools/guides/', import.meta.url)
  const used = new Set()
  const subscription = readFileSync(new URL('../docs/blog/文档/翻墙机场订阅新手指南.md', import.meta.url), 'utf8')
  for (const content of [subscription, ...pages.map(page => page.content)]) {
    for (const [figure] of content.matchAll(/<figure class="guide-shot[^"]*"[^>]*>[\s\S]*?<\/figure>/g)) {
      const name = figure.match(/<img src="\/img\/fanqiang-tools\/guides\/([\w.-]+)"/)?.[1]
      assert.ok(name && existsSync(new URL(name, root)), String(name))
      assert.match(figure, /width="[1-9]\d*" height="[1-9]\d*"/)
      assert.match(figure, /alt="[^"]+"/)
      assert.match(figure, /<figcaption>.*<a href="(?:https:\/\/|\/posts\/vpn\/)[^"]*".*<\/figcaption>/)
      used.add(name)
    }
  }
  for (const name of readdirSync(root)) {
    if (/\.(png|webp|jpe?g)$/i.test(name)) assert.ok(used.has(name), name)
  }
})
