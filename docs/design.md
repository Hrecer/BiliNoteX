# 前端视觉设计系统

> 范围：`apps/web` 前端界面。权威来源：`apps/web/src/styles/index.css` 与对应组件。文档描述设计系统与新增界面规范；若与代码不一致，以代码为准并同步回本文档。

## 1. 设计理念

### 1.1 主题来源

工业包装 / 平面印刷 / 印刷工单 / 安全警示标签：

- **平涂印刷**：大面积纯色块、平面色彩，无渐变装饰、无玻璃拟态
- **粗黑描边**：重要控件、卡片、弹窗、按钮用 2px 墨黑描边，像印刷套准线
- **铬黄盖印**：铬黄是「选中 / 激活 / 警告 / 品牌强调」，总是与墨黑搭配
- **钴蓝机械**：钴蓝只用于标题条、模块头、链接或信息强调；深蓝是结构性背景
- **纸灰底纸**：纸灰是工作区基底色，衬托白色卡片、墨黑文字和铬黄强调
- **几何环与齿孔线**：圆环是品牌装饰母题（加载环与封面占位图共用符号）；虚线像包装齿孔/撕线

### 1.2 视觉标语

**纯色平涂、粗黑描边、白底墨框、黄示激活、蓝作结构、纸灰垫底、重字排版、无影无渐变。**

### 1.3 设计目标

1. 高对比、强层级，信息一眼可读
2. 控件有「可按压的实体感」：2px 描边 + 悬停变黄 + 按下位移 1px
3. 工作台密度优先：左栏表单在常见窗口下尽量不滚动
4. 全站一致：设置页、下载配置、模型供应商、音频转写、部署监控与首页共用同一套令牌和控件语言
5. 可访问但克制：保留语义按钮/`aria-pressed`/Tooltip，不用浏览器默认焦点环和原生 `title`

## 2. 设计令牌

令牌定义于 `apps/web/src/styles/index.css` 的 `:root` 与 `@theme inline`。

### 2.1 颜色

| 令牌 | 值 | 角色与用法 |
|---|---|---|
| `--ink` | `#0b0a09` | 主文字、主图标、2px 描边、墨黑底块、黑色激活按钮 |
| `--ink-2` | `#3a3934` | 次级正文、字段标签、深灰说明 |
| `--ink-3` | `#7c7b73` | 辅助说明、占位符、时间戳、微标签、弱图标 |
| `--paper` | `#f1f1ea` | 工作区/页面基底、浅色按钮底、禁用/空状态底、纸灰面板 |
| `--card` | `#ffffff` | 卡片、输入框、弹层、白底描边表面 |
| `--yellow` | `#f9c80d` | 铬黄：选中、激活、品牌主按钮、警示条、图标底块 |
| `--yellow-2` | `#ffda4a` | 黄底悬停/提亮 |
| `--yellow-deep` | `#d9a800` | 少量深黄点缀（定义保留） |
| `--blue` | `#0a6fb5` | 钴蓝：面板/模块蓝头、信息强调、进度完成、链接 |
| `--blue-2` | `#0e86d8` | 亮钴蓝点缀（圆环/方形印记） |
| `--blue-deep` | `#08507f` | 深钴蓝（深蓝环、按下态） |
| `--blue-ink` | `#063a5c` | 深蓝结构底色：首页左栏、设置侧栏、深蓝装饰环 |
| `--press-edge` | `var(--ink)` | 统一墨黑描边色（2px 边框一律引用它） |
| `--line` | `rgba(11,10,9,.13)` | 1px 细分隔线、缩略图边框、浅卡片边框 |
| `--line-2` | `rgba(11,10,9,.26)` | 虚线空状态、滚动条滑块、弱分隔 |
| `--press-hairline-light` | `rgba(255,255,255,.14)` | 深色/蓝底上的细白线（变量保留） |
| `--destructive` | `#c23d30` | 危险操作文字/底块、错误文案、错误 toast 图标底 |
| 警示条底色 | `#fff8d9` | 旧式 `[role=alert]` 浅黄提示；新版表单警示优先使用整条铬黄带 |
| 卡片悬停底 | `#fdf6dc` | 历史/配置卡悬停浅黄纸色 |
| 深蓝上分隔虚线 | `rgba(255,255,255,.22)` | 新建笔记区段齿孔虚线、左栏表单分隔 |
| 深蓝上弱文字 | 白色 45%–78% | 深蓝/蓝底上的次级信息；主标题保持纯白 |

**配色比例原则**

- 白 + 纸灰承担 80% 以上面积；深蓝只做结构面板；铬黄只占 5%–10%
- 黄色表面上的文字、图标、勾选必须是墨黑（或墨黑底+黄勾）；蓝色表面上的文字、图标是白色
- 不做第三种强调色；除 `--destructive` 外不引入额外彩色
- `--primary` 在浅色主题里映射到墨黑；当前主界面以浅色纸主题为准

### 2.2 圆角

| 令牌/尺寸 | 用途 |
|---|---|
| `--press-radius-lg: 30px` | 大型弹窗、Hero 大卡片 |
| `--press-radius-md: 20px` | 主卡片、面板容器、下载编辑器、大模块外框 |
| 16px | 新建笔记中的卡片/输入组/配置合并框/Toast/上传区/视频理解模块 |
| `--press-radius-sm: 14px` | 文本域、下拉菜单、历史卡、平台/格式小卡、提示块 |
| 12px | 紧凑卡片、工具栏内圆形按钮、小图标底块 |
| 10px / 9px / 8px | 缩略图、状态块、小徽标图标、勾选框 |
| `--press-pill: 999px` | 按钮、输入框、下拉触发器、胶囊徽标、工具栏、计数徽标 |

**规则**：横向长条控件用胶囊（999px）；多行/内容型容器用 14–20px；同级父子圆角要有递减关系（外大内小）。

### 2.3 描边与分隔

| 类型 | 规格 | 用途 |
|---|---|---|
| 主描边 | `2px solid var(--press-edge)` | 输入框/下拉/文本域、按钮、图标按钮、图标块、可点选卡片、平台卡、模块卡、弹窗、主面板、工具条 |
| 细边 | `1px solid var(--line)` | 非主力卡片（历史卡默认）、缩略图/封面、长列表行分隔、模块内 `kv` 行 |
| 弱虚线 | `1.5px dashed var(--line-2)` | 空状态（无模型/无记录类容器）、上传区、禁用/不可用卡片 |
| 深底齿孔虚线 | `1.5px dashed rgba(255,255,255,.22)` | 新建笔记深蓝面板的分区撕线、固定提交区底部分隔 |
| 结构分隔 | `2px solid var(--press-edge)` | 钴蓝头与白底内容之间的切换、模块头激活态、面板外沿 |

**不要**：不要在深色结构面板里使用半透明白底+细白边的"幽灵卡片"；深蓝之上的控件与卡片应为**实色白底 + 2px 墨黑描边**，黄色选中块同理。

### 2.4 字体与排版

**字体族**

- 界面：`'Inter', 'Helvetica Neue', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', sans-serif`，基础 14px / 1.5，抗锯齿开启
- 等宽（`--font-mono`）：`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', monospace`。用于模型 ID、URL/端口/日志等标识信息；必须带中文字体回退

**字重**：600 / 700 / 800 / 900 为主，900 是标题与关键值的默认；正文 600；占位符 500；不要使用 300/400 的细体做主体。

**字号与字距**

