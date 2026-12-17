import { execFileSync } from 'node:child_process'
import { appendFile, mkdir, writeFile } from 'node:fs/promises'

const source = 'https://goflybit.com/'
const statement = '注册即可免费试用 2G'
const limit = 512 * 1024
const scope = '只比对官网静态导航页的公开文字。未执行网页脚本、注册、试用或核价。'

// The runner already has Python 3. Parse markup as data on stdin, without loading any page resources.
const extractText = String.raw`
from html.parser import HTMLParser
import re, sys

blocks = ('p','div','li','section','article','header','footer','h1','h2','h3','h4','h5','h6')

class Text(HTMLParser):
    skip = None
    depth = 0

    def handle_starttag(self, tag, attrs):
        if self.skip:
            if tag == self.skip:
                self.depth += 1
            return
        if tag in blocks or tag == 'br':
            print()
        if tag in ('area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'):
            return
        a = {k: (v or '').lower() for k, v in attrs}
        style = re.sub(r'\s+', '', a.get('style', ''))
        if (tag in ('head','title','script','style','noscript','template','iframe','svg','textarea','canvas')
            or 'hidden' in a or a.get('aria-hidden') == 'true'
            or {'hidden','sr-only','visually-hidden','d-none'}.intersection(a.get('class', '').split())
            or re.search(r'display:none|visibility:(hidden|collapse)|opacity:0(?![.\d])|content-visibility:hidden', style)):
            self.skip, self.depth = tag, 1

    def handle_endtag(self, tag):
        if tag == self.skip:
            self.depth -= 1
            if not self.depth:
                self.skip = None
        elif not self.skip and tag in blocks:
            print()

    def handle_data(self, data):
        if not self.skip:
            print(''.join(data.split()), end='')

parser = Text()
parser.feed(sys.stdin.buffer.read().decode('utf-8'))
parser.close()
`

function matches(html) {
  const text = execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-I', '-S', '-X', 'utf8', '-c', extractText], {
    input: html, encoding: 'utf8', timeout: 3000, maxBuffer: limit, stdio: 'pipe',
  })
  // A separate withdrawal notice invalidates the claim even if the old line remains.
  if (/取消|失效|暂停|停止|终止|结束|过期|已下线|已关闭|作废|非免费|收费|不再|不提供|并非|改为|有误|不实|曾经|已撤/.test(text.replaceAll('\n', ''))) return false
  return /^(?:(?:活动)?推广返佣40%[，,])?注册即可免费试用2G[。！!]?$/m.test(text)
}

export async function checkFlyBit(request = fetch) {
  const report = { checkedAt: new Date().toISOString(), source, statement, scope, status: 'manual_review' }
  try {
    const response = await request(source, {
      method: 'GET', redirect: 'manual', credentials: 'omit', referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10_000),
    })
    if (response.status !== 200 || !/^text\/html(?:;|$)/i.test(response.headers.get('content-type') ?? '')
        || Number(response.headers.get('content-length')) > limit) {
      await response.body?.cancel()
      return { ...report, note: '官网未直接返回符合要求的 HTML，请人工复核。' }
    }
    const chunks = []
    let bytes = 0
    for await (const chunk of response.body) {
      bytes += chunk.length
      if (bytes > limit) return { ...report, note: '正文超过大小限制，请人工复核。' }
      chunks.push(chunk)
    }
    if (matches(Buffer.concat(chunks))) return { ...report, status: 'matched', note: '官网静态正文仍有这句文案。' }
    return { ...report, note: '未找到原句或上下文有变化，请人工复核。' }
  } catch {
    return { ...report, note: '未能读取或解析官网静态正文，请人工复核。' }
  }
}

export function jobSummary(report) {
  return `## FlyBit 官网文案核对\n\n${report.checkedAt} · [官方导航页](${report.source})\n\n核对原句「${report.statement}」\n\n**${report.note}**\n\n${report.scope}\n`
}

if (import.meta.main) {
  const report = await checkFlyBit()
  const summary = jobSummary(report)
  await mkdir('artifacts', { recursive: true })
  await writeFile('artifacts/airport-public-evidence.json', JSON.stringify(report, null, 2) + '\n')
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary)
  console.log(summary)
}
