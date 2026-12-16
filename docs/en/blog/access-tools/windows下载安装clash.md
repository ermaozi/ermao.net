---
title: Install Clash Verge Rev on Windows, macOS, or Linux
createTime: 2024/10/23 12:21:37
updateTime: '2026/12/16 09:51:23'
permalink: /en/article/0gematwc/
lang: en-US
translationOf: /article/0gematwc/
tags:
  - censorship circumvention
  - VPN
  - Clash
  - Windows
  - Linux
  - macOS
  - Clash Verge
description: Choose an official Clash Verge Rev installer by OS and architecture, import a Clash subscription, and verify the connection without enabling TUN by default.
---

New to Clash Verge Rev? **Choose the right installer, import a subscription, then test one browser with System Proxy.** The app doesn't include servers. Have a Clash/Mihomo-compatible subscription URL or a local Clash YAML file ready.

<!-- more -->

## 1. Download the installer for your computer {#download-and-install}

Open the [latest stable Clash Verge Rev release](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest) and expand **Assets**. Choose an installer, not one of the **Source code** archives.

| System | Installer |
| --- | --- |
| Windows 10 or 11 | Go to **Settings → System → About** and check **System type**. Choose `x64-setup.exe` for x64 or `arm64-setup.exe` for ARM64. Both are 64-bit architectures, but the installers aren't interchangeable. |
| macOS 12 or later | Open **Apple menu → About This Mac**. An Apple chip needs `aarch64.dmg`; an Intel processor needs `x64.dmg`. |
| Debian, Ubuntu, or Deepin | Run `dpkg --print-architecture`. Choose `amd64.deb` for `amd64` or `arm64.deb` for `arm64`. |
| Fedora and other RPM-based systems | Run `uname -m` and pick the matching `.rpm`, such as `x86_64.rpm` or `aarch64.rpm`. |

The Windows installers marked `fixed_webview2` bundle WebView2. Skip them if the normal installer opens the app correctly. For Arch, see the [official installation guide](https://www.clashverge.dev/install.html) for the AUR route, which uses community packages.

## 2. Install and open Clash Verge {#platform-notes}

- **Windows**: Run the `.exe` and follow the installer. If WinGet is available, you can run `winget install --id ClashVergeRev.ClashVergeRev --exact --source winget`.
- **macOS**: Open the `.dmg`, drag Clash Verge to **Applications**, and open it there. If the OS blocks the app, verify the download source rather than disabling system security.
- **Linux**: Open a terminal in the download folder and run the command for your distribution. The examples use the v2.6.0 x64 packages. Use the name of the file you downloaded. Press Tab to complete the name, or quote the path if you type it and it contains spaces.

```bash
# Debian / Ubuntu / Deepin: .deb example
sudo apt install "./Clash Verge_2.6.0_amd64.deb"

# Fedora: .rpm example
sudo dnf install "./Clash Verge-2.6.0-1.x86_64.rpm"
```

Open **Clash Verge** from the application menu.

## 3. Import your subscription and choose a server {#import-and-configure-a-subscription}

1. Open **Profiles** (or **Subscriptions**), paste the URL into the input at the top, and select **Import**. For a local YAML file, select **New → Local**, choose the file, and save.
2. Select the new profile card. Open **Proxies**, confirm that servers appear, and choose a server in the appropriate group. Select **Rule** mode.
3. For a browser, start by enabling **System Proxy** in **Settings** and leave TUN off. If macOS reports insufficient privileges, follow the app’s prompt to install its system service, then retry. Under Rule mode, your profile determines which sites use the proxy.

If you don't have a subscription, see the [proxy plan comparison](/en/posts/vpn/) and check that the provider offers a Clash-compatible link. Subscription URLs often contain account tokens. Keep them out of comments, screenshots, and online converters.

## 4. Verify the connection {#test-the-connection}

Open the site that originally failed. Then look up its domain under **Connections** and check **Chains**. Check **Closed** if the connection has already ended. **The page loads and its connection shows the intended proxy group or server** when the request uses the proxy. A successful latency test alone doesn't prove the site works.

If an application that ignores the system proxy still fails, TUN may help. Follow the [official quick start](https://www.clashverge.dev/guide/quickstart.html) and the service prompts for your version, then retry that application. You don't need both switches to test a browser.

## Frequently asked questions {#frequently-asked-questions}

- **Can’t import the subscription:** Check that you copied the full Clash/Mihomo URL and your plan is active. For a certificate error, check the system clock and contact the subscription provider rather than disabling certificate verification.
- **Browser works but another app doesn't:** Check whether that app uses the system proxy before reinstalling. Test TUN only if needed.
- **Sites that normally work stop loading:** Disable the system proxy or TUN option you just enabled and retry. Then check routing rules, server availability, or conflicts with other proxy apps.

## Official help {#questions-and-updates}

[Install](https://www.clashverge.dev/install.html) · [Import a subscription](https://www.clashverge.dev/guide/profile.html) · [Quick start and interface examples](https://www.clashverge.dev/guide/quickstart.html)