| 场景 | 字号/字重 | 字距/行高 |
|---|---|---|
| Hero 大标题 | `clamp(34px,4vw,52px)`–`clamp(38px,4.6vw,60px)` / 900 | tracking -0.04 ~ -0.045em，行高 1.0 |
| 页面标题（设置页等） | `clamp(32px,3vw,46px)` / 900 | -0.035em，行高 0.98 |
| 卡片大标题（供应商名/监控/转写） | 21–22px / 900 | -0.02 ~ -0.03em |
| 模块/分区大标题 | 18px / 900 | -0.02em |
| 面板标题 | 15px / 900 | 0.01em，白色 |
| 普通标题/主要正文 | 13–14px / 700–800 | 1.3–1.5 |
| 控件文字（输入/下拉/按钮） | 12.5–13.5px / 700–800 | 按钮 800；输入 600 |
| 微标签/标签字 | 9.5–11.5px / 800–900 | 压紧行高 1–1.25 |
| Eyebrow 眉标 | 10.5px / 800 | letter-spacing .24em，uppercase |
| 计数/数字徽标 | 11px / 900 | `font-variant-numeric: tabular-nums` |

**排版规则**

- 中文界面主要靠字重和字距区分层级，不靠颜色区分层级
- 大标题用负字距收紧；小号全大写英文用正字距拉开
- 单行信息用 `min-w-0 + truncate` 处理溢出，不要靠固定宽度硬塞
- 同一条信息栏/标题栏的排版密度要一致：紧凑触发器必须配紧凑下拉

### 2.5 间距、尺寸与动效

**结构尺寸**

| 项 | 尺寸 |
|---|---|
| 顶栏 | 高 62px，底边 2px 墨黑 |
| 面板标题条 | 高 56px，图标块 30px，标题 15px，计数徽标 22px 高 |
| 设置侧栏 | 宽 264px（≤980px 折为 76px 图标栏） |
| 通用内容页容器 | `max-w-6xl / max-w-5xl` + `p-6 lg:p-8`；主体内容边距 24–34px |
| 标准按钮 | 42px（`press-btn`）；大号 44–48px；紧凑 36px；标题栏操作 32px |
| 圆图标按钮 | 38px（顶栏）/ 32px（对话框关闭、工具栏）/ 28–32px |
| 输入/下拉（标准） | 40px（全局最小高）；供应商面板 44px；历史搜索 38px |
| 紧凑表单控件 | 38px（左栏输入/下拉/文本域默认区）；配置行单元格 46px |
| 弹窗 | 圆角 30px、2px 墨黑边、遮罩 `bg-black/50` |

**间距节奏**：多用 4/6/8/10/12/14/16/18/20/22/24/28/34；卡片内边距 20–24；页面级 24–34；紧凑表单内边距 8–10，区段间 8。不要出现"半透明卡片 + 嵌套圆角提示框"的多层嵌套；紧凑区用实色横带代替小提示框。

**动效**

- 过渡：背景/颜色/边框 120–180ms；通用缓动，无弹跳
- 按压：按钮/卡片 `active:translateY(1px)`；不做缩放
- 展开/Collapse：状态切换直接挂载条件内容，保持布局稳定
- 加载环：`0.9s linear infinite` 旋转；`prefers-reduced-motion` 降为 2.4s
- 禁止：发光、投影、缩放弹跳、渐变扫光

## 3. 全局视觉规则

### 3.1 无阴影、无渐变（除结构分带）

- 全站 `box-shadow: none`；按钮、输入、卡片、弹窗、toast、tooltip 都不加投影
- 不使用渐变作为装饰；唯一例外是 `.press-history-panel` 用 `linear-gradient(to bottom, var(--blue) 56px, var(--paper) 56px)` 实现「56px 钴蓝标题带 + 纸灰正文」的**硬切色带**（本质是两段纯色，不是渐变过渡）
- 焦点状态不靠阴影/ring；用颜色反转或填充表达

### 3.2 图标与图形

- 统一使用 **Lucide 线性图标**，继承 `currentColor`，典型尺寸 13/14/16/18/20/24px，描边 2.2–2.4
- 图标底块：方形或圆角方形，2px 墨黑边 + 黄色/纸灰/白底。典型：面板标题 30px、模块图标 26–32px、供应商 logo 40px、转写图标 46px
- **禁止彩色 Emoji、彩色位图、多色图标**作为界面按钮图标；思维导图工具条使用单色 Lucide 图标
- 仅图标按钮必须有 `aria-label` + 主题 Tooltip；不要用 `title` 原生提示（会导致浏览器原生 tooltip，不同系统样式割裂）
- 图标在按钮内默认不缩小（`shrink-0`），配合 `gap` 6–8px

### 3.3 几何环母题

- 引导 Hero：铬黄底 + 两枚钴蓝系粗圆环（`--blue #0A6FB5` / `--blue-deep #08507F`），仅 `min-width: 1360px` 显示，避免与超大标题重叠；使用 `no-corner-ring` 时关闭背景幽灵环
- 卡片装饰环：蓝头/黄头卡片右上或右下用 `::after` 画低透明圆环（白 11%–12% 或墨黑 7%–10%），`pointer-events: none`，内容层 `position: relative; z-index: 1`，不得盖住按钮/文字
- 加载环 `PressSpinner`：48 视框，`r=18`、`strokeWidth=6`、`pathLength=360`、`strokeDasharray="270 90"` → 粗墨黑缺角环（缺 90°）+ 缺口处钴蓝方块（`accent` 可覆盖，深底上用黄色）；用于全站加载
- 封面占位图 `public/placeholder.svg`：墨黑底 + 铬黄缺角环 + 钴蓝方块 + 印刷对位短条
- 使用环装饰时不能压住操作按钮、滚动条或关键文字；若视觉冲突，优先移除/收低透明度

### 3.4 选区反色

- 全局 `::selection`：铬黄底 + 墨黑字
- **黄色表面必须反色**：选中文字时为墨黑底 + 白字（或深底上反向），否则黄底选黄字不可见
- 推荐给所有黄底容器加 `.press-yellow-surface`；同时确保该 class 或对应组件类出现在 `index.css` 的「黄色表面选区反色」规则列表中
- 覆盖清单（当前）：`.press-yellow-surface`（容器及后代）、`.press-hero`、`.press-card-yellow`、`.press-btn.is-yellow`、`.press-nav-item.is-active`、`.press-history-card.is-selected`、`.press-platform-tile.is-active`、`.press-format-tile.is-active`、`.press-submit`、`.press-upload-zone.is-done`、`.download-platform-card.is-active`、`.monitor-head.tone-yellow`
- 特殊反向：黄底内部的 `.bg-ink` 块（如监控黄头里墨黑图标块、Hero 的黑色标签），选中时恢复为黄底墨字
- 新增黄底表面时：若漏加 class/列表项，选区会失效——作为必检项

### 3.5 焦点、键盘与原生控件

- 所有自定义按钮/可点选卡/工具条按钮/表单控件移除浏览器默认焦点环：`outline: none; box-shadow: none`；通过颜色与状态反馈表达交互
- 已覆盖：`.press-btn`、`.press-note-form button`（含平台/格式卡、步进器、上传区、模型空卡、开关、下拉）、`.provider-head-action`、`.press-map-tool`、`[data-slot='input'|'textarea'|'select-trigger']`、Dialog 关闭按钮
- 禁用态：不要只降低鼠标可用性；用透明度（0.28–0.5）、虚线边框、纸灰底表达；被禁用但仍选中的选项，应有清晰「已选但不可用」态并且**在依赖项关闭时自动取消勾选**
- `title` 属性禁止用于提示；所有图标按钮用 `ui/tooltip.tsx` 的 `Tooltip`（自带 Provider），Tooltip 内容是墨黑底白字
- 表单错误显示：`FormMessage` 在深色表单内为 `--yellow-2` 11.5px 700；暗底红色对比不足，沿用黄色警示；对话框/浅底可用 `--destructive`

