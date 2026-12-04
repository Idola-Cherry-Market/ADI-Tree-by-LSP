# AGENTS.md · 常驻速览（v0.2.70）

> 仓库 `D:\wbdworkspace\ADI-Tree-by-LSP`（无撇号）。本文件是**唯一常驻上下文**，新对话直接读它即可，无需提示词模板。
> AI 文档只保留 4 份，全在 `docs-ai/`；下文不带路径的 `.md` 均指本目录，**只在 §6 指到的场景里读对应文件，不要整批塞进上下文**。

## 0. 铁律（违反即返工）

1. 数值 / 公式一律 **YG 定**：不改、不平衡、不新增平衡参数。**公式数值优先于文本数值**。
2. 改文件 → `git commit` + 版本末位 +1；四处一致：`js/mod.js` 的 `VERSION.num` = git tag = `index-mobile.html` 内联值 = 文档版本号。
3. **没跑完 §1 三关不许说"改好了"**；sim 只求不崩，时长由 YG 亲自测。
4. 模糊指代先复述成 `GLOSSARY.md` 标准名再动手；新数值先登记 GLOSSARY 再写代码。
5. 一条公式三处同步：对应 `core-*.js`（唯一真相）→ `ui-text.js`（玩家可见）→ `GAME-MECHANICS.md`。冲突以代码为准。

## 1. 三关（每次改完必做）

| # | 命令 | 判据 |
|---|---|---|
| 1 | `node --check <改过的 js>` | 语法（引号 / 反引号写错在这抓） |
| 2 | 项目根 `node test/sim.js` | 退出码 0、stderr 空、无 NaN、机制断言过、静态防坑自检通过 |
| 3 | `python tools/build_mobile.py` → `node tools/verify.mjs` | 单文件版已重灌；`readyState=complete`、版本号一致、JS 异常 0 |

一键：`powershell -ExecutionPolicy Bypass -File tools\gates.ps1`（可加 `-SkipBrowser` / `-SkipBuild`；退出码 0 = 全过）。

**本机工具链**：PATH 里没有 node/python/git（`Get-Command` 拿到的是 WindowsApps 空壳，执行即报「系统找不到指定的路径」）。用 gates.ps1，或写全路径：

- node `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`
- python `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`
- git `D:\wbdworkspace\.tools\MinGit\cmd\git.exe`（仓库外，不进版本控制）

浏览器关需**不受限**会话：受限沙箱下 Edge 无头起不来（mojo 命名管道被拒），别去改 `verify.mjs`。`gates.ps1` 必须保持全 ASCII（PS 5.1 会把中文按 ANSI 读成乱码）。

## 2. 架构

`js/mod.js` 的 `modFiles` 写死顺序：**core → core-challenges → core-pu → core-ng → core-a → core-ctn → core-auto → core-inf → core-rep → core-eternity → core-stat → ui-text → side → row1 → row2 → row3 → row4 → tree**（tree 必须最后；sim 的 `LAYER_FILES` 同序但不载 tree.js）。

核心计算已按层拆分（2026-12-01），函数名 / 常量 / 数值不变，只改物理位置。Ctrl+F 搜 `@@ [NN]` 跨文件定位；段号映射见 `core.js` 文件头。新增/改公式时先按层找对应 `core-*.js`，改完仍要三处同步（core → ui-text → GAME-MECHANICS）。

