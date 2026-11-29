# HANDOFF.md · 交接状态

> 项目：**`ADI-Tree-by-LSP`**（TMT 增量游戏）。源目录 `D:\wbdworkspace\ADI-Tree-by-LSP`（无撇号，命令行不必加引号）。
> 当前版本 **`v0.1.72`**（层骨架 + 四类数量口径 + 维度/Tkspd/TB 计数频率强化/献祭 DS/提升 DB/星系 G + 保底 + 一键买满 + M 快捷键 + 测试倍速 + 永久升级 PU0.1·PU0.2（+PU1.1·PU1.2 占位）+ 新游戏 NG（门槛 / 里程碑 / Nerf）+ 无限 I（IP））。规则全文见 `docs/PROMPT-rebuild.md`；引擎能力见 `docs/TMT-functions.md`。
>
> **铁律速记**：数值/公式一律 YG 定 → 不改、不「平衡」；公式数值优先于文本数值；每次对话改文件必须 commit + 版本末位 +1；
> 没跑完验证三关不许多说「改好了」；模糊指代先复述成 GLOSSARY 标准名。
>
> 章节号沿用旧项目编号（0/1/2/4/5/6），**第 3 节故意留空**（原「历史验证记录」位），不重排。

## 0. 接手速览

**新对话接手按这个顺序读**：`docs/GLOSSARY.md`（命名真相源）→ 本文第 0/1 节 + 待办 → `docs/GAME-MECHANICS.md`（游戏规则与公式）→ `docs/PROMPT-rebuild.md`（开发规则全文）。

**本次是重建**：目录、git 仓库、文件结构全部新建；所有数值与公式由 YG 分批给，给一批实现一批。
不要从旧项目 `LSP's-ADI-Tree` 照抄数值（旧项目保留作参考，只在 YG 明确说「照旧项目某个」时去查）。

- 骨架已就绪的东西：
  1. 内嵌 **TMT 2.7 + break_eternity** 引擎（`js/game.js`、`js/utils*`、`js/technical/*`、`js/components.js`），**零外网依赖**。
  2. 层文件骨架（`core` → `ui-text` → `side` → `row1/row2/row3` → `tree`，加载顺序写死在 `js/mod.js` 的 `modFiles`）。
  3. **侧边栏四层**：统计 `stat` / 自动化 `auto` / 新游戏 `ng` / 永久升级 `pu`，全部 `row:"side"` + `type:"none"`（`auto` 已有 22 个自动化开关）。
  4. **树两层**：第 1 行 反物质 `a`(AM) / 挑战 `ch`(C)；第 2 行 无限 `inf`(I) / 复制品 `rep`(Rep) / 无限挑战 `ic`(IC)。连线 `a→C、I`、`inf→Rep`、`rep→IC`。
  5. 存储容错层 `ADL_getItem / ADL_setItem`（`js/utils/save.js` 顶部，手机夸克 `file://` 下 localStorage 被禁时降级内存）。
  6. 无头模拟 `test/sim.js`（按层定义自动建 player，无层则直接通过）+ 自动购买策略扩展点 `ADL_simTick(dt)`。
  7. 单文件版构建 `tools/build_mobile.py`（把 `index.html` 的 CSS/JS 与 `modFiles` 里的层文件全内联成 `index-mobile.html`）。
  8. 浏览器实测 `tools/verify.mjs`（Edge + CDP，版本号自动从 mod.js 读）；截图 `tools/shot.mjs [页面] [png] [层id] [子页签]`。
- 存档 key：`modInfo.id = "adi-tree-by-lsp"`，与旧项目 `lsps-adi-tree` 隔离，互不覆盖。

## 1. 当前状态

**反物质层已可玩**（8 维 + 计数频率 + 维度献祭）；无限 / 复制品 / 挑战 / 无限挑战均已实装。