### 3.6 滚动条

- 原生滚动条（非 Radix）：宽 12px，轨道透明，滑块 `--line-2`（4px 透明边 + content-box 圆角胶囊），悬停 `--ink-3`
- Radix `ScrollArea` 自定义滑块：默认 `--line-2`；**左侧深蓝新建笔记面板** `.press-note-scroll [data-slot='scroll-area-thumb']` 用铬黄 `--yellow`，悬停 `--yellow-2`
- 不要给 Radix `ScrollArea` 根节点再加 `overflow-auto / overflow-y-auto`，否则根原生滚动条 + 内部自定义滚动条会同时出现（双滚动条）。正确：根节点 `min-h-0 flex-1`（或明确 `h-full`），由内部 Viewport 滚动
- 预览区/转写区内容要预留右侧滚动条槽：Markdown 与视频横幅容器 `pl-1 pr-4`、转写列表 `pr-3`，避免悬浮滑块盖住按钮或文字
- Radix ScrollArea 空状态居中：其内部 `display: table` 容器需要强制 `flex + column + min-height: 100%`

## 4. 布局系统

### 4.1 应用外壳

- `App`：启动诊断、后端初始化对话框、健康指示器、路由（React Router，桌面/Web 共用同一前端）
- `RootLayout`：根容器 `h-full bg-paper font-sans text-ink`；全局 `Toaster` 固定在顶部居中
- 页面基准背景是纸灰；页面本身不做大圆角外框（设置页尤其禁止「把整页包进一个大圆角面板」）

### 4.2 顶栏（Home 顶栏）

- 高 62px，白底，底边 2px 墨黑
- 左侧品牌区：`BiliNoteX`（18px/900，字距 .06em）+ 竖线分隔 + 副标题「视频笔记工作台」（11px/800，字距 .18em，`--ink-3`）
- 右侧（品牌后）：38px 圆形白底墨框设置按钮（`SlidersHorizontal`），悬停铬黄，带主题 Tooltip「全局配置」

### 4.3 首页三栏工作台

`HomeLayout` 使用 `react-resizable-panels`：

| 区域 | 默认 | 最小/最大 | 背景与结构 |
|---|---|---|---|
| 左栏 · 新建笔记 | 24%（min 12%，max 36%） | 深蓝 `--blue-ink`，左侧面板头 `.press-panel-head.is-navy`，文字白 |
| 中栏 · 生成历史 | 17%（min 10%，max 30%） | 纸灰底，顶部 56px 钴蓝标题条，整列左侧 2px 墨黑分隔 |
| 右栏 · 预览 | 59%（min 30%） | 纸灰底 + 内边距 20px + 白色画布 `rounded-[20px]` |

- 左栏：`aside.flex.h-full.flex-col.overflow-hidden.bg-blue-ink`；结构 = 标题条（56px，墨黑黄图标块 Pencil + 白字「新建笔记」）+ 固定提交区 + 独立滚动表单
- 分隔条：`ResizableHandle` 为零宽热区（`w-0` + `after` 透明热区），**不画可见线**；可见的 2px 墨黑竖线由相邻面板左侧边框绘制，避免 125% DPI 下 2px 边框取整漏底出现白缝
- 预览画布 `.press-preview-canvas`：白底、圆角 20px、overflow hidden；内部自行滚动

**左栏与历史栏的收起 / 展开**

- 两栏均可独立收起：标题条最右侧放 30px 圆形切换按钮 `.press-panel-toggle`（白底、2px 墨黑边、墨黑 `ChevronLeft`，悬停铬黄、按下位移 1px；带主题 Tooltip「收起新建笔记」/「收起生成历史」及 `aria-expanded`）
- 收起后该栏变为 56px 固定宽窄条 `.press-rail`：顶部 56px 延续原标题条底色与 30px 黄色图标块（`press-rail-head`，底边 2px 墨黑）；下方白底 30px 圆形展开按钮（`ChevronRight`）+ 竖排标题 `.press-rail-title`（`writing-mode: vertical-rl`，12.5px/900，深蓝底白字、纸灰底墨字）；历史窄条在标题下方保留黄色计数徽标
- 收起时原内容仅用 `display:none` 隐藏（`.press-panel-collapsed-content`），不卸载表单 / 历史列表，保留草稿与滚动状态
- 布局行为：拖拽分隔条只能缩小到下限——左栏 `默认宽度的 70%`（`DRAG_MIN_LEFT = 24 × 0.7 = 16.8%`），历史栏 `默认宽度的 80%`（`DRAG_MIN_HISTORY = 17 × 0.8 = 13.6%`）；拖拽**不能**直接收起，收起 / 展开只能通过标题栏按钮触发
- 收起时由 `PanelGroup.setLayout` 把面板设为 56px 对应的百分比（按容器宽度换算），并把该面板 `minSize` 临时切到收起尺寸；相邻分隔条在面板收起时禁用（`disabled`），避免拖拽把收起栏重新拉出；切换任一栏时另一栏宽度保持不变，仅预览区吸收宽度变化；重新展开恢复收起前的展开宽度
- 动效：点击切换时 180ms `cubic-bezier(0.22, 0.61, 0.36, 1)` 过渡 `flex-grow`（`data-collapse-animating` 临时启用，拖拽分隔条不启用）；窄条内容 150ms 淡入；`prefers-reduced-motion` 下全部关闭

### 4.4 首页左栏 · 新建笔记（NoteForm）

**结构（自上而下）**

1. **固定提交区 `.press-form-top`**（不随表单滚动，属于 ScrollArea 之外）
   - padding `10px 20px`；底边 `1.5px dashed rgba(255,255,255,.22)` 齿孔线
   - 主按钮：`生成笔记 →` / `正在生成…` + `PressSpinner` / 编辑态 `重新生成`。默认高度 42px，黄底、2px 墨黑边、墨黑字 13.5px/900、圆角胶囊；悬停 `--yellow-2`
   - 编辑态并排「新建笔记」按钮：白底、2px 墨黑边、墨黑字、圆角胶囊；悬停铬黄
   - 按钮必须在 `<form>` 内（保持 `type="submit"` 与校验/提交行为），但不在 ScrollArea 内
2. **滚动区 `.press-note-scroll`（Radix ScrollArea）**
   - 根节点 `min-h-0 flex-1`；滑块黄色；内部 `.press-form-scroll-body`：`gap: 8px; padding: 8px 20px 8px`
   - 区块顺序固定：**视频来源 → 生成配置 → 笔记格式 → 视频理解 → 备注**
3. **区块通用结构 `.press-form-sec`**
   - 顶部 `1.5px dashed rgba(255,255,255,.22)` 分隔 + `padding-top: 10px; gap: 7px`；首个区块在滚动体首项不重复画线/不加顶部 padding
   - 标题行：左侧 4px 宽黄色竖条 + 白色 11.5px/900 标题（字距 .14em）；右侧 `.press-form-tag` 状态胶囊：高 18px、1.5px 墨黑边、白底黑字 9.5px/800，激活态黄底（`metaActive`）

**① 视频来源**

