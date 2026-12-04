# GAME-MECHANICS.md · 游戏规则与公式（v0.2.71）

> 只讲**游戏怎么算**。实现真相在 `js/layers/core*.js`（按层拆分，段号映射见 `core.js` 文件头）；改数值/公式后同步 `ui-text.js` 说明页与本文件。
> 命名/简称见 `GLOSSARY.md`；工程约定见 `AGENTS.md`；引擎能力见 `TMT-functions.md`。

## 1. 四类数量口径

| 口径 | 用途（只在这一处用） | 实现 |
|---|---|---|
| `pcs` | 只表示买到第几个，**不进公式** | `ADI_pcs(layer,id)` |
| `effPcs` | 效果公式只认它 | `ADI_effPcs` = pcs + 增益 |
| `pricePcs` | 价格公式只认它 | `ADI_pricePcs` = pcs − 减项 |
| `amt` | 生产公式只认它 | 各层自存字段（如 `player.a.prodN`） |

初始 `effPcs = pricePcs = pcs`；2 NG 点后 Nerf2.1 让 `effPcs ÷ (1+0.025×NG点)`、`pricePcs × (1+0.025×NG点)`（对所有层 buyable 通用）。每个值 = **一个函数 + 三段**：加减 → 乘除 → 乘方；变化项直接写在函数体里，不再包子函数。有底数的幂（底数/指数为常量、函数或变量）归**乘除**；属于某加数内部构成的幂归**加减**；只有"无底数、作用于最终结果"的幂归**乘方**——本项目暂无，乘方步全空。写公式必须标口径（`价格 = …^pricePcs`、`效果 = …^effPcs`、`产量 = amt × …`），禁写裸「数量」。

## 2. 反物质层 `a`

链：A1D 产反物质；A(n)D 产 A(n−1)D（n=2…8）。
**ADMult 口径**（YG 2026-12-02）：一律指 A0D~A8D（9 维）倍率统称；A1D–A8D 各自 `ADMult = MultpP^effPcs × …`，A0D 走专属 `ADI_a0Mult()`（^0.5），两者公式不同但都叫 ADMult。
`A1D–A8D 的 ADMult = MultpP^effPcs`；**产量 = 数量 × ADMult × Tkspd**（A1D–A8D；A0D 自产不吃 Tkspd）；**数量 = effPcs + 上一维度本 tick 生产累积**（存 `player.a.prod1…8`）；同 tick 先算完全部增量再统一累加。

**A0D（第 0 维度，PU1.1 解锁）**：数量存 `player.a.prod0`（初值 1，解锁后 ≥1）；**自产 = 数量^0.5 × 全体倍率^0.5 × diff**，**不吃 Tickspeed**；数量乘进 Tickspeed 倍率。A0D 倍率 = `(DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5`；IC4B 达成后再整体 `^1.05`。其中 PU0.1 全体项 = `1+0.1×8维总有效数`（需买 PU0.1）。**不吃** C3C 惩罚 / IC4C / 专属倍率（`MultpP^effPcs` / PU0.1 自己那项 / DSMult / IC8C Rep）。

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

- **价格**：`A[n]Dcost = Startcost × Basecost^pricePcs × Basescale^((pricePcs ÷ 7)^2)`，每维独立常量与函数。
- **Tkspd**：MultpP 1.13 / Startcost 1 / Basecost 20 / Basescale 3。
  效果 = `Tkspd_upg_effect^effPcs`，`Tkspd_upg_effect = (1.13 + C9B + Geffect1 + PU1.2加值) × Geffect2`（G=0 且无加成时 1.145）；
  价格 = `1 × 20^pricePcs × 3^((pricePcs ÷ 7)^2)`。