- `js/layers/side.js`：**侧边栏四层**（`stat`/`auto`/`ng`/`pu`）。统计页 = 只读数据（含永不重置的游玩时间 / 历史最高反物质）+ **测试倍速**按钮组；永久升级页 = PU0.1 / PU0.2 两个可买升级 + PU1.1 / PU1.2 占位卡（1 NG 点后出现）；**新游戏页 = NG 点 + NG 重置按钮 + NG 里程碑**（机制见 2.2）；自动化页 = 22 个挑战解锁的开关（C1–C13 / IC1–IC8，NG 不重置）。
- `js/layers/row1.js`：**树第 1 行** —— 反物质 `a`（AM，主资源层；主页 = 数据行 + A1D–A8D/Tkspd 购买网格 + 维度献祭按钮）、挑战 `ch`（C，C1–C13 已实装）。
- `js/layers/row2.js`：**树第 2 行** —— 无限 `inf`（I）、复制品 `rep`（Rep）已实装；无限挑战 `ic`（IC1–IC8）已实装。
- `js/layers/row3.js`：空（第 3 行未定）。
- `js/layers/core.js`：全部常量与 `ADL_` 计算函数；四类数量口径见 `docs/GAME-MECHANICS.md`。
- `js/layers/ui-text.js`：9 个 `ADL_ui_text_<id>`（4 侧边栏 + 5 树层）「说明」页，已写现行公式。
- `js/tree.js`：`layoutInfo`（`treeLayout:""` → 用自动排布 `TREE_LAYERS`）+ `tree-tab`。
- `js/mod.js`：`modInfo`（`name:"ADI-Tree-by-LSP"`、`id:"adi-tree-by-lsp"`、`modFiles` 7 项）、`VERSION.num`、`getPointGen`（调 `ADL_pointGen`）。

## 2. 游戏规则 / 公式

**已迁至 `docs/GAME-MECHANICS.md`** —— 四类数量口径、各层机制与数值公式、挑战奖励全表。
改实现看 `js/layers/core.js`；改完按 3.6 的索引同步游戏内说明页与规则文档。

## 3.5 原生函数使用清单

已确认**正在使用**的引擎原生能力（不要再手写一遍）：

| 用途 | 原生 | 位置 |
|---|---|---|
| 读购买次数 | `getBuyableAmount`（`ADL_pcs` 内） | `js/utils/easyAccess.js` |
| 写购买次数 | `setBuyableAmount` / `addBuyables` | 同上 |
| 刷新 cost/effect 缓存 | `updateBuyableTemp(layer)` | `js/technical/temp.js` |
| 整层数据重置（保留若干字段） | **`layerDataReset(layer, keep)`** | `js/game.js:140` |
| 主资源产量钩子 | `getPointGen`（mod.js 实现） | `js/game.js` |
| 价格/效果取当前等级 | 购买项 `cost(x)` / `effect(x)` 不传参时 x = pcs | `js/technical/temp.js` |
| 买得起判定 | 购买项 `canAfford` + 引擎 `buyBuyable` 前置检查 | `js/utils.js:103` |
| **买满单个购买项** | **`buyMaxBuyable(layer, id)`**（只转发到购买项的 `buyMax`，末尾刷 tmp） | `js/utils.js:93` |
| 显示函数调用约定 | `run(fn, target)` → 函数内 `this` = 购买项对象（可用 `this.id`） | `js/utils.js:396` |
| 数字格式化 | `format` / `formatWhole` | `js/utils.js` |
| **整局倍速** | **`player.devSpeed`**（`if (player.devSpeed) diff *= player.devSpeed`）+ 右上角自动显示 `Dev Speed: Nx` | `js/game.js:419` / `systemComponents.js:108` |
| **一次性升级 + 任意货币支付** | 引擎原生 `upgrades`：`currencyInternalName` / `currencyLayer` / `currencyLocation` + `cost`；`buyUpg` 自动扣款并 push 到 `player[layer].upgrades` | `js/utils.js:30` / `:53` |
| **player 根字段（自定义全局存档数据）** | **`addedPlayerData`**（mod.js 里返回对象，值写成 Decimal 才会在读档时被 `fixData` 转换） | `js/utils/save.js:54` |
| 存档容错 | `ADL_getItem` / `ADL_setItem` | `js/utils/save.js` |

`ADL_resetLayerA(keepBuyableIds)` 是 `layerDataReset("a", ["buyables", "dsCount"])` 的薄封装：引擎 148 行把 buyables 换成新对象、153 行 layOver 只覆盖新对象、158–160 行再把 keep 存的旧对象引用装回 → **全部购买次数（已达成效果）原生保留**；再用原生 `setBuyableAmount` 把本次不该留的 id 清零（引擎没有「只保留某几个 buyable」的 API）。反物质手动归 0（本层 `startData` 没有 `points`）。DB / 星系 / TB 共用它；DS 只清 prod1–7，不能走整层重置。

