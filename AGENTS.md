# ADI-Tree-by-LSP · 常驻速览（v0.1.69）

> TMT 增量游戏。仓库 `D:\wbdworkspace\ADI-Tree-rebuild`（无撇号，命令行不必加引号）。
> **本文件是给 AI 的常驻上下文（约 3k tokens）。** 完整交接文档在 `docs/HANDOFF-full.md`，只在下面「按需查阅」表指到的场景里读对应小节，**不要整份塞进上下文**。

## 0. 铁律（违反即返工）

1. 数值 / 公式一律 **YG 定**：不改、不"平衡"、不新增平衡参数。**公式数值优先于文本数值**。
2. 改文件 → `git commit` + 版本**末位 +1**。版本号三处一致：`js/mod.js` 的 `VERSION.num` = git tag = `index-mobile.html` 内联值。
3. **没跑完三关不许说"改好了"**；打不通就如实报实测数据，由 YG 决定。
4. 模糊指代先复述成 `docs/GLOSSARY.md` 的标准名再动手。
5. 新数值先登记 GLOSSARY 再写代码。一条公式存在三处：`core.js`（唯一真相）→ `ui-text.js`（玩家可见）→ 文档。冲突以 `core.js` 为准。

## 1. 三关（每次改完必做）

| # | 命令 | 判据 |
|---|---|---|
| 1 | `node --check <改过的 js>` | 语法（引号 / 反引号写错在这抓） |
| 2 | 项目根 `node test/sim.js` | 退出码 0、stderr 空、无 NaN、机制断言过 |
| 3 | `python tools/build_mobile.py` → `node tools/verify.mjs` | 单文件版已重灌；`readyState=complete`、版本号一致、JS 异常 0 |

一键：`powershell -ExecutionPolicy Bypass -File tools\gates.ps1`（可加 `-SkipBrowser` / `-SkipBuild`；退出码 0 = 全过）。

**本机工具链**：PATH 里**没有** node/python/git（`Get-Command` 拿到的是 WindowsApps 空壳，执行即报「系统找不到指定的路径」）。用 gates.ps1，或写全路径：

- node `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`
- python `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`
- git `D:\wbdworkspace\.tools\MinGit\cmd\git.exe`（仓库外，不进版本控制）

浏览器关需**不受限**会话：受限沙箱下 Edge 无头起不来（mojo 命名管道被拒），别去改 `verify.mjs`。`gates.ps1` 必须保持全 ASCII（PS 5.1 会把中文按 ANSI 读成乱码）。

## 2. 架构

加载顺序写死在 `js/mod.js` 的 `modFiles`：**`core` → `ui-text` → `side` → `row1` → `row2` → `row3` → `tree`**（tree 必须最后；sim 同序但不载 tree.js）。

| 文件 | 作用 |
|---|---|
| `js/layers/core.js` | 常量 + 全部 `ADL_*` 计算函数 + 机制元数据，**最先加载** |
| `js/layers/ui-text.js` | 各层「说明」页公式文字 |
| `js/layers/side.js` | 侧边栏：统计 `stat` / 自动化 `auto` / 新游戏 `ng` / 永久升级 `pu` |
| `js/layers/row1.js` / `row2.js` / `row3.js` | 树第 1 行 `a`(AM)/`ch`(C)；第 2 行 `inf`(I)/`rep`(Rep)/`ic`(IC)；第 3 行空 |
| `js/tree.js` | `layoutInfo` + `tree-tab` |
| `js/mod.js` | `modInfo` / `modFiles` / 版本号 / `getPointGen` / `addedPlayerData` |
| `test/sim.js` | 无头机制模拟；`tools/build_mobile.py` 单文件版；`tools/verify.mjs` 浏览器关 |

7 个层是 `type:"none"`（引擎 `doReset` 会直接 return，重置逻辑都自己写在 `ADL_doXNxx` 里）；**`ng` 从 v0.1.33 起是 `type:"static"`**——NG 点 = 本层原生资源 `player.ng.points`，+1 由引擎 `doReset("ng")` + `addPoints` 入账，范围重置挂 `ng.onPrestige`（`resetsNothing: true`），按钮用原生 prestige-button；**`inf` 从 v0.1.39 起是 `type:"normal"`**——原生 prestige-button → `doReset("inf")`，范围在 `ADL_onInfPrestige()`，IP 由引擎 `addPoints` 入账，`ADL_doInfReset()` 只转发。

## 3. 四类数量口径（写任何公式前必读）

| 口径 | 用于 | 取值 |
|---|---|---|
| `pcs` | 只表示"买到第几个"，**不进公式** | `getBuyableAmount` |
| `effPcs` | **效果**（效果公式只认它） | `ADL_effPcs` = pcs + 增益 |
| `pricePcs` | **价格增长**（价格公式只认它） | `ADL_pricePcs` = pcs − 减项 |
| `amt` | **维度生产**（生产公式只认它） | 各层自存字段（`player.a.prodN`） |