- **Continuum**（QoL 开关 `player.adiContinuumOn`，默认关，跨所有重置保留）：仅 A1D–A8D / Tickspeed。由当前 AM 反解价格曲线 `cost(q)`（在 log10 空间为 `a·q²+b·q+c`，用 `cost(0/1/2)` 现场拟合系数），`q ÷ ADI_pricePcs(...,1)` 还原真实 pcs；`effPcs` 取 `max(已购 pcs, continuum pcs)`。价格与购买数仍是整数，A0D 不受影响。实现：`ADI_continuumRealPcs()`（core-a.js）在 `ADI_effPcs()`（core.js）加减段接入；QoL 页 clickable 200 切换。
- **免费购买**：AM > 1.79e308 → 买 AD/Ts 不扣费；IP > 1e1000 → 买 ID 不扣 IP。只免花费不免门槛（仍需 `points ≥ cost`，不足按钮灰、买满停）。里程碑锁存标记 `adiAmFree` / `adiIdFree`，数值回落不失效；前者在无限 / NG 重置清，后者只在 NG 清。
- **DB 保留 G 里程碑**（inf 层，id 12）：DB 购买数达 75 → DB 保留级别提高到 G(5)。锁存标记 `adiDbKeepG` 跨 DB / TB / 星系 / 无限重置保留，只在 NG / E 重置清。
- **保底**：A1D 数量 = 0 且反物质 < A1D 单价 → 每 tick 把反物质补到正好 1 个 A1D 的价格（只补钱，不代点购买）。
- **维度献祭 DS**：清 A1D–A7D 生产累积（购买次数保留，A8D 不动）；`DSMult = (log10(献祭前 A1D 数量) ÷ 7)^2`，只乘 A8D 倍率；初值 1。条件：有 A8D 且本次收益严格更高。`dsCount`（献祭次数，YG 2026-12-02）**只在 IC2C 有用**：自动献祭间隔 `0.2 × max(1, dsCount)` 秒，无其它玩法用途；所以跨普通重置保留、只在 I / NG / E / 挑战进出清 a 层时归零。
- **维度提升 DB**：花 A8D；重置所有维度 + Tkspd + DS + 反物质，保留 DB / TB / G 次数。`DBMult = 3^effPcs` 乘所有维度；价格 = `2 + 1.25×pricePcs + (0.2×pricePcs)^2`。
- **计数频率强化 TB**：花 A8D，需 1 NG 点。重置 DB 及之前一切（维度 / Tkspd / DS / DB / 反物质），保留 TB、星系与献祭次数；**C12B 后 TB 保留级别提到 G(5)，可跨星系重置保留**（见第 3 节）。无 MultpP，效果加在 Tkspd 有效购买数上：第一效果 `4×TB`，第二效果 `10×TB^0.75`（C12C 系数 −6）；即 `Tkspd 效果 = Tkspd_upg_effect^(Tkspd有效数 + 4×TB + 10×TB^0.75)`。价格 = `3 + 2×pricePcs + (0.4×pricePcs)^2`。
- **星系 G**：花 A8D；重置所有维度 + Tkspd + DS + DB + TB + 反物质，保留星系次数。`Geffect1 = 0.015×(1+G)^1.5`、`Geffect2 = 1.01^G`，只改 Tkspd 底数，不动维度倍率。价格 = `4.1 + 4.5×pricePcs + (0.8×pricePcs)^2`。
- **永久升级 PU**（买断，任何重置都不清）：
  - PU0.1（1e69）：所有维度倍率 × `(1 + 0.25×自己effPcs)^2 × (1 + 0.1×同种维度effPcs之和)`；对**反物质维度（A1D–A8D）与无限维度（ID1–ID8）各自独立生效**——两组各用自己的 effPcs 算自己那项、各自的 8 维 effPcs 之和算全体项（`ADI_pu11IdMult(i)` + `ADI_idTotalEffPcs()`）。
  - PU0.2（1.79e308 反物质）：所有反物质维度倍率 × `(log10(历史最高反物质))^0.75`。
  - PU1.1（**1e85 IP**，花 `player.inf.points`）：解锁第 0 反物质维度 A0D（见第 2 节），NG1 后显示。
  - PU1.2（**1e320 IP**，花 `player.inf.points`）：NG1 后显示；Tickspeed MultpP 加值 = `0.01 × 已购 PU 数量`（买 PU1.2 后生效，接进 `ADI_tsUpgEffect()`）。
  - PU2.1（**1.79e308 Replicanti**，花 `player.rep.points`）：NG2 后显示；星系（a buyable 33）effPcs `+ log10(当前 Replicanti)/300`（`ADI_pu31GalaxyPcsAdd()`）。
  - PU2.2（**1.79e308 EP**，花 `player.e.points`）：NG2 后显示；按当前 AM 反推额外 effPcs **的 2%**：I1D–I3D 用原价格公式 `^20`，T1D–T3D 用原价格公式 `^5000`（均取消 costpcs 加倍）；ID/TD 本身仍按原货币购买。
  - 挂载顺序（A8D）：DSMult → DBMult → PU0.1 → PU0.2。
- **永不重置**：`player.timePlayed`、`player.maxPoints`、`player.devSpeed`。

## 3. 新游戏 NG

