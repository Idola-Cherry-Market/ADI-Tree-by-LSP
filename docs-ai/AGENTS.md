# AGENTS.md · 常驻速览（v0.2.4）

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
| 2 | 项目根 `node test/sim.js` | 退出码 0、stderr 空、无 NaN、机制断言过 |
| 3 | `python tools/build_mobile.py` → `node tools/verify.mjs` | 单文件版已重灌；`readyState=complete`、版本号一致、JS 异常 0 |

一键：`powershell -ExecutionPolicy Bypass -File tools\gates.ps1`（可加 `-SkipBrowser` / `-SkipBuild`；退出码 0 = 全过）。

**本机工具链**：PATH 里没有 node/python/git（`Get-Command` 拿到的是 WindowsApps 空壳，执行即报「系统找不到指定的路径」）。用 gates.ps1，或写全路径：

- node `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`
- python `D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`
- git `D:\wbdworkspace\.tools\MinGit\cmd\git.exe`（仓库外，不进版本控制）

浏览器关需**不受限**会话：受限沙箱下 Edge 无头起不来（mojo 命名管道被拒），别去改 `verify.mjs`。`gates.ps1` 必须保持全 ASCII（PS 5.1 会把中文按 ANSI 读成乱码）。

## 2. 架构

`js/mod.js` 的 `modFiles` 写死顺序：**core → core-challenges → core-pu → core-ng → core-a → core-auto → core-inf → core-rep → core-stat → ui-text → side → row1 → row2 → row3 → tree**（tree 必须最后；sim 的 `LAYER_FILES` 同序但不载 tree.js）。

核心计算已按层拆分（2026-12-01），函数名 / 常量 / 数值不变，只改物理位置。Ctrl+F 搜 `@@ [NN]` 跨文件定位；段号映射见 `core.js` 文件头。新增/改公式时先按层找对应 `core-*.js`，改完仍要三处同步（core → ui-text → GAME-MECHANICS）。

| 文件 | 作用 |
|---|---|
| `js/layers/core.js` | [01] 四类数量口径 `ADI_pcs/effPcs/pricePcs`，最先加载 |
| `js/layers/core-challenges.js` | [02] C1–C13 / IC1–IC8 元数据、判定、`ADI_fullReset` |
| `js/layers/core-pu.js` | [09] PU0.1/0.2/1.1/1.2 |
| `js/layers/core-ng.js` | [11] NG / 里程碑 / Nerf1.1/1.2/1.3/2.1 |
| `js/layers/core-a.js` | [03][04][06][07][08][10] AM 层：A1D–A8D / Tkspd / DS / DB / G / TB / 保底 |
| `js/layers/core-auto.js` | [05] 自动化 |
| `js/layers/core-inf.js` | [12][13][15][16] 无限 / ID / IPB / IU |
| `js/layers/core-rep.js` | [14] 复制品 |
| `js/layers/core-stat.js` | [17] 调试倍速 |
| `js/layers/ui-text.js` | 各层「说明」页公式文字 |
| `js/layers/side.js` | 侧边栏：`stat` / `auto` / `ng` / `pu` |
| `js/layers/row1.js` / `row2.js` / `row3.js` | 树第 1 行 `a`(AM)/`ch`(C)；第 2 行 `inf`(I)/`rep`(Rep)/`ic`(IC)；第 3 行空 |
| `js/tree.js` | `layoutInfo` + `tree-tab` |
| `js/mod.js` | `modInfo` / `modFiles` / 版本号 / `getPointGen` / `addedPlayerData` |
| `test/sim.js`、`tools/build_mobile.py`、`tools/verify.mjs` | 无头模拟 / 单文件版构建 / 浏览器冒烟 |

7 个层是 `type:"none"`（引擎 `doReset` 直接 return，重置都写在 `ADI_doXNxx` 里）；**`ng` 为 `type:"static"`**（NG 点 = 原生 `player.ng.points`，`resetsNothing: true`，范围重置挂 `ng.onPrestige`）；**`inf` 为 `type:"normal"`**（原生 prestige-button → `doReset("inf")`，范围在 `ADI_onInfPrestige()`，IP 由引擎 `addPoints` 入账）。

## 3. 四类数量口径（写任何公式前必读）

