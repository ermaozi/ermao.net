---
title: 飞牛 OS 用 Docker 同步到 OneDrive：单向上传与恢复验证
createTime: '2025/01/06 12:15:17'
updateTime: '2026/12/12 22:07:59'
permalink: /article/aofygutj/
tags:
  - 飞牛OS
  - docker
  - OneDrive
  - 备份
  - 文件
description: 在飞牛 OS 用 Docker 将指定目录单向上传到 OneDrive，不让容器改写源文件。按预演、少量上传和恢复验证的顺序操作。
---

想把飞牛 NAS 的一批文件传到 OneDrive，又不想让云端改动本地？用 Docker 跑 OneDrive 客户端，设置**单向上传、不删除云端文件、源目录只读**。先用一个小文件验证能传也能恢复，再放正式文件。

<!-- more -->

## 1. 准备目录和账号

你需要一台启用了 Docker 的飞牛 NAS，以及有足够空间的 Microsoft 账号。在飞牛系统设置为局域网启用 SSH，从电脑终端运行 `ssh 你的用户名@NAS局域网IP`。登录后用普通 NAS 用户操作，不要切换到 root。下面用 `sudo docker`，如果你的用户本来就能运行 Docker，可以去掉 `sudo`。

在文件管理器找到一个你能写入的目录，复制**原始路径**。下面第一行换成你的路径（路径不能含英文逗号）；后面几步在同一个 SSH 终端完成：

```bash
BASE='/vol1/1000/你的用户名/文档'
CONFIG="$BASE/onedrive-conf"
DATA="$BASE/onedrive-upload"
FOLDER="FNOS-archive-$(date +%Y%m%d-%H%M%S)"
(umask 077; mkdir -p -- "$CONFIG" "$DATA/$FOLDER") &&
  printf 'FNOS restore test\n' > "$DATA/$FOLDER/restore-test.txt"
```

确认命令没有报错，且 `DATA` 里只有这次准备上传的目录。如果已经存在 OneDrive 同步任务，请换一个新的 `BASE`，不要让两个容器共用配置。配置目录保存账号授权，不能放进上传目录或共享出去。

## 2. 授权并预演

在同一个终端粘贴：

```bash
run_onedrive() {
  sudo docker run "$@" \
    --mount "type=bind,source=$CONFIG,target=/onedrive/conf" \
    --mount "type=bind,source=$DATA,target=/onedrive/data,readonly" \
    -e "ONEDRIVE_UID=$(id -u)" -e "ONEDRIVE_GID=$(id -g)" \
    -e ONEDRIVE_UPLOADONLY=1 -e ONEDRIVE_NOREMOTEDELETE=1 \
    driveone/onedrive:latest
}

run_onedrive --rm -it --name fnos-onedrive-test \
  -e ONEDRIVE_DRYRUN=1 -e ONEDRIVE_SYNC_ONCE=1 -e ONEDRIVE_VERBOSE=1
```

按终端提示，在浏览器打开授权链接，登录正确的 Microsoft 账号。授权后可能看到空白页：复制浏览器地址栏的**完整跳转地址**，粘到 SSH 终端的提示处并回车。不要把这个地址发给别人。

预演只列计划操作，不传文件；授权信息会保存在 `CONFIG`。终端应提示 dry-run，计划中新建的目录应是刚才的 `FNOS-archive-…`，文件是 `restore-test.txt`。路径、账号或操作不对就停在这里。

## 3. 上传一个文件，下载回来比对

预演正确后，真实运行一次，仍然只传测试目录：

```bash
run_onedrive --rm -it --name fnos-onedrive-test -e ONEDRIVE_SYNC_ONCE=1
sha256sum "$DATA/$FOLDER/restore-test.txt"
```

在 [OneDrive 网页](https://onedrive.live.com/)找到测试文件，下载到**不参与同步**的目录。打开确认内容，也可比较 SHA-256。找不到或不一致，先检查终端日志，不要开始上传正式文件。

## 4. 开始长期运行

测试无误后，把要上传的文件放进对应的 `FNOS-archive-…` 目录。执行下列命令后，容器会在后台开始上传：

```bash
run_onedrive -d --name fnos-onedrive --restart unless-stopped
sudo docker logs --tail 80 fnos-onedrive
```

需要暂停时运行 `sudo docker stop fnos-onedrive`。日志如果提示权限不足，核对 NAS 账号能否读取上传目录、写入配置目录；不要改成 root 运行，也不要把目录权限全开。

**留一份独立备份。** 虽然这里关闭了云端删除，本地文件被改坏后仍可能上传并覆盖云端版本。重要文件应另外保存在不参与同步的副本里，定期从那个副本验证恢复。

[OneDrive 客户端官方 Docker 文档](https://github.com/abraunegg/onedrive/blob/master/docs/docker.md) · [单向上传与不删除选项](https://github.com/abraunegg/onedrive/blob/master/docs/usage.md#performing-a-one-way-upload-synchronisation-with-microsoft-onedrive) · [Docker 只读挂载](https://docs.docker.com/engine/storage/bind-mounts/)
