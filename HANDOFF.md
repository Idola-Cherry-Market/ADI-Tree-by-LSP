# HANDOFF.md · 交接状态

> 项目：**`ADI-Tree-by-LSP`**（TMT 增量游戏）。源目录 `D:\wbdworkspace\ADI-Tree-rebuild`（无撇号，命令行不必加引号）。
> 当前版本 **`v0.1.70`**（层骨架 + 四类数量口径 + 维度/Tkspd/TB 计数频率强化/献祭 DS/提升 DB/星系 G + 保底 + 一键买满 + M 快捷键 + 测试倍速 + 永久升级 PU0.1·PU0.2（+PU1.1·PU1.2 占位）+ 新游戏 NG（门槛 / 里程碑 / Nerf）+ 无限 I（IP））。规则全文见 `docs/PROMPT-rebuild.md`；引擎能力见 `docs/TMT-functions.md`。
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
  2. 层文件骨架（`core` → `ui-text` → `side` → `row1/row2/row3` → `tree`，加载顺序写死在 `js/mod.js` 的 `modFiles`）。
  3. **侧边栏四层**：统计 `stat` / 自动化 `auto` / 新游戏 `ng` / 永久升级 `pu`，全部 `row:"side"` + `type:"none"`（`auto` 已有 22 个自动化开关）。
  4. **树两层**：第 1 行 反物质 `a`(AM) / 挑战 `ch`(C)；第 2 行 无限 `inf`(I) / 复制品 `rep`(Rep) / 无限挑战 `ic`(IC)。连线 `a→C、I`、`inf→Rep`、`rep→IC`。
  5. 存储容错层 `ADL_getItem / ADL_setItem`（`js/utils/save.js` 顶部，手机夸克 `file://` 下 localStorage 被禁时降级内存）。
  6. 无头模拟 `test/sim.js`（按层定义自动建 player，无层则直接通过）+ 自动购买策略扩展点 `ADL_simTick(dt)`。
  7. 单文件版构建 `tools/build_mobile.py`（把 `index.html` 的 CSS/JS 与 `modFiles` 里的层文件全内联成 `index-mobile.html`）。
  8. 浏览器实测 `tools/verify.mjs`（Edge + CDP，版本号自动从 mod.js 读）；截图 `tools/shot.mjs [页面] [png] [层id] [子页签]`。
- 存档 key：`modInfo.id = "adi-tree-by-lsp"`，与旧项目 `lsps-adi-tree` 隔离，互不覆盖。

## 1. 当前状态

**反物质层已可玩**（8 维 + 计数频率 + 维度献祭），其余层仍是页面骨架。

- `js/layers/side.js`：**侧边栏四层**（`stat`/`auto`/`ng`/`pu`）。统计页 = 只读数据（含永不重置的游玩时间 / 历史最高反物质）+ **测试倍速**按钮组；永久升级页 = PU0.1 / PU0.2 两个可买升级 + PU1.1 / PU1.2 占位卡（1 NG 点后出现）；**新游戏页 = NG 点 + NG 重置按钮 + NG 里程碑**（机制见 2.2）；自动化页 = 22 个挑战解锁的开关（C1–C13 / IC1–IC8，NG 不重置）。
- `js/layers/row1.js`：**树第 1 行** —— 反物质 `a`（AM，主资源层；主页 = 数据行 + A1D–A8D/Tkspd 购买网格 + 维度献祭按钮）、挑战 `ch`（C，挑战清单待定）。
- `js/layers/row2.js`：**树第 2 行** —— 无限 `inf`（I）、复制品 `rep`（Rep）已实装；无限挑战 `ic`（IC1–IC8）已实装。
- `js/layers/row3.js`：空（第 3 行未定）。
- `js/layers/core.js`：只有**四类数量的取值函数**（`ADL_pcs` 走原生 `getBuyableAmount`；`ADL_effPcs` / `ADL_pricePcs` 是「pcs + 三段顺序」的空壳），**没有常量也没有公式**（等 YG）；口径见第 2.0 节。
- `js/layers/ui-text.js`：9 个 `ADL_ui_text_<id>`（4 侧边栏 + 5 树层）「说明」页，内容都是「待 YG 给定」。
- `js/tree.js`：`layoutInfo`（`treeLayout:""` → 用自动排布 `TREE_LAYERS`）+ `tree-tab`。
- `js/mod.js`：`modInfo`（`name:"ADI-Tree-by-LSP"`、`id:"adi-tree-by-lsp"`、`modFiles` 7 项）、`VERSION.num`、`getPointGen`（调 `ADL_pointGen`，未实现时返回 0）。
- 各层的资源、价格、效果公式：**尚未定**，YG 给一层就先登记到 `docs/GLOSSARY.md` 再写代码。

## 2. 公式清单

### 2.0 四类数量口径（定，先读这条再写任何公式）

| 口径 | 简称 | 用于 | 取值 |
|---|---|---|---|
| 购买次数 | `pcs` | 只表示买到第几个，不进公式 | `ADL_pcs(layer,id)`（引擎 `buyables[id]`） |
| 有效购买数 | `effPcs` | **升级 / 效果**（效果公式只认它） | `ADL_effPcs(layer,id)` = pcs + 增益 |
| 价格购买数 | `pricePcs` | **价格增长**（价格公式只认它） | `ADL_pricePcs(layer,id)` = pcs − 减项 |
| 数量 | `amt` | **维度生产**（生产公式只认它） | 各层自存字段（如 `player.a.amt1…`） |

