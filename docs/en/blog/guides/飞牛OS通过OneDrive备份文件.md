---
title: Upload FNOS Files to OneDrive with Docker and Test a Restore
createTime: '2025/01/06 12:15:17'
updateTime: '2026/12/12 22:07:59'
permalink: /en/article/aofygutj/
tags:
  - FNOS
  - Docker
  - OneDrive
  - Backup
  - NAS
description: Configure an upload-only OneDrive container on FNOS with a read-only source, preview changes, and test a restore before running it in the background.
lang: en-US
translationOf: /article/aofygutj/
---

To send an FNOS folder to OneDrive without letting cloud changes write back to your NAS, use **upload-only mode, no remote deletion, and a read-only source mount**. Start with one test file, then prove you can recover it before adding real files.

<!-- more -->

## 1. Prepare a folder and account

You need Docker on your FNOS NAS and a Microsoft account with enough OneDrive space. Enable SSH on your local network in FNOS and sign in as a regular NAS user: `ssh YOUR_USER@NAS_LAN_IP`. Do not switch to a root shell. The examples use `sudo docker`; omit `sudo` if your user can already run Docker.

Copy the original absolute path of a folder you can write to from the FNOS file manager. Replace the first line below with that path (avoid commas in the path), then keep the same SSH terminal open for all steps:

```bash
BASE='/vol1/1000/your-user/documents'
CONFIG="$BASE/onedrive-conf"
DATA="$BASE/onedrive-upload"
FOLDER="FNOS-archive-$(date +%Y%m%d-%H%M%S)"
(umask 077; mkdir -p -- "$CONFIG" "$DATA/$FOLDER") &&
  printf 'FNOS restore test\n' > "$DATA/$FOLDER/restore-test.txt"
```

Check that setup succeeded and `DATA` contains only the folder you want to upload. If you already have a OneDrive job, choose a fresh `BASE`; never run two containers with the same configuration. The configuration directory holds account credentials and must not be shared or placed inside the upload folder.

## 2. Authorize and preview

Paste this into the same terminal:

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

Open the authorization URL printed in the terminal and sign into the intended Microsoft account. You may land on a blank page after granting consent. Copy the **full redirect URL** from the address bar and paste it at the SSH prompt. Do not share that URL.

The preview lists planned actions without transferring files; it still stores authorization under `CONFIG`. Look for dry-run in the output and check that it plans to create the new `FNOS-archive-…` folder and upload only `restore-test.txt`. Stop if the account, paths, or actions differ from what you expect.

## 3. Upload one file and restore it

Run one real sync of the test directory:

```bash
run_onedrive --rm -it --name fnos-onedrive-test -e ONEDRIVE_SYNC_ONCE=1
sha256sum "$DATA/$FOLDER/restore-test.txt"
```

Find the file in [OneDrive on the web](https://onedrive.live.com/), download it somewhere **outside the synchronized directory**, then open it or check that its SHA-256 matches. If the file is missing or different, check the logs before adding real data.

## 4. Start background uploads

Put the files you want to upload in the same `FNOS-archive-…` directory. These commands start the container and show its latest output:

```bash
run_onedrive -d --name fnos-onedrive --restart unless-stopped
sudo docker logs --tail 80 fnos-onedrive
```

Pause it with `sudo docker stop fnos-onedrive`. If the logs report a permission error, check that your NAS user can read the source files and write the configuration directory. Don't switch the container user to root or grant broad directory permissions.

**Keep an independent backup.** Preventing remote deletion does not prevent a modified or corrupted local file from replacing its current cloud version. Keep a separate copy of important data and test restoring from it.

[Official OneDrive client Docker guide](https://github.com/abraunegg/onedrive/blob/master/docs/docker.md) · [Upload-only and remote-deletion options](https://github.com/abraunegg/onedrive/blob/master/docs/usage.md#performing-a-one-way-upload-synchronisation-with-microsoft-onedrive) · [Docker read-only bind mounts](https://docs.docker.com/engine/storage/bind-mounts/)
