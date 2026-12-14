---
title: Install and Configure Zsh with Oh My Zsh
createTime: '2025/01/27 11:07:08'
permalink: /en/article/106izvxs/
tags:
  - Zsh
  - Oh My Zsh
  - Terminal
  - Linux
  - Debian
  - Shell
  - Command line
description: Install Zsh and Oh My Zsh on Debian or Ubuntu, keep your existing configuration, and try them before changing your default shell.
lang: en-US
translationOf: /article/106izvxs/
---

Zsh offers interactive completion, globbing, prompt customization, and many other shell features. Oh My Zsh is an optional community framework that organizes Zsh configuration, themes, and plugins.

This guide uses Debian or Ubuntu. Commands and package names differ on other distributions.

<!-- more -->

## 1. Install Zsh and Basic Tools

Update the package index and install Zsh, Git, and curl:

```bash
sudo apt update
sudo apt install zsh git curl
```

Upgrading every package is deliberately separate from installation. Review a production server's pending upgrades before running `sudo apt upgrade`.

Confirm the Zsh path:

```bash
command -v zsh
zsh --version
```

Keep your existing terminal open. Changing the login shell can wait until you’ve tested the new setup.

## 2. Install Oh My Zsh

Use the [official installer](https://github.com/ohmyzsh/ohmyzsh/blob/master/tools/install.sh). These steps assume the default `~/.zshrc` and `~/.oh-my-zsh` paths. If you use `ZDOTDIR` or a custom `ZSH`, check your actual paths first.

Back up an existing configuration **before installation** and record the printed directory. Stop if any step fails:

```bash
if [ -L "$HOME/.zshrc" ]; then
  printf '%s\n' 'Symlink detected: back up its target before continuing.' >&2
  false
else
  zsh_backup_dir=$(mktemp -d "$HOME/zsh-backup.XXXXXX") &&
  if [ -e "$HOME/.zshrc" ]; then
    cp -p "$HOME/.zshrc" "$zsh_backup_dir/zshrc"
  fi && printf '%s\n' "$zsh_backup_dir"
fi
```

Download and inspect the official script. It runs with your user permissions; do not use `sudo`:

```bash
omz_review_dir=$(mktemp -d) &&
curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh \
  -o "$omz_review_dir/install.sh" &&
less "$omz_review_dir/install.sh"
```

Only after a successful download and review, run separately:

```bash
KEEP_ZSHRC=yes CHSH=no RUNZSH=no sh "$omz_review_dir/install.sh"
```

This preserves an existing `.zshrc`, leaves the login shell unchanged, and does not launch Zsh. If no `.zshrc` exists, the installer still creates a template. A preserved configuration does not automatically load the framework: compare it with `~/.oh-my-zsh/templates/zshrc.zsh-template` and merge the settings you need, keeping your aliases and variables. Do not add duplicate loading lines. A minimal default-path setup is:

```zsh
export ZSH="$HOME/.oh-my-zsh"
ZSH_THEME="robbyrussell"
plugins=(git)
source "$ZSH/oh-my-zsh.sh"
```

Do not rely on an overwrite prompt with `curl ... | sh`: when standard input is not a terminal, the official script disables overwrite confirmation, login-shell changes, and automatic Zsh startup. Unless explicitly preserved, an existing configuration can be backed up and replaced without asking.

Leave the original Bash window open and run `zsh`. Run the remaining lines one at a time at the new Zsh prompt. `exit` returns to the original shell.

```bash
zsh
print -r -- "Zsh $ZSH_VERSION"
test -r "$ZSH/oh-my-zsh.sh" && whence omz
exit
```

A version number and `omz` confirm that the framework loaded. If startup fails, return to Bash and restore the backup with `cp -p -- "$zsh_backup_dir/zshrc" "$HOME/.zshrc"`. If you had no `.zshrc` before, rename the new file to `.zshrc.disabled` instead; do not overwrite another backup.

## 3. Migrate Settings from Bash

Do not blindly source all of `~/.bashrc` from Zsh: Bash-specific syntax may fail or behave differently. Instead, review the file and copy only portable aliases and environment variables:

```bash
less ~/.bashrc
${EDITOR:-nano} ~/.zshrc
```

Reload the configuration only after entering Zsh; do not source it from Bash:

```bash
source ~/.zshrc
```

For variables required by graphical applications or every login shell, a shell-specific interactive file may be the wrong location. Follow your distribution's guidance for `~/.profile`, environment files, or the service that launches the application.

Root has a separate home directory and configuration. In most cases, keep root's shell minimal and use a normal account plus `sudo` instead of installing a large plugin stack for root.

## 4. Choose a Theme

Oh My Zsh themes are selected in `~/.zshrc`:

```zsh
ZSH_THEME="robbyrussell"
```

List bundled themes:

```bash
find ~/.oh-my-zsh/themes -maxdepth 1 -name '*.zsh-theme' -printf '%f\n' | sort
```

### Powerlevel10k

Powerlevel10k is an optional theme. It still works, but upstream now provides limited support. Use a bundled theme if you do not need a custom prompt. Follow its [official installation instructions](https://github.com/romkatv/powerlevel10k):

```bash
git clone --depth=1 https://github.com/romkatv/powerlevel10k.git \
  "${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/themes/powerlevel10k"
```

Then set:

```zsh
ZSH_THEME="powerlevel10k/powerlevel10k"
```

Restart Zsh or run:

```bash
exec zsh
```

The setup wizard normally starts on first use. Run it again with:

```bash
p10k configure
```

Some prompt styles require a compatible Nerd Font configured in the terminal application. The theme repository documents its recommended fonts and checks.

## 5. Install Useful Plugins

Oh My Zsh already includes plugins such as `git`, `z`, `extract`, and `web-search`. Third-party plugins belong under the custom plugin directory.

### zsh-autosuggestions

```bash
git clone --depth=1 https://github.com/zsh-users/zsh-autosuggestions \
  "${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/plugins/zsh-autosuggestions"
```

It suggests commands from history as you type. The configured key binding or right-arrow key can accept a suggestion.

### zsh-syntax-highlighting

```bash
git clone --depth=1 https://github.com/zsh-users/zsh-syntax-highlighting.git \
  "${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/plugins/zsh-syntax-highlighting"
```

It highlights command syntax interactively. Its project recommends loading it near the end so that it can wrap ZLE widgets created by other plugins.

### Bundled plugins

- `z` jumps among frequently used directories.
- `extract` supplies the `x` helper for supported archive formats:

  ```bash
  x archive.tar.gz
  ```

- `web-search` opens searches from the command line. Remember that query text is sent to the selected search provider.

Enable plugins in one `plugins` declaration in `~/.zshrc`:

```zsh
plugins=(
  git
  z
  extract
  web-search
  zsh-autosuggestions
  zsh-syntax-highlighting
)
```

Then start a fresh shell:

```bash
exec zsh
```

Each plugin increases startup work and may introduce aliases. Enable only what you use, and consult the plugin's README before relying on an alias in scripts.

## 6. Optional Proxy Helpers

For a local SOCKS proxy listening on port `1089`, functions in `~/.zshrc` can set and clear the conventional environment variables:

```zsh
proxy() {
  export ALL_PROXY='socks5h://127.0.0.1:1089'
  export all_proxy="$ALL_PROXY"
  export HTTPS_PROXY='http://127.0.0.1:1089'
  export HTTP_PROXY="$HTTPS_PROXY"
}

unproxy() {
  unset ALL_PROXY all_proxy HTTPS_PROXY HTTP_PROXY
}
```

This example assumes the same local port accepts both SOCKS and HTTP proxy protocols, which is not always true. Match the scheme and port to your client. `socks5h` asks compatible applications to resolve hostnames through the proxy; application support varies.

Do not place proxy usernames, passwords, or tokens directly in a world-readable shell configuration.

## 7. Update, Troubleshoot, or Remove Oh My Zsh

Update manually with the current command:

```bash
omz update
```

The older `upgrade_oh_my_zsh` helper has been superseded by `omz update`.

Measure startup time if the shell becomes slow:

```bash
time zsh -i -c exit
```

Disable recently added plugins one at a time and restart Zsh to isolate the cause.

If you made Zsh your default and want to switch back, follow the steps at the end of this guide first, then verify in a new login session. If an earlier install left `~/.shell.pre-oh-my-zsh`, the uninstaller may try the path in that file before asking whether to remove anything. Check the path first; if it is not the shell you want, do not run the uninstaller yet.

Run this from a Zsh session with Oh My Zsh loaded:

```bash
uninstall_oh_my_zsh
```

If your retained `~/.zshrc` still loads the removed framework, comment out just the line that sources `oh-my-zsh.sh`, not the whole file.

## 8. Optional: Make Zsh Your Login Shell

Once the trial works, you can make Zsh your default. If you prefer to keep Bash, skip this step and run `zsh` whenever you need it.

Run the following in the original Bash window. It prints the previous login shell and changes it only if the Zsh path is listed in `/etc/shells`. Do not use `sudo`.

```bash
old_login_shell="$(getent passwd "$(id -un)" | cut -d: -f7)"
zsh_path="$(command -v zsh)"
printf 'Previous login shell: %s\n' "$old_login_shell"
[ -n "$old_login_shell" ] && [ -n "$zsh_path" ] &&
  grep -Fxq -- "$zsh_path" /etc/shells && chsh -s "$zsh_path"
```

Open a new login session (reconnect if using SSH) and check that `echo "$ZSH_VERSION"` prints a version. Verify the path saved for your account with `getent passwd "$(id -un)" | cut -d: -f7`. Keep the old window open until the new session works. To undo the change, run `chsh -s "$old_login_shell"` in the original window, or use the exact recorded path if you are in another window. Check the saved path again and open a new login session to verify the rollback. Restoring `.zshrc` does not change the login shell.
