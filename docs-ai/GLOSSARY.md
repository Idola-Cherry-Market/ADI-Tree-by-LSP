# GLOSSARY.md · 命名唯一真相源

> **指代协议**：对话、代码注释、说明页、文档提到实体一律用这里的标准名。遇到「这个/那个/上面的」先复述成标准名再动手。
> 每个给三要素：**中文名 / 英文名 / 简称**。层 id、节点字母、`ADI_` 函数名与存档字段为兼容存档**不改名**，只统一中文显示名。
> 规则与公式细节见 `GAME-MECHANICS.md`；函数位置按名字 Ctrl+F `js/layers/core*.js`（按层拆分，段号映射见 `core.js` 文件头）；工程约定见 `AGENTS.md`。

## 1. 层（layer）

侧边栏层（`row:"side"`）：

| 中文名 | 英文名 | 简称 / id | 位置 | 说明 |
|---|---|---|---|---|
| 统计 | statistic | Stat / `stat` | 1 | 只读数据页（反物质 / 每秒产量 / 游玩时间），不参与计算 |
| QoL | Quality of Life | QoL / `auto` | 2 | 挑战解锁的开关（C1–C13 / IC1–IC8 / CC1–CC5，含 Continuum）；NG 不重置；层 id / 函数名 / 存档字段仍为 `auto` |
| 新游戏 | New Game | NG / `ng` | 3 | 重置层：清除 `stat`/`pu`/`ng`/`auto` 外一切，每次 +1 NG 点；重置/保留级别 99 |
| 永久升级 | Permanent Upgrade | PU / `pu` | 4 | 买断（PU0.1 / PU0.2 花反物质；PU1.1 花 1e85 IP；PU1.2 花 1e320 IP） |

树层（`row` / `displayRow` 从 0 起）：

| 中文名 | 英文名 | 简称 / id | 位置 | 说明 |
|---|---|---|---|---|
| 反物质 | Antimatter | AM / `a` | 0 / 0 | 主资源层，资源 = `player.points` |
| 挑战 | Challenge | C / `ch` | 0 / 1 | 普通挑战 C1–C13 |
| 连续 | Continuous | Ctn / `ctn` | 1 / 0 | 重置层：清 DS 及之前（保留 DB/TB/G），换 CP；4 个独立连续维度花 CP 买；NG2 前隐藏 |
| 连续挑战 | Continuous Challenge | CC / `cc` | 1 / 1 | Ctn 右侧 CC1–CC5（目标 A8D 数量）；保留级别 = I(6)，进出重置级别 = G(5)；NG2 显示 |
| 无限 | Infinity | I / `inf` | 2 / 0 | 重置层：清反物质层全部，**不动挑战层**，换 IP；I 重置会清 CP |
| 复制品 | Replicanti | Rep / `rep` | 2 / 1 | 资源 `player.rep.points`（初值 1）；每间隔秒 × 复制能力；倍率 `(lg(10+Rep))^3` 接进 ID |
| 无限挑战 | Infinity Challenge | IC / `ic` | 2 / 2 | IC1–IC8，目标 `1e(308×n²)` |
| 永恒 | Eternity | E / `e` | 3 / 0 | 重置层：清 I 及以下所有游戏层，换 EP；重置/保留级别 7（高于 I=6）；EP gain `9^(lg(IP)/300) × EU1.2 × EB1.1`、门槛 IP≥1e308；NG2 后显示 |
| 永恒研究 | Eternity Research | ER / `er` | 3 / 1 | 6×6 研究表 + 4 种 ET 购买项；研究效果待 YG 给定；NG2 显示 |
| 永恒挑战 | Eternity Challenge | EC / `ec` | 3 / 2 | E 右侧骨架占位层（内容待 YG 给定）；NG2 显示 |
| 时间膨胀 | Dilation | Dlt / `dlt` | 3 / 3 | E 右侧骨架占位层（内容待 YG 给定）；NG2 显示 |

