// Use only known domain suffixes. A reported host must never become an image URL.
const domainBrands = new Map()
function register(brand, names) {
  for (const name of names.trim().split(/\s+/u)) domainBrands.set(name, brand)
}

register('google', `
  google.com google.com.hk google.com.tw google.com.sg google.com.pk google.com.ph
  google.com.vn google.com.au google.com.br google.com.tr google.com.my google.com.mx
  google.co.uk google.co.jp google.co.kr google.co.in google.co.id google.co.th
  google.ca google.de google.fr google.ru google.es google.it google.nl google.cn
  google.hk google.ae google.pl google.ch google.at
`)
register('yandex', `
  yandex.com yandex.com.tr yandex.ru yandex.by yandex.kz yandex.uz yandex.az
  yandex.tj yandex.tm yandex.kg yandex.am yandex.ge yandex.eu yandex.ua ya.ru
`)
register('ermaozi', 'ermaozi.org')
register('bing', 'bing.com bing.net')
register('github', 'github.com')
register('x', 't.co x.com twitter.com')
register('duckduckgo', 'duckduckgo.com duck.com')
register('brave', 'brave.com')
register('ecosia', 'ecosia.org')
register('baidu', 'baidu.com')
register('sogou', 'sogou.com')
register('zhihu', 'zhihu.com')
register('bilibili', 'bilibili.com b23.tv')
register('wechat', 'weixin.qq.com wechat.com')
register('qq', 'qq.com')
register('weibo', 'weibo.com weibo.cn')
register('telegram', 'telegram.org t.me')
register('reddit', 'reddit.com redd.it')
register('youtube', 'youtube.com youtu.be')
register('yahoo', 'yahoo.com yahoo.co.jp')
register('openai', 'chatgpt.com openai.com')
register('perplexity', 'perplexity.ai')
register('facebook', 'facebook.com fb.com')
register('instagram', 'instagram.com')

export function domainIcon(name) {
  if (typeof name !== 'string' || name.length > 254 || !/^[a-z0-9.-]+$/i.test(name) || name.includes('..')) return null
  let host = name.toLowerCase().replace(/\.$/, '')
  // Longest suffix first, e.g. mp.weixin.qq.com before qq.com.
  while (host.includes('.')) {
    if (domainBrands.has(host)) return domainBrands.get(host)
    host = host.slice(host.indexOf('.') + 1)
  }
  return null
}

const browsers = new Set(['chrome', 'safari', 'edge', 'firefox', 'opera', 'wechat', 'ie', 'brave'])
export function browserIcon(row) {
  if (row.remainder) return 'remaining'
  const key = typeof row.label === 'string' ? row.label.trim().toLowerCase() : ''
  return browsers.has(key) ? key : 'browser'
}
