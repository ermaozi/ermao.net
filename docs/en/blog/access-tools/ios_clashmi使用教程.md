---
title: 'Clash Mi for iOS: Installation, Subscription Import, and Troubleshooting (2026)'
createTime: 2026/03/05 10:34:23
updateTime: 2026/12/24 13:47:45
permalink: /en/blog/clashmi/
lang: en-US
translationOf: /blog/clashmi/
description: Install Clash Mi on iPhone or iPad, import a Clash subscription, connect through TUN, and resolve common profile, memory, and permission errors.
tags:
  - Clash Mi
  - iOS proxy
  - censorship circumvention
  - Mihomo
  - Clash tutorial
---

Clash Mi is a proxy client built around the `mihomo` core, also known as Clash Meta. It supports iOS, macOS, Android, and Windows and is distributed as open-source software at no charge. At the time of the source review, the author had used it as the primary mobile client for about a month and reported a clean interface, no intrusive advertising, reliable background refreshes, and stable connections.

This guide follows four steps: download the client, import a subscription, connect, and troubleshoot common problems.

<!-- more -->

::: tip Installed Clash Mi but have no servers?
A free client does not include a server service. Confirm that the provider offers a Clash / Mihomo subscription and read the [plan and iPhone subscription selection notes](/en/posts/vpn/#ios-subscription). With an existing subscription, continue to the import steps below without buying another.
:::

![Clash Mi website and app overview =256x256](https://image.ermao.net/images/blog/clashmi/20260305_103545-57abfa.png)

Website: [https://clashmi.app/](https://clashmi.app/)

## What the source review liked

- **Current core:** Clash Mi includes and updates `mihomo`, the core commonly called Clash Meta. It is intended to support mainstream Clash-compatible profiles, although compatibility ultimately depends on the profile syntax and features used.
- **Simple setup:** A valid Clash subscription URL can be pasted directly into the app without extensive manual settings.
- **Clean interface:** The main screen avoids unnecessary controls and makes the basic connection flow easier for beginners.

![Clash Mi home-screen preview =480x651](https://image.ermao.net/images/blog/clashmi/20260305_103743-3935fc.png)

## Requirements

| Platform | Minimum version listed by the source |
| --- | --- |
| iOS | 15 or later |
| macOS | 13 or later (current DMG release) |
| Android | 8 or later |
| Windows | 10 or later |

::: tip Prepare a Clash subscription
Clash Mi is only the client. It needs a valid Clash-compatible subscription to provide nodes.

If you do not have one, consult the [proxy-service selection and review guide](/en/posts/vpn/).
:::

## 1. Download and install Clash Mi

### iOS and iPadOS

iPhone and iPad users can obtain the app through either channel:

- **Stable App Store release:** [Open Clash Mi in the App Store](https://apps.apple.com/us/app/clash-mi/id6744321968). It is free to download and requires iOS or iPadOS 15 or later; see the listing for the current version.
- **TestFlight beta:** [Check TestFlight beta availability](https://testflight.apple.com/join/bjHXktB3)

The beta may be full; check the TestFlight page for current availability. If it is full, use the App Store release linked above.

Important details:

- Clash Mi may not appear under a mainland China Apple ID. A supported App Store region such as the United States or Hong Kong may be required. The following page lists shared accounts and their safety restrictions:

<LinkCard title="Shared U.S. Apple IDs for App Store Downloads" href="/en/blog/freeappleid/" description="Shared non-mainland Apple IDs intended only for App Store sign-in. Read the device-lock and privacy warnings before use." />

**Another account channel (sponsored):** If you are comparing Apple ID products, you can also <a href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" class="hxl-offer-link">view Apple ID categories (sponsored)</a>. The supplied product image lists Apple IDs, but we have not verified individual offers. Before buying, confirm that the store region offers your intended app, who controls the account, and how future verification works. An Apple ID does not necessarily include paid apps or their purchase rights. Prefer an account you create and manage yourself; never sign an untrusted account into device Settings or iCloud.

- The App Store and TestFlight versions cannot normally be installed side by side. Installing one may replace the other.

Before switching versions, back up subscriptions, custom configurations, and settings using methods supported by the installed version. Confirm that the target version is still downloadable with your account and that you understand how to restore or re-import the backup. Backups may contain subscription credentials; do not share them publicly. [Apple's TestFlight terms](https://www.apple.com/legal/internet-services/itunes/testflight/) warn that switching versions or deleting a beta can cause data loss; a backup does not guarantee complete recovery across versions. Do not make uninstalling the default first step.

### macOS

The Mac version is installed and updated using an official **DMG package** and requires **macOS 13 (Ventura) or later for the current stable release** ([release notes](https://github.com/KaringX/clashmi/releases/tag/v1.0.35.3002)). Open the [macOS section of the official download page](https://clashmi.app/download#macos), choose the stable or beta release, open the downloaded DMG, and drag Clash Mi into Applications. See the [official macOS installation guide](https://clashmi.app/guide/macos) for details.

### Android, HarmonyOS, Windows, and Linux

Download the package for the intended platform from the project's download page:

👉 [Clash Mi downloads](https://clashmi.app/download)

## 2. Connect in three steps

The screenshots below use iOS.

### Step 1: import the subscription

Open **My Profiles** in the bottom navigation, select **+** in the upper-right corner, choose **Add Profile URL**, and paste the provider's subscription URL.

![Adding a profile URL in Clash Mi =706x480](https://image.ermao.net/images/blog/clashmi/20260305_103809-b1ab1b.png)

### Step 2: activate the imported profile

After importing, select the new subscription card in the profile list so the app knows which profile to use.

![Selecting a profile in Clash Mi =854x422](https://image.ermao.net/images/blog/clashmi/20260305_103816-7c1edf.png)

### Step 3: connect

Return to **Home** and select the round connection button. If the system asks to add a VPN configuration, review the request and allow it.

![Starting the Clash Mi connection =480x543](https://image.ermao.net/images/blog/clashmi/20260305_103836-d45527.png)

## 3. Online dashboard

The **Dashboard** section in Clash Mi provides most of the controls that experienced users may know from browser-based Mihomo dashboards.

- The dashboard is protected by a `secret` by default. View it under **Core Settings**.
- If the built-in dashboard does not work for a particular setup, Clash Mi can temporarily expose another dashboard on the local network. The source guide notes that this option accepts `http` rather than `https`.

## 4. Troubleshooting

### 1) Global mode is enabled, but traffic still does not work

**Cause:** The `GLOBAL` group may not have a selected node or policy.

**Fix:**

- Open **Proxies → GLOBAL** and choose **Node Selection** or **Automatic Selection**.
- Advanced users can add or correct a `GLOBAL` group under `proxy-groups` in the subscription's YAML profile.

### 2) The app says connected, but traffic remains at zero

- Enable the TUN override, apply it, and reconnect.
- On Windows, restart Clash Mi as administrator before enabling TUN.
- If you use the provider's profile without any override, ask the provider whether its subscription is Clash Mi compatible.

### 3) Subscription import fails

Check in this order:

- The subscription URL must return a Clash-compatible YAML profile. The URL itself does not need a `.yml` or `.yaml` suffix. Clash Mi does not directly accept sing-box or raw V2Ray subscriptions.
- You can check whether a public GitHub profile is reachable in a browser. Update or retry a private subscription inside Clash Mi. Don't share the full URL in chats, screenshots, or online converters.
- A URL that opens in a browser may still return the wrong format. Check that your provider offers a Clash/Mihomo profile. If the provider requires a specific `User-Agent`, follow its instructions in the app settings.
- If the subscription domain is blocked on the current network, use another temporary connection before importing it.

To disable the default override where supported, append `overwrite=false` as a subscription URL parameter.

### 4) The connection closes immediately on iOS

Check the error in Clash Mi first. If there is no clear error, try a small profile that you know works. If the small profile connects but the original drops immediately, check rule-set size and memory use. Try reducing `geosite`, `geoip`, and `ip-asn` rules, or use `mrs` rule sets if the profile supports them.

### 5) Windows reports `configure tun interface: Access is denied`

Run Clash Mi as administrator, then reconnect.

### 6) Clash Mi cannot be downloaded or updated

#### iOS and iPadOS

- Use an Apple ID for a region where Clash Mi is available.
- If a TestFlight build was previously installed, the [official Clash Mi FAQ](https://clashmi.app/guide/faq) lists uninstalling and reinstalling as a troubleshooting step for download or update failures. First back up subscriptions, custom configurations, and settings using methods supported by the installed version. Confirm that the target version can still be downloaded with your account and that you understand how to restore or re-import the backup before considering a necessary reinstall. Backups may contain credentials; do not share them publicly. The FAQ also warns that uninstalling on some systems clears X-HWID and reinstalling generates a new value. If your subscription provider relies on it, confirm the provider's rebinding procedure first. A backup does not guarantee recovery across versions or preservation of X-HWID.

#### macOS

- Confirm that the system runs macOS 13 or later. If you still use macOS 12, keep your working older installation rather than overwriting it with the current release.
- Get the DMG package from the [macOS section of the official download page](https://clashmi.app/download#macos), then follow the [official macOS guide](https://clashmi.app/guide/macos) to install or update it.

### 7) Does Clash Mi collect data?

The [App Store privacy label](https://apps.apple.com/us/app/clash-mi/id6744321968) reports “Data Not Collected” as a declaration from developer Supernova Nebula LLC; Apple explicitly says it has not verified this information. This is a developer declaration, not an independent privacy audit by this site, and does not establish the data practices of subscription providers or websites you visit. The dashboard enables a `secret` by default, so a valid secret is required even when access beyond the local device is enabled. Review the current source code, release documentation, and network behavior if this assurance is important to your threat model.

### 8) Control the connection through external URLs

- Connect: `clash://connect?background=true`
- Disconnect: `clash://disconnect?background=true`
- Reconnect: `clash://reconnect?background=true`

## 5. Advanced notes

- A `geo ruleset` cannot be updated manually in the interface; configure its automatic-update interval in the core settings.
- Dashboard actions such as updating or restarting the core, reloading the profile, or updating GEO data may be restricted on some platforms.
- Some Macs require Full Disk Access before a system extension can read the needed configuration files.

## Further reading

- [Mobile Access Guide for Android and iOS](/en/blog/how-to-vpn-on-mobile/)
- [Install and Use Clash on Android](/en/article/eh8f4n86/)
- [Install and Configure Shadowrocket](/en/article/z747kgjd/)
- [Shadowrocket Rules, Split Routing, and Ad Blocking](/en/blog/shadowrocket-rules-config/)
- [Computer Access Guide for Windows and macOS](/en/blog/how-to-vpn-on-computer/)
- [Shared U.S. Apple IDs](/en/blog/freeappleid/)
