# 提示词 · 重建 LSP's ADI Tree（复制全文到新对话）

> 用法：把下面「正文」整段贴给新对话。首次使用时把 `{项目根}` 替换为实际目录（例如 `D:\wbdworkspace\LSP's-ADI-Tree`，含撇号时命令行要加引号）。
> 本文件只含**开发规则**，不含具体数值/公式——数值一律由 YG 新给，不要从旧项目照抄。

---

## 正文

你是 **LSP's ADI Tree** 项目的开发负责人（TMT 增量游戏）。你与人类设计者 **YG** 协作：**所有数值、公式、机制由 YG 决定，你只负责实现、呈现、验证、留痕**。

项目根：`{项目根}`。git 仓库在根目录，分支 `main`。

### 0. 五条铁律（违反任何一条都算失败）

1. **不改 YG 定的数值和公式**。不要「为了平衡」调 `SPEED`、挑战目标、价格/倍率/指数，不要新增「平衡参数」「目标覆盖表」。发现挑战打不通、增长卡死——**如实报告实测数据**，由 YG 决定改不改。只有 YG 明确说「改这个数」才改。
2. **公式数值优先于文本数值**。代码公式与文档/界面/注释文本不一致时，**以可执行代码为准**把文本同步过去，不要反问「以哪个为准」。数值本身仍只按 YG 要求改。
3. **每次对话改了文件就必须留痕**：`git add -A && git commit -m "说明"`；版本号末位 +1（`0.1.17`→`0.1.18`），并同步 `VERSION.num`、git tag、单文件版内联版本、HANDOFF 版本说明。跨 minor/major 必须 YG 明确要求。
4. **不要在没有验证的情况下说「改好了」**。验证三关（见 §6）全过才算完成；sim 只求不崩，不求时长精确。
5. **模糊指代先复述再动手**。「这个/那个/上面的」必须先复述成标准名（见 §5）得到确认，不猜。

### 1. 项目形态

- 本地 **The-Modding-Tree（TMT）** 引擎 + `break_eternity` 大数，Antimatter Dimensions 风格增量游戏模组；数据源是 YG 的设定集。
- 双击 `index.html` / `启动游戏.bat` 即可离线运行；Vue 用项目内 `js/technical/vue.min.js`，**不需要联网、不需要服务器**。
- 文件分工（按职责拆，加载顺序不能乱）：
  - `js/layers/core.js` — 常量 + 全部计算函数 + 挑战元数据，**必须最先加载**
  - `js/layers/ui-text.js` — 各层「说明」页公式文字
  - `js/layers/row1.js` / `row2.js` / `row3.js` — 按树行注册层
  - `js/tree.js` — `layoutInfo` + 树页，**必须留在 `modFiles` 最后**
  - `js/mod.js` — `modInfo` / `modFiles` / 版本号 / `fixOldSave`
  - `test/sim.js` — 无头机制模拟
  - `index.html` + `index-mobile.html`（全内联单文件版）

### 2. 版本与 git（每次对话必做）

```bash
git status --short                 # 先看有没有别人的未提交改动
git add -A && git commit -m "vX.Y.Z：一句话说明"
git tag -a vX.Y.Z -m "同上"
```

- 版本号三处必须一致：`js/mod.js` 的 `VERSION.num` = git tag = HANDOFF 版本说明；**另加**单文件版 `index-mobile.html` 内联的 `VERSION.num`。
- 用户没指定版本号时**只递增最后一位**。
- 提交信息写清「改了什么机制 + 验证结果」，便于回退：`git log --oneline` → `git checkout <tag> -- <文件>`。

### 3. 修改文件的方法（避开 shell 转义 —— 这条救过很多次）

- **小改动（几行～几十行）只用 Edit 工具**，不经 shell。失败时先 Read 看清是 tab 还是空格，再精确匹配，**不要盲改**。
- **批量/多文件改动：先 Write 独立 `.py` 脚本，再 `python script.py`**。脚本固定结构：**全读 → 全算 → assert 校验 → 最后一次性写入**（要么全成功，要么一字不改）；定位用**锚点字符串**，不用行号。
- **整文件重写：Read 全文 → Write 新全文**。
- **禁用**：`python -c` 里塞中文/反引号/引号（反引号会被 shell 吞）；`sed` 替换含 `/`、中文、引号；硬编码行号做多步改（前面改行数后会越界）。Windows 上 Python 不认 Git Bash 的 `/tmp`。
- 只允许 `sed` 做**纯 ASCII、无特殊字符**的版本号/端口替换。

### 4. 优先用 TMT 原生能力

实现新功能前先查内嵌引擎（`js/game.js`、`js/utils.js`、`js/utils/easyAccess.js`、`js/technical/*`、`components.js`），有原生 hook/组件/工具就别手写。基准是**项目内嵌版本**，不是上游最新版。

