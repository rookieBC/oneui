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
- 出口卡片：`xl` 以上是「品牌栏 + 信息栏」的两列网格（2fr : 1fr 的栅格里占 2fr）——
  左列 46% 是 240px 的 OneUI 简笔标 + 字标，垂直居中，底部挂订阅用量条；
  右列是状态行（圆点 + 已连接 + 分组 + 手动）、节点名（`text-3xl`）、协议与延迟（`ANYTLS · 92 ms` + 5 格信号条）、
  切换 / 测速按钮、最快节点列表（整行：名字左、延迟右）、全部代理，五段 `justify-between` 铺满整列高度。
  延迟不再用进度条：延迟是标量，画成 0–500 的填充分数会被读成「完成度」。
  `xl` 以下退回单列：品牌栏隐藏，旗帜图标顶在名字前，订阅条排到最后，DOM 不重复渲染。
- 运行卡片：路由（`PATCH /configs { mode }`）与代理方式（普通 / 系统 / TUN）两组 Segmented；
  端口是等宽三格磁贴（混合 / HTTP / SOCKS），标签在上、端口在下，整块可点复制；
  局域网开关走 `PATCH /configs { allow-lan }`，开启后显示实际监听地址（`bind-address:port`），
  若内核没配 `authentication` 则标「无认证」，提示公共网络风险。
- 系统代理是 OS 能力，Web UI 无法真正打开：`stores/runtime.ts` 只记录「意图」，
  真实模式禁用它并提示需桌面客户端接管；TUN 则走 `PATCH /configs { tun: { enable } }`，状态来自内核。
- 流量 / 内存 / 连接数收敛成 4 个 65px 高的指标块（`metric-strip.tsx`），点击打开右侧「运行详情」
  抽屉（大图 + 累计流量 + 内存上限 + 系统信息），不占用首屏主区域。
- **高度自适应**：外壳锁在视口高度（`h-dvh` + `overflow-hidden`），滚动交给 `main`；
  概览根节点 `flex-1`，两张卡片吃掉剩余高度、指标带固定在底部，任何视口高度都刚好一屏；
  卡片内部用 `flex-1` + 居中分配空白（节点块居中、操作区贴底）。移动端单列自然堆叠，由 `main` 滚动。

### 连接页结构

连接表的数据量可能上千，刷新频率是秒级，因此页面围绕「虚拟化 + 单一数据源」设计。

- 数据源：`useConnectionsStream` 走 `/connections` WebSocket（内核每次连接增减都推全量快照）；
  未连上时回落到 `useConnectionsQuery` 的轮询结果，保证首屏不空。
- 演示模式：`lib/demo/connections.ts` 维护一个模块级连接仓库，REST mock 与流模拟共用，
  因此 `?demo` 里断开单条 / 全部断开都会真的消失，1 s 后按新连接自然回填。
  规则与链路由域名推导（`github` → `GeoSite(github)`、`REJECT` 链路流量恒为 0），不出现「被拒绝却下载 5 MB」。
- 视图模型集中在 `features/connections/connection-utils.ts`：`hostOf`（host → sniffHost → IP:port）、
  `processNameOf`（从 `.app/Contents/MacOS/...` 取应用名）、`nodeOf / groupOf`（chains 首尾）、
  `filterConnections`（关键词 × TCP/UDP × 排序）、`sumConnections`。
- 列表：`virtual-list.tsx` 固定行高窗口化（60 px），只挂载可视区 + 8 行 overscan；
  7 行表格头固定在滚动区外，用同一份 `CONNECTION_GRID` 列模板与行对齐。
- 交互：整行点击开右侧详情抽屉（链路 chips、来源/目标、规则、进程路径、持续时长）；
  每行 X 关闭单条，「全部断开」走二次确认 Dialog；页脚常驻实时状态、条数、累计流量与当前速率。
- 移动端：隐藏节点 / 规则 / 流量列，节点与下行流量并进副行；工具栏拆成「搜索」「类型」「排序 + 断开」三行，不压输入框。

### 订阅与规则页

- `features/providers/provider-utils.ts` 负责把 Provider 的原始结构收敛成视图：
  `providerUsage`（上传 + 下载 = 已用，`Expire` 秒级时间戳换算剩余天数，0 视为无到期）、
  `providerNodeStats`（可用数、延迟中位数、最快值）、`vehicleLabel`（HTTP / File / Inline）。
- 更新走 `PUT /providers/{proxies,rules}/:name`，健康检查走
  `GET /providers/proxies/:name/healthcheck`；两个 mutation 结束后都失效
  `proxies` 与对应 provider 列表，因为节点集合 / 延迟会变。
- 单个更新与「全部更新」共用同一批 mutation，按钮的 pending 态按 `variables === name` 判断，
  因此几行可以各自转圈而不会整页禁用。
- 规则页复用 `components/virtual-list.tsx`（连接页同一个窗口化实现），行高 48 px；
  类型分组（域名 / IP / 进程 / 其它）在 `rule-utils.ts` 里定义，切分组和搜索都是纯函数过滤。
- 演示与 mock 都实现了 provider 的三个写接口：更新会把节点延迟重新抖动并前移 `updatedAt`，
  健康检查只刷新延迟，规则集更新只改时间戳——因此按钮的反馈是可见的，而不是假的 204。

### 日志页

- `useLogStream` 打开 `/logs?level=debug`（拿全量级别，前端再筛），条目本地打上 `id` 与到达时间；
  缓冲上限 `LOG_BUFFER = 500`，超出丢弃最旧——繁忙内核不会把内存撑爆。
