# GLOSSARY.md · 命名唯一真相源

> 本文件是**指代协议**：任何人在对话、代码注释、说明页、文档里提到某个实体，都必须用这里的标准名。
> 遇到「这个/那个/上面的/之前那个」等模糊指代，**先复述成标准名并确认，再动手**。
> 每个实体必须给三要素：**中文名 / 英文名 / 简称**。

## 0. 状态

**v0.1.24：9 个层已全部登记**（侧边栏 4 + 树 5）。反物质层 `a` 的机制基本成型（8 维 / Tkspd / DS / DB / 星系 G / 保底 / 测试倍速），
永久升级 `pu` 有 PU1.1 / PU1.2 两个买断项（见 2.2），新游戏 `ng` 已实装（每次 +1 NG 点、只保留 stat/pu/ng，见 2.1）。
挑战 `ch`、无限 `inf`、复制品 `rep`、无限挑战 `ic`、自动化 `auto` 仍是占位页。

## 1. 层（layer）

### 1.1 侧边栏层（`row:"side"`，不挂树上）

| 中文名 | 英文名 | 简称 / 层 id | 侧边栏位置 | 说明 |
|---|---|---|---|---|
| 统计 | statistic | Stat / `stat` | 1 | 只读数据页（反物质 / 每秒产量 / 游玩时间），不参与计算 |
| 自动化 | Automation | Auto / `auto` | 2 | 自动化开关入口，内容待定 |
| 新游戏 | New Game | NG / `ng` | 3 | 重置层：清掉除 stat/pu/ng 以外的一切，每次 +1 NG 点（见 2.1） |
| 永久升级 | Permanent Upgrade | PU / `pu` | 4 | 花反物质买断的永久升级（PU1.1 / PU1.2，见 2.2） |

### 1.2 树层（`row` / `displayRow` 从 0 起）

| 中文名 | 英文名 | 简称 / 层 id | 树位置（displayRow / position） | 说明 |
|---|---|---|---|---|
| 反物质 | Antimatter | AM / `a` | 0 / 0 | 主资源层，资源 = `player.points` |
| 挑战 | Challenge | C / `ch` | 0 / 1 | 普通挑战层 `C1`…，机制待定 |
| 无限 | Infinity | I / `inf` | 1 / 0 | 重置层：清反物质层（AM）全部内容、**不动挑战层**，换 IP（见 2.1） |
| 复制品 | Replicanti | Rep / `rep` | 1 / 1 | 复制品层，机制待定 |
| 无限挑战 | Infinity Challenge | IC / `ic` | 1 / 2 | 无限挑战层 `IC1`…，机制待定 |

约定：
- 对话里说层一律「标准名 + id」，如「反物质层（`a`）」「挑战层（`ch`）」，不写裸 `a`、`ch` 当名词用。
- 层 id、节点字母一经确定**不改名**（存档字段与兼容性绑定）；改显示名只改 `name`。
- 侧边栏层的顺序由 `position` 决定（1→4）；树层的横排位置同样由 `position` 决定（0 起）。
- 树连线由 `branches` 决定（纯视觉）：当前 `a → C / I`、`inf → Rep`、`rep → IC`。
- **显示条件（v0.1.25）**：`inf` / `rep` / `ic` 三层在 **1 NG 点里程碑**达成前 `layerShown()` 返回 false（树上看不见、点不进去）；
  `stat` / `auto` / `ng` / `pu` / `a` / `ch` 始终显示。

## 2. 挑战 / 里程碑

| 中文名 | 英文名 | 简称 | 所属层 | 说明 |
|---|---|---|---|---|
| NG 里程碑 1 | NG Milestone 1 | NG1 | 新游戏 `ng` | 达成条件 **1 NG 点**；解锁：无限 / 复制品 / 无限挑战 三层显示、Nerf1.1 + Nerf1.2 生效、PU2.1 + PU2.2 显示 |

约定：
- 挑战用 `C<n>`（普通挑战）/ `IC<n>`（无限挑战），**不许写** `c13`、`13挑战` 这类混用形式。
- 效果标注四者不可互换：`C[n]B`（完成奖励，永久）/ `C[n]C`（进行中限制）/ `IC[n]B` / `IC[n]C`。

### 2.1 重置（reset）

