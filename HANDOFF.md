# HANDOFF.md · 交接状态

> 项目：`LSP's ADI Tree`（重建版）。源目录 `D:\wbdworkspace\ADI-Tree-rebuild`（无撇号，命令行不必加引号）。
> 当前版本 **`v0.1.0`**（骨架）。规则全文见 `docs/PROMPT-rebuild.md`；引擎能力见 `docs/TMT-functions.md`。
>
> **铁律速记**：数值/公式一律 YG 定 → 不改、不「平衡」；公式数值优先于文本数值；每次对话改文件必须 commit + 版本末位 +1；
> 没跑完验证三关不许多说「改好了」；模糊指代先复述成 GLOSSARY 标准名。
>
> 章节号沿用旧项目编号（0/1/2/4/5/6），**第 3 节故意留空**（原「历史验证记录」位），不重排。

## 0. 接手速览

**新对话接手按这个顺序读**：`docs/GLOSSARY.md`（命名真相源）→ 本文第 0/1/2 节 + 待办 → `docs/PROMPT-rebuild.md`（开发规则全文）。

**本次是重建**：目录、git 仓库、文件结构全部新建；**机制内容为零**——所有数值与公式由 YG 分批给，给一批实现一批。
不要从旧项目 `LSP's-ADI-Tree` 照抄数值（旧项目保留作参考，只在 YG 明确说「照旧项目某个」时去查）。

- 骨架已就绪的东西：
  1. 内嵌 **TMT 2.7 + break_eternity** 引擎（`js/game.js`、`js/utils*`、`js/technical/*`、`js/components.js`），**零外网依赖**。
  2. 层文件骨架（`core` → `ui-text` → `row1/row2/row3` → `tree`，加载顺序写死在 `js/mod.js` 的 `modFiles`）。
  3. 存储容错层 `ADL_getItem / ADL_setItem`（`js/utils/save.js` 顶部，手机夸克 `file://` 下 localStorage 被禁时降级内存）。
  4. 无头模拟 `test/sim.js`（按层定义自动建 player，骨架阶段无层则直接通过）+ 自动购买策略扩展点 `ADL_simTick(dt)`。
  5. 单文件版构建 `tools/build_mobile.py`（把 `index.html` 的 CSS/JS 全内联成 `index-mobile.html`）。
  6. 浏览器实测 `tools/verify.mjs`（Edge + CDP，版本号自动从 mod.js 读）。
- 存档 key：`modInfo.id = "lsps-adi-tree-v2"`，与旧项目 `lsps-adi-tree` 隔离，互不覆盖。

## 1. 当前状态

**能跑、能点、但没有任何玩法内容**：打开 `index.html` 只有一个空的树页面（无层节点），主资源产量为 0。

- `js/layers/core.js`：只有分组注释，**没有常量也没有公式**（等 YG）。
- `js/layers/ui-text.js`：只有写法约定注释，无说明页文字。
- `js/layers/row1.js` / `row2.js` / `row3.js`：只有约定注释，**未注册任何层**。
- `js/tree.js`：`layoutInfo` + ghost 节点 `blank` + `tree-tab`（可直接用）。
- `js/mod.js`：`modInfo`（含 `modFiles` 6 项）、`VERSION.num`、`getPointGen()`（调 `ADL_pointGen()`，未实现时返回 0）。
- 层树结构、节点字母、层 id：**尚未定**，YG 给第一版层树时先登记到 `docs/GLOSSARY.md` 再写代码。

## 2. 公式清单

> 空。每实现一条机制，在这里加一行「机制名 = 公式」，并与 `core.js` 实现、`ui-text.js` 说明页三处同步。

（暂无）

## 4. 已知问题 / 待办

- **等 YG 给第一批内容**：层树（有哪些层、节点字母、行/列位置）+ 每层的资源、价格、效果公式。
- 骨架阶段的占位项（等 YG 给内容后替换）：`winText`、`changelog`。
- 旧项目的已知问题（NG 第 3 次卡住、PU2.x 无效果、C13 文本占位等）**不属于本项目**——重建后按 YG 新给的机制重新判定。

## 5. 与旧项目的关系