- 暂停的语义是「冻结视图」而不是断开：`frozenAt` 记住点击时的长度，之后新行照常入缓冲，
  恢复时一次性补齐。因此暂停期间计数不变，恢复后立刻看到积压的行。
- 自动滚动只在「用户位于底部且未暂停」时生效；滚离底部会出现「跳到最新」浮层，
  暂停状态下则变成「继续并跳到最新」。
- 级别用 `Segmented` 带计数，颜色固定：debug 灰、info 前景、warn 琥珀、error 红；
  时间与级别列是等宽字体固定宽度，正文 `break-words`，长 URL 在单词边界折行而不是劈开。
- 导出把当前过滤结果拼成 `HH:MM:SS level payload` 的纯文本，通过 Blob + `a[download]` 下载。

### 配置页

- 编辑器是独立 chunk：`config-page.tsx` 用 `React.lazy` 引入 `yaml-editor.tsx`，
  CodeMirror（state / view / lang-yaml / commands）只在进入配置页时才下载。
- 主题不写死颜色，全部映射到 CSS 令牌（`var(--foreground)`、`var(--primary)`、`var(--success)`…），
  因此同一套 `EditorView.theme` + `HighlightStyle` 在深浅色下都成立，不需要切换主题时重建编辑器。
- 编辑器拥有文档所有权：外部值变化（插入模板 / 清空 / 应用后重置）通过 `dispatch` 整体替换，
  用户输入则走 `updateListener` 回抛，避免受控组件每敲一个字符就重建 state。
- 四种写操作各自独立反馈：`PUT /configs?force=true`（重载，可带 path）、
  `PUT /configs` + payload（应用 YAML）、`POST /restart`（重启）、`POST /upgrade/geo`（更新 GeoIP）。
  重启与应用走二次确认 Dialog；失败信息直接展示 `describeError`，不做无意义的全局 toast。
- 「导出运行配置」把 `GET /configs` 的 JSON 落成文件，方便对账当前运行时状态。

### 节点别名

- 背景：部分客户端（例如 Satelite）在写 mihomo 配置前把节点名改写成
  `node-<id 前 16 位>`，可读名字只存在它自己的 `data/store.json`。任何走内核 API 的 UI
  都只能看到哈希名，所以提供一条「导入映射」的通道，而不是猜。
- `lib/aliases.ts` 的 `parseAliases` 同时接受客户端 store（`{ nodes: [{ id, name }] }`，
  按 `node-${id.slice(0,16).toLowerCase()}` 建键）和直接的 `{ 内核名: 显示名 }`；
  非字符串、缺字段的条目会被丢弃，解析失败在设置页给出行内错误。
- 映射存在 `stores/aliases.ts`（localStorage `oneui-aliases`），只影响显示，不影响写入内核的名字；
  代理卡片、分组「当前」、快速切换、概览出口与最快节点、连接表的节点列与链路 chips 都过同一层 `aliasName()`。
- 单元测试覆盖两种输入形状；E2E 用 `setInputFiles` 走完整的文件导入 → 代理页改名 → 清除流程。

### 测试

- `vitest.config.ts` 只做两件事：把 `@` 别名指到 `src`，把覆盖率限制在纯逻辑模块
  （`*-utils.ts`、`egress.ts`、`format.ts`）——UI 组件靠截图走查，不在这一层做断言。
- 覆盖的行为都是「有分支、会算错」的地方：延迟分档边界（199/200/499/500）、
  超时节点排序、订阅配额百分比与到期天数、规则分组与搜索、连接过滤与三种排序、
  `formatDuration` / `formatRelative` 的进位。
- 已有回归价值：写测试时发现 `sortNodes('delay')` 把 `delay = 0`（超时）排在第一位，
  因为 `?? Infinity` 不会拦截 0；已改为 `delay > 0 ? delay : Infinity`。
- 覆盖率：语句 98.1%、分支 92.8%、函数 98.5%、行 98.8%（`pnpm coverage`）。

### E2E（Playwright）

- 26 个用例跑两个 project：desktop（1440×1000）与 mobile（Pixel 7，390×844），全部通过。
- 本地 `playwright.config.ts` 复用系统 Chrome（`channel: 'chrome'`，省一次下载）；
  CI 不配置 channel，`playwright install --with-deps chromium` 装自带版本。
- 覆盖的关键交互：
  - 概览：通过快速切换对话框换节点后，出口卡上的节点名跟着变；
  - 路由模式的 Segmented 点击后 `aria-checked` 变化；
  - 连接：搜索命中数变化、UDP 过滤后所有协议徽标都是 UDP、全部断开后行数塌坍（演示模式可能 1s 内回填新连接，断言用 `expect.poll`）；
  - 配置：模板插入后 21 行高亮、应用需二次确认、应用成功后草稿清空、重载有结果反馈；
  - 日志：暂停只冻结视图（点数不变），恢复后继续滚动；
  - 导航：8 条路由逐个打开（移动端先开抽屉），断言不抛任何前端错误。
- 移动端踩过的坑：配置页编辑器 chunk 挂载前，右栏「重载配置」按钮在屏幕外，
  `click()` 会超时——先等 `.cm-editor` 可见再点；以及复用的按钮文案要
  `exact: true`（「暂停/继续」和「已暂停，继续并跳到最新」会同时命中）。
- 失败的用例会在 CI 上传 `test-results/` 与 coverage 工件，本地可 `show-trace` 查DOM。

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
