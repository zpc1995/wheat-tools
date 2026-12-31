
---

## wheat tools（麦工具）

一个在浏览器里常用的小工具集合，完整列表和说明见站内。

除了「外网 IP 查询」需要请求第三方接口，其余工具都在浏览器本地计算，输入内容不上传。

### 下载

- **`wheat-tools-<tag>.zip`** —— 构建好的静态站点，解压即可部署，不需要 Node 或 pnpm。包内有 `部署说明.txt`。
- GitHub 自动提供的 `Source code` 压缩包是源代码，需要自行 `pnpm install && pnpm build`。

### 在线版本

- https://wheat.chat/
- https://zpc1995.github.io/wheat-tools/

### 部署

推送 `v*` tag 后，Release 会先跑检查、构建并打包；成功后 `Deploy to server` workflow 会自动把站点同步到自托管服务器（见 `deploy/server-deploy.md`）。

### 验证

发布前由仓库的检查套件验证：逻辑检查、90 个工具冒烟、可访问性、响应式布局与交互回归。
