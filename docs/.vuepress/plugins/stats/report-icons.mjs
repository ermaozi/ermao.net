import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

// Build one same-origin SVG sprite from the project's pinned Iconify collections.
// SVG Logos and Simple Icons are both CC0-1.0. No runtime icon service or user data.
export function buildReportIcons() {
  const logos = require('@iconify/json/json/logos.json')
  const simple = require('@iconify/json/json/simple-icons.json')
  const symbols = []
  const add = (name, body, width = 24, height = 24) => {
    symbols.push(`<symbol id="${name}" viewBox="0 0 ${width} ${height}">${body}</symbol>`)
  }
  const fullColor = {
    chrome: 'chrome', safari: 'safari', edge: 'microsoft-edge', firefox: 'firefox',
    opera: 'opera', ie: 'internetexplorer', google: 'google-icon', bing: 'bing',
    duckduckgo: 'duckduckgo', brave: 'brave', telegram: 'telegram',
    youtube: 'youtube-icon', reddit: 'reddit-icon',
  }
  for (const [name, key] of Object.entries(fullColor)) {
    const icon = logos.icons[key]
    add(name, icon.body, icon.width ?? logos.width, icon.height ?? logos.height)
  }
  const singleColor = {
    wechat: '#0aba5a', github: 'currentColor', x: 'currentColor',
    ecosia: '#22af7d', baidu: '#5476ff', sogou: '#fa7637',
    zhihu: '#288aff', bilibili: '#f36699', qq: '#39a9ef',
    weibo: '#f54d44', yahoo: '#9255ef', openai: 'currentColor',
    perplexity: '#20a6ac', facebook: '#2586ff', instagram: '#e44689',
  }
  for (const [name, color] of Object.entries(singleColor)) {
    const icon = simple.icons[name === 'weibo' ? 'sinaweibo' : name]
    add(name, icon.body.replaceAll('currentColor', color), icon.width ?? simple.width, icon.height ?? simple.height)
  }
  // ermaozi.org uses the same silhouette as our own mark, with a different fill.
  const logo = readFileSync(new URL('../../public/img/logo.svg', import.meta.url), 'utf8')
  const path = logo.match(/<path [^>]*\bd="([^"]+)"/)?.[1]
  if (path) add('ermaozi', `<path fill="#337a87" d="${path}"/>`, 1073, 1024)
  add('yandex', '<circle cx="12" cy="12" r="12" fill="#fc3f1d"/><path fill="#fff" d="M13.4 19h2.5V5H12c-3.4 0-5.2 1.7-5.2 4.3 0 2.1.9 3.3 2.7 4.6L6.4 19h2.9l3.5-5.8-1.3-.9C10 11.3 9.4 10.5 9.4 9.1c0-1.3.9-2.1 2.7-2.1h1.3z"/>')
  add('browser', '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="M3 9h18M6 6.5h.1m3.4 0h.1"/></g>')
  add('remaining', '<g fill="currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></g>')
  return `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('\n')}</svg>`
}