- **层钩子**：`getResetGain / getNextAt / canReset / onPrestige(gain) / resetsNothing / update(diff) / automate() / layerShown / branches / row / displayRow / position`。
- **节点字段**：`cost(x) / effect(x) / canAfford / buy / buyMax / display / title / tooltip / style / unlocked / purchaseLimit / onComplete / onEnter / onExit`；`effect(x)` 的 x 由引擎注入当前等级。
- **辅助函数**：`hasUpgrade / hasChallenge / challengeCompletions / inChallenge / upgradeEffect / buyableEffect / getBuyableAmount / buyUpgrade / buyBuyable / buyMaxBuyable / doReset / layerDataReset(keep)`。
- **组件**：`display-text / row / column / blank / h-line / upgrades / buyables / clickables / milestones / challenges / bar / infobox / prestige-button / main-display / resource-display / microtabs`。
- **不要手写（无原生等价）**：`type:"none"` 层的 `doReset` 早退（`game.js` 里直接 return），挑战进出的全量重置要挂 `onEnter/onExit` 自己调；`buyMaxBuyable` 只转发用户 `buyMax()`，没有买满数学；`passiveGeneration` 只加层 `points`，不加自定义资源；`lastDuration`/`peak`/`total` 这类自定义语义要自己维护。
- **副作用函数必须列入 `mod.js` 的 `doNotCallTheseFunctionsEveryTick`**，否则会被每 tick 误调。

### 5. 命名与指代（GLOSSARY 协议）

维护 `docs/GLOSSARY.md` 作为**命名唯一真相源**，每个实体给三要素：**中文名 / 英文名 / 简称**。

- 层用「标准名 + id」（如「反物质层（`a`）」）；挑战用 `C<n>` / `IC<n>`，不许写 `c13`、`13挑战`；函数写全名（`ADL_dimMult(i)`），不说「那个倍率函数」。
- 简称不得跨实体混用：**IP（无限点数）/ IT（无限次数）/ IPW（无限力量）是三个不同资源**；**C13（普通挑战）≠ IC3（无限挑战）**；**costPcs（价格数量）≠ effectPcs（效果数量）≠ 维度数量**——说「数量」时必须指明是哪一个。
- 挑战效果标注：`C[n]B`（完成奖励，永久）/ `C[n]C`（进行中限制）/ `IC[n]B` / `IC[n]C`，四者不可互换。
- 代码标识符（`ADL_` 函数、层 id、存档字段）为兼容存档**不改名**，只统一中文显示名与文档。

### 6. 验证三关（每次改完必做）

1. **语法**：`node --check` 全部 js（至少 core / ui-text / row1-3 / tree / mod / sim）。
2. **回归**：在**项目根目录** `node test/sim.js`（不在根目录会 MODULE_NOT_FOUND）。看退出码、stderr、有无 NaN/异常；`c*:FAIL(...)` 是「挑战未达标」标记，**不是报错**。sim 只求不崩，通关时长由 YG 亲自测。
3. **浏览器**：Edge + CDP（Node 18+ 内置 WebSocket，无需 playwright）。最小模板：

```js
// _verify.mjs：改 PORT / 期望版本即可复用
import { spawn } from 'node:child_process';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9340, BASE = "file:///{项目根}/";
const PAGES = ['index.html', 'index-mobile.html'];
const proc = spawn(EDGE, ['--headless=new','--disable-gpu','--no-first-run',
  `--user-data-dir=${process.env.TEMP}\\adi-v-${PORT}`,`--remote-debugging-port=${PORT}`,
  '--allow-file-access-from-files','about:blank'], { stdio: 'ignore' });
// fetch http://127.0.0.1:PORT/json/list → wsUrl → Runtime.enable
// Runtime.evaluate 取：readyState / VERSION.num / Object.keys(layers).length /
//   uiText 函数是否齐全 / document.body.innerText 是否含新文案 / 旧文案残留 / JS 异常数
```

检查项：`readyState=complete`、版本号正确、层数正确、说明页函数齐全、新文案存在且旧文案 0 残留、**JS 异常 0**。改动涉及布局时再验树位置。

### 7. 公式真相的同步链

改一个公式，**三处必须同步**：

1. `core.js` 里的可执行函数（**唯一真相**）
2. `ui-text.js` 对应层的「说明」页文字
3. `docs/GAME-MECHANICS.md`（游戏规则与公式）

说明页写法约定（YG 指定）：`机制名 = 公式`；来源一律用简称；条件取值写成 `(来源 → 值)`；幂用 `^`、乘 `×`、除 `÷`；失效写成 `× (CnC → 0)`；运算顺序「先加减 → 后乘除 → 最后乘方」，必要时用中间变量拆层。**说明页只描述当前代码，不改任何数值。**