- **门槛**：已购买 PU 数 ≥ 需求数；需求按 NG 次数逐档由 YG 指定 `ADI_NG_REQUIREMENTS = [2, 4, 6, 9]`（索引 = 已完成 NG 次数；超出表尾沿用最后一档，等 YG 给下一档）。四个 PU 都有价格（PU0.1/0.2 花反物质，PU1.1 花 1e85 IP，PU1.2 花 1e320 IP）。
- **收益**：每次 +1 NG 点（`ADI_NG_GAIN = 1`），`player.ng.points` 只增不减。
- **重置范围**：除 `stat`/`pu`/`ng`/`auto` 外所有已注册层全清（含反物质层、挑战、无限、复制品、无限挑战），新层自动纳入。`timePlayed`/`maxPoints`/`devSpeed` 天然保留；反物质归 0 后由保底补回；挑战状态置空。
- **术语**：NG0 = 0 NG 点；NG1 = 1 NG 点且里程碑 1 达成；NG2 = 2 NG 点且里程碑 2 达成。
- **里程碑（永久）**：1 NG 点与 2 NG 点两项，文本相同：「解锁很多新的内容」。NG1 实际解锁 `inf` / `rep` / `ic` 显示、Nerf1.1 / 1.2 / 1.3 生效、PU1.1（1e85 IP）/ PU1.2（1e320 IP）显示；NG2 解锁 Nerf2.1（同时 Nerf1.3 失效）与 PU2.1 / PU2.2 显示。
  - Nerf1.1：AD Basecost × `(5×2^序号)^(NG点)`（i=维度序号）；Tkspd Basecost × `3^(NG点)`。
  - Nerf1.2：`IP gain = 10^(log10(当前反物质) ÷ (300 + 20×NG点^2))`。
  - Nerf1.3：**仅 NG1 生效**——星系的**价格购买数 ×1.11**（`ADI_pricePcs("a",33)`，作用于 pricePcs）；NG2 起因 Nerf2.1 而失效，两者不叠加。
  - Nerf2.1（NG2 里程碑解锁）：**所有 buyable** 的效果购买数 `effPcs ÷ (1 + 0.025×NG点)`、价格购买数 `pricePcs × (1 + 0.025×NG点)`。实现在 `ADI_effPcs` / `ADI_pricePcs` 的乘除段，对所有层通用。
  - Nerf2.2（NG2 里程碑解锁）：**29 项**（AD A1D–A8D / ID ID1–ID8 / CD CD1–CD4 / Tickspeed / TD T1D–T8D）的 `Startcost' = (Startcost × 5)^1.25`、`Basecost' = (Basecost × 49)^1.1`；DB / TB / G 不受影响。**挑战因子 / Nerf1.1 先进乘方**：C1B `÷4^完成数`、C5B `×0.95`、Nerf1.1 的 `(5×2^序号)^NG点` / `3^NG点` 都算在变换前的 Startcost / Basecost 里。实现：`ADI_nerf22Start()` / `ADI_nerf22Base()`（core-ng.js），加减段用 Startcost、乘除段底数用 Basecost。
  - Nerf2.3（NG2 里程碑解锁）：**AD / Tickspeed / A0D 的最终倍率 `^ (1 / (1 + 0.04×NG点数))`**（NG2 时 `^1/1.08`，NG3 时 `^1/1.12`……）。实现：`ADI_nerf23Exp()`（core-ng.js）；AD 在 `ADI_dimMult(i)` 分发层统一乘方（IC4C/IC4B 之后），Ts 在 `ADI_tsMult()` 乘方步，A0D 在 `ADI_a0Mult()` 末尾（^0.5 / IC4B ^1.05 之后）。
  - Nerf2.4（YG 2026-12-03，NG2 里程碑解锁）：**所有 ID 的 MultpP `÷2.5`**（15→6、20→8、…、50→20）。实现：`ADI_nerf24IdMultpP()`（core-ng.js），8 个 `ADI_IDnmult()` 的底数统一走它。

## 3.1 连续 `ctn`（重置链 AD/Tkspd — DS — Ctn — DB — TB — G — I）

- **显示条件**：`layerShown()` = NG2 达成（NG2 前隐藏）。**树链动态**：NG1 时 `a.branches = ["ch","inf"]`（AM 直连 I）；NG2 后改为 `["ch","ctn"]`，`ctn.branches = ["inf","cc"]`（AM→Ctn→I，Ctn 右侧支线 CC）。Ctn / CC 占 `displayRow 1`，`inf`/`rep`/`ic` 顺移到 `displayRow 2`。
- **CP gain**：`CP = (A8DeffPcs^0.5) ^ (A8DeffPcs^0.5) × CU1.1 × CU1.2 × EU1.1`（CU5.1 后两个 0.5 都 →0.65；EU1.1 = `lg(100+当前EP)^2`）；门槛 `A8DeffPcs > 1`（`ADI_effPcs("a",24)`，effPcs 口径）。CP 由引擎入账保留。
- **重置链（YG 2026-12-01 定）**：`AD/Tkspd — DS — Ctn — DB — TB — G — I`，高层重置清低层所有内容。
  - **重置级别 / 保留级别通用框架（YG 2026-12-02 定）**：级别 `AD/Tkspd=0 — DS=1 — Ctn=2 — DB=3 — TB=4 — G=5 — I=6 — E=7`；侧栏四层 `ng` / `pu` / `auto`(QoL) / `stat` 的重置级别与保留级别均为 **99**，不参与层级链。各层级/机制的**初始保留级别 = 自己的重置级别**；保留级别 R 的含义是「不会被重置级别 ≤ R 的重置清除」（**同级保留**，YG 2026-12-02）。判定 `ADI_isResetBy(id, resetLevel) = resetLevel > ADI_keepLevel(id)`；表 `ADI_RESET_LEVELS`，读取 `ADI_baseKeepLevel(id)` / `ADI_keepLevel(id)`（core-ng.js）。
  - **Ctn 重置**：清 DS 及之前（维度/Tkspd/DS/反物质），**保留 DB/TB/G**；Ctn 层自身按保留级别框架判定（初始 Ctn(2) 同级不清——CP/CD/res/升级全部保留）。CP gain 由引擎 `addPoints` 在 onPrestige 之后累加到保留的 CP 上。
  - **DB / TB / G / I 重置**：经 `ADI_resetLayerA`（或 I 的 `ADI_onInfPrestige`）按各自级别（3/4/5/6）判定是否清 Ctn；三类挑战 `ch`/`ic`/`cc` 保留级别均为 I(6)，故 I 及以下不清，E(7)/NG 仍清。普通/IC 挑战进出按重置级别 **I(6)** 处理 Ctn（`ADI_fullReset()` 末尾调 `ADI_resetCtnContent(6)`）；CC 进出仍与星系相同为 **G(5)**（`ADI_ccReset()` 用 `ADI_resetLayerA(..., 5)`），Ctn 保留 G(5) 时同级不清，CC4B 提到 I(6) 后同样不清。NG 重置遍历所有层，也含 Ctn / CC。
  - **引擎原生链不生效**：所有玩法层都设 `resetsNothing:true`（或 `type:"none"`），引擎 `doReset` 在 `addPoints` 后提前 return，`rowReset`/`layerDataReset` 的原生收尾链不走；范围全靠各层 `onPrestige` 手写。`rowReset` 原生判定是 `tmp[layer].row > tmp[lr].row`（严格大于，同级不清），与通用框架 `ADI_isResetBy` 的 `>` 一致；`row:"side"` 的层在原生链里因 `isNaN("side")` 不会被清。