| 文件 | 作用 |
|---|---|
| `js/layers/core.js` | [01] 四类数量口径 `ADI_pcs/effPcs/pricePcs`，最先加载 |
| `js/layers/core-challenges.js` | [02] C1–C13 / IC1–IC8 元数据、判定、`ADI_fullReset` |
| `js/layers/core-pu.js` | [09] PU0.1/0.2/1.1/1.2 |
| `js/layers/core-ng.js` | [11] NG / 里程碑 / Nerf / 重置级别-保留级别框架（`ADI_RESET_LEVELS` / `ADI_keepLevel` / `ADI_isResetBy`） |
| `js/layers/core-a.js` | [03][04][06][07][08][10] AM 层：A1D–A8D / Tkspd / DS / DB / G / TB / 保底 |
| `js/layers/core-ctn.js` | [18][19][20] Ctn 层：CP gain / 门槛 / 4 个独立 CD / 5 CBuyable + 10 CU（效果辅助函数 `ADI_cbNN*` / `ADI_cuNN*`）/ 连续次数 / `ADI_resetCtnContent(level)` |
| `js/layers/core-auto.js` | [05] QoL（Quality of Life，原自动化；层 id / 函数 / 存档字段仍 `auto`） |
| `js/layers/core-inf.js` | [12][13][15][16] 无限 / ID / IPB / IU |
| `js/layers/core-rep.js` | [14] 复制品 |
| `js/layers/core-eternity.js` | [20] 永恒 E：EP gain `9^(lg(IP)/300) × EU1.2 × EB1.1` / 门槛 IP≥1e308 / 永恒次数 / 重置范围 |
| `js/layers/core-stat.js` | [17] 调试倍速 |
| `js/layers/ui-text.js` | 各层「说明」页公式文字 |
| `js/layers/side.js` | 侧边栏：`stat` / `auto`（显示名 QoL）/ `ng` / `pu` |
| `js/layers/row1.js` / `row2.js` / `row3.js` / `row4.js` | 树 displayRow 0 `a`(AM)/`ch`(C)；displayRow 1 `ctn`(Ctn)/`cc`(CC，Ctn 右侧连续挑战 CC1–CC5)；displayRow 2 `inf`(I)/`rep`(Rep)/`ic`(IC)；displayRow 3 `e`(E)/`er`(ER)/`ec`(EC)/`dlt`(Dlt)（均 NG2 显示，后三项为 E 右侧骨架） |
| `js/tree.js` | `layoutInfo` + `tree-tab` |
| `js/mod.js` | `modInfo` / `modFiles` / 版本号 / `getPointGen` / `addedPlayerData` |
| `test/sim.js`、`tools/build_mobile.py`、`tools/verify.mjs` | 无头模拟 / 单文件版构建 / 浏览器冒烟 |

7 个层是 `type:"none"`（引擎 `doReset` 直接 return，重置都写在 `ADI_doXNxx` 里）；**`ng` 为 `type:"static"`**（NG 点 = 原生 `player.ng.points`，`resetsNothing: true`，范围重置挂 `ng.onPrestige`）；**`inf` 为 `type:"normal"`**（原生 prestige-button → `doReset("inf")`，范围在 `ADI_onInfPrestige()`，IP 由引擎 `addPoints` 入账）。

## 3. 四类数量口径（写任何公式前必读）

`pcs` 只定位"买到第几个"、**不进公式**；`effPcs` 只给效果（`ADI_effPcs` = pcs + 增益，NG2 后 ÷(1+0.025×NG点)）；`pricePcs` 只给价格（`ADI_pricePcs` = pcs − 减项，NG2 后 ×(1+0.025×NG点)；Nerf1.3 仅 NG1 对星系 ×1.11）；`amt` 只给生产（各层自存字段）。Nerf2.2（NG2）：29 项（AD/ID/CD/Ts/TD）的 `Startcost' = (Startcost×5)^1.25`、`Basecost' = (Basecost×49)^1.1`，挑战因子/Nerf1.1 先进乘方，走 `ADI_nerf22Start()` / `ADI_nerf22Base()`（core-ng.js）。Nerf2.3（NG2）：AD / Ts / A0D 最终倍率 `^(1/(1+0.04×NG点))`，`ADI_nerf23Exp()`；AD 在 `ADI_dimMult()` 分发层、Ts 在 `ADI_tsMult()`、A0D 在 `ADI_a0Mult()` 乘方步。Continuum（QoL 开关 `player.adiContinuumOn`，默认关、跨重置保留）：A1D–A8D / Ts 由当前 AM 反解价格曲线得真实 pcs（`ADI_continuumRealPcs()`），`effPcs` 取 `max(已购, continuum)`；价格/存档仍走整数 pcs，A0D 不参与；QoL clickable 200 切换。乘方步自检放行任意 `v.pow(...)`（对最终结果 v 的无底数乘方）。术语：NG0=0NG点、NG1=1NG点+里程碑1、NG2=2NG点+里程碑2；**ADMult 一律指 A0D~A8D（9 维）倍率统称**（A1D–A8D 走 `ADI_A<n>Dmult()`，A0D 走 `ADI_a0Mult()` 的 ^0.5 专属公式；YG 2026-12-02）。

变化项直接写在 `ADI_effPcs` / `ADI_pricePcs` 函数体里，不再包子函数；三段顺序固定：**加减 → 乘除 → 乘方**。有底数的幂（含常量/函数/变量指数）归乘除；属于某加数内部的幂归加减；乘方步只放"无底数、作用于整体结果"的幂（如 IC4C/IC4B、Nerf2.3 的 `v.pow(ADI_nerf23Exp())`；sim 自检放行任意 `v.pow(...)`）。公式必须标口径，禁写裸「数量」。