- 平台选择：5 列等宽小卡（哔哩哔哩 / YouTube / 抖音 / 快手 / 本地视频）。最小高度 46px，白底、2px 墨黑边、圆角 12px，logo 20px 白底墨框小方块（1.5px），下方 9.5px/800 标签。选中：黄底黑字；悬停：纸灰底；按下位移 1px；禁用（编辑态）整体 opacity .5（选中项保持 1）
- 链接输入：包装层 `.press-url-wrap` + 左侧 14px 链环图标（`--ink-3`，不拦截点击）；输入框 38px 高、胶囊、2px 墨黑边、白底、左侧 padding 34px、12.5px；占位文案随平台变化
- 本地视频：额外显示上传区（可替换 URL 输入值）。白底、1.5px 虚线 `--line-2`、圆角 14px、最小高 52px；左侧 28px 黄底墨框图标块（上传/加载环/对勾）。悬停变纸灰底 + 虚线转墨黑；上传中/成功状态 `is-busy`/`is-done`；成功后整块变黄底、实线墨黑边、图标块变白底。支持拖拽与点击选择文件
- 校验错误显示在输入区下方（黄色文字 11.5px/700）

**② 生成配置（合并卡片行）**

- 一张 `.press-config-box` 白底 2px 墨黑边、圆角 16px，内部用 1px 竖线分格。两格：模型 1.3fr / 笔记风格 1fr；存在推理档位时三格：模型 1.15fr / 推理档位 .85fr / 笔记风格 .85fr
- 每格 `.press-config-cell`：`min-height: 46px; padding: 6px 10px; gap: 3px`；上方 10px/800 `--ink-3` 微标签，下方 12.5px/800 当前值 + 13px 下拉箭头
- 下拉触发器在格内**无边框、透明底、无内边距**（`.press-config-select`），由外框提供描边
- 模型为空时左格为按钮 `.press-config-link`：微标签「模型」+ Cpu 图标 +「请先添加模型」+ 右箭头，悬停纸灰，点击跳转 `/settings/model`
- 下拉菜单 `.press-config-content`：padding 4px、圆角 14px、菜单项高 30px、padding 4px 8px、右侧留 26px 给 13px 勾选图标、字号 12.5px/800，聚焦黄底墨字
- 下拉空值保护：忽略 Radix 在 `form.reset` 同步时派发的空字符串 `onValueChange`，避免 RHF 字段被清空
- 推理档位只有当前选中模型含 `reasoning_levels` 时才渲染第三格；切换模型时重置为模型默认档位

**③ 笔记格式**

- 2×2 可点选卡片网格 `.press-format-grid`（gap 6px），选项：目录 / 原片跳转 / 原片截图 / AI总结，各带线性图标（ListTree / ExternalLink / Image / Sparkles）
- 卡片 `.press-format-tile`：最小高 38px、padding 5px 8px、圆角 12px、白底 2px 墨黑边；左侧 22px 纸灰底墨框图标块；右侧 14px 勾选方框（2px 墨黑边，白底）。选中：黄底，图标块变白底，勾选框变墨黑底 + 黄勾
- 禁用（依赖不满足）：纸灰底 + 1.5px 虚线 `--line-2`、文字/图标 `--ink-3`；若同时为「选中但禁用」，使用纸灰底 + 实心墨黑勾选框，且正常流程会自动取消勾选
- 依赖联动：关闭视频理解 → 自动从 `format` 移除 `screenshot`；平台切到本地视频 → 自动从 `format` 移除 `link`；重新开启依赖不会自动加回，需用户重新点选

**④ 视频理解（蓝头模块 + 黄警示带）**

- 白底模块 `.press-module`，2px 墨黑边、圆角 14px、overflow hidden
- 头 `.press-module-head`（padding 7px 10px）：26px 图标块（墨框圆角 8px，未开启纸灰底；开启黄底）、标题 12px/900、副标题 9.5px/600 `--ink-3`、右侧开关。关闭态：头部白底墨字，开关轨道白底墨框（aria off）。开启态：整条头变钴蓝底白字，底边 2px 墨黑，副标题白 78%，开关轨道黄底墨黑滑块
- 展开体 `.press-module-body`（开启时才出现）：`padding: 0 10px`，两行参数。采样间隔：左侧标签 11.5px/800 + 9.5px 说明；右侧步进器 `.press-stepper`（高 32px、纸灰底、2px 墨黑胶囊边，− / 输入 / +，按钮 26px，输入 36×28、居中 12.5px/900；数量范围 1–30）。拼图尺寸（列 × 行）：两个 36×32 的纸灰底墨框输入（圆角 10px），中间「×」；范围 1–10。行间 1px `--line` 分隔，行上下内边距 6px
- 底部警示带 `.press-module-note`：整条铬黄底、顶部 2px 墨黑分隔、padding 5px 10px；墨黑警示三角 + 10.5px/800 文案「视频理解功能必须使用多模态模型。」；带 `.press-yellow-surface` 保证选区反色。始终显示，不受开关影响

**⑤ 备注**

- `Textarea`：白底 2px 墨黑边、圆角 14px、紧凑高度 `min-height: 54px`、padding 7px 12px、字号 12.5px；placeholder「笔记需要罗列出 xxx 关键点…」；`resize-none`

**表单记忆与状态**

- `useForm` 的 `defaultValues` 合并模块级内存草稿 `noteDraftMemory`；组件卸载/路由切换后（如去设置页再返回）草稿保留，刷新/关闭应用即清空，**不写入 localStorage/IndexedDB**
- 选中历史任务时记录 `noteDraftTaskId`：同一任务从设置页返回保留未提交修改；切换到另一任务才用该任务 `formData` reset
- 历史任务载入时 `style` 做合法值白名单校验，非法/缺失回退 `minimal`
- 紧凑化目标：空闲状态在 1500×760 窗口可完整显示不滚动；开启视频理解 + 本地视频上传在 1500×900 可完整显示不滚动

### 4.5 首页中栏 · 生成历史

- 外框 `aside.press-history-panel`：整体纸灰底；顶部 56px 钴蓝（`.press-panel-head`）
- 标题条：黄色 30px 时钟图标块 + 白字「生成历史」+ 22px 黄色计数徽标（墨黑 2px 边，等宽数字）+ 最右侧 30px 圆形收起按钮（同 4.3 面板切换按钮规范）
- 列表：Radix `ScrollArea`（`min-h-0 flex-1`），内容 padding 12px；搜索框 `.press-history-search`：白底 2px 墨框胶囊、高 38px、12.5px、占位「搜索笔记标题...」；Fuse.js 模糊搜索，300ms 防抖
- 历史卡片 `.press-history-card`：白底、1px `--line` 边、圆角 14px、padding 10px；悬停 `#fdf6dc` + `--line-2` 边；选中整卡为黄底（`.is-selected`，需 `.press-yellow-surface` 或并入选区反色表）
- 卡片结构：封面缩略图 76×48（1px 细边、圆角 10px、`LazyImage`，加载/失败回退 `/placeholder.svg`）+ 标题（13px/700 最多两行，带主题 Tooltip）+ 状态胶囊（已完成 = 蓝底白字；失败 = 墨底黄字；进行中 = 墨 10% 底）+ 删除按钮（圆形 28px、`Trash`，悬停浅底）
- 空状态（无记录/搜索无结果）：`.press-history-empty` 透明无卡片、无边框，撑满剩余高度；内容垂直水平居中：32px 黄底墨框图标块（Inbox）+ 标题「暂无记录」13px/800 `--ink-2` + 副文案 11.5px/600 `--ink-3`

### 4.6 首页右栏 · 预览

**状态机（MarkdownViewer）**

