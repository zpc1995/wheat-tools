# wheat tools · 麦工具

一个自己常用的小工具集合，慢慢攒到了 90 个。大多数只在你自己的浏览器里跑，输入不会上传；只有「外网 IP 查询」需要请求第三方接口。

在线用：https://wheat.chat/ （备用：https://zpc1995.github.io/wheat-tools/）

## 有什么

- JSON / YAML / TOML / XML / CSV 的格式化与互转，正则测试与速查，文本对比与统计
- 哈希、AES、RSA、BIP39、TOTP、密码强度与密码生成
- IPv4 / IPv6 计算、URL / UA 解析、HTTP 调试、WebRTC 推拉流测试
- 二维码、图片压缩、证件照、颜色转换、SVG 占位图这类日常会用到的工具
- 键盘事件、时区、秒表、Cron、时间戳等零碎但常用的小东西

完整列表和说明在站内。

## 本地跑

```bash
pnpm install
pnpm dev                # 本地开发
pnpm build              # 产物在 dist/
pnpm preview
```

技术栈是 Vite + React + TypeScript，界面用仓库内的 `src/ui` 组件库，没有后端和数据库；路由用 hash，构建产物可以放在任意静态服务器上。

## 检查

```bash
pnpm typecheck
pnpm verify             # 逻辑检查：90+ 项、一万多条断言
pnpm verify:all         # 再加上浏览器检查（需要本机有 Chromium）
```

浏览器检查包括 90 个工具的冒烟、可访问性、响应式布局和交互回归；也可以单独运行：

```bash
node scripts/check-a11y.mjs
node scripts/check-layout.mjs
node scripts/check-ui-kit.mjs
```

## 部署

- 推送到 `main`：GitHub Pages 自动更新；
- 推送 `v*` tag：Release 跑完检查和打包后，自动把构建产物 rsync 到服务器 `/srv/www/htdocs`。首次配置见 [deploy/server-deploy.md](deploy/server-deploy.md)；
- 手动部署和 nginx 示例见 [deploy/nginx-wheat-chat-static.conf](deploy/nginx-wheat-chat-static.conf)。

## 目录

```
src/app/      外壳、首页、侧栏、主题
src/tools/    每个工具一个目录（manifest + 实现 + 检查）
src/ui/       本地 UI 组件与图标
src/i18n/     中英文界面文案
scripts/      检查脚本
deploy/       nginx 与服务器部署说明
```