**原生存在但故意不用**（再看到不要"优化"回去）：

| 原生 | 为什么不用 |
|---|---|
| `doReset(layer)` | `type:"none"` 层仍会直接 `return`（`game.js:176`），AM 各重置粒度太粗依旧不用；**NG 例外**：`type:"static"` + `resetsNothing: true`，只借它的门槛检查与 `addPoints` 入账 |
| `canBuyBuyable(layer,id)` | 它读 `tmp[layer].buyables[id].unlocked`，sim 的 sandbox 没有 tmp 树会 ReferenceError；我们的 `ADL_canBuyX` 直接重算价格，在 sim/probe 里也能用 |
| `buyableEffect(layer,id)` | 依赖 `tmp` 缓存，sim 里没有；效果函数（`ADL_A<n>Dmult` 等）要保持纯函数才能在无头模拟里跑 |
| `respecBuyables` / `masterButtonPress` | 没有"洗点"需求；"一键买满"是 `buyMaxBuyable` 循环，不用 masterButton |
| `automate` / `autoPrestige` / `autoUpgrade` | 留给"自动化（Auto）"层，届时优先用原生 hook，别写 `setInterval` |

**只能手写**（引擎没有对应物）：四类数量里的 `effPcs` / `pricePcs` / `amt`、各层价格与倍率公式、
同 tick 快照式维度链（`ADL_produceDims`）、保底（`ADL_antiStall`）、献祭的局部重置（只清 prod1–7）。

**测试倍速**不改主循环、不改产量公式，只是读写原生 `player.devSpeed`：整帧 diff 被乘上倍速，所以维度链 / DS / DB / 星系 / 保底全走同一套代码，测试结果与正常速度一致。注意它会被存进存档，也会同时加速「游玩时间」；0 倍无效（引擎把 0 当假值）。

## 3.6 数值 / 公式 / 文本 位置索引（YG 亲自调平衡用）

> 行号改过代码后会漂移；**以「函数名 / 常量名」为准搜索**最稳（VSCode 里 Ctrl+F 直接搜名字）。

### 3.6.1 数值与公式——全在 `js/layers/core.js`

