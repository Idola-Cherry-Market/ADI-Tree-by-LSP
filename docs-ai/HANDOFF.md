# HANDOFF.md · 交接状态（v0.1.73）

> 项目 **`ADI-Tree-by-LSP`**（TMT 2.7 增量游戏），仓库 `D:\wbdworkspace\ADI-Tree-by-LSP`，分支 main。
> 常驻速览在 `AGENTS.md`（先读它）；规则与公式在 `GAME-MECHANICS.md`；命名在 `GLOSSARY.md`；完整提示词在 `PROMPT-rebuild.md`。
> 本节号沿用旧编号（0/1/2/4/5/6），**第 3 节故意留空**，不重排。

## 0. 接手速览

新对话按需顺序：`AGENTS.md` → 本文 §0/§1/§4 → `GAME-MECHANICS.md` → `GLOSSARY.md`（命名争议时）。
**本次是重建**：目录、git、文件结构全部新建；数值与公式由 YG 分批给，给一批实现一批。不要从旧项目 `LSP's-ADI-Tree` 照抄数值（除非 YG 明确说「照旧项目某个」）。

已就绪：① 内嵌 TMT 2.7 + break_eternity，零外网依赖；② 层骨架 `core → ui-text → side → row1/2/3 → tree`；③ 侧边栏四层 `stat`/`auto`/`ng`/`pu`，自动化页 22 个开关；④ 树：第 1 行 `a`(AM)/`ch`(C)，第 2 行 `inf`(I)/`rep`(Rep)/`ic`(IC)，第 3 行空；连线 `a→C/I`、`inf→Rep`、`rep→IC`；⑤ 存储容错 `ADL_getItem`/`ADL_setItem`（夸克 `file://` 下 localStorage 被禁时降级内存）；⑥ `test/sim.js` 无头模拟 + `ADL_simTick(dt)` 扩展点；⑦ `tools/build_mobile.py` 单文件构建；⑧ `tools/verify.mjs` 浏览器实测、`tools/shot.mjs` 截图、`tools/probe.mjs` 浏览器内求值。
存档 key：`modInfo.id = "adi-tree-by-lsp"`，与旧项目 `lsps-adi-tree` 隔离。

## 1. 当前状态

反物质层已可玩（8 维 + Tkspd + DS/DB/TB/G + 保底 + 一键买满 + M 快捷键 + 测试倍速）；无限 / 复制品 / 挑战 / 无限挑战均已实装。

- `side.js`：统计页（只读 + 测试倍速）；永久升级页（PU0.1 / PU0.2 可买 + PU1.1 / PU1.2 占位）；新游戏页（NG 点 + 原生 prestige-button + NG 里程碑）；自动化页（22 开关，NG 不重置）。
- `row1.js`：`a`（主页数据行 + A1D–A8D/Tkspd 网格 + DS 按钮）、`ch`（C1–C13）。`row2.js`：`inf`、`rep`、`ic`（IC1–IC8）。`row3.js` 空。
- `core.js`：全部常量与 `ADL_` 计算函数（唯一真相）。`ui-text.js`：9 个 `ADL_ui_text_<id>` 说明页。`tree.js`：`layoutInfo` + `tree-tab`。`mod.js`：`modInfo` / `modFiles` / 版本号 / `getPointGen`。
- 游戏规则与公式（含四类数量口径、各层公式、挑战奖励全表）见 `GAME-MECHANICS.md`。

## 2. 游戏规则 / 公式

已全部迁至 `GAME-MECHANICS.md`。改实现看 `js/layers/core.js`，改完按 §3.6 同步说明页与规则文档。

## 3.5 原生能力：已用 / 故意不用

已确认**正在使用**的原生能力（细节见 `TMT-functions.md`，别再手写一遍）：`getBuyableAmount` / `setBuyableAmount` / `addBuyables`（`ADL_pcs` 内）、`updateBuyableTemp(layer)`、`layerDataReset(layer, keep)`、`getPointGen`、`cost(x)`/`effect(x)`（不传参时 x = pcs）、`canAfford` + `buyBuyable` 前置检查、`buyMaxBuyable`（只转发）、`run(fn,target)`（函数内 `this` = 对象）、`format`/`formatWhole`、`player.devSpeed`（整局倍速）、原生 `upgrades`（`currencyInternalName`/`currencyLayer`/`currencyLocation`，`buyUpg` 自动扣款）、`addedPlayerData`（根字段，写 Decimal 才会被 `fixData` 转换）、`ADL_getItem`/`ADL_setItem`。

`ADL_resetLayerA(keepBuyableIds)` 是 `layerDataReset("a", ["buyables","dsCount"])` 的薄封装：引擎把 buyables 换新对象、layOver 后把 keep 的旧引用装回 → **全部购买次数原生保留**；再用 `setBuyableAmount` 把本次不该留的 id 清零（引擎没有「只保留某几个 buyable」的 API）。反物质手动归 0（本层 `startData` 无 `points`）。DB / 星系 / TB 共用它；DS 只清 prod1–7，不能走整层重置。