- **Ctn 保留级别里程碑**（YG 2026-12-02）：当前 CP **实时判定**，掉回门槛以下则回退。
  - 100 CP → Ctn 保留级别提到 **TB(4)**：Ctn / DB / TB 都不清（同级保留），G 及以上才清。
  - 1e10 CP → Ctn 保留级别提到 **G(5)**：Ctn / DB / TB / G 都不清（同级保留），只有 I 及以上清。
  - 保护范围是整个 Ctn 层（CP + CD 购买数 + 4 种资源 + 5 CBuyable + 10 CU + 连续次数），CP 可跨 Ctn 重置累积。
- **连续次数**（`player.ctn.times`，初值 1）：参考无限次数，连续重置时获得，本次获得 = `1 × CU2.1效果`；**保留级别 = Ctn(2)**：本层重置时旧次数 + 本次收益累加，DB / TB / G / I / E / NG 重置清回初值 1。
- **次数的保留级别**（YG 2026-12-02 定）：连续次数 = Ctn(2)、无限次数 = I(6)、永恒次数 = E(7)——三种次数的保留级别与所属层级相同，本层重置累加、更高级重置清除。框架条目 `ADI_RESET_LEVELS` 的 `ctnTimes`/`infTimes`/`eTimes`。
- **5 个 CBuyable + 10 个 CU**（YG 2026-12-02 给定）：消耗资源按组：组1 CP、组2 Continum、组3 Square、组4 exponent、组5 circle。CBuyable 价格随购买数增长、自定义扣费；CU 为固定价格一次性买断（引擎原生 currency）。布局：组1 在重置按钮下方 / CD 上方（CBuyable1.1 左、CU1.1/CU1.2 右侧横排）；组2–5 各放在对应 CD 按钮下方（CBuyable 下竖排两个 CU）。

  | 项 | 效果 | 价格（costpcs = 价格购买数） |
  |---|---|---|
  | CtnB1.1 | 所有 CD 的 MultpP `+0.25×effPcs^0.5` | `100^(costpcs^1.25)` |
  | CU1.1 | 连续点获取 `×(1+0.2×连续次数)^4` | 100 CP |
  | CU1.2 | 连续点获取 `×1.2^(5个CBuyable的effPcs总和 + 4个CD的effPcs总和)` | 1e6 CP |
  | CtnB2.1 | ADMult `×(lg(20+Continum))^effPcs` | `10^costpcs × 5^((costpcs/4)²)` |
  | CU2.1 | 连续次数获取 `×A8DeffPcs^0.75` | 100 Continum |
  | CU2.2 | TB 第二效果系数 `+3` | 1e24 Continum |
  | CtnB3.1 | Tickspeed MultpP `+0.003×effPcs` | `125^(costpcs^1.25)` |
  | CU3.1 | Tickspeed Basecost `÷9` | 141 Square |
  | CU3.2 | IDMult `×(Ts有效数量)^(0.5+0.02×星系)` | 1.414e21 Square |
  | CtnB4.1 | 所有 CD 倍率 `= [lg(100+CP) × ∏lg(100+resᵢ)] ^(0.5×effPcs)`（与 5.1 交换） | `1e4^costpcs × 343^(costpcs^1.5)` |
  | CU4.1 | ADcost 最终值 `^0.98` | 271 exponent |
  | CU4.2 | 复制能力 `+0.01×(lg(100+Exponent))^0.75` | 2.718e28 exponent |
  | CtnB5.1 | IP gain `×circle^(0.25×effPcs^0.5)`（circle = CD4） | `125^costpcs × 36^(costpcs^1.5)` |
  | CU5.1 | CP 公式中 A8D 的指数 `0.5→0.65`（底数与指数都加） | 314 circle |
  | CU5.2 | 星系第二效果底数 `+0.005` | 3.14e31 circle |

  - 其中 `effPcs` 均未买 CBuyable 时中性（CtnB1.1 加值 0、CtnB2.1/5.1 倍率 1）；CU5.1 的指数改在 CP gain 的 `a8^0.5 → a8^0.65`（底数与指数同时替换）；CtnB2.1 的 `lg` = log10（YG 明确）。
- **4 个连续维度 CD1–CD4**（互相独立，不链式、不参与 CP gain，都花 CP 买）：