| 中文名 | 英文名 | 简称 | 所属层 | 清什么 | 收益 / 花费 |
|---|---|---|---|---|---|
| 维度献祭 | Dimensional Sacrifice | DS | 反物质 `a` | A1D–A7D 的**生产累积**（购买次数保留，数量降到 effPcs） | `DSMult = (log10(A1D数量) ÷ 10)^2`，乘在 A8D 倍率上 |
| 维度提升 | Dimension Boost | DB | 反物质 `a` | 所有维度（购买次数+生产累积）、Tkspd、反物质（归 0）、DSMult（归 1） | 花费 **A8D**；`DBMult = 2.5^effpcs`，乘在**所有**维度倍率上 |
| 计数频率强化 | Tickspeed Boost | TB | 反物质 `a` | **DB 及 DB 之前的一切**：维度（购买次数+生产累积）、Tkspd、DS、DB 次数、反物质归 0；保留 TB 自己、星系、献祭次数 | 花费 **A8D**；`TBcost = 2 + 2×costpcs + (1 + 0.1×costpcs)^2`；效果加在 **Tkspd 有效购买数**上：第一效果 `8×TB`、第二效果 `20×TB^0.5`；**NG1 解锁**；被星系重置 |
| 星系 | Galaxy | G | 反物质 `a` | 所有维度、Tkspd、DS（归 1）、DB（归 0）、**TB（归 0）**、反物质（归 0） | 花费 **A8D**；`Geffect1 = 0.01×G^1.25`、`Geffect2 = 1.01^G`，只抬 Tkspd 底数（无 MultpP） |
| 保底 | Anti-stall | — | 反物质 `a` | 不重置 | 没有 A1D 又买不起 A1D 时，把反物质补到 1 个 A1D 的价格 |
| 新游戏 | New Game | NG | 新游戏 `ng` | **除 stat / pu / ng 以外的所有层**：反物质层全部内容（维度购买次数+生产累积、Tkspd、DS、DB、星系、反物质归 0）、挑战、无限、复制品、无限挑战、自动化 | 不花资源；每次 **+1 NG 点** |
| 无限 | Infinity | I | 无限 `inf` | 反物质层（`a`）的**全部内容**（维度购买次数 + 生产累积、Tkspd、DS、DB、星系、反物质归 0）；**不重置挑战层**，其余层也不动 | 不花资源；得 IP = `10^(log10(当前反物质) ÷ (300 + 20 × NG点))` |

约定：
- 重置的「清什么」必须写到口径一级（清数量 / 清购买次数 / 清点数），不许只写「清空该维度」。
- 重置收益要写明乘在谁身上（DS 只乘 A8Dmult，不是全层产量）。

### 2.2 永久升级（PU）

| 编号 | 名称 | 价格 | 效果 |
|---|---|---|---|
| PU0.1 | 维度自强 | 1e67 反物质 | 所有维度的倍率 ×(1 + 0.2 × **自己的** effpcs)^2 × (1 + 0.05 × **同种维度的总有效购买数**)（目前 = A1D–A8D 的 effpcs 之和） |
| PU0.2 | 历史之力 | 1.79e308 反物质 | 所有反物质维度的倍率 × (log10(历史最高反物质))^0.5，倍率显示在按钮上 |
| PU1.1 | （待 YG 定） | （待定） | 效果待 YG 给定；**1 NG 点里程碑后显示**（现在卡片是占位，价格待定 → 不可购买） |
| PU1.2 | （待 YG 定） | （待定） | 同上 |

约定：
- **显示名（YG 2026-11-27 重新编号）**：`PU0.1` / `PU0.2` / `PU1.1` / `PU1.2`（原称 PU1.1 / PU1.2 / PU2.1 / PU2.2）。
- **存档 id 与函数名不改**：id `11` = PU0.1、`12` = PU0.2、`21` = PU1.1、`22` = PU1.2；
  效果函数仍是 `ADL_pu11Mult`（= PU0.1）/ `ADL_pu12Effect` / `ADL_pu12Mult`（= PU0.2）——历史命名，勿按新编号去改，会牵连 8 个维度倍率与存档。
  显示名统一走 `ADL_puDisplayName(id)`。
- 买断制：买一次永久生效；DB / 星系 / 新游戏 NG 都不清 `player.pu.upgrades`。
- 花费走引擎原生 `currencyInternalName: "points"`（反物质），价格本身会被重置掉，效果不会。
- **NG 门槛口径**：NG 要求「已购买当前所有 PU」= 当前**已显示且已定价**的 PU（价格待定的 PU1.x 用 `cost = Infinity` 表示，不参与门槛，否则会死锁）。

### 2.3 削弱（Nerf）

