---
title: "Install OpenWrt on an x86 Mini PC: Image, Drive and First Boot"
createTime: '2024/10/14 19:35:47'
updateTime: '2026/12/16 09:51:23'
permalink: /en/article/9zktdhyx/
lang: en-US
translationOf: /article/9zktdhyx/
tags:
  - OpenWrt
  - routers
  - software routers
  - firmware installation
description: "Choose the OpenWrt x86-64 image for UEFI or legacy BIOS, verify its checksum, write it to a spare drive and test before joining your network."
---

Use this procedure for an **x86-64 mini PC** that can boot from a USB drive or removable disk. Start with a spare drive and leave the original system disk untouched. For ARM devices such as the R2S and R4S, follow the exact model's instructions in the [OpenWrt hardware table](https://openwrt.org/toh/start).

<!-- more -->

<span id="process-in-one-sentence"></span>
<span id="what-you-need"></span>
<span id="download-the-openwrt-firmware-and-imaging-tool"></span>
<span id="download-openwrt"></span>
<span id="download-an-imaging-tool"></span>

## Choose and verify the image

1. Check whether the device boots in UEFI or legacy BIOS mode. Have a blank USB drive, a computer for writing it, a display, and an Ethernet cable ready.
2. Choose a stable **Generic x86/64** release in the [OpenWrt Firmware Selector](https://firmware-selector.openwrt.org/?id=generic&target=x86%2F64). Use **COMBINED-EFI (EXT4)** for UEFI or **COMBINED (EXT4)** for legacy BIOS. A standalone ROOTFS image is not a complete bootable disk. If you are upgrading an existing installation, follow the [x86 upgrade instructions](https://openwrt.org/docs/guide-user/installation/openwrt_x86) instead. An image can remain available to download after support ends. [OpenWrt 24.10 no longer receives security updates](https://lists.openwrt.org/pipermail/openwrt-announce/2026-December/000091.html); for a new install, choose a maintained stable release for your exact device.
3. Compare the SHA-256 of the downloaded `.img.gz` with the official value for that exact build and file. Replace the quoted path in `Get-FileHash -Algorithm SHA256 -LiteralPath "full path to image"` (PowerShell), `shasum -a 256 "full path to image"` (macOS), or `sha256sum "full path to image"` (Linux). Do not use the image if they differ.

<span id="create-the-bootable-drive"></span>
<span id="upload-the-openwrt-firmware"></span>
<span id="write-the-firmware"></span>

## Write to a spare drive

Open the verified image in [Etcher](https://github.com/balena-io/etcher/releases). Disconnect unrelated removable drives, select the spare USB drive, and confirm its model and capacity before starting. Let verification finish. **Writing erases the target's partitions and data.** If the target is unclear or the tool identifies it as a system disk, stop rather than forcing it. Cancel any prompt from Windows to format the resulting partitions.

<span id="install-openwrt"></span>
<span id="connect-the-small-computer"></span>
<span id="boot-the-small-computer"></span>
<span id="reboot"></span>

## Boot and test without joining your home network

1. Boot the mini PC from the USB drive using its one-time boot menu. Leave the original disk alone. If the drive does not boot, recheck the image checksum, the UEFI or legacy selection, and the device's boot requirements.
2. Connect one computer directly to the OpenWrt LAN port, turn off its Wi-Fi, and let it obtain an address automatically. A fresh official image normally uses `192.168.1.1`; after confirming that the computer has an address on that subnet, open `http://192.168.1.1/`. Check the local console and the documented port mapping if the page does not open. Do not guess which Ethernet jack is LAN.
3. Set a unique administrator password and confirm you can sign in after a reboot. If the router boots but the page does not load, check the LAN address and DHCP, then confirm that LuCI is included in that particular image.

<span id="closing-note"></span>

## Join the network or roll back

Pick the [main-router or side-router layout](/en/blog/softrouter/) before joining the existing network. Configure the LAN address, DHCP, and cabling for that layout first. To move to an SSD, verify the disk model and recovery plan, then use a separate SSD you are prepared to erase; keep the original system disk. To undo a USB-only trial, shut down, remove the USB drive, and boot from the original disk.