| 状态 | 视觉 |
|---|---|
| `idle` | 黄色 Hero 卡（圆角 30px、padding 34px 38px；无角环 `no-corner-ring`），左上有墨黑底黄字小标签 `READY · NEW NOTE`，超大两行黑色标题「粘贴视频链接 / 开始生成笔记」，下方说明文案 + 4 枚白底 2px 墨框胶囊（BCUT/WHISPER/GROQ/MARKDOWN）；`min-width ≥1360px` 时右侧显示双钴蓝粗环 SVG |
| `loading` | 同样黄色 Hero 卡（保留背景幽灵环），眉标 `PROCESSING · NOTE PIPELINE`，44px `PressSpinner` + 超大标题「正在生成笔记」；下方白底 1px 线圆角 20px 的步骤条 `StepBar` |
| `failed` | 居中白底卡片，钴蓝底（`press-card-blue`）、圆角 30px，右上/左上角黄色扇形装饰；眉标 `FAILED · NOTE PIPELINE`，白色超大标题「笔记生成失败」，下方「重试」黄色按钮（带 `.press-yellow-surface`） |
| `success / 多版本` | 顶部 `MarkdownHeader` + 下方内容区（预览 Markdown 或思维导图，或侧边面板） |

**`StepBar`（步骤条）**：5 个步骤等宽：36px 圆形序号（2px 墨黑边）；已完成/当前为钴蓝底白字，未到为白底 `--ink-3`；当前步骤下方 12px/700 标签与 6px 高进度条。标签：解析链接 / 下载音频 / 转写文字 / 总结内容 / 保存完成。

**`MarkdownHeader`（成功态标题栏）**：白底、底边 1px `--line`、sticky top、padding 12px 16px；`container-type: inline-size`，强制单行不换行。左侧元信息（横向紧凑）：多版本时的版本下拉（高 32px、自动宽度、11.5px/800、圆角胶囊、2px 墨黑边）；模型胶囊（28px 高、黄底 2px 黑边，11px/900，内部文本 `min-w-0 truncate`）；笔记风格胶囊（同尺寸样式）；创建时间（10.5px/600、`--ink-3`、`shrink-0`）。右侧操作按钮（高 32px、ghost / 激活 default）：思维导图、复制、导出 Markdown、原文参照、AI 问答。三者互斥：思维导图 / 原文参照 / AI 问答同一时间只能激活一个。激活样式：`Button variant="default"` = 墨黑底 + 白字；非激活 `ghost` 透明底墨字。按钮带 `aria-pressed`。

**内容区（成功态）**：外层 `flex flex-1 gap-3 overflow-hidden bg-card p-3`；默认左侧 `ScrollArea`（`min-w-0 flex-1`）+ 可选右侧面板（各占约 50%）：`showChat === 'full'` 全宽 `ChatPanel`；`viewMode === 'map'` 全宽 `MarkmapEditor`；其他：预览 ScrollArea + （原文参照开启时）`TranscriptViewer` 侧栏（`w-1/2`）+（AI 问答 half 时）`ChatPanel` 侧栏（`w-1/2`）。

- **滚动条留白**：预览 ScrollArea 内容外层 `pl-1 pr-4`，避免自定义滚动条压住右侧「原视频」按钮或文字；转写列表 `pr-3`
- **`VideoBanner`**：黄底（`press-yellow-surface`）圆角 20px，`margin-bottom: 20px`；内容水平排列：封面图 112×64、圆角 12px、1px 细边（加载中/失败/无封面回退 `/placeholder.svg`）；标题 16px/900 单行截断 + 主题 Tooltip；上传者与平台（墨黑底黄字小胶囊 10px/900）；右侧「原视频」按钮为墨黑胶囊（`press-btn is-dark h-9`），点击新窗口打开原视频链接
- **Markdown 样式**（`.press-markdown`）：正文继承站点字体；标题 `--blue-ink` + 900 粗体 + 1px 底边；链接 `--blue` 粗体；图片 1px 细边 + 圆角 14px；表格仅横线、表头纸灰底；引用块 2px 墨黑左边 + 淡蓝底（蓝 6%）+ 右侧圆角 12px
- **原文参照（TranscriptViewer）**：白底卡片、圆角 20px、1px 细边、padding 16px；标题 14px/900；表头两列（72px 时间 + 1fr 内容），10px/800 宽字距 `--ink-3`；片段时间为 `--blue-deep` 11px/700；行悬停浅黄、激活行黄 35%；底部统计（片段数、总时长）
- **AI 问答（ChatPanel）**：外框圆角 20px、1px 细边、白底；头部纸灰底 + 底部细线，标题「AI 问答」14px/900；全屏/半屏与清空为 28px 圆形 ghost 按钮，带 Tooltip。内部使用 Ant Design X Bubble / Sender，`.ant-sender` 被覆盖为白底 2px 墨黑边、圆角 18px、无阴影。未索引时居中显示 `PressSpinner` 24px + 说明；失败态提供「重新索引」
- **思维导图（MarkmapEditor）**：画布白底，`Markmap` SVG 自适应；全屏时容器铺满。右上角单条工具栏 `.press-map-toolbar`：绝对定位 `right-3 top-3 z-20`；白底 2px 墨黑边、圆角胶囊、padding 3px、gap 1px；6 个 32px 圆形工具（无边框，悬停黄底，按下位移 1px，禁用 opacity .35）。图标映射（全单色 Lucide 16px / 2.2 描边）：XMind=Network、SVG=PenTool、PNG=Image、复制 PNG=Copy、HTML=FileCode2、全屏/退出=Maximize2/Minimize2。导出与全屏之间用 1px `--line-2` 竖线（高 18px）分隔。所有工具带主题 Tooltip（`aria-label` 同步）

### 4.7 设置页布局（SettingLayout）

- 左侧 `.press-side.press-settings-nav`：宽 264px、深蓝 `--blue-ink`、padding 24px 14px 16px；背景有左下角低透明度装饰圆环（`::before`，白色 6%）
- 顶部「← 返回首页」文字链接（13px/700，白 62%，悬停黄）；眉标 `SETTINGS · PREFERENCES`、大标题「设置」38px/900 白、副标题「全局配置与模型设置」12px/600 白 55%
- 导航列表（gap 5px）：每项 44px 高、圆角 12px、图标 19px + 文字 13.5px/700 白 78%；悬停白 10%；选中黄底墨黑字 900
- 右侧 `<main>`：纸灰底、占满、内部页面各自滚动；页面容器 `mx-auto max-w-6xl p-6 lg:p-8`
- 响应式：≤980px 侧栏折叠为 76px 图标栏（隐藏文字、居中图标）

### 4.8 设置页 · 模型供应商（ModelProviders）