| 编号 | 生效条件 | 削弱对象 / 效果 |
|---|---|---|
| Nerf1.1 | **1 NG 点里程碑** | **AD 的 Basecost 变大**：`Basecost' = Basecost × (2 + 序号²)^(1 + NG点)`，序号 = 维度序号（A1D = 1 … A8D = 8）。取值为 `ADL_nerf11Mult(i)`，被 8 个 `ADL_A<n>Dcost` 各乘一次；未达成里程碑 = ×1（价格不变） |
| Nerf1.2 | **1 NG 点里程碑**（NG = 0 时公式自动退化为原式） | **降低 IP 获取**：`IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))`。取值为 `ADL_infIPGain()`；⚠️ 无限层（`inf`）尚未实装，此函数暂无调用点 |

约定：Nerf 是「NG 解锁的削弱」，编号与 PU 不同源（`Nerf1.1` 与 `PU1.1` 是两套）。削弱对象与公式由 YG 给，实现时只改 core.js 对应函数体 + 把结果接进目标公式。
- **永久统计项**（不属于任何层，`layerDataReset` 碰不到，永远不重置）：
  `player.timePlayed`（游玩时间）、`player.maxPoints`（历史最高反物质，由 `addedPlayerData` 建字段）。

## 3. 资源

| 中文名 | 英文名 | 简称 | 存档字段 | 说明 |
|---|---|---|---|---|
| 反物质 | Antimatter | AM | `player.points`（主资源） | A1D 生产 |
| 反物质维度 | Antimatter Dimension | A1D–A8D | 数量 `player.a.amt1…amt8`；购买次数 `player.a.buyables[11–24]` | A1D→反物质，A(n)D→A(n−1)D |
| 计数频率 | Tickspeed | Tkspd | `player.a.buyables[31]` | 8 个维度的产量都乘它 |
| 计数频率强化 | Tickspeed Boost | TB | `player.a.buyables[34]` | 不产出、没有 MultpP；效果把 Tkspd 的**有效购买数**加上 `8×TB + 20×TB^0.5` |
| 新游戏点 | New Game Point | NG | `player.ng.ngPoints` | NG 重置的产物，每次 +1；**永不减少**（用途待 YG 给定） |
| 无限点数 | Infinity Point | IP | `player.inf.points` | 无限重置的产物 = `10^(log10(当前反物质) ÷ (300+20×NG点))`；**NG 会清掉**（层级链 NG > I > AM）；用途待 YG 给定 |

约定：
- 简称不得跨实体混用。
- 说「数量」时必须指明是哪一类——本项目的数量有四类，见 3.1，不许只说「数量」不谈口径。

### 3.1 四类数量（YG 2026-11-27 定，最高优先级口径）

| # | 中文名 | 英文名 | 简称 | 存档位置 | 用途（只在这一处用） | 取值函数 |
|---|---|---|---|---|---|---|
| ① | 购买次数 | purchase (count) | `pcs` | `player[layer].buyables[id]` | 只表示「买到第几个」，不直接进价格/效果公式 | `ADL_pcs(layer, id)` |
| ② | 有效购买数 | effective purchase | `effPcs` | 派生（pcs + 增益） | **升级 / 效果计算**（效果公式只认它） | `ADL_effPcs(layer, id)` |
| ③ | 价格购买数 | price purchase | `pricePcs` | 派生（pcs − 减项） | **价格增长**（价格公式只认它） | `ADL_pricePcs(layer, id)` |
| ④ | 数量 | amount | `amt` | **派生**：有效购买数 + 生产累积（`player.a.prod1…`） | **维度生产**（生产公式只认它） | `ADL_dimAmt(i)` |

