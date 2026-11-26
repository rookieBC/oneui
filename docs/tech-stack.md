# 技术选型与架构约定

本文记录 OneUI 的技术决策、被否掉的方案以及必须遵守的约定。改动方向前请先更新本文。

## 目标与约束

| 约束   | 具体指标                                                                   |
| ------ | -------------------------------------------------------------------------- |
| 高性能 | 1s 级 WebSocket 更新不掉帧；1000+ 行连接列表可流畅滚动；首屏 gzip < 300 KB |
| 美观   | 视觉完全自定义；深浅色一等公民；中文排版与等宽数字                         |
| 易用   | 桌面与移动端都可用；无后端，单文件静态部署                                 |
| 可维护 | 严格 TypeScript；按页面分包；API 层与 UI 层解耦                            |

## 决策

| 层            | 选择                                   | 备选                 | 理由                                                                 |
| ------------- | -------------------------------------- | -------------------- | -------------------------------------------------------------------- |
| 框架          | React 19                               | Solid / Vue 3        | 生态与贡献者最多，shadcn 模式成熟；性能瓶颈在列表与流处理，不在 diff |
| 构建          | Vite 8（Rolldown）                     | Rspack               | 开发体验与产物体积最佳，静态部署零成本                               |
| 样式          | Tailwind v4                            | UnoCSS / CSS Modules | CSS-first `@theme` 令牌、无配置文件、只产出用到的类                  |
| 组件          | Radix primitives + 自写样式            | Ant Design / Mantine | 视觉可控、按需引入；代价是基础组件自维护                             |
| 服务端状态    | TanStack Query v5                      | SWR                  | 请求去重、缓存、窗口聚焦刷新、AbortSignal 支持完整                   |
| 本地状态      | Zustand + persist                      | Jotai / Context      | 只需要少量全局状态（连接配置、主题、UI 开关）                        |
| 路由          | React Router v8（data mode）           | TanStack Router      | 页面浅、数量少；v8 稳定且认知成本低                                  |
| 列表虚拟化    | TanStack Virtual（连接 / 规则 / 日志） | 手写                 | 与 Query 同生态，支持动态行高                                        |
| 图表          | Canvas 自绘滚动曲线                    | Recharts / ECharts   | 需求只是双线滚动窗口，自绘 < 5 KB 且可控帧率                         |
| 配置编辑      | CodeMirror 6 + YAML（懒加载）          | Monaco               | Monaco 体积过大；CodeMirror 移动端友好                               |
| 图标          | lucide-react                           | 自绘 SVG             | 风格统一、按需 tree-shake                                            |
| i18n          | react-i18next（zh-CN 优先）            | 硬编码文案           | 第一天就抽 key，避免以后返工                                         |
| 测试          | Vitest + Testing Library + Playwright  | —                    | 先覆盖 `lib/`，再补关键交互的 E2E                                    |
| Lint / Format | Oxlint + Prettier                      | Biome                | Oxlint 快；Prettier 生态最稳，含 Tailwind 类排序                     |
| 包管理        | pnpm（corepack 固定版本）              | npm                  | 安装更快、磁盘占用更小，CI 简单                                      |

### 明确不做

- SSR / 自建后端 / BFF：UI 直连 mihomo，保持单文件可部署。
- Redux、组件库全家桶、ECharts。
- 在服务端保存密钥：密钥只存在于浏览器。

## 架构约定

### 分层

```text
lib/mihomo/client.ts   纯 HTTP 客户端 + 类型，不含 React
        ↓
hooks/use-mihomo.ts    TanStack Query 封装（query key 集中管理）
        ↓
features/*/            页面与业务组件
```

- 页面**禁止**直接 `fetch`，统一走 hooks。
- 所有 query key 由 `mihomoKeys` 生成，key 中包含 `baseUrl`，切换控制器天然隔离缓存。
- API 客户端无状态：endpoint / secret 变化时通过 `useMemo` 重建，不在模块级缓存。

### 演示模式

目的是让配色与布局评审不依赖真实内核：

- `src/lib/demo/fixtures.json` 是唯一数据源，`?demo` 演示与 `pnpm mock` 共用。
- 演示客户端（`lib/demo/demo-client.ts`）继承 `MihomoClient`，通过注入 `fetchImpl`
  把请求交给内存实现，因此 REST 解析、鉴权、错误处理代码全部照常执行。
- 演示模式下 `client.kind === 'demo'`，流量 / 内存流改由本地定时器模拟，不建立 WebSocket。
- 演示状态只存在于内存，不写入 localStorage；`?demo` 不进入持久化配置。
- 顶部横幅始终可见，保存真实连接配置会自动退出演示。

### 概览页结构

概览页只回答两个问题：**现在走哪个出口**、**内核怎么跑**。其余指标降级为底部一条细带。

- `features/dashboard/egress.ts` 把 mihomo 的原始数据收敛成出口视图模型：
  `primaryGroup`（全局模式优先 `GLOBAL`，否则首个 `Selector`）、`providerOfNode`（节点 → 订阅）、
  `subscriptionUsage`（已用 / 总量 / 百分比 / 剩余天数）、`listeningPorts`、`tunEnabled`。
  页面组件不直接遍历 `proxies`，避免同类判断散落。