约定：层一律写「标准名 + id」（如「反物质层（`a`）」）；顺序由 `position` 决定；连线由 `branches` 决定（纯视觉）。`a.branches` 为动态函数：NG1 时 `["ch","inf"]`（AM 直连 I），NG2 后 `["ch","ctn"]`；另有 `ctn → I/CC`、`inf → Rep/E`、`rep → IC`、`e → ER/EC/Dlt`。`inf` / `rep` / `ic` 在 NG1 前、`ctn` / `cc` / `e` / `er` / `ec` / `dlt` 在 NG2 前 `layerShown()` 返回 false。

- **连续层数 / 连续点数 CP**（Continuous Point）：ctn 层资源 `player.ctn.points`；CP gain = `(A8DeffPcs^0.5)^(A8DeffPcs^0.5) × CU1.1 × CU1.2 × EU1.1`，门槛 `A8DeffPcs > 1`。重置链 `AD/Tkspd — DS — Ctn — DB — TB — G — I`（高层清低层所有内容）。
- **连续维度 CD1–CD4**（Continuous Dimension）：虚数 `i` / 根号 2 / 自然对数 `e` / 圆周率 `π`；各自独立产出 `Continum` / `Square` / `exponent` / `circle`，都花 CP 买。价格/效果/产量照 AD 标准口径。

## 2. 挑战 / 里程碑 / 重置

- 挑战写 `C<n>`（普通）/ `IC<n>`（无限），禁写 `c13`、`13挑战`。
- 四种标注不可互换：`C[n]B`（完成奖励，永久）/ `C[n]C`（进行中限制）/ `IC[n]B` / `IC[n]C`。
- **NG 术语**：NG0 = 0 NG 点；NG1 = 1 NG 点且 NG 里程碑 1 达成；NG2 = 2 NG 点且 NG 里程碑 2 达成。
- **NG 里程碑**（NG Milestone）：1 NG 点与 2 NG 点两项，文本相同「解锁很多新的内容」；NG1 实际解锁 `inf`/`rep`/`ic` 显示、Nerf1.1 + Nerf1.2 + Nerf1.3 生效、PU1.1 / PU1.2 显示；NG2 解锁 Nerf2.1 / Nerf2.2 / Nerf2.3 / Nerf2.4，同时 Nerf1.3 失效。
- **A0D**（第 0 反物质维度）：PU1.1 解锁；数量存 `player.a.prod0`（≥1）；自产 = `数量^0.5 × 全体倍率^0.5`，不吃 Tickspeed；其数量乘进 Tickspeed 倍率。
- **重置级别 / 保留级别**（Reset Level / Keep Level）：级别 `AD/Tkspd=0 — DS=1 — Ctn=2 — DB=3 — TB=4 — G=5 — I=6 — E=7`；侧栏四层 `ng`/`pu`/`auto`(QoL)/`stat` 均为 **99**（不参与层级链）。各层级/机制初始保留级别 = 自己的重置级别；保留级别 R 表示不会被重置级别 ≤ R 的重置清除（**同级保留**，YG 2026-12-02）。判定 `ADI_isResetBy(id, resetLevel) = resetLevel > ADI_keepLevel(id)`。Ctn 保留级别可被里程碑实时提升（100 CP → TB(4)，1e10 CP → G(5)，按当前 CP 判定）；DB 可由 C10B → TB(4)、inf 里程碑1（DB≥75）→ G(5)；TB 可由 C12B → G(5)。
- **Ctn 升级**：5 个 CBuyable（CtnB1.1–5.1，buyable 21–25）+ 10 个 CU（CU1.1/1.2 … 5.1/5.2，upgrade 11–20），价格与效果见 `GAME-MECHANICS.md §3.1`；消耗资源按组：组1 CP、组2 Continum、组3 Square、组4 exponent、组5 circle。CBuyable 花对应资源、价格随购买数增长；CU 固定价一次性买断。`effPcs` 口径同通用规则。
- **连续次数**（Continuous Times / CT）：`player.ctn.times`，初值 1；连续重置时获得（本次 = `1 × CU2.1效果`），保留级别 = Ctn(2)（本层累加，DB 及以上清）。
- **无限次数**（Infinity Times / IT）：`player.inf.times`，保留级别 = I(6)（I 重置累加、E/NG 清）。
- **永恒次数**（Eternity Times / ET）：`player.e.times`，初值 0；E 重置 +1（本层累加），保留级别 = E(7)（只有 NG 清回 0）。三种次数的保留级别均与所属层级相同。
- **时间维度 / 时间碎片 / 永恒定理**（Time Dimensions / Time Shards / Eternity Theorem）：TD1–TD8 在 E 主页，花 EP 购买，链式生产 `TD8→…→TD1→碎片`；碎片给 Tickspeed 效果 pcs `+7×(lg(10+TS))^0.85`（0 碎片不加成）。永恒定理 ET 是 ER 主页 6×6 永恒研究的货币，可由 AM/IP/CP/EP 四种购买项获得，研究效果待定。