- 初始：`effPcs = pcs`、`pricePcs = pcs`（变化项现在为空）。
- **写法**：②③ 允许自造函数，但**变化项不许再包函数**——加减乘除乘方直接写在 `ADL_effPcs` / `ADL_pricePcs` 的函数体里，固定三段顺序：**先加减 → 后乘除 → 最后乘方**；升级效果同一规则。单独的运算步骤不算"共用中间量"，只有被多处的中间量（如「DB 效果」）才按 YG 要求抽函数。
- **加减段初值**：有加减项时 `let v = new Decimal(0).add(...)`；无加减项时 `let v = new Decimal(1)`，乘除段从初值继续 `v = v.times(...)` / `v = v.div(...)`（不改数值，只让三段结构显式）。
- 写公式一律标口径：`价格 = …^pricePcs`、`效果 = …^effPcs`、`产量 = amt × …`。禁写裸「数量」。
- **「乘方」步指什么（定稿）**：**按有没有底数判断**。
  · **任何有底数（指数是稳定函数 / 变量）的幂 → 乘除步**：`MultpP^effpcs`、`Tkspd_upg_effect^effpcs`、`Basecost^costpcs`、
    `Basescale^((pcs÷8)^2)`、`2.5^effpcs`、`1.01^G`、`10×TB^0.75`、`0.015×(1+G)^1.5`、`(log10÷7)^2`、`(log10)^0.5`、`10^(指数)`、`(5×2^序号)^(0.5+0.5NG点)`、`3^(0.5+0.5NG点)`。
  · **乘方步只留给「没有底数、对最终结果生效」的乘方**（`v = 某整体.pow(x)`）——**本项目目前一处都没有，所以乘方步全空**。
  · 幂属于某个加数的内部构成时归**加减**：DB / 星系 / TB 价格里的 `(Scalebase×costpcs)^2` 就是这种。
  sim 有源码级自检：扫描每一处「第三步：乘方」标记，其后函数体里不得出现 `.pow(`（全项目 34 段检查通过）；
  另有 `ADL_A<n>Dmult` 的幂必须是 `_MultpP.pow(effpcs)`。
- **原生能力对照**：① `pcs` 读 `getBuyableAmount`、写 `setBuyableAmount`/`addBuyables`（写完 `updateBuyableTemp(layer)` 刷 `tmp`）；效果读 `buyableEffect`；判定买得起 `canBuyBuyable`（含 `canAfford` 钩子 + `purchaseLimit`）；`buyBuyable`/`buyMaxBuyable` **只转发层里的 `buy`/`buyMax`，不代扣费、无买满数学**；`cost(x)`/`effect(x)` 不传参时 `x` 自动 = 当前 `pcs`。②③ 无原生等价，必须自造；④ 数量不是 buyable 等级，不能塞进 `buyables`。

### 2.1 反物质层

- 维度：A1D–A8D。**A1D 生产反物质；A(n)D 生产 A(n−1)D**（A2D→A1D … A8D→A7D）。
- **ADMult（维度倍率）= MultpP^effpcs**；**产量 = 数量 × ADMult × Tkspd**。主资源产量 `getPointGen` = A1D 的产量。
- **Tkspd**：MultpP 1.13 / Startcost 1 / Basecost 20 / Basescale 3；**效果= `Tkspd_upg_effect^effpcs`**，其中 `Tkspd_upg_effect = (1.13 + Geffect1) × Geffect2`（星系为 0 时 Geffect1 = 0.015、Geffect2 = 1，底数 = 1.145）；价格 = `1 × 20^costpcs × 3^((costpcs÷8)^2)`。
  **按钮正文**多显示一行「每个有效购买数 ×`ADL_tsUpgEffect`」——即每买 1 个 effPcs 乘一次的倍率；下一行仍是当前合计 `ADL_tsMult`。
- **价格**：`A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs ÷ 10)^2)`，`costpcs` = 价格购买数（`ADL_pricePcs`）。
  每维**单独声明**常量 + 单独价格函数（`ADL_A1Dcost` … `ADL_A8Dcost`），不共用参数表；`ADL_dimCost(i)` 只做转发。
  **免费购买**：反物质**严格大于** `ADL_INF_THRESHOLD`(1.79e308) 时，`ADL_amFreeBuy()` 为真，买 AD / Tkspd 不扣反物质（等于门槛时仍扣费）。**免费只免花费、不免价格门槛**（YG 2026-11-29 定）：`ADL_canBuyDim/Ts()` 与非免费一样只看 `player.points >= cost`，反物质不足时按钮灰、买满停；`ADL_buyDimOnce/buyTsOnce()` 在价格检查通过后，免费则跳过扣费。`ADL_buyMaxDim/Ts()` 免费与非免费统一走逐次买满循环（受 `ADL_BUYMAX_LIMIT` 2000 次约束）。`ADL_freeMaxPcs()` 二分跳级已弃用（它绕过价格约束，AM=0 也能买）——保留函数备查、无调用。`ADL_pricePcs` / 各 cost 函数仍支持可选 rawPcs 参数（按钮价格显示用）。
  **免费效果做成里程碑**（YG 2026-11-29）：`a` 层里程碑 11 = 「反物质 > 1.79e308 → AD/Ts 免费」、`inf` 层里程碑 11 = 「IP > 1e1000 → ID 免费」，挂在各自主页 tabFormat；`done()` 读 `ADL_amFreeBuy` / `ADL_idFreeBuy`，展示与效果同源。
  **里程碑锁存 / 失效时机**（YG 2026-11-29）：达成一次即锁存到 player 根字段（`mod.js` addedPlayerData）：`adAmFree`（AM 免费）、`adIdFree`（ID 免费）；判定函数达标时写标记、之后读标记，数值回落不失效。清除只在**更高层重置**：`adAmFree` 在 `ADL_onInfPrestige`（inf 无限重置）与 `ADL_doNGReset` 清；`adIdFree` 只在 `ADL_doNGReset` 清。本层重置（DB / 星系 / 挑战进出走 `ADL_resetLayerA` / `ADL_fullReset`）不清除。根字段不属于任何层 → 引擎 `layerDataReset` 碰不到。
  **重复弹窗修复**（YG 2026-11-29）：引擎 `layerDataReset("a")` 会清 `player.a.milestones`，下 tick `updateMilestones` 见 `done()` 仍为真（锁存标记在）就重新 push → 反复弹「里程碑达成」。修法：`ADL_resetLayerA` / `ADL_fullReset` 的 `layerDataReset("a", keep)` 里加 `"milestones"`，本层重置保留里程碑数组，不再重弹。
  **按钮价格显示**：`ADL_displayDimCost(i)` / `ADL_displayTsCost()` 与实际购买同源 —— `ADL_dimCost(i)` / `ADL_tsCost()` 本身就是「买下一级」的价格（`pricePcs = 当前 pcs`，`buyOnce` 用同一个值判定/扣费）。曾按「当前 pcs + 1」显示，比实际购买贵一级、造成显示与实际不符；免费模式同样显示这个实际价格（不扣费，仅作参照）。
  **ID 免费购买**：IP **严格大于** `ADL_ID_FREE_THRESHOLD`(1e1000) 时 `ADL_idFreeBuy()` 为真，`ADL_buyId(i)` 不扣 IP、按钮 `canAfford` 走 `ADL_canBuyId(i)`（等于门槛仍扣费）。

  | 维度 | MultpP | Startcost | Basecost | Basescale |
  |---|---|---|---|---|
  | A1D | 2.125 | 10 | 1e2 | 3 |
  | A2D | 2.25 | 100 | 1e3 | 4 |
  | A3D | 2.375 | 1e4 | 1e4 | 6 |
  | A4D | 2.5 | 1e7 | 1e6 | 9 |
  | A5D | 2.625 | 1e11 | 1e9 | 13 |
  | A6D | 2.75 | 1e15 | 1e12 | 18 |
  | A7D | 2.875 | 1e20 | 1e15 | 24 |
  | A8D | 3 | 1e25 | 1e20 | 31 |