| 编号 | 名称 | 产出资源 | MultpP | Startcost | Basecost | Basescale |
|---|---|---|---|---|---|---|
| CD1 | 虚数 i | Continum | 1.25 | 1 | 25 | 5 |
| CD2 | 根号 2 | Square | √2 | 128 | 300 | 9 |
| CD3 | 自然对数 e | exponent | e | 5000 | 2560 | 36 |
| CD4 | 圆周率 π | circle | π | 2e5 | 2e5 | 100 |

- **CD 公式**（照 AD 标准口径）：价格 `Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)`；效果 `(MultpP + CtnB1.1加值)^effPcs × CtnB4.1倍率 × EU1.1倍率`；产量 `amt × 效果`。`effPcs = 自己的 effPcs`（独立无链式输入）；各 CD 的 effPcs 会反过来计入 CU1.2 的指数（YG 2026-12-03 修正）。
- **主页**：重置按钮上方只显示「你拥有[X]连续点数。」；下方两行显示 4 个资源名与数量（与按钮列对齐），4 个 CD 横向间隔排列（一行 4 个，字号 12px / 标题 15px）。

## 3.1.1 连续挑战 CC1–CC5（YG 2026-12-03）

- **框架**：`cc` 层（`type:"none"`、NG2 显示、Ctn 右侧）含 5 个挑战，id `11/12/13/21/22`，目标均为 A8D 数量 `2/8/15/70/500`（`ADI_ccGoal(n)`，`canComplete()` 读 `ADI_dimAmt(8)`）。保留级别 `ch/ic/cc = 6`（= I 层），进出走 `ADI_ccReset()` = G(5) 级重置（`ADI_resetLayerA([G], false, 5)`）。挑战中进行无限重置不获得 IP（`ADI_inAnyChallenge()` 含 CC）。
- **完成计数**（YG 2026-12-03）：每个完成的 CC 视为 **1 个普通挑战完成数**，计入 `ADI_normalDone()`（C1B 的 `Startcost ÷4^完成数`、IU2.2 的 `2^完成数`）；普通挑战页显示改为 `已完成 N / 18（普通13+CC5）`。
- **CC1**：挑战中 A1D–A8D 的**效果购买数 ^0.6**（`ADI_effPcs()` 乘方步，位于 Nerf2.1 之后）；价格与扣费完全走原口径，不再消耗前一种维度。奖励：解锁 AD/Ts 的 Continuum 开关；AD 按前一种维度数量获得额外 effPcs，用同一套价格曲线反解、此方式 `costpcs×5`（实现 `ADI_cc1PrevDimPcs()`）。两者的价格曲线拟合与解按 tick 缓存（`ADI_CURVE_CACHE`，`updateTemp()` 每帧清空），避免解锁后每帧重复算 3 次完整价格曲线。
- **CC2**：挑战中 DBMult 完全退出维度/UI/价格（统一走 `ADI_dbDimMult()` 返回 1），只乘进 DS 增益。奖励：QoL 开关「DB 不重置」（完成后永久解锁，开启时 `ADI_doDBReset()` 早退）；每个 DB 的基础倍率 +1（3→4，`ADI_dbMult()` 中 `ADI_ccDone(2)`）。DB 价格不受 CC2 影响。
- **CC3**：挑战中 `Tickspeed 效果数量 ÷5`（`ADI_tsEffPcs()` 乘除段）。奖励：QoL 开关「TB 不重置」（完成后永久解锁）；TB 第二效果指数 `0.75 → 0.80`。
- **CC4**：挑战中星系有效数量 `(G × lg(10+CP))^0.25`（`ADI_effPcs("a",33)` 乘除段）。奖励：QoL 开关「G 不重置」（完成后永久解锁）；Ctn 保留级别提高到 I(6)（`ADI_keepLevel("ctn")`）；连续维度产量 `× Tickspeed效果数量^(1 + 星系×0.025)`（`ADI_cdProduce()`）。
- **CC5**：挑战中「计算加成时」的复制品数量 `^0.2`（`ADI_cc5RepAmt()`，用于 `ADI_repMult()` 与 IC8C 的 8 处 ADMult），IPB1.1–1.4 与 ID1–ID8 效果数量 `×0.25`。奖励：QoL 自动购买 IPB 与复制品两个升级（id 15/16，clickable 201/202）；ID Basecost `^0.9`（永久）。

## 3.2 永恒 `e`