| 中文名 | 英文名 | 简称 | 层 | 清什么（口径级） | 收益 / 花费 |
|---|---|---|---|---|---|
| 维度献祭 | Dimensional Sacrifice | DS | `a` | A1D–A7D 生产累积（购买次数保留，A8D 不动） | `DSMult = (log10(A1D数量)÷7)^2`，只乘 A8D；`dsCount` 只在 IC2C 自动献祭间隔有用 |
| 维度提升 | Dimension Boost | DB | `a` | 所有维度（次数+累积）、Tkspd、反物质归 0、DS 归 1；保留 DB/TB/G 次数与 dsCount | 花 A8D；`DBMult = 3^effPcs`，乘所有维度 |
| 计数频率强化 | Tickspeed Boost | TB | `a` | DB 及之前一切（次数+累积、Tkspd、DS、DB、反物质归 0）；保留 TB/星系/献祭次数 | 花 A8D；效果加在 Tkspd 有效购买数：`4×TB + 10×TB^0.75`；NG1 解锁；被星系重置 |
| 星系 | Galaxy | G | `a` | 所有维度、Tkspd、DS 归 1、DB 归 0、TB 归 0、反物质归 0 | 花 A8D；只抬 Tkspd 底数 `Geffect1/2` |
| 保底 | Anti-stall | — | `a` | 不重置 | 没有 A1D 又买不起时，反物质补到 1 个 A1D 的价格 |
| 新游戏 | New Game | NG | `ng` | 除 `stat`/`pu`/`ng`/`auto` 外所有层 | 每次 +1 NG 点 |
| 无限 | Infinity | I | `inf` | 反物质层全部（次数+累积、Tkspd、DS、DB、星系、反物质归 0）；不动挑战层 | 门槛 AM ≥ 1.79e308；得 IP |

约定：「清什么」写到口径一级（清数量 / 清购买次数 / 清点数），收益写明乘在谁身上（DS 只乘 A8Dmult）。

### 2.1 永久升级（PU）

| 编号 | 名称 | 价格 | 效果 |
|---|---|---|---|
| PU0.1 | 维度自强 | 1e69 反物质 | 所有维度倍率 ×`(1 + 0.25×自己effPcs)^2 × (1 + 0.1×同种维度总有效购买数)` |
| PU0.2 | 历史之力 | 1.79e308 反物质 | 所有反物质维度倍率 ×`(log10(历史最高反物质))^0.75`，显示在按钮上 |
| PU1.1 | 第零维度 | 1e85 IP | 解锁 A0D：自产 `数量^0.5 × 全体倍率^0.5`、不吃 Ts，数量 ×进 Ts 倍率；NG1 后显示 |
| PU1.2 | Tickspeed MultpP | 1e320 IP | 1 NG 点后显示，花 `player.inf.points`；Tickspeed MultpP 加值 = `0.01×已购 PU 数量` |