- 维度链在同一 tick 内**先算完全部增量再统一累加**（`ADL_produceDims`），避免同 tick 连锁加速。
- **数量= 有效购买数 + 上一维度生产出来的数量**：`ADL_dimAmt(i) = ADL_effPcs(i) + player.a.prodN`。
  数量**不单独存储**，每次现算；生产累积存 `player.a.prod1…prod8`；买维度只扣钱 + 购买次数 +1（→ effPcs → 数量）。
- 维度按钮 id：A1D–A4D = 11–14，A5D–A8D = 21–24（`ADL_dimBuyableId`）。
- **维度献祭 DS**：
  - 效果：**A1D–A7D 的生产累积 `prod1–7` 清零**（A8D 不动）。
  - **保留**：A1D–A7D 的购买次数不动（价格不回落）→ 数量降到「有效购买数」（`amt = effPcs + 0`）。
  - 收益：`DSMult = (log10(A1D数量) ÷ 7)^2`，A1D 数量取**献祭前**的值。
  - 生效：`A8Dmult = MultpP^effpcs × DSMult`（只乘第 8 维；其它维的倍率不含 DSMult）。
  - 条件：有 A8D（数量 > 0）**且**本次 DSMult 严格高于当前 DSMult；不满足时按钮直接不可点，**无额外提示文案**（卡片只显示「本次 ×… / 当前 ×…」）。
  - 存档：`player.a.dsMult`（当前倍率，**初值 1**）、`player.a.dsCount`（次数，只统计）。
  - 初值为什么是 1 不是 0：DSMult 是乘在 A8Dmult 上的因子，0 会让 A8D 在首次献祭前产量恒为 0；而首次献祭又要求「高于当前」，会死锁。取 1 顺带等价于"倍率 < 1 的献祭永远不被允许"。
  - 函数：`ADL_dsMult` / `ADL_dsMultGain` / `ADL_canSacrifice` / `ADL_doSacrifice`；常量 `ADL_DS_LogDivisor = 10`、`ADL_DS_Exponent = 2`。
- **维度提升 DB**：
  - **花费 A8D**（不是反物质）：`A8D 数量 ≥ DBcost` 才能买；扣款后再重置（A8D 也会被重置清零，所以扣款实际等价于门槛检查，代码仍先扣）。
  - 重置范围：**所有维度（A1D–A8D，购买次数 + 生产累积） + Tkspd + 反物质（归 0） + DSMult（归 1）**；保留 DB 自己的购买次数、TB 次数、星系次数与 dsCount（**DB 不重置 TB**）。
  - 收益：`DBMult = MultpP^effpcs`（MultpP 2.5）；生效：**所有维度倍率 × DBMult**（`ADMult × DBMult`，8 个 `ADL_A<n>Dmult` 里都乘一次）。
  - 价格：`DBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2` = `2 + 1.25×costpcs + (0.2×costpcs)^2`（首价 = Startcost = 2）。
  - 按钮是 buyable **id 32**（与 Tkspd 的 31 同一行）；存档直接用 `player.a.buyables[32]`。
  - 函数：`ADL_dbCost` / `ADL_dbMult` / `ADL_canBuyDB` / `ADL_doDBReset` / `ADL_buyDB`；常量 `ADL_DB_BUYABLE_ID` / `_MultpP` / `_Startcost` / `_Basecost` / `_Scalebase`。
- **星系 G**：
  - 花费 **A8D**：`A8D 数量 ≥ Gcost`。
  - 重置范围：**所有维度（A1D–A8D） + Tkspd + DS（dsMult 归 1） + DB（购买次数归 0 → DBMult 归 1） + 反物质（归 0）**；星系自身次数与 dsCount 保留。
  - 价格：`Gcost = 5.05 + 4.25 × costpcs + (0.75 × costpcs)^2`（两项都用价格购买数，与 DB 同口径）。
  - 效果（**没有 MultpP**）：`Geffect1 = 0.015 × (1 + G)^1.5`、`Geffect2 = 1.01^G`、`Tkspd_upg_effect = (TkspdMultP + Geffect1) × Geffect2`，只影响 Tkspd 底数，不影响维度倍率。
  - G 取 `effPcs(33)`（效果读有效购买数；当前 = pcs）。
  - 按钮是 buyable **id 33**（第 3 行：31 Tkspd / 32 DB / 33 星系）。
  - 函数：`ADL_gPcs` / `ADL_gCost` / `ADL_geffect1` / `ADL_geffect2` / `ADL_tsUpgEffect` / `ADL_canBuyG` / `ADL_doGalaxyReset` / `ADL_buyG`；常量 `ADL_G_BUYABLE_ID` / `_Startcost` / `_Basecost` / `_Scalebase` / `_Eff1Coef` / `_Eff1Exp` / `_Eff2Base`。
- **保底**：`ADL_antiStall`，在 a 层 `update` 里**每 tick 先跑**。
  条件「A1D 数量 = 0 且反物质 < A1D 单价」→ 把反物质补到**正好 1 个 A1D 的价格**（只补钱，不代替玩家点购买）。
  DB 把反物质归 0 之后靠它在下一 tick 恢复，避免"没钱也没产量"的死锁；sim 里也有独立断言。
