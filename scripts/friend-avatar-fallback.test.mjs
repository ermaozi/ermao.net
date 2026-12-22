import test from 'node:test'
import assert from 'node:assert/strict'
import { friendAvatarCandidates } from '../docs/.vuepress/utils/friend-avatar-fallback.js'

test('friend avatar recovery tries website-owned icons, ICO first', () => {
  assert.deepEqual(friendAvatarCandidates('https://sellvpn.net/blog/', 'https://www.ermao.net/friends/'), [
    'https://sellvpn.net/favicon.ico',
    'https://sellvpn.net/favicon.svg',
    'https://sellvpn.net/favicon.png',
    'https://sellvpn.net/apple-touch-icon.png',
  ])
})

test('friend avatar recovery never uses unsupported or credential-bearing link schemes', () => {
  for (const link of ['javascript:alert(1)', 'https://user:pass@sellvpn.net/', 'http://[']) {
    assert.deepEqual(friendAvatarCandidates(link, 'https://www.ermao.net/friends/'), [])
  }
})