- **重置级别 / 保留级别**：`E = 7`，高于 `I = 6`（YG 2026-12-02 定）。E 重置按 `ADI_isResetBy(id,7)` 清保留级别 < 7 的层（a / ctn / cc / inf / rep / ic / ch），保留侧栏 `stat`/`pu`/`ng`/`auto`、`e` 自身与同级支线 `er`/`ec`/`dlt`（NG 点不清）。
- **树链**：`… → I → E`（`inf.branches` 加 `"e"`）；E 在 `displayRow 3` / position 0，是层级链顶；`e.branches = ["er","ec","dlt"]` 连右侧三条支线（纯视觉）。**NG2 后显示**（`layerShown()` = `ADI_ngMilestone2()`）。
- **E 右侧三层（YG 2026-12-02 定）**：`displayRow 3` 的 position 1 / 2 / 3 依次为永恒研究 `er`（ER）、永恒挑战 `ec`（EC）、时间膨胀 `dlt`（Dlt）。均为 `type:"none"`，NG2 显示；ER 已实装 6×6 研究表与 4 种 ET 购买项（研究效果待 YG），EC / Dlt 仍为骨架占位（内容待 YG）。
- **资源**：永恒点 EP（`player.e.points`）；时间碎片 TS（`player.e.shards`）；永恒定理 ET（`player.er.points`，由 ER 主页 4 种购买项获得）。
- **EP gain** = `9^(lg(IP)/300) × EU1.2(1+永恒次数)^2 × EB1.1(3^(effPcs^0.9))`；门槛 `IP ≥ 1e308`。实现在 `core-eternity.js` / `row4.js`。
- **永恒次数**（`player.e.times`，初值 0）：每次 E 重置 +1（本层累加）；保留级别 = E(7)，即 Ctn/DB/TB/G/I 重置都不清，只有 NG 清回 0。
- **时间维度 TD1–TD8**（E 主页，YG 2026-12-03）：8 个 buyable（id 11–14 / 21–24，2 行×4 列，文本仿 AD）；**链式生产** `TD8→TD7→…→TD1→时间碎片`。价格 = `Start × Base^pricePcs × Scale^((pricePcs/7)^2)` **EP**（YG 2026-12-03；NG2 起 Start/Base 吃 Nerf2.2），倍率 = MultpP × EU2.2，产量 = 数量 × 倍率。
  | 维度 | Start | Base | Scale | MultpP |
  |---|---:|---:|---:|---:|
  | T1D | 10 | 5 | 2 | 3 |
  | T2D | 32 | 16 | 5 | 4 |
  | T3D | 500 | 125 | 20 | 5 |
  | T4D | 1e4 | 2.7e3 | 128 | 6 |
  | T5D | 1e7 | 1e4 | 1000 | 7 |
  | T6D | 1e12 | 1e10 | 1e5 | 8 |
  | T7D | 1e25 | 1e15 | 1e7 | 9 |
  | T8D | 1e50 | 1e20 | 1e10 | 10 |
- **时间碎片对 Ts 的加成**（YG 指定）：`ADI_effPcs("a",31) += 7 × (lg(10 + Time Shards))^0.85`；0 碎片时不加成（避免基础 Ts 白送 1 级）。
- **永恒研究 ER 6×6**（ER 主页）：36 个节点 `ER1.1–ER6.6`（id 11..16 / 21..26 / … / 61..66），显式 `rows:6, cols:6` 保证严格矩形，原生 `upgrades` 网格；主页加纵向滚动条显示溢出内容。货币为永恒定理 ET，研究价格/效果待 YG 给定，当前 36 个节点 `canAfford:false` 不可购买；ET 来源见下方 4 种购买项。
- **ET 购买项**：ER 主页上方 4 个 buyable，分别消耗 AM / IP / CP / EP 购买 1 ET；价格用 `costPcs`：AM `1e((25600+1600×costPcs)×costPcs)`、IP `1e((80+4×costPcs)×costPcs)`、CP `1e((32+costPcs)×costPcs)`、EP `(4+costPcs)^(costPcs^1.5)`。ER 主页同时有纵向与横向滚动条，手机端可拖动。
- **永恒升级 EU**（E 主页，价格单位 EP）：EU1.1 `CD倍率 / ID倍率 / CP / IP ×lg(100+当前EP)^2`（2）；EU1.2 `EPgain ×(1+永恒次数)^2`（8）；EU1.3 `可用IP买A8D，pcs倍率1`（1e14）；EU2.1 `永恒次数获取 × lg(100+无限次数)`（32768）；EU2.2 `TD倍率 × 游玩时间(h) × 永恒次数`（1e8）；EU2.3 `Inf Buyable pcs +(lg(100+EP))^0.75`（1e25）。
- **永恒购买项 EB**（E 主页，花 EP）：效果用 `effPcs`、价格用 `costPcs`。EB1.1 `EPgain ×3^(effPcs^0.9)`，价格 `32^costPcs`；EB1.2 `IPB1.3底数 +0.05×effPcs^0.5`，价格 `10^(costPcs²)`；EB1.3 `Time Shards 效果系数 ×(1+0.05×effPcs)`，价格 `10^(3×costPcs + 2^(costPcs/10))`。

## 4. 无限 `inf`

- **门槛**：当前反物质 ≥ 1.79e308（取重置前的值，不取整）。
- **收益 IP**：`10^(log10(当前反物质) ÷ (300 + 20×NG点^2)) × IPB1.3 × IPB1.4 × CtnB5.1 × EU1.1`（即 Nerf1.2；引擎 `addPoints` 入账）。**任何挑战中（C1–C13 / IC1–IC8）无限重置都不获得 IP**，重置本身照常。
- **重置范围**：反物质层全部 + 反物质归 0；`rep` 数量与计时清空、升级保留；`inf.power` 清零、ID 数量回 `pricePcs`；不动挑战层及 `ic`/`pu`/`ng`/`stat`/`auto`。层级链 NG > I > AM，NG 清 IP。
- **无限次数**：`player.inf.times`，每次无限重置 +1、IU3.3 每秒再加本次可获次数的 1%；C13B 完成后本次可获次数 = 最高 DB^0.5（保底 1），否则 1。**NG 重置会清零**。