- **主页排版**：
  第 1 行 Tkspd（购买项里给 `style: { width: "330px" }` 加宽）+ 一键买满；第 2–3 行 8 个维度（4×2）；
  之后 `["blank", 26]` 隔开，第 4 行 DS / DB / 星系 三个重置项。
  clickable 的 id 是 11 = 维度献祭 DS、12 = 一键买满（与 buyable 的 11–14 不冲突，两个命名空间独立）。
- **一键买满**：`ADL_buyMaxAll` 对 8 个维度和 Tkspd 逐个调引擎 `buyMaxBuyable`；
  各购买项的 `buyMax` → `ADL_buyMaxDim(i)` / `ADL_buyMaxTs`，内部循环 `ADL_buyDimOnce` / `ADL_buyTsOnce`
  （不刷 tmp 的单次购买），最后统一刷一次；`ADL_BUYMAX_LIMIT = 2000` 只是防死循环，不是玩法数值。
- **永久升级 PU**：侧边栏 `pu` 层，引擎原生 `upgrades`。
  **显示名以 为准**：id `11` = **PU0.1**、`12` = **PU0.2**、`21` = **PU1.1**、`22` = **PU1.2**
  （原称 PU1.1 / PU1.2 / PU2.1 / PU2.2）。**存档 id 与函数名一律没改**（改会牵连存档与 8 个维度倍率），
  显示名统一由 `ADL_puDisplayName(id)` 给。
  买断制，存档在 `player.pu.upgrades`，任何重置（DB / 星系 / NG）都不清。
  花费走原生 `currencyInternalName: "points"`（= `player.points` 反物质），界面价格由引擎的 `formatWhole(cost)` 显示。
  - **PU0.1**（1e67 反物质，原名 PU1.1）：`所有维度的倍率 × (1 + 0.2 × 自己的 effpcs)^2 × (1 + 0.05 × 同种维度的总有效购买数)`
    —— 「自己的」= 该维度自己的 effPcs（A1D 用 A1D 的、A8D 用 A8D 的）；
    「同种维度的总有效购买数」= `ADL_dimTotalEffPcs`，目前只有反物质维度一种 → A1D–A8D 的 effPcs 全部相加（8 维共用同一个数）。
    函数：`ADL_pu11Mult(i)`（= 自己那项^2 × 全体那项）、`ADL_pu11AllFactor`（全体那项，未购买也能算，供界面显示）。
    系数 `ADL_PU11_Coef` = 0.2、`ADL_PU11_TotalCoef` = 0.05、`ADL_PU11_Exp` = 2。
  - **PU0.2**（1.79e308 反物质，原名 PU1.2）：`所有反物质维度的倍率 × (log10(历史最高反物质))^0.75`。
    函数 `ADL_pu12Effect`（纯效果值 = log10 再 ^0.75，按钮上显示它）与 `ADL_pu12Mult`（没买时 ×1，买了 = 效果值）；常量 `ADL_PU12_Exp` = 0.75。
  - 挂载点：8 个 `ADL_A<n>Dmult` 末尾统一 `v = v.times(ADL_pu11Mult(i)).times(ADL_pu12Mult)`
    （在 DBMult 之后；A8D 的顺序是 DSMult → DBMult → PU0.1 → PU0.2，乘法可交换）。
  - 常量：`ADL_PU11_Price` / `ADL_PU12_Price` / `ADL_PU11_Coef`(0.2) / `ADL_PU11_Exp`(2) / `ADL_PU_UPG_PU11` / `ADL_PU_UPG_PU12` / `ADL_PU_DISPLAY_NAMES`。
- **历史最高反物质**：`player.maxPoints`，**player 根字段**（`mod.js` 的 `addedPlayerData` 里声明成 Decimal，
  这样读档时 `fixSave → fixData` 才会把字符串转回 Decimal）。a 层 `update` **每 tick 先跑** `ADL_trackMaxPoints`，只涨不跌。
  因为它不属于任何层，`layerDataReset("a")` / DB / 星系 / 以后的新游戏都碰不到它。
- **永久统计项**：`player.timePlayed`（游玩时间，引擎 `addTime` 累加，没有任何重置链路会清）与 `player.maxPoints`。
  统计页把这两个标了「（永不重置）」。
- **待 YG 给的数值**：暂无（维度价格、倍率、Tkspd、献祭、提升都已接上）。

- **计数频率强化 TB**：AM 层第 4 个重置项，页面排在 **DB 与星系之间**（buyable id **34**）。
  - **解锁**：达成「1 NG 点」里程碑后才出现（buyable `unlocked:  => ADL_ngMilestone1`）。
  - **花费 A8D**：`TBcost = 3 + 2×costpcs + (0.4×costpcs)^2`（Startcost 3 / Basecost 2 / Scalebase 0.4，与 DB / 星系同一套公式）。
  - **重置范围**：**DB 及 DB 之前的一切** —— 维度（购买次数 + 生产累积）、Tkspd、DS、DB 次数、反物质归 0；保留 TB 自己、星系、献祭次数。
    层级顺序：`DS < DB < TB < 星系`。**会被星系重置**（G 的重置范围含 TB）。
  - **没有 MultpP**；效果直接加在 **Tkspd 的有效购买数**上：
    `第一效果 = 4 × TB有效购买数`、`第二效果 = 10 × (TB有效购买数)^0.5`，
    所以 `Tkspd 效果 = Tkspd_upg_effect ^ (Tkspd有效购买数 + 第一效果 + 第二效果)`（见 `ADL_tsEffPcs` / `ADL_tsMult`）。
  - **按钮上显示总效果**（`ADL_tbEffect` = 第一 + 第二效果），另显示等级与价格。
  - 函数：`ADL_tbPcs` / `ADL_tbEffPcs` / `ADL_tbCost` / `ADL_tbEff1` / `ADL_tbEff2` / `ADL_tbEffect` / `ADL_tsEffPcs` / `ADL_canBuyTB` / `ADL_buyTB` / `ADL_doTBReset`；
    常量 `ADL_TB_BUYABLE_ID`(34) / `_Startcost`(3) / `_Basecost`(2) / `_Scalebase`(0.4) / `_Eff1Coef`(4) / `_Eff2Coef`(10) / `_Eff2Exp`(0.75)。