- 显示名（YG 2026-11-27 重编号）：PU0.1 / PU0.2 / PU1.1 / PU1.2（原称 PU1.1 / PU1.2 / PU2.1 / PU2.2）。**存档 id 与函数名不改**：id `11`=PU0.1、`12`=PU0.2、`21`=PU1.1、`22`=PU1.2；`ADI_pu11Mult` 仍是 PU0.1、`ADI_pu12Effect`/`ADI_pu12Mult` 仍是 PU0.2。
- 买断制，任何重置都不清 `player.pu.upgrades`；PU0.1/PU0.2 花反物质（`currencyInternalName: "points"`），PU1.1 / PU1.2 花 IP（`currencyInternalName: "points"` + `currencyLayer: "inf"`，即 `player.inf.points`）。
- **NG 门槛口径**：已购买 PU 数 ≥ 需求数；需求按 NG 次数逐档指定 `[2, 4, 6, 9]`（索引 = 已完成 NG 次数，表尾沿用至 YG 给下一档）；四个 PU 均已定价（含 PU1.2 的 1e320 IP）。

### 2.2 削弱（Nerf）

| 编号 | 生效条件 | 对象 / 公式 |
|---|---|---|
| Nerf1.1 | 1 NG 点里程碑 | AD Basecost ×`(5×2^序号)^(NG点)`（`ADI_nerf11Mult(i)`）；Tkspd Basecost ×`3^(NG点)`（`ADI_nerf11TsMult()`）；未达成 ×1 |
| Nerf1.2 | 1 NG 点里程碑（NG=0 自动退化为原式） | IP gain = `10^(log10(当前反物质) ÷ (300+20×NG点^2))`（`ADI_infIPGain()`） |
| Nerf1.3 | 仅 NG1 生效 | 星系（id33）：**价格购买数 ×1.11**（`ADI_pricePcs`，作用于 pricePcs）；NG2 起因 Nerf2.1 而失效（不叠加） |
| Nerf2.1 | NG2 里程碑 | **所有 buyable**：`effPcs ÷ (1+0.025×NG点)`、`pricePcs × (1+0.025×NG点)`（`ADI_effPcs` / `ADI_pricePcs` 乘除段）；NG1 时不生效 |
| Nerf2.2 | NG2 里程碑 | **AD/ID/CD/Ts/TD 共 29 项**：`Startcost' = (Startcost×5)^1.25`、`Basecost' = (Basecost×49)^1.1`，挑战因子/Nerf1.1 先进乘方；`ADI_nerf22Start()` / `ADI_nerf22Base()` |
| Nerf2.3 | NG2 里程碑 | **AD / Ts / A0D 最终倍率** `^(1/(1+0.04×NG点))`；`ADI_nerf23Exp()`，AD 在 `ADI_dimMult()`、Ts 在 `ADI_tsMult()`、A0D 在 `ADI_a0Mult()` 乘方步 |
| Nerf2.4 | NG2 里程碑 | 所有 ID 的 MultpP `÷2.5`；`ADI_nerf24IdMultpP()` |

**Continuum**（QoL 开关 `player.adiContinuumOn`，默认关、跨重置保留）：仅 A1D–A8D / Tickspeed；由当前 AM 反解价格曲线得真实 pcs，`effPcs` 取 `max(已购, continuum)`；价格与购买数仍走整数 pcs，A0D 不参与。QoL 页 clickable 200 切换。

Nerf 编号与 PU 不同源（`Nerf1.1` ≠ `PU1.1`）。公式由 YG 给，只改 core.js 对应函数体并接进目标公式。

## 3. 资源

