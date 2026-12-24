import releases from './tool-releases.json'

export const devices = ['Windows', 'macOS', 'Android', 'iPhone / iPad', 'Linux'] as const
export type Device = typeof devices[number]
type Tool = {
  id: keyof typeof releases
  name: string
  icon: string
  platforms: readonly Device[]
  intro: string
  steps: [string, string, string]
  guide: [label: string, path: `/${string}/`]
}
const desktop = ['Windows', 'macOS', 'Linux'] as const
const multi = ['Android', ...desktop] as const

export const tools: Tool[] = [
  {
    id: 'verge', name: 'Clash Verge Rev', icon: 'verge.png', platforms: desktop,
    intro: '电脑上用 Clash 订阅，我一般装这个。哪个网站走了哪个节点，在「连接」里就能看见。',
    steps: [
      '复制 Clash 订阅地址，打开左边的「订阅」，粘贴后点「导入」。',
      '点一下新加的配置，到「代理」里选「规则」，在代理组里选个节点。',
      '打开「系统代理」，刷新刚才打不开的网页。用完记得关掉系统代理。',
    ],
    guide: ['图文教程', '/article/0gematwc/'],
  },
  {
    id: 'meta', name: 'Clash Meta for Android', icon: 'meta.png', platforms: ['Android'],
    intro: '安卓手机用它导入 Clash 订阅。电脑上有现成的 YAML 文件，也可以直接传到手机里用。',
    steps: [
      '装好 APK，打开「配置」，点右上角的「＋」，选「URL」。',
      '名字随便填，粘贴 Clash 订阅地址，点右上角保存，再点选刚加的配置。',
      '回首页点启动按钮，按提示允许 VPN 连接。到「代理」里换节点。',
    ],
    guide: ['图文教程', '/article/eh8f4n86/'],
  },
  {
    id: 'clashmi', name: 'Clash Mi', icon: 'clashmi.jpg', platforms: devices,
    intro: '免费，电脑和手机都能导入 Clash 订阅。苹果手机需要 iOS 15 或更高版本。',
    steps: [
      '打开「我的配置」，再点右上角「＋」，选「添加配置链接」。',
      '粘贴 Clash 订阅地址，保存。回到配置列表，点一下刚加的那一项。',
      '回首页打开连接开关。iPhone 第一次会问能不能添加 VPN 配置，点「允许」。',
    ],
    guide: ['iPhone 图解', '/blog/clashmi/'],
  },
  {
    id: 'shadowrocket', name: 'Shadowrocket', icon: 'shadowrocket.jpg', platforms: ['iPhone / iPad'],
    intro: '大家说的「小火箭」就是它。美区 App Store 付费下载，用买过的账号可以重新安装。当前版本要求 iOS/iPadOS 15 或更新版本。',
    steps: [
      '复制小火箭订阅，点首页右上角「＋」，把「类型」改成 Subscribe。',
      '把链接粘进 URL，点「完成」。回首页展开订阅，点「连通性测试」。',
      '选个能连通的节点，「全局路由」先选「配置」，打开顶部开关，按提示允许添加 VPN 配置。',
    ],
    guide: ['图文教程', '/article/z747kgjd/'],
  },
  {
    id: 'v2rayn', name: 'v2rayN', icon: 'v2rayn.png', platforms: desktop,
    intro: '电脑上用 V2Ray 订阅可以选它。订阅分组加好以后，要再更新一下才看得到节点。',
    steps: [
      '以 Windows 为例，在「订阅分组」里打开「订阅分组设置」，点「添加」。',
      '填好别名，把订阅链接填到「可选地址 (Url)」。确定后选中新分组，点「订阅分组」里的「更新当前订阅（不通过代理）」。',
      '右键一个节点，选「设为活动」。在「系统代理」里选「自动配置系统代理」。',
    ],
    guide: ['图文教程', '/blog/v2rayn/'],
  },
  {
    id: 'v2rayng', name: 'v2rayNG', icon: 'v2rayng.png', platforms: ['Android'],
    intro: '名字比电脑版多一个 G。安卓手机拿到 V2Ray 订阅，或者想扫码加单个节点，用这个。',
    steps: [
      '打开侧边栏的「订阅分组」，点「＋」。',
      '填备注，把链接粘进 URL。保存后点分组页顶部的更新按钮，勾选「更新订阅」并确认。',
      '回到列表，点选一个节点，点右下角启动。第一次连接按提示允许 VPN。',
    ],
    guide: ['图文教程', '/blog/v2rayng/'],
  },
  {
    id: 'flclash', name: 'FlClash', icon: 'flclash.webp', platforms: multi,
    intro: '安卓和电脑上想用同一套界面，可以装 FlClash。两边添加订阅的位置一样。',
    steps: [
      '打开「配置」，点「添加配置」，选「链接」。',
      '粘贴 Clash 订阅地址，点「提交」。选中新配置，到「代理」里选节点。',
      '回「仪表盘」启动。电脑上用浏览器试的时候，记得打开系统代理。',
    ],
    guide: ['图文教程', '/blog/flclash/'],
  },
  {
    id: 'bettbox', name: 'Bettbox', icon: 'bettbox.webp', platforms: multi,
    intro: '经常在手机上开开关关的，可以把 Bettbox 放进安卓下拉菜单，省得每次都去找 App。',
    steps: [
      '打开「配置」，点「添加配置」，选「URL」。',
      '填名称和 Clash 订阅地址，保存。普通订阅的「Age 私钥」留空就行。',
      '选中配置，到「代理」选节点，回首页启动。安卓先在 App 里连通，再加快捷磁贴。',
    ],
    guide: ['详细教程', '/blog/bettbox-android-quick-settings/'],
  },
  {
    id: 'karing', name: 'Karing', icon: 'karing.jpg', platforms: devices,
    intro: '有好几家机场的订阅，想把节点放到一起挑，用它可以给每条订阅单独起个名字。',
    steps: [
      '打开左上角的设置，点「添加配置」，选「添加配置链接」。',
      '粘贴订阅地址，填好备注，点右上角添加。要跟着机场更新节点，就用链接导入。',
      '回主屏打开连接开关。想换节点，点开关下面的服务器名称。',
    ],
    guide: ['图文教程', '/blog/karing/'],
  },
  {
    id: 'hiddify', name: 'Hiddify', icon: 'hiddify.jpg', platforms: devices,
    intro: '复制好订阅，回到首页就能从剪贴板导入。只想选个配置、点一下连接，用起来挺省事。',
    steps: [
      '复制订阅链接。打开 Hiddify，点首页「＋」，选「剪贴板」。',
      '确认顶部显示新配置。读不到剪贴板的话，选「手动」，填名称和 URL。',
      '点中间的「点击连接」，按系统提示授权，再打开网页试试。',
    ],
    guide: ['图文教程', '/blog/hiddify/'],
  },
  {
    id: 'sfa', name: 'sing-box for Android', icon: 'sfa.png', platforms: ['Android'],
    intro: '有完整的 sing-box JSON 配置再选它。下载时认准 SFA 开头的 APK，普通 Clash 订阅不能直接用。',
    steps: [
      '打开「仪表」，点「配置」旁边的「＋」，选「手动创建」。',
      '填名称，类型选「远程」，粘贴能返回完整 sing-box 配置的链接，点「创建」。',
      '在「仪表」确认配置名，点右下角的启动按钮。配置里用了 TUN 的话，第一次按提示允许 VPN 连接。',
    ],
    guide: ['图文教程', '/blog/sing-box-android/'],
  },
]

type Release = { version: string, date: string, publishedAt: string }
type Source = { repo?: string, app?: string, github?: Release, ios?: Release }

function channel(release: Release, href: string, label: string) {
  const time = new Date(Date.parse(release.publishedAt) + 8 * 3600000).toISOString().slice(11, 16)
  return { ...release, href, label, published: '北京时间 ' + release.date + ' ' + time }
}

export function channels(id: Tool['id'], selected: Device | '') {
  const { repo, app, github, ios }: Source = releases[id]
  const result = []
  if (app && ios && (!selected || selected === 'iPhone / iPad'))
    result.push(channel(ios, 'https://apps.apple.com/us/app/' + app, 'App Store'))
  // Keep the verified package list with its version even between scheduled checks.
  if (repo && github && selected !== 'iPhone / iPad')
    result.push(channel(github, 'https://github.com/' + repo + '/releases/tag/' + github.version, 'GitHub'))
  return result
}