- 页面头：`MODEL PROVIDERS` 眉标 + 标题「模型供应商」+ 副标题；右侧「刷新」（白底墨框胶囊）与「添加供应商」（墨黑底白字胶囊）
- 主体两列：`grid-cols-[236px_minmax(0,1fr)] gap-6`（最小高度约 36rem），无外层圆角大框，直接落在纸灰页面上
- 左侧供应商列表（`aside`）：顶部分区眉标 `PROVIDERS` + 右侧黄色小计数徽标（20px 高、2px 墨黑边）；下方 18px/900 标题「模型供应商」与 2px 墨黑底线。列表项：高 44px、白底、2px 墨黑边、圆角 14px、13px/800；左侧 24px 纸灰底墨框图标块，文字截断，右侧 8px 状态点（启用墨黑/停用白底，2px 墨框）；悬停纸灰；选中黄底墨字（`.press-yellow-surface`），图标块变白底。空列表：1px 虚线 `--line-2` 圆角 14px 白底提示块
- 右侧供应商详情卡片（`ProviderCard`）：蓝色头 `.provider-head` 高 ≥72px、padding 15px 20px、2px 墨黑边、圆角 20px、钴蓝底白字、右上装饰白环；40px 黄底墨框 logo 块 + 22px/900 白字名称（支持行内改名输入：白底胶囊 38px）。右侧操作：开关（蓝底上轨道白 22%，选中黄底，滑块墨黑）；内联「重命名」「删除」白底 2px 墨黑边胶囊按钮 36px 高、12px/800，带 14px 线性图标；重命名悬停黄底；删除红字红图标，悬停红色底白字；进入改名态隐藏重命名按钮。使用内联按钮，不使用下拉菜单，按钮无原生 `title`
- 第一张白色面板 `.provider-panel`（padding 24、2px 墨黑边、圆角 20）：Base URL（白底 2px 墨框胶囊输入 44px）、API 格式下拉、API Key（白底胶囊输入 + 右侧 32px 圆形显隐按钮，悬停黄）；只读状态显示纸灰底胶囊只读值 + 锁图标
- 第二张白色面板：分区头「模型」18px/900 + 2px 墨黑底线 + 黄色紧凑按钮「+ 添加模型」；模型列表 2px 墨黑边圆角 14px，逐行细线分隔；模型 ID 用等宽字体，上下文/视觉能力用黄色迷你胶囊（20px 高、1.5px 墨黑边）；空态为纸灰底 1.5px 虚线圆角 14px + 黄底图标块
- 弹窗（添加供应商 / 删除确认 / 模型元数据编辑）：白底、2px 墨黑边、圆角 30px；遮罩 `bg-black/50`；关闭按钮 32px 圆形白底墨框，悬停黄。字段标签 12.5px/800 `--ink-2`，输入 2px 墨黑胶囊；底部按钮：取消（白底墨框胶囊）、确认（墨黑底白字胶囊；危险类操作采用对应危险语义）

### 4.9 设置页 · 下载配置（Downloader）

- 页面容器：`h-full overflow-y-auto bg-paper` + `mx-auto max-w-6xl p-6 lg:p-8`；页头 `DOWNLOADERS / 下载配置 / 为各视频平台配置下载 Cookie`
- 平台卡网格 `.download-platform-grid`：4 列（≤900px 2 列，≤560px 1 列），gap 14px。卡片 `.download-platform-card`：白底 2px 墨黑边、圆角 20px、最小高 132px、padding 18px 18px 16px，右上角 `::after` 淡色装饰环；顶部左侧 44px 白底墨框 logo 块，右侧选中时显示黄色 `ACTIVE` 胶囊；底部 22px/900 平台名称。悬停纸灰底；选中黄底（`.is-active`）；按下位移 1px；键盘 focus 有 2px 墨黑 outline（例外保留）
- 编辑区 `.download-editor`：2px 墨黑边、圆角 20px、最小高 296px，左右两栏 `0.95fr / 1.05fr`：左半蓝色头（钴蓝底、右边界 2px 墨黑、padding 38px 34px、右下装饰环）：44px 白底墨框平台 logo + 白色 `PLATFORM COOKIE` 眉标；标题「设置{平台}下载器 Cookie」`clamp(24px,2.2vw,32px)/900`；说明白 78% 13px/700。右半白底表单区（padding 38px 36px）：字段标签「Cookie」12px/800；输入框 2px 墨黑边、胶囊、白底、高 44px；底部保存按钮。≤900px 改单列，蓝头改为底边 2px 墨黑

### 4.10 设置页 · 音频转写配置（transcriber）

- 白底 `.transcriber-card`：2px 墨黑边、圆角 20px、overflow hidden
- 蓝头 `.transcriber-head`：钴蓝底、padding 26px 28px 24px、底边 2px 墨黑、右下装饰环；眉标 `AUDIO TRANSCRIBER` 白 65%；标题行 46px 黄底墨框图标块（AudioLines）+ `clamp(30px,3vw,42px)/900` 白字「音频转写配置」；副标题白 78% 13px/700「已开始的任务不受影响」
- 白底内容 `.transcriber-body`（padding 26px 28px 28px）：转写器类型：`160px + 1fr` 行布局；标签 13px/800 `--ink-2`；下拉触发器高 44px、白底 2px 墨框胶囊、粗字；以下拉选择引擎（不可用选项禁用）。「Groq 设置」区：顶部 2px 墨黑分隔线；标题 22px/900 + 右侧状态胶囊（已配置/尚未配置 = 黄色胶囊 2px 墨框）；说明文字 12.5px/700（已配置 `--ink-3`，未配置 `--destructive`）。字段行（API Key / Base URL / 转写模型）：`160px + 1fr` 网格、padding 16px 0、1px 底线；输入框最大宽 `max-w-xl`、白底 2px 墨框胶囊；API Key 使用密码输入。底部保存按钮（墨黑底白字大胶囊，含 `PressSpinner` 黄色 accent 加载态）

### 4.11 设置页 · 部署监控（Monitor）

- 使用 `ScrollArea className="h-full bg-paper"`（内部滚动，不出现根原生滚动条）；内容 `max-w-6xl p-6 lg:p-8`
- 页头：`DEPLOY MONITOR / 部署监控 / 实时监控系统各组件运行状态`；右侧黄色胶囊「状态每 30 秒自动刷新」+ 最后更新时间 11px；刷新按钮白底墨框胶囊（loading 时显示 `PressSpinner` size-4）
- 错误提示：整条黄色底盒（`.press-yellow-surface`）2px 墨黑边、圆角 14px、padding 20px 16px，墨黑 13px/800
- 监控卡片网格：1 列（md 以上 2 列），gap 16px：`.monitor-card` 白底、2px 墨黑边、圆角 20px、overflow hidden。`.monitor-head` 顶部色带，padding 18px 20px 16px，底边 2px 墨黑；右上 `::after` 低透明圆环；颜色变体 `tone-blue`（钴蓝底白字）、`tone-yellow`（黄底墨字）、`tone-navy`（深蓝底白字）、`tone-ink`（墨黑底白字）。头部黄色 40px 墨框图标块（20px 线性图标）；黄底头部内图标块反转为墨黑底黄图标。状态胶囊 `.press-pill`（`.is-light/.is-light-warn/.is-ok` 等）白/黄底黑边。标题 21px/900，上边距 14px。`.monitor-body` padding 6px 20px 14px，最小高 118px，纵向居中；KV 行：标签 13px/800 `--ink-2`，值 15px/900 右对齐，`is-mono` 等宽、`is-blue` 蓝色、`is-bad` 危险红；行间 1px 底线。加载行 `PressSpinner` + 「加载中...」13px/800；无数据说明 13px/800。底部操作区 `.monitor-actions` 与说明（`monitor-note` / `monitor-error-note`）

## 5. 通用交互规范

### 5.1 表单依赖与联动

- 选项依赖不可用时**自动取消勾选**，而不是保留「禁用且勾选」的残留；重新满足依赖不自动勾回
- 禁用但不满足依赖的控件：纸灰底 + 虚线边 + `--ink-3` 文字 + `cursor: not-allowed`
- 被禁用且仍选中的过渡态：保留勾选标记但用纸灰底与墨黑实心勾框区分，避免黄+禁用透明度叠出脏色
- 表单重置/任务切换后，任何下拉值必须是合法选项；异常历史值回退默认值（如风格回退 `minimal`）
- 提交失败/校验失败通过表单消息和主题 toast 提示；不静默失败

### 5.2 提交 / 生成状态

- 左栏主按钮状态：`生成笔记`（默认）→ 提交中/任务进行中：显示 `PressSpinner` + `正在生成…`（禁用）→ 已有任务编辑：`重新生成` + 并排「新建笔记」ghost 按钮
- 预览区根据任务状态切换 idle / loading / failed / success；步骤条与任务状态同步
- 任何多版本任务：默认选择 `created_at` 最新的版本；切换版本同步正文、模型、风格、创建时间
- 版本下拉只在多版本时显示；使用末 6 位 `ver_id` 作为短标识