| 要调的东西 | 常量 / 函数 | 行号 |
|---|---|---|
| 维度个数 | `ADL_DIM_COUNT` | 104 |
| 买满循环上限（防死循环，非玩法数值） | `ADL_BUYMAX_LIMIT` | 107 |
| 维度 ↔ 按钮 id 映射 | `ADL_dimBuyableId(i)` | 110 |
| A1D 四个参数 | `ADL_A1D_MultpP`(2.125) / `_Startcost`(10) / `_Basecost`(1e2) / `_Basescale`(3) | 115–118 |
| A1D 价格公式 | `ADL_A1Dcost` | 121 |
| A1D 倍率公式 | `ADL_A1Dmult` | 136 |
| A2D–A8D | 每组同构：4 个常量 + `ADL_A<n>Dcost` + `ADL_A<n>Dmult` | A2D 153 / A3D 190 / A4D 227 / A5D 264 / A6D 301 / A7D 338 / A8D 375 |
| Tkspd 四个参数 | `ADL_Tkspd_MultpP`(1.13) / `_Startcost`(1) / `_Basecost`(20) / `_Basescale`(3) | 435–438 |
| Tkspd 效果 | `ADL_tsMult` = `Tkspd_upg_effect^effpcs` | 446 |
| Tkspd 价格 | `ADL_tsCost` | 458 |
| 维度数量 = effPcs + 生产累积 | `ADL_dimAmt(i)` | 428 |
| 产量 = 数量 × ADMult × Tkspd | `ADL_dimProd(i)` | 512 |
| 主资源产量 | `ADL_pointGen`（`mod.js` 的 `getPointGen` 调它） | 518 |
| 维度链（同 tick 快照累加） | `ADL_produceDims(diff)` | 526 |
| 价格 / 倍率分发（1–8 → 各自的函数） | `ADL_dimCost(i)` / `ADL_dimMult(i)` | 537 / 496 |
| DS 两个常量 | `ADL_DS_LogDivisor`(7) / `ADL_DS_Exponent`(2) | 610–611 |
| DS 倍率公式 | `ADL_dsMultGain` = `(log10(A1D数量) ÷ 7)^2` | 622 |
| DS 条件 / 执行（清哪些） | `ADL_canSacrifice` / `ADL_doSacrifice` | 638 / 644 |
| DB 四个参数 | `ADL_DB_MultpP`(2.5) / `_Startcost`(2) / `_Basecost`(1.25) / `_Scalebase`(0.2) | 675–678 |
| DB 价格 / 倍率 | `ADL_dbCost` / `ADL_dbMult` | 681 / 694 |
| DB 与星系的重置范围（共用） | `ADL_resetLayerA(keepBuyableIds)` | 719 |
| 星系六个参数 | `ADL_G_Startcost`(5.05) / `_Basecost`(4.25) / `_Scalebase`(0.75) / `_Eff1Coef`(0.015) / `_Eff1Exp`(1.5) / `_Eff2Base`(1.01) | 772–777 |
| 星系价格 / 两个效果 | `ADL_gCost` / `ADL_geffect1` / `ADL_geffect2` | 785 / 798 / 810 |
| **TB 三个参数** | `ADL_TB_Startcost`(3) / `_Basecost`(2) / `_Scalebase`(0.4) | core.js TB 段 |
| **TB 两个效果的系数** | `ADL_TB_Eff1Coef`(4) / `ADL_TB_Eff2Coef`(10) / `_Eff2Exp`(0.75) | core.js TB 段 |
| **TB 价格 / 效果 / 重置** | `ADL_tbCost` · `ADL_tbEff1` · `ADL_tbEff2` · `ADL_tbEffect` · `ADL_doTBReset` | core.js TB 段 |
| **Tkspd 效果指数（含 TB）** | `ADL_tsEffPcs`（被 `ADL_tsMult` 使用） | core.js TB 段 / Tkspd 段 |
| Tkspd 底数（星系加成后） | `ADL_tsUpgEffect` | 824 |
| 保底（没有 A1D 时补钱） | `ADL_antiStall` | 866 |
| **测试倍速档位**（调试，非玩法数值） | `ADL_SPEED_PRESETS` = 1/2/5/10/20/50/100/1000 | core.js 末尾 |
| 测试倍速 读 / 写 / 步进 / 按钮 | `ADL_devSpeed` · `ADL_setDevSpeed(x)` · `ADL_stepDevSpeed(dir)` · `ADL_speedClickable(i)` | core.js 末尾 |
| **PU 价格 / 系数** | `ADL_PU11_Price`(1e67) · `ADL_PU12_Price`(1.79e308) · `ADL_PU11_Coef`(0.2) · `ADL_PU11_Exp`(2) · `ADL_PU11_TotalCoef`(0.05) · `ADL_PU12_Exp`(0.75) | core.js PU 段 |
| PU 效果函数 | `ADL_pu11Mult(i)` / `ADL_pu11AllFactor` / `ADL_pu12Effect` / `ADL_pu12Mult` / `ADL_puHas(id)` | core.js PU 段 |
| 同种维度总有效购买数 | `ADL_dimTotalEffPcs`（目前 = A1D–A8D 的 effpcs 之和） | core.js PU 段 |
| 历史最高反物质 | `ADL_maxPoints` / `ADL_trackMaxPoints`；字段在 `mod.js` 的 `addedPlayerData` | core.js / mod.js |
| **NG 每次获得的点数** | `ADL_NG_GAIN`(1) / `ADL_NG_KEEP_LAYERS`(["stat","pu","ng","auto"]) | core.js NG 段 |
| NG 点 / 重置范围 / 门槛 / 执行 | `ADL_ngPoints` · `ADL_ngResetLayers` · `ADL_canNG` · `ADL_doNGReset` | core.js NG 段 |
| NG 门槛要买哪些 PU / 还差哪些 | `ADL_puGateIds` · `ADL_ngMissingPUs` | core.js NG 段 |
| NG 里程碑 1 判定 | `ADL_ngMilestone1`（常量 `ADL_NG_MILESTONE_1` = 1 NG 点） | core.js NG 段 |
| Nerf1.1 倍率（Basecost 放大） | `ADL_nerf11Mult(i)`（AD = (5×2^序号)^(0.5+0.5NG点)）/ `ADL_nerf11TsMult()`（TS = 3^(0.5+0.5NG点)）；未达里程碑 ×1 | core.js NG 段 |
| Nerf1.2 IP 收益 | `ADL_infIPGain`；常量 `ADL_INF_IPGainBase`(300) · `ADL_INF_IPGainNGCoef`(20) | core.js NG 段 |
| IP 点数 / 收益 / 门槛 / 范围 / 执行 | `ADL_infPoints` · `ADL_infGain` · `ADL_canInf` · `ADL_onInfPrestige` · `ADL_doInfReset`（转发） | core.js 无限段 |
| 复制品数量 / 价格 / 间隔 / 能力 / 倍率 / tick / 购买 | `ADL_repAmt` · `ADL_repCost(id)` · `ADL_repInterval` · `ADL_repPower` · `ADL_repMult` · `ADL_repTick(diff)` · `ADL_buyRep(id)` | core.js 复制品段 |
| PU 显示名映射（id → 显示名） | `ADL_PU_DISPLAY_NAMES` · `ADL_puDisplayName(id)` | core.js PU 段 |
| 初始反物质 / 离线时长 | `modInfo.initialStartPoints` / `offlineLimit` | `js/mod.js:24–25` |