- **初始状态**：`effPcs = pcs`、`pricePcs = pcs`；`amt` 由生产累积（起始值由 YG 定）。
- **变化来源**：以后会有「增加有效购买数」的效果（只动 `effPcs`）和「降低价格购买数」的效果（只动 `pricePcs`）；`pcs` 本身只由购买/重置改变。
- **唯一实现点**：②③ 允许自造函数（`ADL_effPcs` / `ADL_pricePcs`）；但**变化项不许再包函数**——加减乘除乘方直接写在函数体里，按固定三段顺序（见第 5 节）。不许在各调用点另算。
- **写公式时必须标口径**：说明页里写 `价格 = start × base^pricePcs × …`、`效果 = …^effPcs`、`产量 = amt × …`。
- **禁写**：`数量^pcs`、`价格用 effPcs`、`效果用 amt` 这类跨口径写法；也不许用「数量」这个裸词指代其中任何一个。
- **TMT 原生对应（查过引擎，别再手写）**：
  | 要做的事 | 原生函数 / 字段 | 文件 |
  |---|---|---|
  | 读 ① `pcs` | `getBuyableAmount(layer, id)` | `js/utils/easyAccess.js` |
  | 写 ① `pcs` | `setBuyableAmount(layer, id, amt)` / `addBuyables(layer, id, amt)` | `js/utils/easyAccess.js` |
  | 写完刷效果缓存 | `updateBuyableTemp(layer)`（不刷的话 `tmp` 里还是旧等级算出的效果） | `js/technical/temp.js` |
  | 读购买项效果 | `buyableEffect(layer, id)`（读 `tmp` 里算好的 effect） | `js/utils/easyAccess.js` |
  | 能不能买 | `canBuyBuyable(layer, id)`（层级 + `canAfford` 钩子 + `purchaseLimit` + 未停用） | `js/utils.js` |
  | 买一次 / 买满 | `buyBuyable` / `buyMaxBuyable` —— **只转发层里的 `buy()` / `buyMax()`，不代扣费、没有买满数学** | `js/utils.js` |
  | 等级上限 | 购买项的 `purchaseLimit` 字段（默认 `Infinity`） | `js/technical/layerSupport.js` |
  | 价格/效果里取等级 | `cost(x)` / `effect(x)` 不传参时 `x` 自动 = 当前 `pcs`（`setupBuyables` 注入） | `js/technical/temp.js` |
  - 结论：① 用原生读写；②③ 引擎没有等价物，是本项目唯一自造的部分（变化直接写在这两个函数体内）；④ 数量不是 buyable 等级，**不能塞进 `buyables` 字段**，各层自存。

## 4. 函数

| 函数名 | 用途 | 所在文件 |
|---|---|---|
| `ADL_pcs(layer, id)` | ① 购买次数（走原生 `getBuyableAmount`） | `js/layers/core.js` |
| `ADL_effPcs(layer, id)` | ② 有效购买数（pcs 起算，三段顺序） | `js/layers/core.js` |
| `ADL_pricePcs(layer, id)` | ③ 价格购买数（pcs 起算，三段顺序） | `js/layers/core.js` |
| `ADL_dimAmt(i)` | ④ 维度数量 = effPcs + 生产累积 | `js/layers/core.js` |
| `ADL_dimProd(i)` / `ADL_dimMult(i)` / `ADL_dimCost(i)` | 维度产量 / 倍率 / 价格（i = 1…8，转发到各自的单列函数） | `js/layers/core.js` |
| `ADL_dsMult()` | 当前生效的献祭倍率（上次 DS 拿到的值，初值 1） | `js/layers/core.js` |
| `ADL_dsMultGain()` | 本次献祭可得倍率 = `(log10(A1D数量) ÷ 10)^2` | `js/layers/core.js` |
| `ADL_canSacrifice()` / `ADL_doSacrifice()` | 献祭条件（有 A8D 且倍率更高）/ 执行献祭 | `js/layers/core.js` |
| `ADL_ngPoints()` | NG 点（读 `player.ng.ngPoints`） | `js/layers/core.js` |
| `ADL_ngResetLayers()` | NG 要清哪些层（所有层 − stat/pu/ng − 树页） | `js/layers/core.js` |
| `ADL_canNG()` | NG 重置门槛（当前无条件） | `js/layers/core.js` |
| `ADL_doNGReset()` | 执行 NG 重置：NG 点 +1 → 逐层 `layerDataReset` → 反物质归 0 | `js/layers/core.js` |
| `ADL_ngMilestone1()` | 是否达成「1 NG 点」里程碑（= NG 点 ≥ 1） | `js/layers/core.js` |
| `ADL_puGateIds()` / `ADL_ngMissingPUs()` | NG 门槛要买哪些 PU / 还差哪些 | `js/layers/core.js` |
| `ADL_nerf11Mult(i)` | Nerf1.1 倍率 = `(2 + 序号²)^(1 + NG点)`（未达 1 NG 点里程碑 = ×1） | `js/layers/core.js` |
| `ADL_infPoints()` | IP（无限点数，读 `player.inf.points`） | `js/layers/core.js` |
| `ADL_infGain()` | 本次无限可得 IP（= `ADL_infIPGain()`） | `js/layers/core.js` |
| `ADL_canInf()` | 无限门槛（当前无条件） | `js/layers/core.js` |
| `ADL_doInfReset()` | 执行无限重置：`layerDataReset("a")` + 反物质归 0 → IP 入账 | `js/layers/core.js` |
| `ADL_tbCost()` | TB 价格 = `2 + 2×costpcs + (1 + 0.1×costpcs)^2` | `js/layers/core.js` |
| `ADL_tbEff1()` / `ADL_tbEff2()` / `ADL_tbEffect()` | TB 第一效果 `8×TB` / 第二效果 `20×TB^0.5` / 两者之和（按钮显示的就是它） | `js/layers/core.js` |
| `ADL_tsEffPcs()` | Tkspd 的效果指数 = 自己的 effPcs + TB 总效果 | `js/layers/core.js` |
| `ADL_canBuyTB()` / `ADL_buyTB()` / `ADL_doTBReset()` | TB 判定（NG1 解锁 + A8D 够）/ 购买 / 重置（DB 及之前） | `js/layers/core.js` |

