# OneUI

一个快、美、易用的 [mihomo](https://wiki.metacubex.one/)（Clash Meta）Web 控制台。

**在线预览**：[rookiebc.github.io/oneui](https://rookiebc.github.io/oneui/?demo)（GitHub Pages，默认走演示数据）。

OneUI 直接连接 mihomo 的 `external-controller`，不需要额外后端；构建产物可以放进 `external-ui`，也可以部署到任意静态托管。

![概览](docs/assets/dashboard-dark.png)

![概览（浅色）](docs/assets/dashboard-light.png)

![概览（移动端）](docs/assets/dashboard-mobile.png)

![代理页（深色）](docs/assets/proxies-dark.png)

![代理页（浅色）](docs/assets/proxies-light.png)

![连接页（深色）](docs/assets/connections-dark.png)

![连接页（浅色）](docs/assets/connections-light.png)

![订阅页（深色）](docs/assets/providers-dark.png)

![规则页（深色）](docs/assets/rules-dark.png)

![日志页（深色）](docs/assets/logs-dark.png)

![配置页（深色）](docs/assets/config-dark.png)

## 特性

- **为高频数据设计**：流量 / 内存使用 WebSocket 实时流，页面不可见时自动断开，重连带指数退避。
- **视觉完全自控**：Tailwind v4 设计令牌 + Radix primitives，深浅色一致、无组件库皮肤。
- **不眯眼**：排版刻度整体上提（正文 15px、控件不小于 13px、页面标题 24px），高密度但不牺牲可读性。
- **出口优先**：概览页第一眼是「当前订阅 + 节点 + 延迟」，可就地切换节点、查看用量；端口、路由、TUN、局域网开关都在同一张运行卡片里。
- **代理页**：分组卡片、延迟分档、整组测速、搜索 / 排序 / 网格与列表切换，选中即时生效。
- **连接页**：WebSocket 实时表格，行级虚拟滚动（固定 60px 行高，只挂载可视区），
  按域名 / 进程 / 规则 / 节点搜索，TCP / UDP 过滤，按最新 / 下载 / 上传排序；
  单条或全部断开，行内详情抽屉展示完整代理链路。
- **订阅页**：Providers 的流量配额 / 到期时间 / 节点可用率 / 延迟中位数一览，
  支持单个或一键更新订阅、触发健康检查；规则集单独成组，可独立更新。
- **规则页**：完整规则列表 + 行级虚拟滚动，按关键词、类型分组（域名 / IP / 进程 / 其它）筛选，
  点击任意行复制内容，底部常驻命中顺序提示与条数。
- **日志页**：WebSocket 实时日志，500 行环形缓冲；按级别（调试 / 信息 / 警告 / 错误）与关键词过滤，
  暂停只冻结视图、不中断流，滚动离开底部会出现「跳到最新」；可清空、复制结果或导出 `.log` 文件。
- **节点别名**：有些桌面客户端写入内核的是 `node-<hash>`，友好名字留在它自己的库里；
  在设置页导入那份文件（如 Satelite 的 `data/store.json`）即可在代理、连接、概览里显示原名。
- **配置页**：CodeMirror YAML 编辑器按需加载（独立 chunk），带语法高亮、折叠与行号；
  支持插入模板、按 payload 应用（`PUT /configs`）、按路径重载、重启内核、更新 GeoIP 数据、导出运行配置。
- **演示模式**：任意页面加 `?demo` 即进入内置的内存演示内核，看到完整虚拟数据，无需部署或连接任何服务。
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
pnpm dev        # http://localhost:5188
```

其他脚本：

```bash
pnpm build      # 类型检查 + 生产构建
pnpm preview    # 预览 dist
pnpm check      # typecheck + lint + format:check
pnpm test       # Vitest 单元测试
pnpm coverage   # 覆盖率报告（v8）
pnpm test:e2e   # Playwright：桌面 + 移动两个 project（本地用已装的 Chrome）
pnpm format     # Prettier 格式化
```

> 如果你本机设置了 `http_proxy` / `https_proxy` 但代理不可用，安装依赖时可能需要临时取消：
> `env -u http_proxy -u https_proxy pnpm install`。

### 用链接预填内核地址

`?endpoint=127.0.0.1:9090`（可加 `?secret=...`）会在首次请求前写入连接配置，方便把一条能直接用的链接发给别人。
参数读取后立即从地址栏移除，不会写进书签。内置的 mihomo 托管场景（同源）与 `?demo` 不受影响。

### 直接看演示数据（推荐）

不需要连接任何内核，任意页面 URL 加上 `?demo` 即可，例如：

```text
http://localhost:5188/proxies?demo
```

此时会启用内置的**内存演示内核**：分组、节点、延迟、流量都是虚构数据，切换节点、
测速、切换模式都可以交互，但只影响当前页面。顶部横幅可随时退出演示。

演示数据与 mock 内核共用 `src/lib/demo/fixtures.json`，修改一处即可同时生效。

### 更真实的联调：mock 内核

需要真实 HTTP / WebSocket 行为时，可以启动仓库自带的零依赖 mock 内核：

```bash
pnpm mock   # 终端 1：http://127.0.0.1:9090
pnpm dev    # 终端 2：http://localhost:5188
```

在「配置连接」里填入 `127.0.0.1:9090`、密钥留空即可。mock 覆盖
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
├── lib/demo/             # 演示模式：固定数据 + 内存版 mihomo API
└── stores/               # Zustand：连接配置、主题、演示模式、UI 状态

mock/server.mjs           # 零依赖的模拟内核，用于本地预览与截图
```

数据请求的分层约定：

1. `lib/mihomo/client.ts` 只负责 HTTP 与类型，不含 React。
2. `hooks/use-mihomo.ts` 把客户端包装成 TanStack Query 的查询 / 变更，并统一 query key。
3. 页面只消费 hooks，不直接 `fetch`。

## 路线图

- [x] 项目骨架、设计令牌、深浅色、响应式外壳
- [x] 演示模式（`?demo`）与 mock 内核，支持无内核视觉评审
- [x] mihomo API 客户端与连接配置持久化
- [x] 概览：实时流量、内存、连接数、运行模式切换
- [x] 代理：分组 / 节点网格、延迟测试、快速切换
- [x] 连接：虚拟滚动列表、筛选、批量关闭
- [x] 订阅与规则：Provider 更新与健康检查
- [x] 日志：实时流、级别过滤、暂停与导出
- [x] 配置：YAML 编辑（CodeMirror 懒加载）、重载与重启
- [ ] 国际化（zh-CN / en）与键盘快捷键
- [ ] 视觉走查：每个页面同时产出深色 / 浅色高保真截图（基于 mock 数据）
- [x] Vitest 单测（工具函数层，覆盖率 > 95%）
- [x] Playwright E2E：导航无前端错误、概览切节点、连接断开、配置应用、日志暂停（桌面 + 移动）

## 致谢

- [mihomo](https://github.com/MetaCubeX/mihomo) 与 [mihomo wiki](https://wiki.metacubex.one/)
- [MetaCubeXD](https://github.com/MetaCubeX/metacubexd) 等前作在交互上的启发