- 写法：变化项**不许再包函数**，直接写在 `ADL_effPcs` / `ADL_pricePcs` 函数体里，固定三段顺序：**先加减 → 后乘除 → 最后乘方**。
- **乘方步按"有没有底数"判**：任何有底数的幂 → 归**乘除**；乘方步只留"无底数、对最终结果生效"的幂——**本项目目前一处都没有，所以乘方步全空**。幂属于某加数的内部构成时归加减。
- 一律标注口径：`价格 = …^pricePcs`、`效果 = …^effPcs`、`产量 = amt × …`。禁写裸「数量」。
- 只有被多处复用的**共用中间量**（如 DB 效果）才抽函数。

## 4. 已实装机制总表

层级包含关系：**DS < DB < TB < 星系 < 无限 < NG**。永不重置：`player.timePlayed`、`player.maxPoints`、`player.devSpeed`。

| 机制 | 触发 / 花费 | 重置范围 | 效果 |
|---|---|---|---|
| 维度 A1D–A8D | 反物质 `Startcost×Basecost^pricePcs×Basescale^((pricePcs/8)^2)` | — | 产量 = 数量 × ADMult × Tkspd；A(n)D 产 A(n−1)D；数量 = effPcs + 生产累积；反物质 >1.79e308 后买 AD/Ts 免花费但仍需买得起（a 层里程碑 11，锁存至 inf/NG 重置），按钮价格显示实际购买价 cost(pcs) |
| Tkspd (31) | 同上式（1 / 20 / 3） | — | 全维 × `Tkspd_upg_effect ^ Tkspd有效购买数` |
| DS 献祭 | 有 A8D 且本次收益严格更高 | 普通：清 `prod1–7`（**保留 pcs**）；**C8C：A1D–A8D 购买次数+prod 全清**，Tkspd/DB/G 不动 | A8D × `(log10(A1D数量)/7)^2`，初值 1；C8C 倍率 = 当前 × 获得 |
| DB (32) | 花 A8D：`1+1.2p+(1+0.05p)^2` | 全维 + Tkspd + DS + 反物质（保留 DB / TB / 星系次数） | 全维 × `2.5^effpcs` |
| 星系 G (33) | 花 A8D：`4.25+3.75p+(1+0.4p)^2` | 全维 + Tkspd + DS + DB + 反物质 | 只改 Tkspd 底数：`(1.13+0.015×(1+G)^1.5)×1.01^G` |
| TB (34) | 花 A8D：`2+2p+(1+0.1p)^2`；需 1 NG 点 | DB 及之前全部 | Tkspd 指数 **+ `4·TB + 10·TB^0.75`** |
| PU0.1 (1e67) | 买断，任何重置都不清 | — | 全维 × `(1+0.2·本维effPcs)^2 × (1+0.05·全维effPcs之和)` |
| PU0.2 (1.79e308) | 买断 | — | 全维 × `(log10(历史最高反物质))^0.75` |
| NG 重置 | **已购买 PU 数 ≥ 需求数**（初值 2，每次 NG 后 += 本次新解锁 PU 数；待定价 PU 也计入） | 除 `stat`/`pu`/`ng`/`auto` 外所有已注册层 | +1 NG 点（`ADL_NG_GAIN=1`，只增不减） |
| NG 里程碑 1 | 1 NG 点 | — | 显示 `inf`/`rep`/`ic`；启用 Nerf1.1 / Nerf1.2；显示 PU1.1 / PU1.2 |
| Nerf1.1 | 里程碑 1 后自动 | — | AD Basecost × `(5×2^i)^(0.5+0.5NG点)`（i=维度序号）；TS Basecost × `3^(0.5+0.5NG点)` |
| Nerf1.2 | 里程碑 1 后自动 | — | `IP = 10^(log10(当前反物质)/(300+20·NG点))` |
| 无限 I | 当前 AM ≥ **1.79e308** | 原生 `doReset("inf")` → `ADL_onInfPrestige()`：`a` 层全部 + 反物质归 0（不动 `ch`） | IP（同 Nerf1.2 公式，引擎 addPoints 入账） |
| 无限维度 ID1–ID8 | 花 IP 买，8 组数值照旧版 v0.1.20；IP >1e1000 后免费（inf 层里程碑 11） | 无限重置时等级保留、数量回 pcs、power 清 0 | `IDcost = start × base^pricePcs × scale^((pricePcs/8)^2)`；效果 `IDMult = multpP^effPcs × (lg(10+Rep))^3`；产量 `amt × IDMult`；ID8→…→ID1→Infinity Power，AD 倍率 × `max(1,power)^4` |
| 普通挑战 C1–C13 | 目标 1.79e308 反物质；进出 fullReset（不送 IP / IT） | 完成奖励永久生效；C1B–C12B 解锁自动 A1D–A8D/Ts/DB/G/TB | 13 条 CnC/CnB 详见游戏「说明」页；C13B 被动 IP 属自动化，无限次数增加才是奖励；自动化：维度每帧买满 / 重置类 0.05s，优先级 G>TB>DB |
| 无限挑战 IC1–IC8 | 目标 1e(308×n²) 反物质；进出 fullReset | IC1C 同开 8 条 CnC；IC2C 只能自动献祭等 | IC1B–IC8B 自动 I1D–I8D + 倍率奖励；IC2 额外自动 DS；每个 IC 完成 = 2 个额外普通挑战完成数；挑战中无限重置不获得 IP |
| 复制品 Rep | 初值 1；两条升级花 IP（buyable 11/12） | 无限重置清数量与计时、等级保留（NG 也清） | 间隔 `2×(1+0.01lg(1+Rep))×2^(lg(1+Rep)/500)×0.95^pcs`；能力 `1+pcs/100`；倍率 `(lg(10+Rep))^3` 接进 ID |
| 无限升级 IPB1.1–1.3 | 花 IP 买（buyable 11–13） | 改 DB/AD 的底数与 IP gain，不重置 | IPB1.1 底数 ×`(1+0.25·effPcs^0.5)`、价 `6^(1+costPcs)`；IPB1.2 底数 ×`(1+0.1·effPcs^0.75)`、价 `10^(costPcs²)`；IPB1.3 IP gain ×`2^effPcs`、价 `16^(costPcs^1.1)` |
| 无限升级 IU1.1–3.3 | 固定价一次性买断（upgrades 11–19，花 IP） | 不重置；新增 `player.inf.times`（无限重置 +1，IU3.3 每秒 +1%） | IU1.1 AD倍率×(log10(10+4×分钟))^2；IU1.2 AD价÷(1+IT)^2；IU1.3 TB系数+1（4→5）；IU2.1 AD effPcs+log10(1+IT)；IU2.2 TS×2^(完成C数+2×完成IC数)；IU2.3 AD倍率×IP^0.1×log10(100+IP)；IU3.1 TS价÷log10(100+AM)^2；IU3.2 DB/TB/G Start−1.5；IU3.3 自动IT |

