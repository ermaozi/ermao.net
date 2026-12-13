---
url: /en/article/fanqiang/index.md
description: >-
  Check whether your router accepts your OpenVPN or WireGuard profile, choose a
  setup, then verify routing and roll back safely.
---
If only a phone or computer needs a VPN or proxy, start with an app. For a single Apple TV, check the tvOS app first. A router setup makes more sense for consoles or several devices that should share the same routing policy.






























## Match the device to your configuration

* **Your device can run an app:** [Choose a client by platform](/en/article/fanqiang-tools/) or follow the [Apple TV steps](/en/blog/HyperOrbit/#apple-tv).
* **The router has a VPN client and your provider can supply its configuration:** keep the stock firmware and import the matching profile.
* **The router only has a VPN server, or you have a Clash or VLESS subscription it cannot read:** use an app or try an [OpenWrt side router](/en/blog/softrouter/). A VPN server is for connecting back to your network; it does not give your devices a VPN exit.









## Configure the stock VPN client

1. Record the full model, region, hardware revision, and firmware version. Check the exact model's vendor documentation. Features vary within Huawei, Xiaomi, and TP-Link product lines. See [TP-Link's VPN client example](https://www.tp-link.com/us/support/faq/3135/) if your model supports it.
2. Export the current settings and note your original DNS and routing. Ask your provider for a profile the router accepts: typically an `.ovpn` file for OpenVPN, or WireGuard settings in the form your router supports. Keep private keys and configuration files out of third-party converters.
3. Add the profile under **VPN Client**. Assign one test device if the firmware supports it. From that device, check ordinary sites, the intended service, DNS, and the actual exit for IPv4 and IPv6. The connection indicator alone does not show which traffic is routed.
4. Disable the new profile and check that the original network still works. If the router cannot select individual devices, avoid testing while others depend on the connection.









## If stock firmware does not support your setup

A separate [OpenWrt side router](/en/blog/softrouter/) lets you test a single device before changing the household network. You can return that device to automatic IP and DNS without flashing the main router.

If you do need to flash, find the exact device in the [OpenWrt hardware table](https://openwrt.org/toh/start). Prepare backups and a usable recovery path, then verify the image and its checksum. There is no universal Xiaomi SSH-unlock or partition-write procedure; recovery and first installation are not interchangeable. If the device documentation does not match your hardware revision and current firmware, stop.






## Verify the result and roll back

Check that local services such as printing or casting still work. Compare the intended routing rules with the actual IPv4 and IPv6 exit. Then confirm you can restore the old route by disabling the profile or reverting your test device's gateway and DNS. Throughput depends on the hardware, protocol, and upstream connection.












## Provider and client references

Confirm the supported protocol before choosing a plan. See [SSONE](/en/article/ssone/), [CocoDuck](/en/article/cocoduck/), or the [plan comparison](/en/posts/vpn/). For single devices, see [Clash Verge Rev](/en/article/0gematwc/), [Clash Meta for Android](/en/article/eh8f4n86/), or [Shadowrocket](/en/article/z747kgjd/). For a broader overview, see [router setup options](/en/blog/router-setup-guide/).