**原生存在但故意不用**（再看到不要「优化」回去）：

| 原生 | 为什么不用 |
|---|---|
| `doReset(layer)` | `type:"none"` 直接 return；AM 各重置粒度太粗。**NG 例外**：`static` + `resetsNothing: true`，只借门槛检查与 `addPoints` 入账；`inf` 用 `normal` 原生 prestige |
| `canBuyBuyable` / `buyableEffect` | 读 `tmp`，sim sandbox 没有 tmp 树会 ReferenceError；效果函数保持纯函数 |
| `respecBuyables` / `masterButtonPress` | 无洗点需求；「一键买满」自己写循环 |
| `automate` / `autoPrestige` / `autoUpgrade` | 留给自动化层；届时优先用原生 hook，别写 `setInterval` |

**只能手写**：`effPcs`/`pricePcs`/`amt`、各层价格与倍率公式、同 tick 快照式维度链 `ADL_produceDims`、保底 `ADL_antiStall`、献祭的局部重置。
**测试倍速**：只读写 `player.devSpeed`（整帧 diff 乘倍速），不改产量公式；会存进存档、同时加速「游玩时间」；0 倍无效（引擎当假值）。

## 3.6 数值 / 公式 / 文本 位置索引（YG 调平衡用）

> 行号会漂移，**按函数名 Ctrl+F**最稳。一条公式三处同步：`core.js`（唯一真相）→ `ui-text.js` → `GAME-MECHANICS.md`；冲突以 `core.js` 为准。

- **数值与公式全在 `js/layers/core.js`**。按前缀搜：`ADL_DIM_COUNT` / `ADL_A<n>D_{MultpP,Startcost,Basecost,Basescale}` + `ADL_A<n>Dcost/mult`；`ADL_Tkspd_*` / `ADL_tsMult` / `ADL_tsCost` / `ADL_tsEffPcs`；`ADL_dimAmt` / `ADL_dimProd` / `ADL_pointGen` / `ADL_produceDims`；`ADL_DS_*` / `ADL_dsMultGain` / `ADL_canSacrifice` / `ADL_doSacrifice`；`ADL_DB_*` / `ADL_dbCost` / `ADL_dbMult` / `ADL_resetLayerA`；`ADL_G_*` / `ADL_gCost` / `ADL_geffect1/2`；`ADL_TB_*` / `ADL_tbCost` / `ADL_tbEff1/2` / `ADL_tbEffect` / `ADL_doTBReset`；`ADL_antiStall`；`ADL_PU*_Price/Coef/Exp` / `ADL_pu*Mult` / `ADL_dimTotalEffPcs`；`ADL_maxPoints` / `ADL_trackMaxPoints`；`ADL_NG_*` / `ADL_ng*` / `ADL_nerf*`；`ADL_INF_*` / `ADL_inf*` / `ADL_onInfPrestige` / `ADL_doInfReset`；`ADL_rep*`；`ADL_ID<n>_*` / `ADL_id*` / `ADL_infPower` / `ADL_powerMult`；`ADL_ipb*` / `ADL_buyIpb`；`ADL_iu*`；`ADL_SPEED_PRESETS` / `ADL_devSpeed` / `ADL_setDevSpeed` / `ADL_stepDevSpeed`。初始反物质 / 离线时长在 `js/mod.js` 的 `modInfo.initialStartPoints` / `offlineLimit`。
- **改某个维度只动它自己那组**（4 个常量 + `ADL_A<n>Dcost/mult`），别碰其它维度。
- **文本位置**：游戏名 / 作者 / 版本号 / changelog 在 `js/mod.js`；资源名「反物质」在 `modInfo.pointsName`；维度卡与 DB / 星系 / TB / DS / 买满按钮在 `js/layers/row1.js`；侧边栏四层页面与倍速按钮在 `js/layers/side.js`；无限 / 复制品 / 挑战页在 `js/layers/row2.js` / `row1.js` 的 `ch`；所有「说明」页在 `js/layers/ui-text.js`；卡片尺寸 / 字号 / 节点简称样式在 `css/mod.css`（只有排版，没有玩法数值）。各层节点颜色在各层定义的 `color:` 字段。
- 改完必做：语法 → sim → 重灌单文件版 → 浏览器 → commit + tag（见 `AGENTS.md` §1）。

## 4. 已知问题 / 待办

- **等 YG 给下一批**：PU1.1 / PU1.2 价格与效果；NG 1 点之后的里程碑档位。当前 PU1.1 / PU1.2 是占位卡（`cost = Infinity`），第二次 NG 会因门槛计入待定价 PU 而卡住。

## 5. 与旧项目的关系

旧项目 `D:\wbdworkspace\LSP's-ADI-Tree` 保留作参考；两边文件互不共享、不存在同步；数值不许跨项目照抄，除非 YG 明确指定。

## 6. 协作者硬性约定

### 6.1 数值与版本

