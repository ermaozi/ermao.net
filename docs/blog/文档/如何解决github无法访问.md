---
title: GitHub 打不开或连接超时？按 DNS、HTTPS 和 Git 逐步排查
createTime: '2025/02/27 10:07:16'
updateTime: '2026/12/12 22:07:59'
permalink: /article/jddtxrrw/
tags:
  - GitHub
  - DNS
  - VPN
description: GitHub 打不开、git clone 超时或提示证书错误时，按 DNS、HTTPS、Git 分层排查。含 Windows、macOS 和 Linux 命令及结果对照。
---

网页和 `git clone` 是两条不同的连接。先看 [GitHub Status](https://www.githubstatus.com/)，再用下面的只读检查定位故障。**先不要改 DNS，也不要从旧教程复制 Hosts 地址。**

<!-- more -->

## 1. 检查 DNS 和 HTTPS

在 **Windows PowerShell** 运行：

```powershell
Resolve-DnsName github.com -DnsOnly
curl.exe -I --connect-timeout 8 --max-time 20 https://github.com/
```

在 **macOS 或 Linux 终端**运行：

```bash
nslookup github.com
curl -I --connect-timeout 8 --max-time 20 https://github.com/
```

没有 `nslookup` 时，macOS 可用 `dscacheutil -q host -a name github.com`，Linux 可用 `getent ahosts github.com` 观察系统的解析结果。

| 结果 | 接下来检查 |
| --- | --- |
| 查不到地址，curl 报 `Could not resolve host` | 确认其他域名是否也有问题；核对设备的 DNS 和网络设置。不同解析器返回不同 IP，并不能单独证明 DNS 异常。 |
| 有地址，但 curl 超时或连不上 | 确认浏览器和终端是否用了相同代理；换一个获准使用的网络对照。公司或校园网由管理员核对访问规则。 |
| curl 显示证书错误 | 先核对系统日期和时间，再检查是否有企业代理或证书链问题。不要用 `-k`，也不要关闭 Git 的证书校验。 |
| 返回 `HTTP/2 200`、跳转或错误状态码 | HTTP 已有响应；若只看到代理的 `200 Connection established`，不算 GitHub 已响应。浏览器仍打不开时，先试无痕窗口；若是 `403` 或 `429`，看响应提示，不要按 DNS 失败处理。 |

以前改过 Hosts？先备份，只把自己添加的 GitHub 条目注释掉再重试。Windows 文件是 `C:\Windows\System32\drivers\etc\hosts`，macOS/Linux 是 `/etc/hosts`。GitHub 的 IP 会变，[官方 IP 说明](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-githubs-ip-addresses)也不建议把列表当作固定地址。

## 2. 网页正常，但 Git 命令失败

如果你用的是 **HTTPS 仓库地址**，先查一个公开仓库。下面只读 HEAD，不下载项目：

```bash
git ls-remote https://github.com/git/git.git HEAD
```

能看到一串提交哈希和 `HEAD`，说明 Git 的 HTTPS 这条路能通。此时，原仓库若报 `Repository not found` 或鉴权失败，先检查仓库地址、登录账号和访问权限，不必改 DNS。公开仓库也失败，就对照上一步的错误，重点看 Git 和浏览器的代理、证书设置是否一致。

如果原地址以 `git@github.com:` 开头，用的是 **SSH**，网页能打开不代表 SSH 能连。按 [GitHub 官方 SSH 连通性说明](https://docs.github.com/en/authentication/troubleshooting-ssh/error-bad-file-number)区分端口超时与密钥鉴权错误。

**怎么确认修好：**重跑原先失败的那一步。网页能打开、公开仓库返回 HEAD，都不等于私有仓库已恢复权限。还没定位时，对照 [GitHub 官方连接排查](https://docs.github.com/en/get-started/using-github/troubleshooting-connectivity-problems)记录报错和发生条件；分享日志前删掉令牌和私有仓库地址。
