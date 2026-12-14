---
title: Zsh 安装与配置 - 使用 Oh My Zsh 美化终端
createTime: '2025/01/27 11:07:08'
permalink: /article/106izvxs/
tags:
  - Zsh
  - Oh My Zsh
  - 终端
  - Linux
  - Debian
  - Shell
  - 命令行
description: 在 Debian 或 Ubuntu 安装 Zsh 和 Oh My Zsh，先备份配置、试用主题和插件，再决定是否更换默认 Shell。
---

在 Debian 或 Ubuntu 上安装 Zsh 和 Oh My Zsh，不需要先换掉 Bash。先在当前终端试用，确认配置正常，再决定新登录时要不要默认进入 Zsh。

<!-- more -->

## 1. 环境配置

### 1.1 安装基本工具

只安装本教程需要的三个软件包：

```bash
sudo apt update
sudo apt install zsh git curl
zsh --version
```

### 1.2 安装 Oh My Zsh

使用 [Oh My Zsh 官方安装脚本](https://github.com/ohmyzsh/ohmyzsh/blob/master/tools/install.sh)。下面按默认的 `~/.zshrc` 和 `~/.oh-my-zsh` 路径操作；若设置过 `ZDOTDIR` 或自定义 `ZSH`，先确认实际路径，不直接套用。

先为已有配置建立独立备份，记下输出的备份目录；任何一步失败都先停止，不继续安装：

```bash
if [ -L "$HOME/.zshrc" ]; then
  printf '%s\n' '发现 .zshrc 是符号链接：请先备份实际配置文件，再继续。' >&2
  false
else
  zsh_backup_dir=$(mktemp -d "$HOME/zsh-backup.XXXXXX") &&
  if [ -e "$HOME/.zshrc" ]; then
    cp -p "$HOME/.zshrc" "$zsh_backup_dir/zshrc"
  fi && printf '%s\n' "$zsh_backup_dir"
fi
```

下载官方脚本并阅读，确认后才执行。脚本具有当前用户的文件操作权限，不使用 `sudo`：

```bash
omz_review_dir=$(mktemp -d) &&
curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh \
  -o "$omz_review_dir/install.sh" &&
less "$omz_review_dir/install.sh"
```

确认下载与检查均成功后，单独执行：

```bash
KEEP_ZSHRC=yes CHSH=no RUNZSH=no sh "$omz_review_dir/install.sh"
```

这会保留已有 `.zshrc`，不自动修改登录 shell，也不自动进入 Zsh；没有 `.zshrc` 时仍会创建模板。若已有配置被保留，安装完成不代表框架已经加载：对照 `~/.oh-my-zsh/templates/zshrc.zsh-template` 手动合并需要的设置，保留自己的变量和别名，不重复添加加载行。默认路径下，最小设置为：

```zsh
export ZSH="$HOME/.oh-my-zsh"
ZSH_THEME="robbyrussell"
plugins=(git)
source "$ZSH/oh-my-zsh.sh"
```

不要依赖 `curl ... | sh` 的覆盖确认提示：官方脚本检测到标准输入不是终端时，会关闭覆盖确认、修改登录 shell 和自动启动 Zsh。已有配置若未显式要求保留，可能被备份后替换，而不是等待你同意。

保留原来的 Bash 窗口，运行 `zsh`。后三行在新出现的 Zsh 提示符下逐行执行；`exit` 只退出试用的 Zsh，回到原终端。

```bash
zsh
print -r -- "Zsh $ZSH_VERSION"
test -r "$ZSH/oh-my-zsh.sh" && whence omz
exit
```

能看到版本号和 `omz` 就说明框架已经加载。如果启动报错，回到 Bash 后用 `cp -p -- "$zsh_backup_dir/zshrc" "$HOME/.zshrc"` 恢复原配置。原来没有 `.zshrc` 的话，把新文件改名为 `.zshrc.disabled`，别覆盖其他备份。

### 1.3 从 `.bashrc` 迁移配置（可选）

如果你曾在 Bash 中自定义了一些环境变量或别名，在切换到 Zsh 后，需要手动迁移这些配置。操作步骤如下：

```bash
# 查看原 Bash 配置文件
cat ~/.bashrc

# 编辑 Zsh 配置文件并粘贴自定义配置
nano ~/.zshrc

# 仅在已经进入 Zsh 的终端中使配置生效
source ~/.zshrc
```

只迁移自己实际用到的别名和变量，不要把整份 `.bashrc` 放进 Zsh。

## 2. 配置主题

### 2.1 自定义主题

在 `~/.zshrc` 修改 `ZSH_THEME` 的值，例如 `robbyrussell` 或 `lukerandall`。另开一个 Zsh 窗口即可看到效果，不需要用 `sudo`。

### 2.2 推荐主题

Oh My Zsh 内置了多个主题，你可以查看所有主题样式：

```bash
cd ~/.oh-my-zsh/themes && ls
```

#### 2.2.1 Powerlevel10k

内置主题已经够用。如果想试更复杂的提示符，可以看 [Powerlevel10k 的安装与字体说明](https://github.com/romkatv/powerlevel10k#powerlevel10k)。它仍可用，但作者目前只提供有限支持。

## 3. 安装插件

Oh My Zsh 已经内置了许多有用的插件，像是 `git` 插件。你可以在 `~/.oh-my-zsh/plugins` 目录查看所有内置插件。

### 3.1 插件推荐

#### 3.1.1 Zsh Auto-suggestions

`zsh-autosuggestions` 插件会根据你的输入，自动建议可能的命令，按下 `右箭头` 即可自动补全。

```bash
# 安装插件
git clone https://github.com/zsh-users/zsh-autosuggestions ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-autosuggestions
```

#### 3.1.2 Zsh Syntax Highlighting

`zsh-syntax-highlighting` 插件会根据命令合法性高亮显示：合法的命令为绿色，不合法的命令为红色。

```bash
# 安装插件
git clone https://github.com/zsh-users/zsh-syntax-highlighting.git ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-syntax-highlighting
```

#### 3.1.3 `z` 插件

内置的 `z` 插件可以让你快速跳转到最近访问过的目录，避免输入长路径。

#### 3.1.4 `extract` 插件

`extract` 插件可以解压各种格式的压缩文件，使用 `x` 命令即可：

```bash
# 使用 x 解压文件
x file.tar.gz
```

#### 3.1.5 `web-search` 插件

`web-search` 插件允许你在终端直接搜索，支持多种搜索引擎。

### 3.2 启用插件

启用插件，在 `~/.zshrc` 中修改现有的 `plugins` 列表，并保留在 `source $ZSH/oh-my-zsh.sh` 之前。[zsh-syntax-highlighting 官方安装说明](https://github.com/zsh-users/zsh-syntax-highlighting/blob/master/INSTALL.md#oh-my-zsh)要求它最后加载，以便处理其他插件创建的 ZLE 组件：

```bash
plugins=(
  git
  zsh-autosuggestions
  z
  extract
  web-search
  zsh-syntax-highlighting
)
```

保存后重新打开一个 Zsh 终端，使插件按新的顺序加载。若当前终端仍使用 Bash，先启动 `zsh`，不要在 Bash 中执行 `source ~/.zshrc`。

## 4. 小贴士

### 4.1 Root 用户配置

建议 root 保留简单配置。主题和插件装在自己的普通账号下，需要管理权限时再用 `sudo`。

### 4.2 配置本地代理

如果你在终端使用代理，可以在 `.zshrc` 中设置代理：

```bash
# 设置代理
proxy () {
  export ALL_PROXY="socks5://127.0.0.1:1089"
  export all_proxy="socks5://127.0.0.1:1089"
}

# 取消代理
unproxy () {
  unset ALL_PROXY
  unset all_proxy
}
```

### 4.3 卸载 Oh My Zsh

手动把 Zsh 设成默认后，如果想切回原来的登录 Shell，先按文末步骤切回，并另开一个登录会话确认。旧安装若留下 `~/.shell.pre-oh-my-zsh`，卸载脚本可能在询问是否删除前就尝试切换到文件里的路径；先确认该路径符合预期，不一致就先别运行。

在已加载 Oh My Zsh 的 Zsh 窗口运行：

```bash
uninstall_oh_my_zsh
```

如果保留的 `~/.zshrc` 仍在加载已删除的框架，只注释加载 `oh-my-zsh.sh` 的那一行，不用删整份配置。

### 4.4 手动更新 Oh My Zsh

如需手动更新，在已加载 Oh My Zsh 的 Zsh 终端中使用[官方当前文档中的命令](https://github.com/ohmyzsh/ohmyzsh#manual-updates)：

```bash
omz update
```

## 5. 可选：设为默认登录 Shell

确认上面的试用没问题，再决定是否切换。不想改默认值，以后需要时直接运行 `zsh` 即可。

在原来的 Bash 窗口执行。这段会先记录改动前的登录 shell，再确认 Zsh 路径在 `/etc/shells` 中；核对不通过就不会切换。不用 `sudo`。

```bash
old_login_shell="$(getent passwd "$(id -un)" | cut -d: -f7)"
zsh_path="$(command -v zsh)"
printf 'Previous login shell: %s\n' "$old_login_shell"
[ -n "$old_login_shell" ] && [ -n "$zsh_path" ] &&
  grep -Fxq -- "$zsh_path" /etc/shells && chsh -s "$zsh_path"
```

切换成功后另开一个登录会话（SSH 就新连一次），确认新会话确实运行 Zsh（`echo "$ZSH_VERSION"` 应显示版本），并用 `getent passwd "$(id -un)" | cut -d: -f7` 核对账号里的路径。确认前保留原窗口。如果需要回退，在原窗口运行 `chsh -s "$old_login_shell"`；另开窗口执行时，用刚才记下的完整路径替换变量。切回后同样核对账号路径，再另开一个登录会话验证。仅恢复 `.zshrc` 不会改回登录 Shell。