## 5. 无限维度 ID / 无限升级

- **ID 常量**：

| 维度 | MultpP | Startcost | Basecost | Basescale |
|---|---|---|---|---|
| ID1 | 15 | 1e8 | 1e3 | 4 |
| ID2 | 20 | 1e11 | 2e4 | 10 |
| ID3 | 25 | 1e16 | 1e6 | 30 |
| ID4 | 30 | 1e25 | 1e8 | 100 |
| ID5 | 35 | 1e40 | 3e12 | 400 |
| ID6 | 40 | 1e100 | 1e16 | 2.5e3 |
| ID7 | 45 | 1e150 | 1e24 | 4e4 |
| ID8 | 50 | 1e240 | 1e30 | 1e6 |

- **ID**：价格 = `Startcost × Basecost^pricePcs × Basescale^((pricePcs ÷ 7)^2)`；效果 = `MultpP^effPcs × (lg(10+Rep))^3 × PU0.1倍率 × CU3.2倍率 × EU1.1倍率`（PU0.1 对 ID 的两项，见第 4 节；需买 PU0.1；**MultpP 为上表原值，NG2 起按 Nerf2.4 ÷2.5**）；产量 = `amt × IDmult`（**不吃 Tickspeed**）。IC1B：效果 ×`log10(Tickspeed 效果)`（对所有开启对应自动化的 ID 生效，跨 NG 保留）；IC6C：Rep 因子改除数；IC7C 不再让 ID 倍率 ×0。Infinity Power 效果：`ADMult × max(1, power)^2.5`（IC8C 指数 ÷5 → ^0.5；IC7C 指数 ×0 → 效果归 1；IC7B +0.5）。
- **IPB**（花 IP，价格用 `costPcs`）：

| 编号 | 效果 | 价格 | 接入点 |
|---|---|---|---|
| IPB1.1 | DBMult 底数 × `(1 + 0.2×effPcs^0.75)` | `6^(1+costPcs)` | `ADI_dbMult()` |
| IPB1.2 | ADMult 底数 × `(1 + 0.15×effPcs)` | `10^(costPcs²)` | 8 个 `ADI_A<n>Dmult()` |
| IPB1.3 | IP gain × `2^effPcs` | `16^(costPcs^1.1)` | `ADI_infIPGain()` |
| IPB1.4（NG2） | IP gain × `lg(100+Inf Power)^(0.5×effPcs)`（未购买时 ×1） | `1e110 × (1e5)^costPcs × 4^(costPcs^1.25)` | `ADI_infIPGain()` |

- **IU**（固定价一次性买断，3×3，花 IP）：

| 编号 | 效果 | 价格 | 接入点 |
|---|---|---|---|
| IU1.1 | AD 倍率 × `(log10(10 + 4×游玩分钟))^2` | 100 | 8 个 ADMult |
| IU1.2 | AD 价格 ÷ `(1+IP)` | 325 | 8 个 ADcost |
| IU1.3 | TB 第一效果系数 4→6 | 2880 | `ADI_tbEff1()` |
| IU2.1 | AD 的 effPcs + `2×log10(1+无限次数)` | 666 | `ADI_effPcs("a",11–24)` |
| IU2.2 | Tkspd × `2^(完成挑战数)`；完成数 = 普通数 + 2×IC 数 + CC 数 | 4444 | `ADI_tsMult()` |
| IU2.3 | AD 倍率 × `IP^0.1 × (log10(100+IP))^2` | 114514 | 8 个 ADMult |
| IU3.1 | Tkspd 有效数量 + `8×星系有效数量` | 1e270 | `ADI_tsEffPcs()` |
| IU3.2 | DB / TB / G 的 effPcs + `0.4×(log10(10+IP))^0.4` | 1e233 | `ADI_effPcs("a",32/33/34)` |
| IU3.3 | 每秒自动获得本次可获无限次数的 1% | 1e8 | `inf.update(diff)` |

  按钮显示口径：效果一律以「当前：」开头；小于 1 的价格系数（IU1.2）显示**倒数**（即实际除数，避免精度不足显示 0.00）；加项类（IU2.1 / IU3.1 / IU3.2）显示 `+[n]`；IU3.3 显示 `+[n]/s`。


- 资源初值 **1**（重置后按 1 计），计时器按秒累加；两条升级花 IP。
- **间隔** = `1.2 × (1 + 0.01×lg(Rep)^0.5) × 1.8^(lg(Rep)/500) × 0.9^effPcs` 秒；**能力** = `1 + 0.015×effPcs`；每间隔秒 Rep 数量 × 能力。
- 价格：RepU1 = `10^(70 + 10×pricePcs + (pricePcs÷7)^2)`；RepU2 = `10^(70 + 5×pricePcs + 0.2×(pricePcs÷7)^1.5)`。
- **Rep 倍率** = `(lg(10+Rep))^3`，乘进每个 ID 倍率。
- 无限重置清数量与计时、等级保留（IC8B 完成后不清）；NG 重置会清。

