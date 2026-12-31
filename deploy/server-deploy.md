# 自动部署到自托管服务器

`.github/workflows/deploy-server.yml` 会在 **Release workflow 成功结束**后，下载
对应版本的 `wheat-tools-<tag>.zip`，通过 rsync + SSH 同步到服务器目录
（当前约定：`/srv/www/htdocs`）。

也可以从 GitHub Actions 页手动触发 `Deploy to server`，部署任意已有 Release（例如回滚）。

```
git push tag v0.11.0
        │
        ▼
Release workflow：检查 → 构建 → 打包 wheat-tools-v0.11.0.zip → 创建 Release
        │ 成功完成
        ▼
Deploy to server：下载 zip → rsync 到 /srv/www/htdocs → 校验线上入口脚本
```

> 服务器账号与密钥由你准备，仓库里不保存任何私钥。下面的命令在服务器上用
> `root`（或 `sudo`）执行；本地机器用于生成 SSH key。

## 0. 先确认 nginx 实际根目录

```bash
sudo nginx -T | grep -nE 'server_name|root '
```

应能看到 `server_name wheat.chat ...` 和 `root /srv/www/htdocs;`。如果 nginx 仍
反向代理到 GitHub Pages（仓库里的旧 `deploy/nginx-wheat-chat.conf`），需要换成
静态配置 [nginx-wheat-chat-static.conf](nginx-wheat-chat-static.conf) 并重载，否则
上传的文件不会生效：

```bash
sudo cp deploy/nginx-wheat-chat-static.conf /etc/nginx/conf.d/wheat.chat.conf
# 按实际证书路径修改 ssl_certificate / ssl_certificate_key
sudo nginx -t && sudo systemctl reload nginx
```

## 1. 在服务器上创建部署账号

```bash
# 1) 创建专用账号，不设置密码（只用 SSH key 登录）
sudo useradd -m -s /bin/bash wheatdeploy

# 2) 让部署账号拥有站点目录的写权限
#    注意：这会递归改 /srv/www/htdocs 下现有文件的所有者（包括 models、验证文件）；
#    nginx 只需要读权限，不受影响。
DEPLOY_GROUP="$(id -gn wheatdeploy)"
sudo chown -R "wheatdeploy:${DEPLOY_GROUP}" /srv/www/htdocs

# 3) 确认 nginx 用户可读（目录 755、文件 644）
sudo -u wheatdeploy test -w /srv/www/htdocs && echo "可写"
ls -ld /srv/www/htdocs
```

> 现有 `/srv/www/htdocs/WW_verify_MrdRLYNb8Ogft1nS.txt`、`models/`、
> `wheat-tools-v0.6.1.zip` 会保留：流水线的 rsync 显式排除了前面的验证文件和
> 旧 zip；`models/` 来自构建产物，会随版本更新保留。
>
> 旧 zip `wheat-tools-v0.6.1.zip` 以后可以手动删除，不影响部署。

可选：只允许该账号用密钥登录，并禁止转发（不修改全局密码登录设置）：

```bash
# 先确认 sshd_config 支持 Include /etc/ssh/sshd_config.d/*.conf；
# 若不支持，把这段追加到 /etc/ssh/sshd_config 末尾。
sudo tee /etc/ssh/sshd_config.d/99-wheatdeploy.conf >/dev/null <<'EOF'
Match User wheatdeploy
    PasswordAuthentication no
    PubkeyAuthentication yes
    AllowAgentForwarding no
    AllowTcpForwarding no
    X11Forwarding no
EOF
sudo sshd -t && sudo systemctl reload sshd
```

## 2. 在本地生成部署 SSH key，并把公钥放到服务器

在**本地机器**执行（不要把私钥传到服务器）：

```bash
ssh-keygen -t ed25519 -f ~/.ssh/wheat_deploy -N "" -C "github-actions-wheat-tools"
cat ~/.ssh/wheat_deploy.pub
```

把输出的 `ssh-ed25519 AAAA...` 公钥粘到服务器：

```bash
# 在服务器上执行，把下面的公钥替换成你的
sudo -u wheatdeploy mkdir -p /home/wheatdeploy/.ssh
sudo -u wheatdeploy chmod 700 /home/wheatdeploy/.ssh
sudo -u wheatdeploy tee /home/wheatdeploy/.ssh/authorized_keys >/dev/null <<'EOF'
ssh-ed25519 AAAA... github-actions-wheat-tools
EOF
sudo -u wheatdeploy chmod 600 /home/wheatdeploy/.ssh/authorized_keys
```

测试连接（把 `SERVER_IP` 换成服务器地址）：

```bash
ssh -i ~/.ssh/wheat_deploy -p 22 -o IdentitiesOnly=yes \
  wheatdeploy@SERVER_IP 'whoami && test -w /srv/www/htdocs && echo OK'
```

## 3. 生成 known_hosts（防中间人）

```bash
# 端口不是 22 时替换 -p
ssh-keyscan -p 22 SERVER_IP > ~/wheat_known_hosts
# 可选：核对指纹与服务器一致
ssh-keygen -lf ~/wheat_known_hosts
```