### 2.2 新游戏 NG

- **定位（YG）**：NG 是贯穿整个游戏的重要机制——解锁**新层级**、**新削弱（Nerf）**、**新 PU**。判定一切的开关是 **NG 点里程碑**。
- 触发：侧边栏「新游戏（`ng`）」页的原生 **prestige-button**；`type:"static"`，NG 点 = 本层资源 `player.ng.points`，+1 由引擎 `doReset("ng")` 调 `addPoints` 入账，范围重置挂在 `ng.onPrestige` → `ADL_doNGReset`（`resetsNothing: true` 跳过引擎那套对 side 层无效的 rowReset）。
- **门槛**：**已购买 PU 数 ≥ 需求数**。
  - 需求数初值 = 首次计算时**已解锁**的 PU 数（当前 2：PU0.1 / PU0.2）；存在 `player.ng.puRequirement`，`seenPUs` 记录上次数量。
  - **每次 NG 后需求 += 本次新解锁的 PU 数**：NG1 解锁 PU1.1 / PU1.2 共 2 个 → 需求 2→4。
  - **价格待定的 PU 也计入**（明确选「计入」）：PU1.1 / PU1.2 买不了 → 当前会卡住第二次 NG，等 YG 给价格。
  - 已解锁 PU 由 `ADL_puUnlockedIds` 动态枚举（不按价格过滤）；`ADL_puGateIds` 仍只列已定价 PU，但**不再用于门槛**。
  - 还差哪几个由 `ADL_ngMissingPUs` 给出（用 `ADL_puDisplayName` 转成显示名），NG 页显示「已购买 X / 需要 Y」。
- 收益：**每次 +1 NG 点**（`ADL_NG_GAIN = 1`，定值不是公式，由 `ng.getResetGain` 覆写）。NG 点存 `player.ng.points`（原生层资源），**永不减少**；旧存档的 `ngPoints` 由 `fixOldSave` 迁入。
- 重置范围：**只保留 stat / pu / ng / auto**，其余**所有已注册层**逐层 `layerDataReset`（回到各自 `startData`）——
  反物质层 `a`（维度购买次数 + 生产累积 + Tkspd + DS 的 dsMult/dsCount + DB 次数 + 星系次数）、
  挑战 `ch`、无限 `inf`、复制品 `rep`、无限挑战 `ic`。
  判据是「除保留层以外全部」，所以**以后新加的层会自动进 NG 重置范围**（`ADL_ngResetLayers`）。
- 反物质 `player.points` 不归任何层管 → 手动归 0，下一 tick 由保底补回 1 个 A1D 的价钱（与 DB / 星系同口径）。
- 天然保留（不是层数据）：`player.timePlayed`、`player.maxPoints`、调试用的 `player.devSpeed`。
- 每层重置后额外把 `activeChallenge` 置 null（引擎只在 `rowReset` 里做，`layerDataReset` 不管），避免以后实装挑战后卡在挑战里。
- 函数：`ADL_ngPoints` / `ADL_ngResetLayers` / `ADL_canNG` / `ADL_doNGReset` / `ADL_puUnlockedIds` / `ADL_ngRequiredPUs` / `ADL_ngPurchasedPUs` / `ADL_ngMissingPUs` / `ADL_ngMilestone1`；
  常量 `ADL_NG_GAIN` / `ADL_NG_KEEP_LAYERS` / `ADL_NG_MILESTONE_1`。

#### NG 里程碑

引擎原生 `milestones`（ng 层 `milestones` 11 + tabFormat 里的裸字符串 `"milestones"`）。
NG 点只增不减 → 里程碑永久。

| 里程碑 | 条件 | 解锁 |
|---|---|---|
| 1 | **1 NG 点** | ① `inf` / `rep` / `ic` 三层开始显示（`layerShown` 接 `ADL_ngMilestone1`）<br>② **Nerf1.1 / Nerf1.2 开始生效**<br>③ **PU1.1 / PU1.2 开始显示**（`unlocked:  => ADL_ngMilestone1`） |

- **Nerf1.1**：`AD 的 Basecost × (5 × 2^序号)^(0.5 + 0.5 × NG点)`（序号 = 维度序号 A1D=1…A8D=8）；`Tickspeed 的 Basecost × 3^(0.5 + 0.5 × NG点)`（`ADL_nerf11TsMult()`）。
  函数 `ADL_nerf11Mult(i)`，被 8 个 `ADL_A<n>Dcost` 各乘一次（乘在 Basecost 上，再整体 ^costpcs）；未达成里程碑 → ×1。
- **Nerf1.2**：`IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))`，函数 `ADL_infIPGain`；
  常量 `ADL_INF_IPGainBase`(300) / `ADL_INF_IPGainNGCoef`(20)。**无限层还没实装 → 该函数暂无调用点**，等无限重置落地时直接拿它当 IP 收益。
- **PU1.1 / PU1.2 占位**：`pu` 层 upgrades 21 / 22，`fullDisplay` 自绘（"效果待定 / 价格待定"），`cost = new Decimal(Infinity)` → 买不了、也不挡 NG 门槛。

（暂无其它公式）

### 2.3 无限

- 触发：树第 2 行「无限（`inf`）」页的**原生 prestige-button** → 引擎 `doReset("inf")`；`type:"normal"`。
  `getResetGain` = `ADL_infGain`、`getNextAt` = `ADL_INF_THRESHOLD`、`canReset` = `ADL_canInf`、`baseAmount` = 当前 AM；
  `onPrestige` 只做范围重置，`resetsNothing: true` 跳过引擎那套会误清 `ch`、并把反物质写成 10 的 rowReset 链；IP 由引擎 `addPoints` 入账。
  `ADL_doInfReset` 保留为兼容入口，只转发 `doReset("inf")`。