**重置链 / 保留级别**（YG 2026-12-01/02 定）：`AD/Tkspd(0) — DS(1) — Ctn(2) — DB(3) — TB(4) — G(5) — I(6) — E(7)`，高层重置清低层所有内容；侧栏 `ng`/`pu`/`auto`(QoL)/`stat` 的重置级别与保留级别均为 **99**（不参与该链，只有 NG 自己能改 NG 点）。**通用框架**：`ADI_RESET_LEVELS` / `ADI_baseKeepLevel(id)` = 重置级别；`ADI_keepLevel(id)` 为当前保留级别（Ctn 由当前 CP 实时提升：100 CP→TB4，1e10 CP→G5）；`ADI_isResetBy(id, resetLevel) = resetLevel > keepLevel`（YG 2026-12-02 同级保留：同级不清，只有严格更高层才清；Ctn 重置不再清自己的 CP/CD/res/升级）。三类挑战 `ch`/`ic`/`cc` 的保留级别 = I(6)（YG 2026-12-03），CC 进出走 G(5) 级重置（`ADI_ccReset()`）；支线 ER/EC/Dlt=E(7)，CC4 完成使 Ctn 保留级别提高到 I(6)；E 重置的层列表由 `ADI_isResetBy` 统一判定。引擎原生 `rowReset` 也是严格 `>` 且 side 层不参与，但本项目全设 `resetsNothing:true`，原生收尾链不走、范围全靠手写 `onPrestige`。统一入口 `ADI_resetLayerA(keepBuyableIds, keepAM, resetLevel)`（core-a.js）把级别传给 `ADI_resetCtnContent(level)`；I 在 `ADI_onInfPrestige()` 末尾调 `ADI_resetCtnContent(6)`；NG 遍历所有层自动含 Ctn。Ctn 的 CP 收益靠引擎 `doReset` 在 onPrestige 之后 `addPoints` 入账。Ctn 层 NG2 前隐藏，`a.branches` 动态（NG1 `["ch","inf"]`，NG2 `["ch","ctn"]`）。**三种次数的保留级别 = 所属层级**（`ADI_RESET_LEVELS` 的 `ctnTimes:2`/`infTimes:6`/`eTimes:7`）：本层重置累加（旧次数+本次收益），更高级重置清回初值 1（连续）/ 0（永恒/无限）。

## 4. 当前阻塞（等 YG）

NG 门槛表 `[2,4,6,9]` 的第五档；NG2 里程碑之后的新内容（Nerf2.1 / Nerf2.2 / Nerf2.3、连续 Ctn 已实装）。均由 YG 逐次指定。

## 5. 残留坑（引擎/环境限制，无法自检根治；其余已由 sim「静态防坑自检」拦截）

**已根治、不必再记**：`modFiles` 漏 `tree.js` / core 顺序、`<head>` 外链、裸 localStorage、侧边栏 tooltip、说明页 `side-note`、`loader.js` 的 `script.async`。这些写错会被 sim 的静态防坑自检直接判 fail（退出码 1）。`changelog`/`winText` 里的反引号会被 `node --check` 抓；注释里的 `row*/tree` 会提前闭合 `*/`、同样被 `node --check` 抓。完整 22 条旧坑表见 `git show v0.1.73:docs-ai/HANDOFF.md`。

1. `tabFormat` 每页必须 `{ content: [...] }`，裸数组会「按钮在、内容空」。
2. 无数据组件必须写**裸字符串** `"milestones"`；写成 `["milestones"]` 静默不渲染也不报错。
3. 新副作用函数要加进 `mod.js` 的 `doNotCallTheseFunctionsEveryTick`，否则每 tick 被误调。
4. 改了 `index.html` 或层文件必须重跑 `build_mobile.py`，否则手机端还是旧逻辑。
5. 手改 `pcs` 后必须 `updateBuyableTemp(layer)`；`buyBuyable` / `buyMaxBuyable` 不扣费，循环数学自己写。
6. sim 没有 `tmp` 树：新用原生函数要补 shim，否则 ReferenceError。
7. 节点 id = 行×10+列；写了 `rows`/`cols` 就不推断位置。
8. 360 拦 git 写 `.git/index.lock`（只有 git 写不动）→ 目录改名再原样复制回同名新目录，别改代码。

## 6. 按需查阅（不要全文读）

| 场景 | 读什么 |
|---|---|
| 游戏怎么算 / 改任何数值 | `GAME-MECHANICS.md`（规则与公式唯一汇总） |
| 命名、简称、口径争议 | `GLOSSARY.md`（命名唯一真相源） |
| 改机制前查引擎原生能力 | `TMT-functions.md`（先查再用，别手写） |
| 历史状态 / 旧提示词 / 完整坑表 | `git log` 或 `git show v0.1.73:docs-ai/HANDOFF.md` |
| 为什么这么改 | `git log`（**不要写进文档**） |