**改「某一个维度」时只动它自己那组**：例如想把 A3D 变贵，只改 `ADL_A3D_Startcost/Basecost/Basescale` 和（需要时）`ADL_A3Dcost` 的公式体，不会影响别的维度。

### 3.6.2 文本（玩家能看到的字）

| 玩家看到的字 | 位置 |
|---|---|
| 游戏名（浏览器标题 + 页顶） | `js/mod.js:6` `modInfo.name`（`js/utils.js:343` 赋给 document.title） |
| 资源名「反物质」 | `js/mod.js:9` `pointsName` |
| 作者 | `js/mod.js:8` |
| 版本号 / 更新日志 | `js/mod.js:28` / `js/mod.js:34` |
| 维度卡标题（A1D…A8D） | `js/layers/row1.js:19` |
| 维度卡悬停提示 | `row1.js:20–23` |
| 维度卡正文（数量/倍率/产量/价格） | `row1.js:28–35` |
| Tkspd 卡 标题 / 提示 / 正文 | `row1.js:81` / `84–86` / `91–95` |
| DB 卡 标题 / 提示 / 正文 | `row1.js:99` / `100–106` / `110–114` |
| 星系卡 标题 / 提示 / 正文 | `row1.js:118` / `119–128` / `132–136` |
| **TB 卡 标题 / 提示 / 正文（总效果）** | `row1.js` 的 a 层 `buyables` 34 |
| **TB 说明（a 层说明页）** | `js/layers/ui-text.js` `ADL_ui_text_a` 的「计数频率强化（TB）」段 |
| 一键买满按钮 标题 / 提示 / 正文 | `row1.js:145` / `146–148` / `149–151` |
| 维度献祭 DS 按钮 标题 / 提示 / 正文 | `row1.js:156` / `157–161` / `162–165` |
| 主页顶部数据行（反物质/产量/…） | `row1.js:174–185` |
| 快捷键说明（M） | `row1.js:55–62` |
| 反物质层「说明」页整页 | `js/layers/ui-text.js:61` `ADL_ui_text_a` |
| 侧边栏四层说明（Stat/Auto/NG/PU） | `ui-text.js:19 / 27 / 38 / 50` |
| 树层说明（C/I/Rep/IC） | `ui-text.js` 的 `ADL_ui_text_c/inf/rep/ic`；Rep 说明页已写全公式 |
| 统计页（反物质/每秒/游玩时间） | `js/layers/side.js:41–43` |
| 统计页倍速区（按钮 11–18 + 文案 + 快捷键） | `js/layers/side.js` 的 stat 层 `clickables` / `hotkeys` / `tabFormat` |
| 反物质页「测试倍速」提示（值 ≠ 1 才显示） | `js/layers/row1.js` 的 a 层主页数据行 |
| 永久升级页（两个升级卡：标题/描述/价格） | `js/layers/side.js` 的 `pu` 层 `upgrades` 11/12 + `tabFormat` |
| 新游戏页（NG 点显示 / 重置按钮 / 范围说明） | `js/layers/side.js` 的 `ng` 层原生 `prestige-button` + `tabFormat` |
| 新游戏里程碑卡（1 NG 点：解锁什么） | `js/layers/side.js` 的 `ng` 层 `milestones` 11 |
| PU1.1 / PU1.2 占位卡（"效果待定 / 价格待定"） | `js/layers/side.js` 的 `pu` 层 `upgrades` 21 / 22 的 `fullDisplay` |
| 新游戏「说明」页整页 | `js/layers/ui-text.js` `ADL_ui_text_ng` |
| 无限页（IP 显示 / 本次收益 / 原生重置按钮 / 范围说明 / 排版） | `js/layers/row2.js` 的 `inf` 层原生 prestige 配置 + `tabFormat`（ID 4×2、IPB 竖排、IU 在下） |
| 无限「说明」页整页 | `js/layers/ui-text.js` `ADL_ui_text_inf` |
| 升级卡片尺寸/字号 | `css/mod.css` 的 `#upgrade-pu-11/12` |
| **各层节点颜色** | 各层定义的 `color:` 字段：`row1.js`（AM 浅绿 / C 更浅的绿）、`row2.js`（I 土黄 / Rep 天蓝 / IC 更浅的土黄）、`side.js`（NG 白 / PU 灰；Stat、Auto 未改） |
| 侧边栏层名、节点 tooltip | `js/layers/side.js`（每层的 `name` / `tooltip`） |
| 卡片尺寸/字号/间距等排版 | `css/mod.css`（只有排版，没有玩法数值） |

