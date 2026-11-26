# OneUI

一个快、美、易用的 [mihomo](https://wiki.metacubex.one/)（Clash Meta）Web 控制台。

OneUI 直接连接 mihomo 的 `external-controller`，不需要额外后端；构建产物可以放进 `external-ui`，也可以部署到任意静态托管。

![概览](docs/assets/dashboard-dark.png)

![代理页（深色）](docs/assets/proxies-dark.png)

![代理页（浅色）](docs/assets/proxies-light.png)

## 特性

- **为高频数据设计**：流量 / 内存使用 WebSocket 实时流，页面不可见时自动断开，重连带指数退避。
- **视觉完全自控**：Tailwind v4 设计令牌 + Radix primitives，深浅色一致、无组件库皮肤。
- **代理页**：分组卡片、延迟分档、整组测速、搜索 / 排序 / 网格与列表切换，选中即时生效。
- **连接即用**：自动探测同源 mihomo API；手动填写地址与密钥后立即生效，配置只保存在本地。
- **按路由分包**：首屏只加载概览，其余页面按需加载；图表使用 Canvas 自绘，避免引入图表库。
- **中文优先**：界面文案默认中文，排版针对中文与等宽数字优化。

## 技术栈

| 能力       | 选择                                            |
| ---------- | ----------------------------------------------- |
| 框架       | React 19 + TypeScript（strict）                 |
| 构建       | Vite 8（Rolldown）                              |
| 样式       | Tailwind CSS v4（CSS-first tokens）             |
| 组件       | Radix UI primitives + 自维护样式（shadcn 模式） |
| 服务端状态 | TanStack Query                                  |
| 本地状态   | Zustand + persist                               |
| 路由       | React Router v8                                 |
| 图标       | lucide-react（按需 tree-shake）                 |
| 质量       | Oxlint + Prettier + `tsc --noEmit`              |

更完整的选型理由与架构约定见 [docs/tech-stack.md](docs/tech-stack.md)。

## 快速开始

要求 Node.js ≥ 22.12，使用 pnpm（已通过 `packageManager` 字段固定版本）。

```bash
corepack enable
pnpm install
pnpm dev        # http://localhost:5173
```

其他脚本：

```bash
pnpm build      # 类型检查 + 生产构建
pnpm preview    # 预览 dist
pnpm check      # typecheck + lint + format:check
pnpm format     # Prettier 格式化
```

> 如果你本机设置了 `http_proxy` / `https_proxy` 但代理不可用，安装依赖时可能需要临时取消：
> `env -u http_proxy -u https_proxy pnpm install`。

### 本地预览（不需要真实内核）

仓库自带一个零依赖的 mock 内核，包含真实感的代理组、延迟、订阅与 WebSocket 流量数据：

```bash
pnpm mock   # 终端 1：http://127.0.0.1:9090
pnpm dev    # 终端 2：http://localhost:5173
```

打开 UI 后在「配置连接」里填入 `127.0.0.1:9090`、密钥留空即可。mock 覆盖
`/version`、`/configs`、`/proxies`、`/providers/*`、`/rules`、`/connections` 以及
`/traffic`、`/memory`、`/logs` 三个 WebSocket 流。

## 连接到内核

mihomo 侧需要开启外部控制器：

```yaml
external-controller: 0.0.0.0:9090
# 可选：设置访问密钥
secret: 'your-secret'
# 可选：由 mihomo 托管本 UI
external-ui: ui
```

启动后打开 OneUI：

- **由 mihomo 托管**（访问 `http://host:9090/ui/`）：自动使用当前站点，无需填写地址。
- **独立部署**：点击右上角状态胶囊或「配置连接」，填入 `127.0.0.1:9090` 与密钥。

注意：

- 用 HTTPS 访问 UI 时无法连接 HTTP 的控制器（浏览器会拦截混合内容），请为控制器配置 HTTPS 反向代理。
- 密钥保存在当前浏览器的 `localStorage` 中，不会上传到任何服务器。

## 部署

### 作为 mihomo 的 external-ui

```bash
pnpm build
# 将 dist/ 内的文件复制到 mihomo 工作目录下的 ui/ 文件夹
```

然后在配置中保留 `external-ui: ui`，访问 `http://<host>:9090/ui/`。

> 若部署在子路径（如 `/ui/`），需要把 Vite 的 `base` 改成对应前缀，并使用 hash 路由或为静态托管配置 SPA fallback。

### 静态托管

`dist/` 是纯静态产物，可直接放到 Cloudflare Pages、Vercel、Nginx 等。由于使用 History 路由，需要把未知路径回退到 `index.html`。

## 项目结构

```text
src/
├── app/                  # 应用装配：路由、Providers、布局外壳、导航
├── components/
│   ├── layout/           # 侧边栏、顶栏、移动端抽屉
│   └── ui/               # 自维护的基础组件（button/card/dialog/...）
├── features/             # 按页面组织的业务代码（dashboard / proxies / ...）
├── hooks/                # 数据查询、WebSocket 流、主题等 React 封装
├── lib/
│   ├── mihomo/           # REST 客户端、流式连接、类型定义
│   ├── cn.ts             # class 合并
│   └── format.ts         # 字节 / 速率 / 时长格式化
└── stores/               # Zustand：连接配置、主题、UI 状态

mock/server.mjs           # 零依赖的模拟内核，用于本地预览与截图
```

数据请求的分层约定：

1. `lib/mihomo/client.ts` 只负责 HTTP 与类型，不含 React。
2. `hooks/use-mihomo.ts` 把客户端包装成 TanStack Query 的查询 / 变更，并统一 query key。
3. 页面只消费 hooks，不直接 `fetch`。

## 路线图

- [x] 项目骨架、设计令牌、深浅色、响应式外壳
- [x] mihomo API 客户端与连接配置持久化
- [x] 概览：实时流量、内存、连接数、运行模式切换
- [x] 代理：分组 / 节点网格、延迟测试、快速切换
- [ ] 连接：虚拟滚动列表、筛选、批量关闭
- [ ] 订阅与规则：Provider 更新与健康检查
- [ ] 日志：实时流、级别过滤、暂停与导出
- [ ] 配置：YAML 编辑（CodeMirror 懒加载）、重载与重启
- [ ] 国际化（zh-CN / en）与键盘快捷键
- [ ] 视觉走查：每个页面同时产出深色 / 浅色高保真截图（基于 mock 数据）
- [ ] Vitest 单测 + Playwright E2E

## 致谢

- [mihomo](https://github.com/MetaCubeX/mihomo) 与 [mihomo wiki](https://wiki.metacubex.one/)
- [MetaCubeXD](https://github.com/MetaCubeX/metacubexd) 等前作在交互上的启发
