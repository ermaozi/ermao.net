// Preserve Plume's friend cards and original avatar URLs. Only retry failed images.
const SELECTOR = '.vp-friends .vp-friend .avatar img'
const PLACEHOLDER = '/images/friend-avatar-placeholder.svg'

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

export function installFriendAvatarFallback() {
  const attempted = new WeakMap()
  const recover = image => {
    if (!image.matches(SELECTOR)) return
    const previous = attempted.get(image) || new Set()
    previous.add(image.src)
    attempted.set(image, previous)
    const link = image.closest('.vp-friend')?.querySelector('a.title[href]')
    const candidates = [
      ...(link ? friendAvatarCandidates(link.href, window.location.href) : []),
      new URL(PLACEHOLDER, window.location.origin).href,
    ]
    const next = candidates.find(url => !previous.has(url))
    if (next) {
      previous.add(next)
      image.src = next
    } else {
      // Even an offline / unavailable placeholder must not leave a broken image.
      image.style.visibility = 'hidden'
    }
  }
  const onError = event => {
    if (event.target instanceof HTMLImageElement) recover(event.target)
  }
  // Image error events do not bubble; capture also works for SPA navigation.
  document.addEventListener('error', onError, true)
  // SSR images can already have failed before Vue mounted.
  for (const image of document.querySelectorAll(SELECTOR)) {
    if (image.complete && image.naturalWidth === 0) recover(image)
  }
  return () => document.removeEventListener('error', onError, true)
}