### 3.6.3 改完必做

1. `node --check <改过的文件>` —— 语法（引号写错会在这里被抓出来）
2. `node test/sim.js` —— 三条自检 + 600s 无 NaN + 机制断言
3. `python tools/build_mobile.py` —— **重新生成 `index-mobile.html`**，否则手机单文件版还是旧逻辑
4. `node tools/verify.mjs` —— 浏览器冒烟（版本号自动读 mod.js）
5. `git add -A && git commit` + 打 tag（版本号在 `js/mod.js:28`）

**同步规则**：一条公式同时存在于三处——`core.js`（实现，唯一真相）→ `ui-text.js` 说明页（给玩家看）→ `docs/GAME-MECHANICS.md`（给下一位 AI 看）。数值冲突时以 `core.js` 的公式为准。

## 4. 已知问题 / 待办

- **等 YG 给下一批内容**：PU1.1 / PU1.2 价格与效果、NG 后续里程碑。
- **NG 这条链还差 YG 两块**：① PU1.1 / PU1.2 的价格与效果（现为占位卡，`cost = Infinity`）；② 后续 NG 点里程碑档位（现只有 1 点这一档）。

## 5. 与旧项目的关系

- 旧项目：`D:\wbdworkspace\LSP's-ADI-Tree`。
- 本项目：`D:\wbdworkspace\ADI-Tree-by-LSP`。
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

**一键跑完**：`powershell -ExecutionPolicy Bypass -File tools\gates.ps1`
（语法 + sim + 重灌单文件版 + 浏览器；可加 `-SkipBrowser` / `-SkipBuild`；退出码 0 = 全过，`SUMMARY` 一行写清哪关没过。）

**本机工具链**：这台机器的 PATH 里**没有** `node` / `python` / `git`。
`Get-Command node` 只会拿到 WindowsApps 的空壳别名，执行即报「系统找不到指定的路径」，不能直接用。
`tools/gates.ps1` 会用 `--version` 逐个试跑候选，自动跳过空壳：

| 用途 | 实际路径 |
|---|---|
| node v24.21.0 | `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe` |
| python 3.12.14 | `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe` |
| git 2.56.1 | `D:\wbdworkspace\.tools\MinGit\cmd\git.exe`（**在仓库外**，不进版本控制） |

- 要手动跑单条命令时写全路径，例如
  `& 'D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' test/sim.js`。