补充：DB / 星系 / 无限 / NG 把反物质归 0 后，靠 `ADL_antiStall()`（a 层 `update` 每 tick 先跑）把反物质补到正好 1 个 A1D 的价钱，避免死锁。PU1.1 / PU1.2 是占位卡（`cost = Infinity`，不挡 NG 门槛）。

## 5. 待 YG（当前阻塞）

1. PU1.1 / PU1.2 的价格与效果、NG 后续里程碑 —— 未给（普通挑战 `ch`、复制品 `rep`、自动化 `auto`、无限挑战 `ic` 已实装）。
2. 无限层：① 重置门槛；② IP 的用途（现只累计显示）。
3. NG 链：① PU1.1 / PU1.2 的价格与效果；② 1 点之后的里程碑档位。
4. Nerf1.2 已实装但**无调用点**，无限重置落地时直接接上。

## 6. 踩坑高频（完整 22 条见 full 文档 6.5）

1. `modFiles` 漏 `tree.js` → `layoutInfo is not defined`，整页白屏；core 靠后会 `ADL_* is not defined`。
2. `tabFormat` 每页必须 `{ content: [...] }`，裸数组会「按钮在、内容空」。
3. 无数据组件必须写**裸字符串** `"milestones"`；写成 `["milestones"]` **静默不渲染也不报错**。
4. 新副作用函数要加进 `mod.js` 的 `doNotCallTheseFunctionsEveryTick`，否则每 tick 被误调。
5. `index.html` 的 `<head>` 禁任何外链 CSS/JS（白屏）；存储走 `ADL_getItem` / `ADL_setItem`。
6. 改了 `index.html` 或层文件必须重跑 `build_mobile.py`，否则手机端还是旧逻辑。
7. 侧边栏 `type:"none"` 层必须自带 `tooltip`（否则显示「0 undefined」）；节点简称 ≤3 字符且改了 `.smallNode` 尺寸。
8. 手改 `pcs` 后必须 `updateBuyableTemp(layer)`，否则 cost/effect 滞后一档。
9. `buyBuyable` / `buyMaxBuyable` **不扣费**，扣款与 buyMax 循环数学都自己写。
10. sim 没有 `tmp` 树：新用原生函数（如 `canBuyBuyable`）要补 shim，否则 ReferenceError。
11. `changelog` / `winText` 模板字符串里**禁写反引号**：`node --check` 照样过，只有浏览器关会炸。
12. 360 主动防御会拦 `git.exe` 写 `.git/index.lock`（只有 git 写不动、其它程序正常）→ 目录改名再原样复制回去。

## 7. 按需查阅（不要全文读）

| 场景 | 读什么 |
|---|---|
| 改某个维度的数值 | `core.js` 里该维那 4 个常量 + `ADL_A<n>Dcost/mult`（按函数名 Ctrl+F） |
| 加新机制 / 搞清某机制全部细节 | `HANDOFF-full.md` 第 2.x 对应节 |
| 查引擎原生能力 | `docs/TMT-functions.md`（已用 / 故意不用的清单见 full 3.5） |
| 命名、口径争议 | `docs/GLOSSARY.md`（命名唯一真相源） |
| 开发规则全文 | `docs/PROMPT-rebuild.md` |
| 为什么这么改 / 变更史 | `git log`（**不要写进交接文档**） |
