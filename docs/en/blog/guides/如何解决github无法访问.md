---
title: GitHub Won’t Load or Connect? Diagnose DNS, HTTPS, and Git
createTime: '2025/02/27 10:07:16'
updateTime: '2026/12/12 22:07:59'
permalink: /en/article/jddtxrrw/
tags:
  - GitHub
  - DNS
  - Connectivity
description: Diagnose GitHub connectivity with read-only DNS, HTTPS, and Git checks for Windows, macOS, and Linux. Match the error to the next step.
lang: en-US
translationOf: /article/jddtxrrw/
---

The GitHub website and a `git clone` command use separate connections. Check [GitHub Status](https://www.githubstatus.com/) first, then run these read-only checks. Don't start by swapping DNS servers or copying fixed Hosts entries from an old guide.

<!-- more -->

## 1. Check DNS and HTTPS

In **Windows PowerShell**:

```powershell
Resolve-DnsName github.com -DnsOnly
curl.exe -I --connect-timeout 8 --max-time 20 https://github.com/
```

In a **macOS or Linux terminal**:

```bash
nslookup github.com
curl -I --connect-timeout 8 --max-time 20 https://github.com/
```

If `nslookup` isn't installed, use `dscacheutil -q host -a name github.com` on macOS or `getent ahosts github.com` on Linux to see how the system resolves the name.

| Result | Next check |
| --- | --- |
| No address; curl says `Could not resolve host` | Try another domain and inspect the device's DNS and network settings. Different IPs from two resolvers aren't proof of interference. |
| An address resolves, but curl times out | Check whether the browser and terminal use the same proxy. Compare on another permitted network, or ask the office or campus network administrator. |
| curl reports a certificate error | Check the system date and time, then investigate the certificate chain or managed proxy. Do not disable TLS verification. |
| HTTP returns a success, redirect, or error status | You reached an HTTP service; a proxy’s initial `200 Connection established` alone does not count. Try a private window if only the browser fails; check the response instructions for `403` or `429` instead of treating them as DNS failures. |

If you previously added GitHub entries to Hosts, back up the file and comment out only your entries before retrying. The file is `C:\Windows\System32\drivers\etc\hosts` on Windows and `/etc/hosts` on macOS/Linux. [GitHub's IP address guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-githubs-ip-addresses) explains why static addresses can go stale.

## 2. The website works but Git fails

For an **HTTPS remote**, check a public repository. This reads HEAD without cloning:

```bash
git ls-remote https://github.com/git/git.git HEAD
```

A commit hash and `HEAD` show that Git over HTTPS works. If the original repository then says `Repository not found` or reports an authentication error, check its address, account, and access instead of changing DNS. If the public repository fails too, compare the error with the first step and check whether Git uses different proxy or trust settings from the browser.

A remote starting with `git@github.com:` uses **SSH**, so a working browser tells you little about it. Use [GitHub's SSH connectivity guidance](https://docs.github.com/en/authentication/troubleshooting-ssh/error-bad-file-number) to distinguish a port timeout from a key error.

**Verify the fix:** repeat the original failing request. A working web page or public Git repository doesn't verify access to a private one. See [GitHub's connectivity checklist](https://docs.github.com/en/get-started/using-github/troubleshooting-connectivity-problems) if the problem persists, and remove tokens and private repository URLs before sharing logs.