- **可见性**：达成「1 NG 点」里程碑后才出现在树上（`layerShown` 接 `ADL_ngMilestone1`）。
- **重置范围（YG）**：**反物质层（`a`）的所有内容** —— 8 个维度的购买次数 + 生产累积、Tkspd、DS（dsMult / dsCount）、DB 次数、星系次数，反物质归 0。
  **不重置挑战层（`ch`）**；`ic` / `pu` / `ng` / `stat` / `auto` 一概不动；`rep` 的**数量与计时清空、升级等级保留**。
  实现在 `ADL_onInfPrestige`：`layerDataReset("a")` + `player.points = 0` + `updateBuyableTemp("a")`，且**不清 `activeChallenge`**（挑战层不重置 → 进行中的挑战不该被打断）；
  随后清 `player.inf.power`、ID 数量回价格次数。**inf 层自身不在这里复原**，否则会抹掉本次要入账的 IP 与已买的 IU / IPB / ID。
- **收益 IP**：`IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))`（= Nerf1.2 的公式 `ADL_infIPGain`，经 `ADL_infGain` 调用）。
  反物质取**重置前**的值；**不取整**。NG 点越多 → 分母越大 → IP 越少。
  **任何挑战中（普通 C1–C13 或无限 IC1–IC8）进行无限重置都不获得 IP**（`ADL_inAnyChallenge()` → `ADL_infIPGain()` 返回 0；重置本身照常执行）。
- **存档**：IP 在 `player.inf.points`（inf 层 `startData` 里声明）。
  层级链 **NG > I > AM**：NG 的重置范围是「除 stat/pu/ng 外所有层」→ 含 `inf`，**所以 NG 会把 IP 清零**（sim 有断言）。
- **门槛**：当前反物质 **≥ 1.79e308** 才能重置；常量 `ADL_INF_THRESHOLD`，`ADL_canInf` 读它（按钮自动灰显/点亮）。
- 函数：`ADL_infPoints` / `ADL_infGain` / `ADL_canInf` / `ADL_onInfPrestige`（范围）/ `ADL_doInfReset`（转发引擎）。
- 无限次数收益：`ADL_infTimesGain` 按三段式（加减→乘除→乘方）写，当前仍固定 1，后续「无限次数获取升级」在对应段接入。

### 2.4 无限维度 ID1–ID8

- **数值**：8 组常量逐维展开在 core.js（`ADL_ID<n>_MultpP/Startcost/Basecost/Basescale`），逐字照旧版 `ADL_ID` 表；Infinity Power 效果指数 4 也是旧版数值。
- **价格** = `Startcost × Basecost^pricePcs × Basescale^((pricePcs/8)^2)`（新版写法：三段式、有底数的幂归乘除）。
- **效果** = `MultpP^effPcs × (lg(10+Rep))^3`（Rep 因子）；IC1B：`×log10(Tickspeed 效果)`、IC7C：Rep 因子改除数、IC8C：整条倍率 ×0。
- **产量** = `amt × IDmult`（**不吃 Tickspeed**）。
- **链式生产**：ID8→ID7→…→ID1→Infinity Power（`player.inf.power`）；同一 tick 先算完增量再统一累加，避免连锁加速。
- **AD 倍率**：8 个 `ADL_A<n>Dmult` 的乘除步末尾都乘 `ADL_powerMult = max(1,power)^4`；power=0 时 ×1，不影响既有数值。
- **购买**：花 IP，`buyables[21–28]`（价格次数）+1、`idAmt1…8`（数量）+1。当前 `effPcs = pricePcs = pcs`。
- **重置**：无限重置清 power、ID 数量回到价格次数（等级保留）；NG 重置按「除 stat/pu/ng/auto 外全清」→ inf 层含 ID 全清。
- **UI**：inf 页 8 个 buyable 排成 **4 行 × 2 列**，左侧是放大竖排的 IPB1.1–1.3（三张高度与 ID 四行大致平行），9 个 IU 在两列**下方**；顶部显示 Infinity Power / AD 倍率；sim 有逐维数值、价格、倍率、生产、购买、重置断言。

### 2.5 无限升级 IPB1.1–1.3

- **花费**：IP（`player.inf.points`）；buyable id 11 / 12 / 13（inf 层已无 clickable，重置按钮走原生 prestige-button）。
- **IPB1.1**：效果 = DBMult 的底数 × `(1 + 0.25 × effPcs^0.5)`；价格 = `6^(1 + costPcs)`。
  接入 `ADL_dbMult`：底数改为 `ADL_DB_MultpP.times(ADL_ipb11Effect)`，再 `^effpcs`。
- **IPB1.2**：效果 = ADMult 的底数 × `(1 + 0.1 × effPcs^0.75)`；价格 = `10^(costPcs²)`。
  接入 8 个 `ADL_A<n>Dmult`：底数改为 `该维 MultpP × ADL_ipb12Effect`，再 `^effpcs`。
- **IPB1.3**：效果 = IP gain × `2^effPcs`；价格 = `16^(costPcs^1.1)`。
  接入 `ADL_infIPGain`：乘除步末尾 `.times(ADL_ipb13Effect)`（`ADL_infGain` 转发，自动生效）。
- **写法**：三家效果/价格函数都按新版三段式；有底数的幂一律归乘除步。
- **sim**：自检 A<n>Dmult 的断言已同步为「底数 = MultpP × IPB1.2 效果」；新增效果/价格/购买/三处接入断言。

### 2.6 无限升级 IU1.1–3.3

- **形态**：固定价格、**一次性买断** → TMT 原生 `upgrades`（`player.inf.upgrades`，id 11/12/13、21/22/23、31/32/33），花 `player.inf.points`（`currencyLayer: "inf"`）。
- **无限次数**：新增 `player.inf.times`；每次无限重置 +1（在 `ADL_onInfPrestige` 里）；IU3.3 每秒再加 `ADL_iu33Effect × diff`；
  本次可获次数 `ADL_infTimesGain` 为三段式结构（当前固定 1）。