### 5.3 预览区三个互斥模式

- 互斥组：**思维导图 / 原文参照 / AI 问答**。初始全关闭，显示普通 Markdown 预览。点击未激活项：激活该项（变墨黑底白字），关闭其余两项，并切到对应展示；点击已激活项：关闭回普通 Markdown 预览。AI 问答内部的全屏/半屏切换不打破互斥
- 激活样式统一使用 `Button variant="default"`（墨黑底、白字），非激活用 `ghost`（透明底、墨字）。按钮带 `aria-pressed`

### 5.4 草稿与记忆

- 仅内存级：切页/切路由保留；刷新/关应用清空（明确不落盘）
- 已覆盖：表单所有字段（含格式、视频理解参数、备注、模型/推理档位/风格、平台、URL）；任务加载后用户修改也保留
- 首页 UI 状态存于内存级 `src/stores/uiStateStore.ts`，进入设置页等路由切换后返回保持、刷新重置：
  - 三栏布局：手动拖拽宽度（仅拖拽结束/拖拽中记录，程序化收起/展开/恢复不覆盖）、左右栏收起状态
  - 预览区（按任务隔离）：当前所选版本、思维导图 / 原文参照 / AI 问答视图状态；首次挂载跳过“切换版本/任务时重置视图”的逻辑，从而恢复上次视图
  - 历史列表搜索词
  - AI 问答输入草稿（按会话 key 隔离，发送后清空）
  - 原文参照高亮片段（按任务隔离）
- 面板布局恢复需兼容 React StrictMode 的 effect 双重执行：挂载恢复 effect 幂等重复应用同一目标布局；`onLayout` 不直接写保存宽度，避免初始默认布局覆盖已存值

### 5.5 空状态 / 错误 / 加载

- 空状态优先：无卡片、透明底、垂直水平居中、黄色图标块 + 主文案 + 辅助文案；不要默认画一个灰色边框大空卡片
- 加载统一使用 `PressSpinner`（主题缺角环），不再新增裸 `Loader2/LoaderCircle animate-spin`；按钮/内联尺寸 14–16px，卡片/大模块 18–24px，Hero 44px；深色/蓝色底用 `accent="var(--yellow)"`
- 失败提示使用整条黄色带或 `--destructive` 文字，不用淡黄圆角小提示框

## 6. 公共组件规范

### 6.1 按钮

- 统一 `rounded-full`、2px 边框、800/900 字重、无阴影、焦点无 outline
- 常用变体：主按钮（墨黑底白字 `Button default` / `.press-btn.is-dark`，或黄底墨字 `.press-btn.is-yellow`）；次按钮/线框（白底 2px 墨黑边墨字，悬停黄底）；Ghost（透明底墨字，悬停浅纸/黄）；危险（红字/红图标，悬停/聚焦转红底白字）
- 紧凑尺寸：36px（`.press-btn.is-compact`）、32px（标题栏工具/工具条）、44–48px（Hero/表单提交）。按钮内容带图标时图标 14–16px，不伸缩
- 状态：按下 `translateY(1px)`；禁用 `pointer-events-none / opacity`

### 6.2 胶囊 / 徽标 / 标签

- `.press-pill`：黄底、2px 墨黑边、999px 圆角、前置 8px 墨黑圆点（1.5px 边）、11.5px/900 字；用于状态/筛选/强调。变体：`is-light`（白底）、`is-warn`（黄底）、`is-blue`（蓝底白字）、`is-ok`、`is-wait` 等；紧凑场景覆盖为 28px 高/11px 字/6px 圆点/9px 横向 padding
- `.press-mini-badge` / `.provider-mini-badge`：20px 高、1.5px 墨黑边、黄底、10.5px/800，等宽可选
- `.press-chip`：36px 高的描边胶囊按钮，active 墨黑底白字
- 计数徽标：22px 高、22px 最小宽、黄底 2px 墨黑边、11px/900 等宽数字

### 6.3 表单控件（Radix 原语全局覆盖）

| 控件 | 规格 |
|---|---|
| `[data-slot='input']` / `[data-slot='select-trigger']` | 白底、2px 墨黑边、胶囊圆角（999px）、min-height 40px、左右 padding 16px、600 字重；无阴影；focus 无 outline/ring；placeholder `--ink-3` 500；disabled 透明墨底 + opacity .65 |
| `[data-slot='textarea']` | 白底、2px 墨黑边、圆角 14px、min-height 88px、padding 12px 14px；紧凑表单覆盖为 min-height 54px / padding 7px 12px / 12.5px |
| `[data-slot='select-content']` / popover | 白底、2px 墨黑边、圆角 14px、无阴影；选项圆角 10px、上下 8px、聚焦黄底墨字 |
| `[data-slot='checkbox']` | 18px、2px 墨黑边、圆角 5px、白底；选中钴蓝底白勾 |
| `[data-slot='switch']` | 48×26px、2px 墨黑边、胶囊、轨道透明墨 16%；选中黄底；滑块 16px 墨黑圆点，translate 动画 |
| `[data-slot='dialog-content']` | 白底、2px 墨黑边、圆角 30px、无阴影；标题 18px/900；关闭按钮 32px 圆形白底 2px 墨边，悬停黄，无 outline |
| `[data-slot='dropdown-menu-*']` | 白底、2px 墨黑边、圆角 12px、padding 4；菜单项 ≥32px 高、圆角 8px、12.5px/700；高亮黄底墨字；危险项红字/红底白字 |
| `[data-slot='tooltip-content']` | 墨黑底白字、圆角 10px、padding 7px 11px、600 字重；箭头墨黑；无阴影 |
| `[data-slot='tabs-list']` | 白底 2px 墨黑边、999px、高 42px、padding 3；激活蓝底白字 |
| `[data-slot='alert']` / `[role='alert']` | 浅黄底 `#fff8d9`、1px `--line` 边、圆角 14px、墨黑文字（新版表单内警示条用整条黄带替代） |
| `.ant-sender`（AI 问答输入） | 白底、2px 墨黑边、圆角 18px、无阴影；focus-within 保持墨黑边；textarea 600 字重 |

- `Form` / `FormField` 的 `FormControl` 用 `data-form-control="true"`（**不能**覆盖 `data-slot`，否则会破坏 `select-trigger` 等主题选择器）
- 表单 label 在深色表单内为白色 82% / 700；在浅色面板内为 `--ink-2` / 12.5px / 800

### 6.4 全局顶部通知（Toast）

- 使用 `react-hot-toast`，顶部居中，间距 10px，最大宽度 `min(420px, calc(100vw - 32px))`
- 外观：白底、2px 墨黑边、圆角 16px、无阴影；图标块 28px 方/圆角 9px、2px 墨黑边；正文 12.5px/800、行高 1.35
- 成功：黄色图标块 + 墨黑 Check；文字墨黑。错误：危险红图标块 + 白 X；文字危险红。加载：钴蓝图标块 + 白色/黄色 accent 的 `PressSpinner`；文字墨黑
- 不允许退回「黑底白字胶囊」旧样式；不引入成功绿色、信息蓝色等额外语义色

### 6.5 加载环与占位图