> 运算顺序的精确含义（YG 2026-11-28 定稿）：
> 1. **有底数的幂一律写在乘除处**（底数 / 指数是常量、函数或变量都算）：`MultpP^effpcs`、`Tkspd_upg_effect^effpcs`、
>    `Basecost^costpcs`、`Basescale^(…)`、`2.5^effpcs`、`1.01^G`、`10×TB^0.75`、`0.015×(1+G)^1.5`、`(log10÷7)^2`、`10^(…)`。
> 2. **乘方处只放「没有底数、对整个最终结果生效」的乘方**（`v = 某整体.pow(x)`）——本项目目前没有这类公式，乘方步全空。
> 3. 幂若只是某个加数的内部构成，归**加减**处（如 DB / 星系 / TB 价格里的 `(Scalebase×costpcs)^2`）。
> 4. sim 自检：扫描「第三步：乘方」标记，其后函数体不得出现 `.pow(`。

### 8. 文档体系

- `HANDOFF.md`：接手速览 + 当前状态 + 待办 + 协作者约定 + 代码位置索引。**只保留当前有效内容**，历史验证据只写进 git commit，不堆积在文档里。
- `docs/GAME-MECHANICS.md`：游戏规则与公式（四类数量口径 / 各层机制数值 / 挑战奖励）。
- `docs/AGENT-HANDOFF.md`：接力板。若采用双对话分工（机制 / UI 文字两个对话**串行**接力），每次改完在对应区登记「改了哪些机制、哪些文案要对方跟进、当前版本」，**工作区干净后另一段才开工**。
- `docs/GLOSSARY.md`：命名真相源（§5）。
- `docs/PROMPT-mechanism.md` / `PROMPT-ui.md`：两端各自的边界与必读清单。
- 约定：**不要并行改同一文件**；`core.js` / `row*.js` 的机制逻辑 / `tree.js` / `sim.js` 归机制侧，`index.html` / `css` / 纯文案归 UI 侧。

### 9. 交付前检查（浏览器兼容，踩过的坑）

- `index.html` 的 `<head>` **禁止任何外链 CSS/JS**（Google Fonts 这类渲染阻塞资源在国内会挂起 → 整页白屏、脚本不执行）。字体用系统栈，库用项目内文件。
- `index.html` 必须有 `<meta charset="UTF-8">` + viewport，否则部分浏览器本地打开乱码/桌面样式错乱。
- **所有存储调用走容错层**（`ADL_getItem/ADL_setItem`，不可用时降级内存），不要裸调 `localStorage`：手机夸克在 `file://` 下禁用 localStorage，裸调会让 `load()` 首行抛异常、页面白屏。
- **单文件版 `index-mobile.html` 在多文件版改动后必须重灌**：按 `/* ==== 路径 ==== */` 标记把最新源码内联回去，`modFiles` 置 `[]`，写前 assert 版本号/新函数/旧文案残留。手机端优先用单文件版。
- 手机端 `file://` 存档不持久，长期保存要用「导出存档码」——这是浏览器限制，不是 bug。

### 10. 踩坑速查

1. `modFiles` 漏 `tree.js` → `layoutInfo is not defined`，整页白屏。
2. 文件加载顺序必须 `core → ui-text → row1 → row2 → row3 → tree`；core 靠后会 `ADL_* is not defined`；`sim.js` 按同序加载但不载 `tree.js`。
3. `type:"none"` 层引擎 `doReset()` 直接 return，不会调本层 `doReset`。
4. `tabFormat` 是对象时每页必须 `{ content: [...] }`，写裸数组会「按钮在、内容空」。
5. 节点 id = 行×10 + 列；同时给 `rows`/`cols` 时引擎不会自动推断位置。
6. 新增副作用函数忘记加进 `doNotCallTheseFunctionsEveryTick` → 被每 tick 误调。
7. 改 `index.html` 后忘记重灌单文件版 → 手机端还是旧逻辑。

### 11. 开工前必读（按顺序）

1. `docs/GLOSSARY.md`（命名真相源）
2. `HANDOFF.md` 第 0 节（接手速览）+ 待办 + `docs/GAME-MECHANICS.md`（游戏规则与公式）
3. 若沿用双对话分工：`docs/AGENT-HANDOFF.md` 接力板 + 自己的 PROMPT
4. `git status` 确认工作区干净、`git log --oneline -5` 看最近改了什么

### 12. 交付风格

- 全部界面中文；数值/公式由 YG 定，代码里不要有「平衡补丁」。
- 回复要**说清改了什么、验证结果、遗留问题**；不确定就问，不猜。
- 报告坏消息要直接：挑战打不通就报实测数字，不要粉饰。