约定：
- 一律写全名（如 `ADL_dimMult(i)`），不说「那个倍率函数」。
- 函数名沿用 `ADL_` 前缀，一个公式只在一个函数里实现。

## 5. 运算顺序与「不许再包函数」（YG 2026-11-27 定）

**顺序**：先加减 → 后乘除 → 最后乘方。除非 YG 对某条公式另有说明，一律按此顺序。

**「乘方」步到底指什么（YG 2026-11-28 两次澄清，最终口径）**：

- **乘方步只有一种情形：对「整个最终结果」再乘方**（`v = 某整体.pow(x)`）。当前项目**没有任何公式属于这一类**，所以乘方步全部为空。
- **来源倍率的幂属于「乘除」**：`MultpP` 是"来源于维度有效购买数的倍率"，`ADMult` 是它与其他倍率相乘的结果，
  所以 `MultpP^effpcs` 是**因子的幂**，写在乘除步；`Tkspd_upg_effect^effpcs` 同理。
- **乘除只作用于某个加减来源时写在加减处**；乘方作用于某个乘除来源时写在乘除处（来源还在加减里就继续下放到加减处）。

### 5.1 作用域归位（YG 2026-11-28）

三段是**由内向外**的层次：加减在最里、乘除在中间、乘方在最外。一条运算要放在**它所作用的那个来源所在的层**：

| 情形 | 放哪 |
|---|---|
| 乘除**只作用于某个加减来源**（某个加数的内部构成） | **加减**处 |
| 乘方**作用于某个乘除来源**（某个因子的幂） | **乘除**处（该因子还在加减里就下放到**加减**处） |
| **对整个最终结果的乘方** | 才留在**乘方**处 |

本项目现状（乘方步全部为空）：

| 公式 | 归位 |
|---|---|
| `A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs÷5)^1.7)` | 两条幂都是因子幂 → **乘除** |
| `ADMult = MultpP^effpcs × DBMult × PU…` | `MultpP^effpcs` 是因子幂 → **乘除**；其余倍率同在乘除 |
| `Tkspd 效果 = Tkspd_upg_effect^effpcs` | 因子幂 → **乘除** |
| `TB 第二效果 = 20 × TB^0.5`、`Geffect1 = 0.01 × G^1.25` | 因子幂 + 系数 → **乘除** |
| `PU0.1 = (1 + 0.2×effpcs)^2 × (1 + 0.05×总)` | `(…)²` 因子幂 → **乘除**；`0.2×effpcs` 是加数内部 → **加减** |
| `DBMult = 2.5^effpcs`、`Geffect2 = 1.01^G`、`DS = (log10÷10)^2`、`PU0.2 = (log10)^0.5`、`IP = 10^(…)` | 整个返回值就是幂 → 目前也按**乘方**步写（待 YG 决定是否一并下放） |

sim 的写法自检守住：`ADL_A<n>Dmult` 里 `.pow(` 只能一次且必须是 `_MultpP.pow(effpcs)`；
价格 / `ADL_pu11Mult` / `ADL_tbEff2` / `ADL_geffect1` / 8 个 `ADMult` / `ADL_tsMult` 的"第三步"里不得出现幂运算。

**写法**：一个值的计算 = **一个函数 + 三段代码**，段内直接写表达式：

```js
function ADL_xxx(...) {
	let v = 起点
	// 第一步：加减
	// 第二步：乘除
	// 第三步：乘方
	return v
}
```

- **允许**自造函数：`effPcs` / `pricePcs` / 各升级效果这类"值"本身。
- **不允许**：把变化项、单步加减乘除、乘方再包成子函数（如 `ADL_effPcsBonus`、`ADL_pricePcsReduction` 已按此原则删除）。
- **升级同样适用**：升级效果的计算也按 加减 → 乘除 → 乘方 三段写在一个函数里。
- 例外：YG 明确说某个中间量要独立命名/复用（如「DB 效果」被多处引用）才抽函数；否则一律内联。

## 6. 机制效果命名（仅在 YG 要求复用时使用）

被多个公式共用的中间量才抽成命名函数（如「DB 效果」「星系第一效果」），说明页与代码共用同一名字，避免同一条公式在两处写法不同。**单独的运算步骤不算共用中间量**，不抽函数（见第 5 节）。
