#!/usr/bin/env node

import fs from 'node:fs/promises'
import path from 'node:path'
import { parseSiteFrontmatter } from './site-frontmatter.mjs'
import { glob } from 'glob'
import { validateSiteDates } from '../data/site-date.mjs'

const root = process.cwd()
const docsDir = path.join(root, 'docs')
const now = new Date()
const markdownFiles = (await glob('docs/**/*.md', {
  ignore: [
    'docs/.vuepress/dist/**',
    'docs/.vuepress/.cache/**',
    'docs/.vuepress/.temp/**',
  ],
})).sort()

const pages = []
const errors = []
const warnings = []
const geoNotes = []

const addIssue = (bucket, type, file, message) => {
  bucket.push({ type, file, message })
}

const exists = async (file) => {
  try {
    await fs.access(file)
    return true
  }
  catch {
    return false
  }
}

const toText = (value) => {
  if (value == null) return ''
  if (typeof value === 'string') return value.trim()
  return String(value).trim()
}

const addRouteVariants = (routeSet, route) => {
  if (!route || !route.startsWith('/')) return

  routeSet.add(route)
  routeSet.add(decodeURI(route))

  const trimmed = route.endsWith('/') && route !== '/' ? route.slice(0, -1) : route
  routeSet.add(trimmed)
  routeSet.add(`${trimmed}/`)
  routeSet.add(`${trimmed}/index.html`)

  if (route.endsWith('/')) {
    routeSet.add(`${route}index.html`)
  }
}

const cleanUrl = (raw) => {
  let url = raw.trim()
  if (url.startsWith('<') && url.endsWith('>')) {
    url = url.slice(1, -1)
  }

  const titledLink = url.match(/^(\S+)(?:\s+"[^"]*")?$/)
  return titledLink ? titledLink[1] : url
}

const stripHashAndQuery = (url) => url.split('#')[0].split('?')[0]

const isExternalLike = (url) =>
  /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)

const shouldSkipMarkdownTarget = (content, index, url) => {
  if (content[index - 1] === '@') return true
  if (!url || url.startsWith('#')) return true
  return isExternalLike(url)
}

for (const file of markdownFiles) {
  const raw = await fs.readFile(file, 'utf8')
  try {
    const parsed = parseSiteFrontmatter(raw)
    pages.push({ file, raw, ...parsed })
  }
  catch (error) {
    addIssue(errors, 'frontmatter-parse', file, error.message)
  }
}

const routeSet = new Set(['/'])
const permalinkMap = new Map()
const descriptionMap = new Map()

for (const page of pages) {
  const permalink = toText(page.data?.permalink)
  if (permalink) {
    addRouteVariants(routeSet, permalink)

    if (!permalinkMap.has(permalink)) {
      permalinkMap.set(permalink, [])
    }
    permalinkMap.get(permalink).push(page.file)
  }

  if (page.data?.home) {
    addRouteVariants(routeSet, '/')
  }

  const description = toText(page.data?.description)
  if (description) {
    if (!descriptionMap.has(description)) {
      descriptionMap.set(description, [])
    }
    descriptionMap.get(description).push(page.file)
  }
}

for (const [permalink, files] of permalinkMap.entries()) {
  if (files.length > 1) {
    addIssue(errors, 'duplicate-permalink', files.join(', '), permalink)
  }
}

for (const [description, files] of descriptionMap.entries()) {
  if (files.length > 1) {
    addIssue(errors, 'duplicate-description', files.join(', '), description)
  }
}

for (const page of pages) {
  const frontmatter = page.data || {}
  const isHome = Boolean(frontmatter.home)
  const isStatsPage = page.file === 'docs/stats.md'
  const isSpecialPage = isHome || isStatsPage

  const title = toText(frontmatter.title)
  const description = toText(frontmatter.description)
  const permalink = toText(frontmatter.permalink)

  if (!title && !isSpecialPage) {
    addIssue(errors, 'missing-title', page.file, 'Missing frontmatter title')
  }

  if (!description && !isSpecialPage) {
    addIssue(errors, 'missing-description', page.file, 'Missing frontmatter description')
  }

  if (!permalink && !isHome) {
    addIssue(errors, 'missing-permalink', page.file, 'Missing frontmatter permalink')
  }

  if (description && description.length < 45 && !isSpecialPage) {
    addIssue(warnings, 'short-description', page.file, `${description.length} chars`)
  }

  if (description && description.length > 180) {
    addIssue(warnings, 'long-description', page.file, `${description.length} chars`)
  }

  if (/^:{3,4}\s+card-masonry\b/m.test(page.content)) {
    addIssue(warnings, 'client-only-card-masonry', page.file, 'Card masonry content is empty in SSR HTML')
  }

  for (const issue of validateSiteDates(frontmatter, now)) {
    addIssue(errors, issue.type, page.file, issue.message)
  }

  if (page.file.includes('/机场推荐/') && !/202[0-9]/.test(toText(frontmatter.updateTime))) {
    addIssue(warnings, 'review-missing-update-time', page.file, 'Airport review has no explicit updateTime')
  }

  if (page.file.includes('/机场推荐/') && /无日志|永不跑路|跑路风险低|完美解锁/.test(page.content)) {
    addIssue(geoNotes, 'claim-needs-evidence-review', page.file, 'Contains a high-trust claim; verify source and wording')
  }
}