## 7. 挑战

普通挑战 C1–C13：目标统一 `1.79e308`，进/出都走完整反物质层重置（不送 IP / 无限次数）；完成 B 奖励永久生效，C1B–C12B 解锁 QoL（原自动化）。

| 挑战 | 挑战效果 (C) | 完成奖励 (B) |
|---|---|---|
| C1 | A1D 数量^(0.5/效果数) ×0.5 | Startcost ÷4^完成数 + 自动 A1D |
| C2 | ADMult ÷3^序号 | ×(1 + DB×0.1 + TB×0.25 + G×0.5)^2 + 自动 A2D |
| C3 | 买维度/Ts 后倍率降至 0.1%，每秒 +0.1% | ×(1 + 0.1×本次无限秒数) + 自动 A3D |
| C4 | MultpP^0.75 | MultpP +0.1 + 自动 A4D |
| C5 | costPcs ×1.25 | Basecost ×0.95 + 自动 A5D |
| C6 | A7D/A8D 倍率 ×0；DB/星系改吃 A6D 且价格 ×2 | DB/TB/G Basecost ×0.95 + 自动 A6D |
| C7 | 奇数维度数量^(0.75/效果数) ×0.5 | ×`(Π(n=0..8) log10(100+AnD数量))^0.5` + 自动 A7D；A0D 倍率照旧调用该因子（整体再 ^0.5 → 实际 ^0.25） |
| C8 | DB/星系失效；献祭倍率 = 本次倍率 × 当前倍率^0.8，且重置所有维度（A1D–A8D 购买次数 + 生产累积全清，Tkspd/DB/G 不动） | 献祭倍率 ×(1+献祭前 A8D 有效数量)^3 + 自动 A8D（C8B 在 `ADI_dsMultGain()` 内，**每次献祭都生效**，`canSacrifice` 同口径） |
| C9 | Ts 有效数 ×0.5（不取整） | Ts MultpP +0.01 + 自动 Ts |
| C10 | DB 效果失效；AD 价格 ÷ DBMult^2 | DB 保留级别提高到 TB(4) + 自动 DB |
| C11 | 星系效果 ×0.2 | 星系第一效果系数 +0.005 + 自动星系 |
| C12 | TB 第一效果 ×0；第二效果系数 −6 | TB 保留级别提高到 G(5) + 自动 TB |
| C13 | 偶数 AD 倍率 ×0；奇数维度链式生成；IU 全失效 | 被动 IP = 可获IP×0.01%/(lg(1e10+可获IP))^2；无限次数 = 最高 DB^0.5（保底 1；峰值在买 DB 时记录，CC2B 下也照常，跨普通重置保留，I/NG 清零） |

IC1–IC8（IC7/IC8 内容与奖励已互换；目标也随之对调：IC7 = `1e19712`，IC8 = `1e15092`；自动 ID 序号仍与挑战序号相同）：进出 fullReset；IC1C 同时生效 C1/C2/C3/C4/C5/C9/C11/C12（奖励不叠加）；每个 IC 完成 = 2 个额外普通完成数；挑战中无限重置无 IP。

| 挑战 | 挑战效果 (C) | 完成奖励 (B) |
|---|---|---|
| IC1 | 同步上述 8 条 CnC | 自动 I1D；ID 倍率 ×`log10(Tickspeed 效果)`（对开启对应 QoL 开关的 ID 生效） |
| IC2 | 只能自动献祭，间隔 `0.2×max(1,DS次数)` 秒；DS 倍率 ×`A1D^0.25`；DB/TB/G 有效数 ×0.25 | 自动 I2D/DS；DS 倍率 ×`A1D^0.02`；DS 不重置 |
| IC3 | Ts 有效数 ^0.75；Ts 效果 ×`1.1^G` | 自动 I3D；星系第二效果底数 +0.005 |
| IC4 | ADMult ^0.75 | 自动 I4D；ADMult ^1.05 |
| IC5 | DB/TB/G 价格 pcs ×1.5 | 自动 I5D；DB/TB/G 的效果 pcs ×1.05 |
| IC6 | 复制品升级效果 pcs = 10；Rep 因子改为除数；**进入时复制品数量回到 1** | 自动 I6D；复制速度 ×`(Ts有效数量^0.25)` |
| IC7 | 无限力量效果指数 ×0（效果归 1）；星系有效数 ×0.3；DB 有效数 = DB基础 × 星系有效数（星系已×0.3） | 自动 I7D；Power 指数 +0.5 |
| IC8 | Power 指数 ÷5（2.5→0.5）；ADMult ×`Rep^0.5` | 自动 I8D；复制品不被无限重置 |

> QoL（Quality of Life，原自动化）：A1D–A8D / Ts 每帧买满；DB/TB/G、DS、ID 每 0.05s 一轮，DB/TB/G 按 **G > TB > DB** 买满。C13B 被动 IP 属 QoL，无限次数增加才是奖励。CC2B/CC3B/CC4B 完成后分别永久解锁「DB 不重置」「TB 不重置」「G 不重置」开关；CC5B 解锁「自动 IPB」。开关状态存 `player.auto`，不参与任何重置。