- **九项效果与接入**：
  - IU1.1 `(log10(10 + 4 × 游玩分钟数))^2` → 8 个 `ADL_A<n>Dmult` 乘除步。
  - IU1.2 `1/(1+无限次数)^2` → 8 个 `ADL_A<n>Dcost` 乘除步。
  - IU1.3 TB 第一效果系数 `4 → 5`，价格 2880 IP → `ADL_tbEff1`。
  - IU2.1 `log10(1+无限次数)` → `ADL_effPcs("a", 11–24)` 第一步加减（仅 AM 的 8 个维度，不碰 inf 层 buyable）。
  - IU2.2 `2^(已完成挑战数)` → `ADL_tsMult`；完成数 = 普通挑战完成数 + 2 × 无限挑战完成数（`ADL_completedChallenges()`，YG 2026-11-29：每个 IC 完成算 2 个额外普通挑战完成数）。
  - IU2.3 `IP^0.1 × log10(100+IP)` → 8 个 `ADL_A<n>Dmult` 乘除步。
  - IU3.1 `1/log10(100+当前AM)^2` → `ADL_tsCost`。
  - IU3.2 `Startcost − 1.5` → DB / TB / G 三个 cost 的起点。
  - IU3.3 `本次可获无限次数 × 1%` / 秒 → `inf.update(diff)`。
- **挑战已实装**：`ADL_completedChallenges` 现在读 `player.ch.challenges`；`ADL_infTimesGain` 在 C13B 完成后 = DB 峰值^0.75（保底 1），否则 1。
- **命名**：写法自检已取消 `ADL_*Bonus` / `ADL_*Reduction` 命名禁令；当时为绕禁令改的 `ADL_iu13TBExtra` / `ADL_iu32StartCut` 保留不回退。

### 2.7 复制品 Rep

- **资源**：`player.rep.points`（初值 **1**，`ADL_repAmt()` 读到的数量**下限 1**：重置后存 0 也按 1 计）、`player.rep.timer`（秒累加器）；两条升级花 IP，`buyable id 11 / 12`（口径 `effPcs = pricePcs = pcs`）。
- **间隔** = `2 × (1 + 0.01×lg(1+Rep)) × 2^(lg(1+Rep)/500) × 0.95^pcs` 秒；**能力** = `1 + pcs/100`；每间隔秒 `Rep 数量 × 能力`（`ADL_repTick(diff)` 在 `a.update` 驱动，与旧版同）。
- **价格**：RepU1 = `10^(50 + 20×pcs + (pcs÷8)^2)`；RepU2 = `10^(50 + 10×pcs + 0.2×(pcs÷8)^1.5)`。
- **Rep 倍率** = `(lg(10+Rep))^3`，乘进 `ADL_idMult(i)`（每个 ID 的倍率）。
- **重置**：无限重置清 Rep 数量与计时、等级保留；IC6B 完成后不清。NG 重置按重建版既有「除 stat/pu/ng/auto 外全清」→ Rep 也清。
- **三处暂未接**：IC6C 的 AD 倍率 `Rep^0.5`、power 指数 4→2、IC7 反转与加速；等 `ic` 实装后再补。
- 函数：`ADL_repAmt` / `ADL_repCost(id)` / `ADL_repInterval` / `ADL_repPower` / `ADL_repMult` / `ADL_repTick(diff)` / `ADL_buyRep(id)`。

### 2.8 普通挑战 C1–C13

- **13 张原生挑战卡**：`ADL_CH_IDS = [11,12,13,21,22,23,31,32,33,41,42,43,51]`（每行 3 个，最后一行 1 个）；目标统一 `ADL_CH_GOAL = 1.79e308`；`onEnter/onExit` 都走 `ADL_fullReset`（不送 IP / 无限次数，先记时长再清 a 层）。
- **C1C A1D 数量（按 effPcs）^0.5/效果数 ×0.5；C1B Startcost ÷4^完成数 + 自动 A1D**
- **C2C ADmult ÷3^序号；C2B ×(1+DB×0.1+TB×0.25+G×0.5)^2 + 自动 A2D**
- **C3C 买维度/Ts 后倍率降至 0.1%，每秒 +0.1%；C3B ×(1+0.1×本次无限秒数) + 自动 A3D**
- **C4C MultpP^0.75；C4B MultpP +0.1 + 自动 A4D**
- **C5C costPcs ×1.25；C5B Basecost ×0.95 + 自动 A5D**
- **C6C A7D/A8D 倍率 ×0、DB/星系改吃 A6D 且价格 ×2；C6B DB/TB/G Basecost ×0.95 + 自动 A6D**
- **C7C 奇数维度数量（按 effPcs）^0.75/效果数 ×0.5；C7B ×(lg(100+AD数量))^2 + 自动 A7D**
- **C8C DB/星系失效、献祭相乘且重置所有维度（A1D–A8D 购买次数 + 生产累积全清，A8D 也清；Tkspd/DB/G 不动）；C8B 献祭倍率 ×(1+献祭前 A8D 有效数量)^3 + 自动 A8D**
- **C9C Ts 有效数 ×0.5（不取整）；C9B Ts MultpP +0.02 + 自动 Ts**
- **C10C DB 效果失效，AD 价格 ÷ DBMult^2；C10B DB 保留当前反物质 + 自动 DB**
- **C11C 星系效果 ×0.2；C11B 星系第一效果系数 +0.01 + 自动星系**
- **C12C TB 第一效果 ×0、第二效果系数 −6；C12B TB 保留 DB 数量 + 自动 TB**
- **C13C 偶数 AD 倍率 ×0、奇数维度链式生成、IU 全失效；C13B 被动 IP = 可获IP×0.02/(lg(100+可获IP))^0.5 + 无限次数 = DB峰值^0.75**
- 自动购买 `ADL_autoTick(diff)` 在 `a.update`：A1D–A8D / Tickspeed 买满**每帧**执行；DB / TB / G、DS、ID 自动化每 **0.05s** 一轮，DB/TB/G 按 **G > TB > DB** 优先级各自买满（购买即重置维度，高优先级买成就轮不到低优先级）。挑战判定：`ADL_c(n)`（进行中）/ `ADL_chDone(n)`（完成）。
  性能：`ADL_buyMaxDim(i, refresh)` / `ADL_buyMaxTs(refresh)` 支持 `refresh=false`，自动化路径逐维调用后在本 tick 末尾**只刷一次** `updateBuyableTemp("a")`；买不起时提前返回、不进循环也不刷 tmp；单次购买内部价格只算一次（不再重复调 `ADL_canBuyDim`）。