for (const file of ['docs/.vuepress/dist/index.html', 'docs/.vuepress/dist/en/index.html']) {
  if (!await exists(file)) continue

  const html = await fs.readFile(file, 'utf8')
  const start = html.indexOf('<div class="vp-post-list"')
  const end = html.indexOf('<div class="vp-posts-aside"', start)
  const postList = start >= 0 && end > start ? html.slice(start, end) : ''
  const images = postList.match(/<img\b[^>]*>/g) ?? []
  const priorityImages = images.filter(image =>
    image.includes('loading="eager"') && image.includes('fetchpriority="high"'),
  )
  const pagination = postList.match(/<div class="page-range"[^>]*>([\s\S]*?)<\/div>/)?.[1]

  if (!postList.includes('class="vp-post-item"')) {
    addIssue(errors, 'homepage-posts-missing-from-ssr', file, 'Initial HTML has no post items')
  }
  if (/<template><div class="vp-post-item"/.test(postList)) {
    addIssue(errors, 'homepage-posts-inert-template', file, 'SSR post items are trapped in inert template elements')
  }
  // A text-only first post has no LCP image; do not require an artificial banner.
  const firstPostStart = postList.indexOf('class="vp-post-item"')
  const nextPostStart = postList.indexOf('class="vp-post-item"', firstPostStart + 1)
  const firstPost = postList.slice(firstPostStart, nextPostStart < 0 ? undefined : nextPostStart)
  const expectedPriorityImages = /<img\b/.test(firstPost) ? 1 : 0
  if (priorityImages.length !== expectedPriorityImages) {
    addIssue(errors, 'homepage-image-priority', file, `Expected ${expectedPriorityImages} eager/high image, found ${priorityImages.length}`)
  }
  if (priorityImages[0] && /\.(?:jpe?g|png|webp)/i.test(priorityImages[0]) && !priorityImages[0].includes('srcset=')) {
    addIssue(errors, 'homepage-image-srcset', file, 'Priority raster image has no responsive srcset')
  }
  if (pagination && (pagination.match(/<button\b/g)?.length ?? 0) > 5) {
    addIssue(errors, 'homepage-pagination-range', file, 'Homepage pagination is not using the stable compact range')
  }
  if (!html.includes('<script data-cfasync="false" type="module" src=')) {
    addIssue(errors, 'homepage-rocket-loader-bypass', file, 'Vue entry script is not excluded from Rocket Loader')
  }
  const appPath = html.match(/<script data-cfasync="false" type="module" src="([^"]+)"/)?.[1]
  if (appPath) {
    const app = await fs.readFile(path.join(docsDir, '.vuepress/dist', appPath), 'utf8')
    if (/import\(["']\.\/[^"']+\.js["']\)/.test(app)
      || /["']assets\/[^"']+\.js["']/.test(app)) {
      addIssue(errors, 'homepage-lazy-asset-version', file, 'Lazy JavaScript assets are missing the cache version')
    }
  }
  const stylePreload = html.match(/rel="preload" href="(\/assets\/style-[^"]+)" as="style"/)?.[1]
  const stylesheet = html.match(/rel="stylesheet" href="(\/assets\/style-[^"]+)"/)?.[1]
  if (!stylesheet || stylePreload !== stylesheet
    || !/^\/assets\/style-[\w-]{8}\.css$/.test(stylesheet)
    || !await exists(path.join(docsDir, '.vuepress/dist', stylesheet))) {
    addIssue(errors, 'homepage-style-cache-version', file, 'Critical CSS preload and stylesheet must share an existing query-free, content-hashed path')
  }
}