`pcs` 只定位"买到第几个"、**不进公式**；`effPcs` 只给效果（`ADI_effPcs` = pcs + 增益，NG2 后 ÷(1+0.04×NG点)）；`pricePcs` 只给价格（`ADI_pricePcs` = pcs − 减项，NG2 后 ×(1+0.04×NG点)；Nerf1.3 仅 NG1 对星系 ×1.11）；`amt` 只给生产（各层自存字段）。术语：NG0=0NG点、NG1=1NG点+里程碑1、NG2=2NG点+里程碑2。

变化项直接写在 `ADI_effPcs` / `ADI_pricePcs` 函数体里，不再包子函数；三段顺序固定：**加减 → 乘除 → 乘方**。有底数的幂（含常量/函数/变量指数）归乘除；属于某加数内部的幂归加减；乘方步只放"无底数、作用于整体结果"的幂——**本项目暂无，乘方步全空**。公式必须标口径，禁写裸「数量」。

## 4. 当前阻塞（等 YG）

NG 门槛表 `[2,4,6,9]` 的第五档；NG2 里程碑之后的新内容（Nerf2.1 已实装）。均由 YG 逐次指定。

## 5. 高频坑（完整 22 条见 git 历史 `git show v0.1.73:docs-ai/HANDOFF.md`）

1. `modFiles` 漏 `tree.js` → `layoutInfo is not defined`，整页白屏；core 靠后会 `ADI_* is not defined`。
2. `tabFormat` 每页必须 `{ content: [...] }`，裸数组会「按钮在、内容空」。
3. 无数据组件必须写**裸字符串** `"milestones"`；写成 `["milestones"]` 静默不渲染也不报错。
4. 新副作用函数要加进 `mod.js` 的 `doNotCallTheseFunctionsEveryTick`，否则每 tick 被误调。
5. `index.html` 的 `<head>` 禁任何外链 CSS/JS（白屏）；存储走 `ADI_getItem` / `ADI_setItem`。
6. 改了 `index.html` 或层文件必须重跑 `build_mobile.py`，否则手机端还是旧逻辑。
7. 手改 `pcs` 后必须 `updateBuyableTemp(layer)`；`buyBuyable` / `buyMaxBuyable` 不扣费，循环数学自己写。
8. `changelog` / `winText` 模板字符串里**禁写反引号**：`node --check` 照样过，只有浏览器关会炸。
9. sim 没有 `tmp` 树：新用原生函数要补 shim，否则 ReferenceError。
10. 节点 id = 行×10+列；写了 `rows`/`cols` 就不推断位置。
11. 侧边栏 `type:"none"` 层必须自带 `tooltip`（否则「0 undefined」）；简称 ≤3 字符，样式已调 72×72/17px。
12. 层页签长文本必须包 `<div class="side-note">`，否则按 max-content 撑宽被裁。
13. `a32740f`（`effPcs`/`pricePcs` 不设函数）是废弃方案，最终采用 `479d64c`（函数 + 三段式）。
14. 360 拦 git 写 `.git/index.lock`（只有 git 写不动）→ 目录改名再原样复制回同名新目录，别改代码。
15. core 已拆成 `core.js` + 8 个 `core-*.js`：`modFiles` 与 sim 的 `LAYER_FILES` 必须同序，且所有 core 文件在 ui-text 之前；新增 core 文件时两处都要加，sim 的源码自检读的是拼接后的全部 core 源码。写注释别用 `row*/tree` 这种会提前闭合 `*/` 的写法。
16. **`loader.js` 必须用 `script.async = false`，不能用 `setAttribute("async","false")`**：async 是布尔属性，只要属性存在即为 true，`"false"` 只是字符串 → 动态脚本变异步、加载顺序随机，拆出小文件后必炸（`ADI_* is not defined`）。用 IDL 属性赋值才按 modFiles 顺序执行并延迟 `load()`。改完连跑 5 次 verify 确认不是靠运气。

## 6. 按需查阅（不要全文读）

| 场景 | 读什么 |
|---|---|
| 游戏怎么算 / 改任何数值 | `GAME-MECHANICS.md`（规则与公式唯一汇总） |
| 命名、简称、口径争议 | `GLOSSARY.md`（命名唯一真相源） |
| 改机制前查引擎原生能力 | `TMT-functions.md`（先查再用，别手写） |
| 历史状态 / 旧提示词 / 完整坑表 | `git log` 或 `git show v0.1.73:docs-ai/HANDOFF.md` |
| 为什么这么改 | `git log`（**不要写进文档**） |