- 旧项目：`D:\wbdworkspace\LSP's-ADI-Tree`（v0.1.20，完整实现 7 层，作为参考/对照）。
- 本项目：`D:\wbdworkspace\ADI-Tree-rebuild`（全新 git 仓库，从 v0.1.0 开始）。
- **两边文件互不共享**，不存在同步；数值不许跨项目照抄，除非 YG 明确指定。

## 6. 协作者硬性约定

### 6.1 不改 YG 定的数值与公式

- 不「为了平衡」改速度倍率、挑战目标、价格/倍率/指数；不新增「平衡参数」「目标覆盖表」。
- 发现某条挑战打不通、增长卡死——**如实报实测数据**，由 YG 决定改不改。
- 只有 YG 明确说「改这个数/这条公式」才改，改完写进 git commit 说明。

### 6.2 版本与 git

- 版本号三处一致：`js/mod.js` 的 `VERSION.num` = git tag = 本文档版本说明；**另加**单文件版 `index-mobile.html` 内联的 `VERSION.num`（构建脚本会断言一致）。
- YG 未指定版本号时**只递增最后一位**；跨 minor/major 需 YG 明确要求。
- 每次对话改了文件 → `git add -A && git commit -m "vX.Y.Z：一句话说明"` + `git tag -a vX.Y.Z -m "同上"`。

### 6.3 验证三关（每次改完必做）

1. **语法**：`node --check` 全部 js（core / ui-text / row1-3 / tree / mod / sim）。
2. **回归**：**项目根目录**跑 `node test/sim.js`；看退出码、stderr、有无 NaN。sim 只求不崩，时长由 YG 实测。
3. **浏览器**：`node tools/verify.mjs`（Edge + CDP）；要求 `readyState=complete`、版本号一致、游戏已启动、**JS 异常 0**。改动涉及布局时再人工看树位置。

### 6.4 代码地图

| 文件 | 作用 |
| --- | --- |
| `js/layers/core.js` | 常量 + 全部 `ADL_` 计算函数 + 机制元数据；**必须最先加载** |
| `js/layers/ui-text.js` | 各层「说明」页公式文字 `ADL_ui_text_<层id>` |
| `js/layers/row1.js` / `row2.js` / `row3.js` | 按树行注册层 |
| `js/tree.js` | `layoutInfo` + ghost 节点 + `tree-tab`；**必须留 modFiles 最后** |
| `js/mod.js` | `modInfo` / `modFiles` / 版本号 / `getPointGen` / `fixOldSave` |
| `js/utils/save.js` | 引擎存档 + 项目存储容错层（`ADL_getItem/ADL_setItem`） |
| `test/sim.js` | 无头机制模拟 |
| `tools/build_mobile.py` | 生成单文件版 `index-mobile.html` |
| `tools/verify.mjs` | 浏览器实测（Edge + CDP） |
| `index.html` / `index-mobile.html` | 多文件版（`<head>` 零外链）/ 单文件版（全内联） |
| `docs/GLOSSARY.md` | 命名唯一真相源 |
| `docs/PROMPT-rebuild.md` | 开发规则全文（重建提示词） |
| `docs/TMT-functions.md` | 内嵌 TMT 2.7 引擎全部函数手册 |

### 6.5 踩坑速查

1. `modFiles` 漏 `tree.js` → `layoutInfo is not defined`，整页白屏。
2. 加载顺序必须 `core → ui-text → row1 → row2 → row3 → tree`；core 靠后会 `ADL_* is not defined`；sim 按同序加载但不载 `tree.js`。
3. `type:"none"` 层引擎 `doReset()` 直接 return，不会调本层 `doReset`（挑战进退要自己挂 `onEnter/onExit`）。
4. `tabFormat` 是对象时每页必须 `{ content: [...] }`，写裸数组会「按钮在、内容空」。
5. 节点 id = 行×10 + 列；同时给 `rows`/`cols` 时引擎不自动推断位置。
6. 新增副作用函数忘记加进 `mod.js` 的 `doNotCallTheseFunctionsEveryTick` → 被每 tick 误调。
7. `index.html` 的 `<head>` 禁加任何外链 CSS/JS（国内挂起 → 白屏）；存储一律走 `ADL_getItem/ADL_setItem`。
8. 改了 `index.html` 或层文件后忘记重跑 `python tools/build_mobile.py` → 手机端还是旧逻辑。