| 中文名 | 英文名 | 简称 | 存档字段 | 说明 |
|---|---|---|---|---|
| 反物质 | Antimatter | AM | `player.points` | A1D 生产 |
| 反物质维度 | Antimatter Dimension | A1D–A8D | 购买次数 `player.a.buyables[11–24]`；生产累积 `player.a.prod1…prod8` | 数量现算 = effPcs + 生产累积，不单独存；A1D→AM，A(n)D→A(n−1)D |
| 计数频率 | Tickspeed | Tkspd | `player.a.buyables[31]` | 8 个维度产量都乘它 |
| 计数频率强化 | Tickspeed Boost | TB | `player.a.buyables[34]` | 无 MultpP；把 Tkspd 有效购买数加 `4×TB + 10×TB^0.75` |
| 新游戏点 | New Game Point | NG | `player.ng.points`（`type:"static"`） | 每次 NG +1，永不减少 |
| 无限点数 | Infinity Point | IP | `player.inf.points` | 无限重置产物；NG 会清（层级链 NG > I > AM） |
| 无限维度 | Infinity Dimension | ID1–ID8 | 生产累积 `player.inf.idAmt1…idAmt8`；购买次数 `player.inf.buyables[21–28]` | 花 IP；链式产 Infinity Power；产量 = amt × IDmult |
| Infinity Power | Infinity Power | IPW / power | `player.inf.power` | ADMult ×`max(1,power)^2.5`（IC7C 指数 ÷5 → ^0.5）；无限重置清零 |
| 无限升级 | Infinity Buyable | IPB1.1–1.4 | `player.inf.buyables[11–14]` | 花 IP；改 DBMult / ADMult 底数 / IP gain |
| 无限升级 | Infinity Upgrade | IU1.1–3.3 | `player.inf.upgrades[11–19]` | 固定 IP 价一次性买断；9 项效果见 `GAME-MECHANICS.md` §5 |
| 无限次数 | Infinity Times | IT | `player.inf.times` | 每次无限重置 +1；IU2.1 输入，IU3.3 每秒 +1%；NG 重置清零 |

**IP（无限点数）/ IT（无限次数）/ IPW（无限力量）是三个不同资源；C13（普通挑战）≠ IC3（无限挑战）。**

- **ADMult（反物质维度倍率）**（YG 2026-12-02 定）：今后一律指 **A0D~A8D 共 9 个反物质维度**的倍率统称，不再仅指 A1D–A8D。其中 A1D–A8D 走各自 `ADI_A<n>Dmult()`（`MultpP^effPcs × …`），A0D 走 `ADI_a0Mult()`（全体项 ^0.5 的专属公式）；两者公式不同但都叫 ADMult。文本写「ADMult」时范围含 A0D，写「A1D–A8D 倍率」才排除 A0D。

## 4. 四类数量（最高优先级口径）

| # | 中文名 | 英文名 | 简称 | 用途（只在这一处用） |
|---|---|---|---|---|
| ① | 购买次数 | purchase (count) | `pcs` | 只表示买到第几个，不直接进价格/效果公式 |
| ② | 有效购买数 | effective purchase | `effPcs` | 效果计算（效果公式只认它） |
| ③ | 价格购买数 | price purchase | `pricePcs` | 价格增长（价格公式只认它） |
| ④ | 数量 | amount | `amt` | 维度生产（生产公式只认它） |

初始 `effPcs = pricePcs = pcs`；②③ 只允许在 `ADI_effPcs` / `ADI_pricePcs` 一个函数体内改，变化项不再包子函数；④ 不是 buyable 等级，各层自存。禁写 `数量^pcs`、`价格用 effPcs`、`效果用 amt`，也不许用裸词「数量」指代其中任何一个。

## 5. 运算顺序与「不许再包函数」

顺序固定：**加减 → 乘除 → 乘方**。

- **有底数的幂一律写在乘除处**（底数/指数是常量、函数或变量都算）：`MultpP^effPcs`、`Basecost^pricePcs`、`3^effPcs`、`1.01^G`、`10×TB^0.75`、`(log10÷7)^2`、`10^(…)`。
- **乘方处只放「无底数、对最终结果生效」的幂**（`v = 整体.pow(x)`）——本项目暂无，所有「第三步：乘方」都是空的。
- 幂只是某个加数的内部构成时归**加减**处（DB / G / TB 价格里的 `(Scalebase×pricePcs)^2`）。
- 一个值 = 一个函数 + 三段代码；允许自造 `effPcs` / `pricePcs` / 升级效果这类「值」函数，**不允许**把变化项或单步运算再包成子函数（如 `ADI_effPcsBonus` 已按此原则删除）。仅当中间量被多处复用（如 DB 效果）才抽函数。
- sim 有源码级自检：扫「第三步：乘方」标记，其后函数体不得出现 `.pow(`。
