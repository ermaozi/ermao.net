export function friendAvatarCandidates(href, pageUrl) {
  try {
    const site = new URL(href, pageUrl)
    if (!['https:', 'http:'].includes(site.protocol) || site.username || site.password) return []
    return ['/favicon.ico', '/favicon.svg', '/favicon.png', '/apple-touch-icon.png']
      .map(path => new URL(path, site.origin).href)
  } catch {
    return []
  }
}