- **自动化界面**：完成 C1B–C13B / IC1B–IC8B 时 `onComplete → ADL_unlockAuto(n)`（IC2 额外解锁自动 DS），解锁存 `player.auto.owned`、开关存 `player.auto.enabled`（默认开）；共 22 个开关，`auto` 层在 `ADL_NG_KEEP_LAYERS` 中，NG 不重置。判定改读 `ADL_autoActive(n)`；挑战倍率奖励仍读 `ADL_chDone(n)` / `ADL_icDone(n)`，NG 后失效。C13B 被动 IP 属自动化（只看开关），无限次数增加才是挑战奖励。
- **无限挑战 IC1–IC8**：`ADL_IC_IDS = [11,12,13,21,22,23,31,32]`；目标 `10^(308×n²)`；`ADL_ic(n)` 进行中 / `ADL_icDone(n)` 完成；IC1C 让 C1/C2/C3/C4/C5/C9/C11/C12 通过 `ADL_c(n)` 同时生效（奖励不叠加）。
  - IC1C 同上；IC1B 自动 I1D + ID倍率 `×log10(Tickspeed 效果)`。
  - IC2C 只能自动献祭、间隔 `0.2×max(1,DS次数)` 秒、DS倍率 `×A1D^0.25`、DB/TB/G 有效数量 `×0.25`；IC2B 自动 I2D/DS、DS倍率 `×A1D^0.02`、DS 不重置。
  - IC3C Ts 有效数量 `^0.75`、Ts upg 效果 `×1.1^G`；IC3B 自动 I3D + 星系第二效果底数 `+0.01`。
  - IC4C ADMult `^0.75`；IC4B 自动 I4D + ADMult `^1.05`。
  - IC5C AD/Ts/DB/TB/G 价格 pcs `×1.5`；IC5B 自动 I5D + DB/TB/G 的 ScaleBase `×0.9`。
  - IC6C Power 指数 `4→1`、ADMult `×Rep^0.5`；IC6B 自动 I6D + 复制器不被无限重置。
  - IC7C 复制品升级效果 pcs `=10`、Rep 因子改为除数；IC7B 自动 I7D + 复制速度 `×(Ts有效数量^0.25)`。
  - IC8C ID倍率 `×0`、DB 有效数量 `×星系有效数量`；IC8B 自动 I8D + Power 指数 `+0.5`。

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

> 行号以 为准，改过代码后会漂移；**以「函数名 / 常量名」为准搜索**最稳（VSCode 里 Ctrl+F 直接搜名字）。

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
| DS 两个常量 | `ADL_DS_LogDivisor`(10) / `ADL_DS_Exponent`(2) | 610–611 |
| DS 倍率公式 | `ADL_dsMultGain` = `(log10(A1D数量) ÷ 10)^2` | 622 |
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

**同步规则**：一条公式同时存在于三处——`core.js`（实现，唯一真相）→ `ui-text.js` 说明页（给玩家看）→ 本文件第 2 节（给下一位 AI 看）。数值冲突时以 `core.js` 的公式为准。

## 4. 已知问题 / 待办

- **等 YG 给下一批内容**：PU1.1 / PU1.2 价格与效果、NG 后续里程碑。挑战清单（C）、复制品（Rep）、自动化开关（Auto）、无限挑战（IC）已实装。
- **无限层还差 YG 一块**：IP 的用途（现只累计显示）；门槛已给（AM ≥ 1.79e308）。
- **NG 这条链还差 YG 两块**：① PU1.1 / PU1.2 的价格与效果（现为占位卡，`cost = Infinity`）；② 后续 NG 点里程碑档位（现只有 1 点这一档）。
- **Nerf1.2 已接上**：`ADL_infIPGain` 就是无限层的 IP 收益公式（`ADL_infGain` 转发）；无限重置与门槛均已实装，IP 用途仍待 YG。
- 目前 8 个层是 `type:"none"`，`ng` 已是 `type:"static"`；其余层拿到数值后按机制改成原生 `normal`/`static`/`prestige`。
- 骨架阶段的占位项（等 YG 给内容后替换）：`winText`、`changelog`。
- 旧项目的已知问题（NG 第 3 次卡住、PU2.x 无效果、C13 文本占位等）**不属于本项目**——重建后按 YG 新给的机制重新判定。

## 5. 与旧项目的关系

- 旧项目：`D:\wbdworkspace\LSP's-ADI-Tree`。
- 本项目：`D:\wbdworkspace\ADI-Tree-rebuild`。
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
12. **四类数量不要混用**（第 2.0 节）：价格只读 `pricePcs`、效果只读 `effPcs`、生产只读 `amt`；`pcs` 只用来定位"买到第几个"。
13. **手改 `pcs` 后必须 `updateBuyableTemp(layer)`**：`tmp[layer].buyables[id]` 里存的是算好的 cost/effect，不刷就还是旧等级的数（面板显示/判定都会滞后一档）。
14. **`buyBuyable` / `buyMaxBuyable` 不扣费**：引擎只 `run` 层里的 `buy`/`buyMax`，扣钱、加等级、`buyMax` 的循环数学都要自己写在层里。
15. **sim 用到新原生函数要补 shim**：`test/sim.js` 没有 `easyAccess.js`，`getBuyableAmount` / `setBuyableAmount` / `addBuyables` / `updateBuyableTemp` 已在 sandbox 里补过；再用别的原生函数（如 `canBuyBuyable`）记得照样补，否则 sim 直接 ReferenceError。
16. **运算顺序固定 + 不许再包函数**（第 2.0 节 / GLOSSARY 第 5 节）：任一值 = 一个函数 + 三段代码（加减 → 乘除 → 乘方），段内直接写表达式；别把变化项或单步运算抽成 `xxxBonus` / `xxxReduction` 这类子函数。升级效果同样三段。sim 有源码级自检，违规和缺三段标记都会报。
17. **有两条并行提交**（`a32740f` 主张②③干脆不设函数、公式处直算；`479d64c` 保留函数 + 三段式）。**最终采用后者**，并以 `` 发布；看到「②③ 不设函数」的说法属于废弃方案，以当前 `core.js` 为准。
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