- 出口卡片：`xl` 以上是「品牌栏 + 信息栏」——左侧 208px 竖栏放 128px 的 OneUI 简笔标（带一层 `primary/25` 光晕）、
  字标，底部挂「当前出口 / 已连接」。右侧自上而下六段均匀分布：分组行、节点名 + 大号延迟（`text-3xl`/`text-4xl`）、
  延迟刻度条（0–500ms，圆点标出当前值，`from-success/via-warning/to-danger` 渐变轨道）、操作行、
  订阅用量、「最快」chips。六段用 `justify-between` 等距撑开，卡片拉高时均匀留白而不是底部堆一块。
  节点名用 `egress.nodeFlag / stripFlag` 抽出旗帜当 logo（`xl` 以下显示，宽屏由品牌栏承担），没有旗帜回落地球图标。
  `xl` 以下回到单列，旗帜在左、延迟右对齐，避免 1024 宽度下两栏互相挤压。
- 运行卡片：路由（`PATCH /configs { mode }`）与代理方式（普通 / 系统 / TUN）两组 Segmented，端口可点击复制；
  局域网开关走 `PATCH /configs { allow-lan }`，开启后显示实际监听地址（`bind-address:port`），
  若内核没配 `authentication` 则标「无认证」，提示公共网络风险。
- 系统代理是 OS 能力，Web UI 无法真正打开：`stores/runtime.ts` 只记录「意图」，
  真实模式禁用它并提示需桌面客户端接管；TUN 则走 `PATCH /configs { tun: { enable } }`，状态来自内核。
- 流量 / 内存 / 连接数收敛成 4 个 65px 高的指标块（`metric-strip.tsx`），点击打开右侧「运行详情」
  抽屉（大图 + 累计流量 + 内存上限 + 系统信息），不占用首屏主区域。
- **高度自适应**：`main` 是 `flex` 列，概览根节点 `flex-1`，两张卡片吃掉剩余高度、指标带固定在底部，
  任何视口高度都刚好一屏；卡片内部用 `flex-1` + 居中分配空白（节点块居中、操作区贴底），
  屏幕变矮时回落到自然高度并滚动，不会被压扁。移动端单列自然堆叠，不强行撑满。

### 连接与安全

- endpoint 为空表示「当前站点」，用于 mihomo 直接托管 UI 的场景；首次加载会自动探测 `/version`。
- 若静态托管返回了 HTML 而非 JSON，视为「当前站点没有 mihomo API」，不再展示解析错误。
- 密钥通过 `Authorization: Bearer` 传递；WebSocket 使用 `?token=`。
- 配置持久化在 `localStorage`（key：`oneui-settings`、`oneui-theme`）。

### 流式数据

- 四个流：`/traffic`、`/memory`、`/logs`、`/connections`，各自独立连接。
- 重连策略：指数退避 500 ms → 10 s，带 20% 抖动。
- 页面隐藏（`visibilitychange`）时主动断开，可见时立即重连并重置退避。
- 流量历史环形窗口 150 s；日志缓冲上限 1000 行（后续实现）。
- 状态按 `baseUrl` 分桶，切换控制器不会把旧内核的数据画到新图表上。

### 性能预算

- 首屏（`/`）JS gzip 目标 < 200 KB，当前约 150 KB（含 React、路由、Query、Radix）。
- 每个业务页面独立 chunk，懒加载。
- UI 组件只引入用到的图标；禁止 `import * as Icons`。
- 高频列表必须虚拟化，并对行组件做 memo。
- 图表用 Canvas，不在 React 渲染树里放数据点。

### 样式约定

- 颜色只使用语义令牌（`bg-card`、`text-muted-foreground`、`text-danger`…），禁止散落的十六进制色值。
- 令牌定义在 `src/index.css` 的 `@theme inline` 与 `:root` / `.dark` 中。
- 组件变体用 `cva`，类合并统一用 `cn()`。
- 字号只用排版刻度，禁止 `text-[13px]` 这类一次性取值：
  `text-2xs` 11 / `text-xs` 13 / `text-sm` 15 / `text-base` 16 / `text-lg` 18 / `text-xl` 24 / `text-2xl` 28。
  刻度在 `src/index.css` 覆盖 Tailwind 默认值（默认 `xs/sm` 偏小，长时间阅读易疲劳）。
- 正文与控件默认落在 15px（`text-sm`），辅助信息不低于 11px；新增界面时随组件走，不再单独指定字号。

### 代码风格

- TypeScript strict，禁用 `any`（必要时用 `unknown` + 收窄）。
- `erasableSyntaxOnly`：不使用 enum、参数属性等需要编译期生成的语法。
- 提交前执行 `pnpm check`。

## 视觉评审流程

配色和密度不靠色板拍板，而在真实页面里判断：

1. `pnpm mock` 启动模拟内核，`pnpm dev` 启动 UI。
2. 打开对应页面，分别在深色 / 浅色 / 移动端尺寸下截图。
3. 颜色、圆角、间距的调整只改令牌与组件，不写一次性样式。
4. 定稿后把截图放进 `docs/assets/` 作为回归基准。

## 已知取舍

| 取舍             | 说明                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------- |
| React 而非 Solid | 高频更新依赖虚拟化与流节流；换来更成熟的组件与协作生态                                  |
| 自维护 UI 组件   | 前期成本更高，但避免视觉被组件库绑架                                                    |
| History 路由     | URL 更干净，但静态托管必须配置 SPA fallback；部署到 `external-ui` 子路径时需设置 `base` |
| 无后端           | 无法绕过 CORS / 混合内容限制，需要用户正确配置控制器                                    |