for (const file of await glob('docs/.vuepress/dist/assets/*.js')) {
  const code = await fs.readFile(file, 'utf8')
  if (/(?:from|import)["']\.\/(?!app-)[^"']+\.js["']/.test(code)) {
    addIssue(errors, 'lazy-asset-static-import-version', file, 'Lazy chunk dependency is missing the cache version')
  }
}

const trustRoutes = [
  '/about/',
  '/editorial-policy/',
  '/review-methodology/',
  '/affiliate-disclosure/',
  '/corrections/',
]

for (const route of trustRoutes) {
  if (!routeSet.has(route)) {
    addIssue(errors, 'missing-trust-page', 'docs/', route)
  }
}

const resolveRelativeCandidates = (sourceFile, target) => {
  const resolved = path.resolve(path.dirname(path.join(root, sourceFile)), decodeURI(target))
  const candidates = [resolved]

  if (!path.extname(resolved)) {
    candidates.push(`${resolved}.md`, path.join(resolved, 'index.md'))
  }

  return candidates
}

const hasExistingCandidate = async (candidates) => {
  for (const candidate of candidates) {
    if (await exists(candidate)) return true
  }
  return false
}

for (const page of pages) {
  const linkPattern = /(!?)\[[^\]\n]*(?:\][^\[]*)?\]\(([^)]+)\)/g
  let match

  while ((match = linkPattern.exec(page.content)) !== null) {
    const isImage = match[1] === '!'
    const url = cleanUrl(match[2])

    if (isImage && url.startsWith('https://image.ermao.net/')) {
      if (!/^!\[[^\n]*\s+=[1-9]\d*x[1-9]\d+\]\(/.test(match[0])) {
        addIssue(errors, 'missing-inline-image-dimensions', page.file, url)
      }
    }

    if (shouldSkipMarkdownTarget(page.content, match.index, url)) continue

    const target = stripHashAndQuery(url)
    if (!target) continue

    if (isImage) {
      if (target.startsWith('/')) {
        const publicTarget = path.join(root, 'docs/.vuepress/public', decodeURI(target.replace(/^\//, '')))
        const docsTarget = path.join(docsDir, decodeURI(target.replace(/^\//, '')))

        if (!await hasExistingCandidate([publicTarget, docsTarget])) {
          addIssue(errors, 'missing-local-image', page.file, url)
        }
      }
      else if (!await hasExistingCandidate(resolveRelativeCandidates(page.file, target))) {
        addIssue(errors, 'missing-local-image', page.file, url)
      }

      continue
    }

    if (target.startsWith('/')) {
      const routeVariants = [
        target,
        target.endsWith('/') ? target.slice(0, -1) : `${target}/`,
        target.endsWith('/') ? `${target}index.html` : `${target}/index.html`,
      ]

      if (routeVariants.some((route) => routeSet.has(route))) continue

      if (target.endsWith('.md')) {
        const absoluteMarkdown = path.join(docsDir, decodeURI(target.replace(/^\//, '')))
        if (await exists(absoluteMarkdown)) continue
      }

      // Public files can be deliberately linked, e.g. a full-size illustration or its license.
      // Require a real file within the published public directory, not just a matching prefix.
      const publicDir = path.join(root, 'docs/.vuepress/public')
      const publicTarget = path.resolve(publicDir, decodeURI(target.replace(/^\//, '')))
      if (publicTarget.startsWith(publicDir + path.sep)) {
        const stat = await fs.stat(publicTarget).catch(() => null)
        if (stat?.isFile()) continue
      }

      addIssue(errors, 'broken-absolute-link', page.file, url)
    }
    else if (!await hasExistingCandidate(resolveRelativeCandidates(page.file, target))) {
      addIssue(errors, 'broken-relative-link', page.file, url)
    }
  }
}

const printIssues = (label, issues) => {
  console.log(`${label}: ${issues.length}`)

  for (const issue of issues.slice(0, 80)) {
    console.log(`- [${issue.type}] ${issue.file}: ${issue.message}`)
  }

  if (issues.length > 80) {
    console.log(`- ... ${issues.length - 80} more`)
  }
}

console.log(`Audited ${markdownFiles.length} markdown files.`)
printIssues('Errors', errors)
printIssues('Warnings', warnings)
printIssues('GEO review queue', geoNotes)

if (errors.length > 0) {
  process.exitCode = 1
}