- 想恢复短命令：把上面两个目录加进用户 PATH，再设 `NODE_EXE` / `PYTHON_EXE` 均可（`gates.ps1` 优先读环境变量）。
- **浏览器关需要「不受限的文件/进程」环境**：受限沙箱下 Edge 无头起不来（`platform_channel.cc:152 … Access denied`，
  mojo 命名管道被拒），DevTools 端口永不开。这不是代码问题，也不是 Edge 装坏了。
- `tools/gates.ps1` **故意全 ASCII**：它会被在没有 BOM 的情况下重存，PS 5.1 会把中文按 ANSI 读成乱码、解析直接报错。
  以后编辑它请保持 ASCII（要中文说明写进本文件，不写进脚本注释）。

### 6.4 代码地图

| 文件 | 作用 |
| --- | --- |
| `js/layers/core.js` | 常量 + 全部 `ADL_` 计算函数 + 机制元数据；**必须最先加载** |
| `js/layers/ui-text.js` | 各层「说明」页公式文字 `ADL_ui_text_<层id>` |
| `js/layers/side.js` | **侧边栏层**：统计 `stat` / 自动化 `auto` / 新游戏 `ng` / 永久升级 `pu` |
| `js/layers/row1.js` | 树第 1 行：反物质 `a`（AM）/ 挑战 `ch`（C） |
| `js/layers/row2.js` | 树第 2 行：无限 `inf`（I）/ 复制品 `rep`/ 无限挑战 `ic`（IC） |
| `js/layers/row3.js` | 树第 3 行（未定，空文件） |
| `js/tree.js` | `layoutInfo` + `tree-tab`；**必须留 modFiles 最后** |
| `js/mod.js` | `modInfo` / `modFiles` / 版本号 / `getPointGen` / `fixOldSave` |
| `js/utils/save.js` | 引擎存档 + 项目存储容错层（`ADL_getItem/ADL_setItem`） |
| `test/sim.js` | 无头机制模拟 |
| `tools/build_mobile.py` | 生成单文件版 `index-mobile.html` |
| `tools/verify.mjs` | 浏览器实测（Edge + CDP） |
| `tools/gates.ps1` | 一键跑验证三关 + 重灌单文件版（自动定位 node/python；本机 PATH 没有它们） |
| `tools/shot.mjs` | 截图（Edge + CDP），可指定层与子页签 |
| `tools/probe.mjs` | 在浏览器里求值一段表达式（调试用，查 `tmp` / 布局宽度） |
| `index.html` / `index-mobile.html` | 多文件版（`<head>` 零外链）/ 单文件版（全内联） |
| `docs/GLOSSARY.md` | 命名唯一真相源 |
| `docs/GAME-MECHANICS.md` | 游戏规则与公式（四类数量口径 / 各层机制数值 / 挑战奖励） |
| `docs/PROMPT-rebuild.md` | 开发规则全文（重建提示词） |
| `docs/TMT-functions.md` | 内嵌 TMT 2.7 引擎全部函数手册 |

### 6.5 踩坑速查