> `DEPLOY_HOST` 用 IP 还是域名，`ssh-keyscan` 就用同一个值。服务器重装或换
> host key 后需要重新生成 `DEPLOY_KNOWN_HOSTS`。

## 4. 配置 GitHub 仓库 Secrets

在仓库页面 **Settings → Secrets and variables → Actions → New repository secret**
添加（或本地已登录 `gh` 时执行命令）：

| Secret | 值 | 必填 |
|---|---|---|
| `DEPLOY_HOST` | 服务器 IP 或域名 | 是 |
| `DEPLOY_USER` | `wheatdeploy` | 是 |
| `DEPLOY_PATH` | `/srv/www/htdocs` | 是 |
| `DEPLOY_PORT` | SSH 端口，默认 `22` | 否（不填按 22） |
| `DEPLOY_SSH_KEY` | 私钥 `~/.ssh/wheat_deploy` 的**完整内容** | 是 |
| `DEPLOY_KNOWN_HOSTS` | `~/wheat_known_hosts` 的**完整内容** | 是 |
| `DEPLOY_SITE_URL` | 例如 `https://wheat.chat/`；设置后部署完校验线上入口脚本 | 否（建议） |

`gh` 命令示例（在仓库目录执行）：

```bash
gh secret set DEPLOY_HOST --body "SERVER_IP"
gh secret set DEPLOY_USER --body "wheatdeploy"
gh secret set DEPLOY_PATH --body "/srv/www/htdocs"
gh secret set DEPLOY_PORT --body "22"
gh secret set DEPLOY_SSH_KEY < ~/.ssh/wheat_deploy
gh secret set DEPLOY_KNOWN_HOSTS < ~/wheat_known_hosts
gh secret set DEPLOY_SITE_URL --body "https://wheat.chat/"
```

> 如果 `wheat.chat` 还指向 GitHub Pages，先不要设置 `DEPLOY_SITE_URL`（或填服务器
> 的测试地址），等 DNS/nginx 切到服务器后再设置，否则部署后的线上校验会失败。

## 5. 首次手动部署

用已经发布的版本试跑（当前最新是 `v0.11.0`）：

```bash
gh workflow run deploy-server.yml -f tag=v0.11.0
gh run watch
```

也可以在 GitHub 网页 **Actions → Deploy to server → Run workflow**，填写 tag
（留空则部署最新 Release）。

流水线会：

1. 下载 `wheat-tools-v0.11.0.zip` 并解压；
2. 检查 Secrets、配置 SSH、确认能连上服务器；
3. `rsync -az --delete --delay-updates --chmod=D755,F644` 同步到 `/srv/www/htdocs`；
4. 若设置了 `DEPLOY_SITE_URL`，轮询线上首页，确认引用的入口脚本与本次构建一致。

首次部署后检查：

```bash
curl -I https://wheat.chat/
ls -la /srv/www/htdocs | head
```

确认 `WW_verify_MrdRLYNb8Ogft1nS.txt`、`models/`、`wheat-tools-v0.6.1.zip` 仍在。

## 6. 后续自动触发与回滚

- **正常发版**：推送 `v*` tag → `Release` 成功后自动触发 `Deploy to server`。
- **手动重发/回滚**：`gh workflow run deploy-server.yml -f tag=v0.10.1`，选择旧
  Release 的 tag 即可把站点切回旧版本（旧 zip 仍在 Releases 里）。
- **仅更新 GitHub Pages**：push main 仍会部署到 GitHub Pages；如果 `wheat.chat`
  已经切到服务器，记得在仓库 **Settings → Pages** 取消 custom domain，避免
  `zpc1995.github.io/wheat-tools` 被重定向到 `wheat.chat`。

## 7. 常见问题

| 现象 | 排查 |
|---|---|
| `SSH 连接成功` 步骤失败 | 检查 `DEPLOY_HOST/USER/PORT`、服务器防火墙、`authorized_keys` 权限（600）、`.ssh`（700） |
| `Host key verification failed` | `DEPLOY_KNOWN_HOSTS` 与 `DEPLOY_HOST` 不一致，或服务器换了 host key；重新 `ssh-keyscan` |
| rsync 报 `Permission denied` | `wheatdeploy` 对 `/srv/www/htdocs` 及其子目录没有写权限；重新 `chown -R` |
| 部署成功但线上还是旧版 | 确认 nginx 的 `root` 是 `/srv/www/htdocs`（不是反代 GitHub Pages）；检查浏览器/CDN 缓存；确认 `DEPLOY_SITE_URL` 校验结果 |
| 部署后 `WW_verify_*` 消失 | 检查 rsync 的 exclude 是否被改动；不要使用 `--delete-excluded` |
| Release 成功但没有自动部署 | 确认 `.github/workflows/deploy-server.yml` 在默认分支；Release 是由 `v*` tag 触发（手动运行 Release workflow 的 `head_branch` 是 main，不会自动部署） |