- 不改 YG 定的数值与公式，不新增「平衡参数」；打不通就如实报实测数据，由 YG 决定。只有 YG 明确说改才改，并写进 commit 说明。
- 版本号四处一致：`js/mod.js VERSION.num` = git tag = `index-mobile.html` 内联值 = 文档版本号；未指定时只递增末位，跨 minor/major 需 YG 明确要求。
- 每次改文件 → `git add -A && git commit -m "vX.Y.Z：一句话说明"` + `git tag -a vX.Y.Z -m "同上"`。

### 6.2 验证三关

`node --check` 全部 js → 项目根 `node test/sim.js`（退出码 / stderr / NaN；`c*:FAIL(...)` 是挑战未达标标记不是报错）→ `node tools/verify.mjs`（`readyState=complete`、版本号一致、层数、JS 异常 0）。单文件版改动后先 `python tools/build_mobile.py`。一键 `powershell -ExecutionPolicy Bypass -File tools\gates.ps1`。

**本机工具链**：PATH 里没有 node/python/git（`Get-Command` 的 WindowsApps 别名是空壳，执行报「系统找不到指定的路径」）。实际路径：node `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`；python `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`；git `D:\wbdworkspace\.tools\MinGit\cmd\git.exe`（仓库外）。`gates.ps1` 会试跑候选跳过空壳，优先读 `NODE_EXE` / `PYTHON_EXE`；它**故意全 ASCII**（PS 5.1 无 BOM 读中文会乱码）。浏览器关需不受限会话（受限沙箱 Edge 无头 mojo 管道被拒，DevTools 端口不开），别改 `verify.mjs`。

### 6.3 代码地图

`js/layers/core.js` 常量+函数（最先加载）｜`ui-text.js` 说明页｜`side.js` 侧边栏四层｜`row1.js` `a`/`ch`｜`row2.js` `inf`/`rep`/`ic`｜`row3.js` 空｜`tree.js` `layoutInfo`+`tree-tab`（modFiles 最后）｜`mod.js` modInfo/版本号/`getPointGen`/`fixOldSave`｜`utils/save.js` 引擎存档+容错层｜`test/sim.js` 无头模拟｜`tools/build_mobile.py` 单文件构建｜`tools/verify.mjs` 浏览器实测｜`tools/gates.ps1` 三关一键｜`tools/shot.mjs` 截图｜`tools/probe.mjs` 浏览器求值｜`index.html` / `index-mobile.html` 多文件版 / 单文件版。

### 6.4 踩坑速查（22 条）

1. `modFiles` 漏 `tree.js` → `layoutInfo is not defined` 白屏；core 靠后 → `ADL_* is not defined`。
2. 顺序 `core → ui-text → side → row1 → row2 → row3 → tree`；sim 同序但不载 tree.js。
3. `type:"none"` 层 `doReset` 早退，挑战进退自己挂 `onEnter/onExit`。
4. `tabFormat` 对象每页必须 `{ content: [...] }`，裸数组「按钮在、内容空」。
5. 节点 id = 行×10+列；写了 `rows`/`cols` 就不推断位置。
6. 新副作用函数忘加 `doNotCallTheseFunctionsEveryTick` → 每 tick 误调。
7. `<head>` 禁外链 CSS/JS（白屏）；存储走 `ADL_getItem/ADL_setItem`。
8. 改 `index.html`/层文件后忘记重跑 `build_mobile.py` → 手机端旧逻辑。
9. 侧边栏 `type:"none"` 层必须自带 `tooltip`，否则「0 undefined」。
10. 节点简称 ≤3 字符会被 `.smallNode`(60×60/30px) 裁掉；CSS 已改 72×72/17px。
11. 层页签长文本包 `<div class="side-note">`，否则按 max-content 撑宽被裁（CSS `width:min(520px,82vw)`）。
12. 四类数量不混用：价格 `pricePcs`、效果 `effPcs`、生产 `amt`；`pcs` 只定位。
13. 手改 `pcs` 后必须 `updateBuyableTemp(layer)`，否则 cost/effect 滞后一档。
14. `buyBuyable`/`buyMaxBuyable` 不扣费；扣款与买满循环自己写。
15. sim 没 `easyAccess.js`；新用原生函数补 shim，否则 ReferenceError。
16. 三段式自检：一个值 = 一个函数 + 加减→乘除→乘方，变化项不再包子函数；有底数的幂归乘除。
17. `a32740f`（②③不设函数）是废弃方案；最终采用 `479d64c`（函数 + 三段式）。
18. 本机 PATH 没有 node/python/git，用 §6.2 绝对路径或 gates.ps1。
19. 受限沙箱下 Edge 无头 mojo 管道被拒、浏览器关必失败；换不受限会话，别改脚本。
20. 360 拦 git 写 `.git/index.lock`（只有 git 写不动）→ 目录改名再原样复制回同名新目录。
21. `changelog`/`winText` 模板字符串禁反引号：`node --check` 过，浏览器关炸 `changelog is not defined`。
22. 无数据组件写裸字符串 `"milestones"`/`"blank"`；写成 `["milestones"]` 静默不渲染。