1. `modFiles` 漏 `tree.js` → `layoutInfo is not defined`，整页白屏。
2. 加载顺序必须 `core → ui-text → side → row1 → row2 → row3 → tree`；core 靠后会 `ADL_* is not defined`；sim 按同序加载但不载 `tree.js`。
3. `type:"none"` 层引擎 `doReset` 直接 return，不会调本层 `doReset`（挑战进退要自己挂 `onEnter/onExit`）。
4. `tabFormat` 是对象时每页必须 `{ content: [...] }`，写裸数组会「按钮在、内容空」。
5. 节点 id = 行×10 + 列；同时给 `rows`/`cols` 时引擎不自动推断位置。
6. 新增副作用函数忘记加进 `mod.js` 的 `doNotCallTheseFunctionsEveryTick` → 被每 tick 误调。
7. `index.html` 的 `<head>` 禁加任何外链 CSS/JS（国内挂起 → 白屏）；存储一律走 `ADL_getItem/ADL_setItem`。
8. 改了 `index.html` 或层文件后忘记重跑 `python tools/build_mobile.py` → 手机端还是旧逻辑。
9. **侧边栏 `type:"none"` 层必须自带 `tooltip`**：节点默认文案是 `points + resource`，none 层两者都没有，侧边栏会显示「0 undefined」。
10. **侧边栏节点简称不能超过 3 个字符还留默认字号**：引擎 `.smallNode` 是 60×60 / 字号 30px，`Stat` `Auto` 会被圆裁掉；已在 `css/mod.css` 改成 72×72 / 17px。
11. **层页签长文本必须包 `<div class="side-note">`**：引擎列布局按 max-content 撑宽，纯文本不换行、会被面板右边缘裁掉（`mod.css` 给了 `width:min(520px,82vw)` + 换行）。
12. **四类数量不要混用**（`docs/GAME-MECHANICS.md` 第 1 节）：价格只读 `pricePcs`、效果只读 `effPcs`、生产只读 `amt`；`pcs` 只用来定位"买到第几个"。
13. **手改 `pcs` 后必须 `updateBuyableTemp(layer)`**：`tmp[layer].buyables[id]` 里存的是算好的 cost/effect，不刷就还是旧等级的数（面板显示/判定都会滞后一档）。
14. **`buyBuyable` / `buyMaxBuyable` 不扣费**：引擎只 `run` 层里的 `buy`/`buyMax`，扣钱、加等级、`buyMax` 的循环数学都要自己写在层里。
15. **sim 用到新原生函数要补 shim**：`test/sim.js` 没有 `easyAccess.js`，`getBuyableAmount` / `setBuyableAmount` / `addBuyables` / `updateBuyableTemp` 已在 sandbox 里补过；再用别的原生函数（如 `canBuyBuyable`）记得照样补，否则 sim 直接 ReferenceError。
16. **运算顺序固定 + 不许再包函数**（`docs/GAME-MECHANICS.md` 第 1 节 / GLOSSARY 第 5 节）：任一值 = 一个函数 + 三段代码（加减 → 乘除 → 乘方），段内直接写表达式；别把变化项或单步运算抽成 `xxxBonus` / `xxxReduction` 这类子函数。升级效果同样三段。sim 有源码级自检，违规和缺三段标记都会报。
17. **有两条并行提交**（`a32740f` 主张②③干脆不设函数、公式处直算；`479d64c` 保留函数 + 三段式）。**最终采用后者**；看到「②③ 不设函数」的说法属于废弃方案，以当前 `core.js` 为准。
18. **本机 PATH 里没有 `node` / `python` / `git`**：`Get-Command` 拿到的 WindowsApps 别名是空壳，`Test-Path` 为真但执行报「系统找不到指定的路径」。用 6.3 的工具链绝对路径，或直接 `tools\gates.ps1`。
19. **受限沙箱下浏览器关必失败**：Edge 无头的 mojo 命名管道被拒（`platform_channel.cc:152 … Access denied`），DevTools 端口永不开；换不受限会话再跑，别去改 `verify.mjs`。
20. **本机 360 主动防御会拦住 `git.exe` 写某个「目录对象」**：`git add` 在 `ADI-Tree-rebuild` 里报
    `Unable to create '…/.git/index.lock': Permission denied`，而**同一目录**里 PowerShell 新建文件、node/python 写文件、
    甚至 `git --version` 全都正常；把同一份 `.git` 拷到隔壁目录也一切正常。把整个目录改名、再原样拷回**同名新目录**
    （= 新目录对象，95 个文件逐个 SHA256 校验一致）之后恢复正常。
    再遇到时先确认「只有 git 写不动、其它程序正常」，然后照这个办法重建目录对象；不要去改代码、也不要以为 `.git` 坏了。
21. **`changelog` / `winText` 这类模板字符串里禁写反引号**：写 `` `.git` `` 会把模板字符串提前结束，后半截变成
    tagged template，**`node --check` 照样通过**（语法合法！），只有浏览器关会炸出
    `TypeError: "<h1>更新日志…" is not a function` + `changelog is not defined`。改文案后一定跑第三关。
22. **`tabFormat` 里「无数据的组件」必须写成裸字符串**：`"milestones"` / `"blank"` 对，写成 `["milestones"]` 会被
    `column` 组件当成「长度为 1 的数组」→ **什么都不渲染、也不报错**。
    带数据的才写 `[组件名, 数据]` 或 `[组件名, 数据, 样式]`。