- `PressSpinner`（`apps/web/src/components/PressSpinner.tsx`）：`viewBox="0 0 48 48"`，`circle r=18 strokeWidth=6 pathLength=360 strokeDasharray="270 90"`，缺口处 `rect 6.5×6.5 rx=1.2` 默认 `var(--blue)`，可通过 `accent` 覆盖（深色底用 `var(--yellow)`）。尺寸类：`size-3.5 / size-4 / size-5 / size-6`；Hero `h-11 w-11`；继承 `currentColor`。动画 `.press-spinner { animation: press-spinner-spin .9s linear infinite; }`；`prefers-reduced-motion: reduce` 时 2.4s
- 占位图 `public/placeholder.svg`：152×96 viewBox：墨黑底、铬黄缺角环（r20, stroke 7, 90° 缺口）、蓝方块、上/下角黄蓝对位短条。用于历史封面加载中/失败/无封面、视频横幅封面加载失败/无封面
- `LazyImage`：固定 76×48 容器（圆角 10px、1px 细边），视口进入前显示占位图；加载中占位图垫底；加载成功淡入；加载失败永久回退占位图；`src` 改变时重置状态
- 其余 `<img>`（如 `VideoBanner`）必须提供 `onError` 回退到 `/placeholder.svg`

### 6.6 弹窗与浮层

- 所有 Dialog 使用同一白底墨框模板；内容区内可滚动区域要 `min-h-0 overflow-y-auto`
- 确认删除使用独立确认弹窗（标题、说明、取消/确认按钮）；不要在供应商头部内联二次确认
- Tooltip 统一使用 `ui/tooltip.tsx`，禁用原生 `title`；所有纯图标按钮必须有 `aria-label`

### 6.7 紧凑选择器配对规范

凡是为适配密集布局而缩小了触发器尺寸的 `Select`，必须同时为对应 `SelectContent` 增加同类密度 class，保证「触发器 ↔ 菜单项」字号/高度一致：

| 场景 | 触发器 | 下拉菜单 class / 项规格 |
|---|---|---|
| 预览标题栏版本 | `.markdown-note-version`：32px 高、自动宽、11.5px/800、padding 0 9px 0 11px、箭头 13px | `.markdown-version-content`：padding 4、项高 30、12(实际11.5)/800、padding-right 26、勾选图标 12px |
| 新建笔记合并配置行 | `.press-config-select`：无边框、透明底、12.5px/800、箭头 13px | `.press-config-content`：padding 4、项高 30、12.5px/800、padding-right 26、勾选图标 13px |
| 其他标准选择器 | 全局 `select-trigger` 40–44px 胶囊 | 全局 `select-item` 默认 14px/600、上下 8px、圆角 10px（未压缩场景维持） |

- 如果未来新增自定义紧凑触发器，必须为其下拉项定义配套 class，否则会重现「触发小、菜单大」的视觉错位
- 下拉内容宽度默认最小为触发器宽度；紧凑选项允许截断/省略，但菜单项不能因字体变大挤压换行

## 7. 新增界面 / 修改现有界面的检查清单

### 7.1 必做

- [ ] 只使用令牌色，不引入未定义的彩色（尤其不要用 Emoji、彩色图标或第三方默认色）
- [ ] 主交互控件、卡片、主面板：2px 墨黑边；非交互分隔：1px `--line`；空/禁用：`1.5px dashed var(--line-2)` 或纸灰底
- [ ] 黄底可选中区域加 `.press-yellow-surface` 并确认选区反色；若黄底内含墨黑块，检查是否需反色嵌套规则
- [ ] 白色卡片落在深蓝/黄底上是否有足够对比；不要做半透明幽灵卡片
- [ ] 图标用 Lucide 单色线性；图标按钮有 `aria-label` + 主题 Tooltip；**不写原生 `title`**
- [ ] 自定义按钮/输入没有浏览器默认焦点环；不要新增 `box-shadow`/渐变/彩色光晕
- [ ] 紧凑触发器同步配置紧凑下拉；信息栏/标题栏使用 `min-w-0` + `truncate` + `shrink-0` 控制溢出
- [ ] 新增 `ScrollArea` 时根元素不要带 `overflow-auto/overflow-y-auto`；内容给自定义滚动条留右白（一般 `pr-3`~`pr-4`）
- [ ] 空状态居中、无多余卡片；需要时覆盖 Radix 的 table 容器为 flex
- [ ] 加载使用 `PressSpinner`；封面/图片提供 `/placeholder.svg` 回退
- [ ] 表单依赖不可用时自动取消勾选；`Select` 空值回写要有保护；重置后的枚举值需要合法化回退
- [ ] 危险操作 hover 红底白字；禁用态降透明/达虚线，不保留可点外观

### 7.2 禁止

- ❌ 在深蓝面板上新增 `rgba(255,255,255,.05)` 透明卡片 + 细白描边 + 白色小胶囊标签的"深色 SaaS 风"
- ❌ 使用旧的淡黄圆角小提示框（如 `#fff8d9` 小卡片）
- ❌ 使用彩色 Emoji 作为工具按钮图标；使用浏览器默认 `title` tooltip
- ❌ 给整个页面套一个大圆角容器，或把设置页侧栏信息塞回卡片
- ❌ 在 `ScrollArea` 根节点上叠加 `overflow-auto`，或让预览内容与滚动条重叠
- ❌ 修改 `FormControl` 覆盖 `data-slot`；否则全局表单主题会失效
- ❌ 在深色/蓝色底上放墨黑文字或蓝色 `PressSpinner` 方块（对比不足）；对应使用白字 + 黄色 accent
- ❌ 为了让按钮文案变化时换行而使用固定超宽按钮；优先统一文案/宽度并让左信息可收缩
- ❌ 另起前端工程或引入另一套 UI 框架主题；本仓库仅翻新现有 React 界面

## 8. 已知边界

以下区域尚未完整纳入本设计语言；修改它们时按本规范逐步对齐：

- `NotFoundPage` 404、`Prompt` 占位页
- `ChatPanel` 内部 Ant Design X 的局部气泡/来源标签细节，以及 `SmartConfigStatus` 的部分中性/绿色提示块
- 传统 `StepBar` 当前步骤的 `ring-yellow/60` 表达替代方案需同步更新预览 loading 状态

以上不改变主界面的设计判断；新增功能和主要界面改造应以第 2–7 节为准。

## 9. 关键实现索引

| 主题 | 文件 |
|---|---|
| 全部设计令牌、全局覆盖、页面样式 | `apps/web/src/styles/index.css` |
| 首页三栏布局 | `apps/web/src/routes/home/HomeLayout.tsx` |
| 设置页外壳/侧栏 | `apps/web/src/routes/settings/SettingsLayout.tsx`、`SettingsNav.tsx` |
| 新建笔记表单 | `apps/web/src/features/notes/components/NoteForm.tsx` |
| 生成历史 | `apps/web/src/features/notes/components/HistoryPanel.tsx`、`HistoryList.tsx` |
| 预览区 | `apps/web/src/features/notes/components/`（MarkdownViewer、MarkdownHeader、VideoBanner、MarkmapEditor、TranscriptViewer、ChatPanel） |
| 模型供应商页 | `apps/web/src/routes/settings/pages/model-providers/index.tsx`、`features/model-provider/` |
| 下载配置 | `apps/web/src/routes/settings/pages/downloaders/` |
| 音频转写 | `apps/web/src/routes/settings/pages/transcription/index.tsx` |
| 部署监控 | `apps/web/src/routes/settings/pages/monitor/index.tsx` |
| 全局反馈 | `apps/web/src/app/RootLayout.tsx`、`PressSpinner.tsx`、`LazyImage.tsx`、`public/placeholder.svg` |
| 原语主题覆盖 | `apps/web/src/components/ui/`（form/button/select/dialog/tooltip/dropdown/scroll-area/switch/checkbox/textarea/input/tabs） |
