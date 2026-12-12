---
url: /en/article/fanqiang-tools/index.md
description: >-
  Choose a client for Windows, macOS, Linux, Android, or iOS, then download it,
  import the matching subscription, and test your connection.
---
Check your **subscription format** before installing a client. Choose a Clash client for a Clash subscription, or use the named client if your provider supplies a v2rayN, v2rayNG, or sing-box subscription. If you have a link for just one server, use the client's option to import a node, not its subscription form.

## Which client should I install?

| Device | Client and setup guide |
| --- | --- |
| Windows | [Clash Verge Rev](/en/article/0gematwc/), or v2rayN if that is the only format your provider offers |
| macOS | [Clash Verge Rev](/en/article/6vxkmmuh/). Check whether your Mac uses Apple silicon or Intel before downloading. |
| Linux desktop | [Linux client setup](/en/blog/how-to-vpn-on-computer/). Clash Verge Rev is an option if you have a Clash subscription. |
| Android | Use [Clash Meta for Android](/en/article/eh8f4n86/) for Clash subscriptions or v2rayNG for its own format. |
| iPhone or iPad | [Clash Mi](/en/blog/clashmi/) for a Clash subscription on iOS or iPadOS 15 or later. Use [Shadowrocket](/en/article/z747kgjd/) if you already own it or your provider gives you a compatible subscription for it. |
| Router or TV | Start with the [router setup guide](/en/blog/softrouter/) if multiple devices need it. For just one phone or computer, start with an app instead. |

If your provider only supports its own app, install that app. If you do not yet have a subscription, see the [subscription guide](/en/article/jichang-subscription-guide/) or [plan comparison](/en/posts/vpn/).

## Install, import, and test

1. **Install one client.** Use the table and official download links. Check x64 versus ARM64 on Windows, or Apple silicon versus Intel on a Mac.
2. **Copy the matching subscription URL.** For example, choose the provider's Clash URL for Clash Verge Rev. Subscription URLs often contain account credentials, so do not share yours or paste it into an unknown converter.
3. **Import it and check for servers.** In Clash Verge Rev, import the URL under Subscriptions, then select a server under Proxies. For mobile clients, use the linked setup guide. If the list stays empty, refresh the subscription first.
4. **Enable the connection.** On desktop, start with the system proxy and test in a browser. If an app does not use the system proxy, consult its setup guide for TUN. On a phone, enable the connection and approve the OS prompt to add a VPN configuration if shown. Use rule-based routing and check the selected server group.
5. **Verify in a browser.** Open the site you want to reach, then a site you can usually access without the proxy. Test specific apps afterward. A Connected badge or a latency result does not prove that a particular site works.

You can use the system proxy and rule-based routing at the same time. The system proxy sends traffic from compatible apps to the client. Routing rules decide which of that traffic uses a server and which goes direct.

## Troubleshoot the symptom

| Symptom | What to check first |
| --- | --- |
| Import error or empty server list | Copy the matching URL again and refresh. Check for a truncated link or expired plan. |
| Server has a latency result, but the browser cannot connect | Check the system proxy and selected server group. Disconnect other clients and try a different server. |
| Every server times out | Refresh the subscription and try a second network, such as a mobile hotspot. If neither network works, check the provider's service status. |
| A single app or service fails | Check whether the app uses the system proxy. Read any account or location error before assuming the server is down. |
| Local sites slow down | Check the routing rule that matches the slow site. For more detail, see the [Clash rules guide](/en/blog/clash-rules-config/). |
| The app does not appear in the App Store | Open its official listing and check regional availability and OS requirements. |

## Official downloads

* **Desktop:** [Clash Verge Rev](https://www.clashverge.dev/) · [v2rayN](https://github.com/2dust/v2rayN/releases/latest)
* **Android:** [Clash Meta for Android](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/latest) · [v2rayNG](https://github.com/2dust/v2rayNG/releases/latest)
* **iPhone and iPad:** [Clash Mi](https://clashmi.app/) · [Shadowrocket on the US App Store](https://apps.apple.com/us/app/shadowrocket/id932747118)
* **Other formats:** [Official sing-box clients](https://sing-box.sagernet.org/clients/) · [Hiddify releases](https://github.com/hiddify/hiddify-app/releases/latest)

For device-specific screenshots and settings, see the [desktop guide](/en/blog/how-to-vpn-on-computer/) or the [mobile guide](/en/blog/how-to-vpn-on-mobile/).
