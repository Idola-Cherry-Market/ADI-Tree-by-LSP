# CONTENT-CHECKLIST.md · 创作内容防遗漏清单

> 新增/改动任何玩法内容时，按本清单逐条勾，防止漏同步。这是**流程清单**，不是规则真相源：公式数值见 `GAME-MECHANICS.md`、命名见 `GLOSSARY.md`、工程约定见 `AGENTS.md`、引擎能力见 `TMT-functions.md`。
> 来源：从 git 历史里「每次新增机制实际改了哪些文件」提炼（如 v0.2.61 加 IPB1.4 改 10 文件、v0.2.67 加 ET 购买改 9 文件）。

## 0. 动手前（30 秒）

- [ ] 用 GLOSSARY 标准名复述需求；新概念先登记 `GLOSSARY.md`（中文名/英文名/简称/id/存档字段），再写代码
- [ ] 确认数值/公式是 YG 明确给的；**不改、不平衡、不新增平衡参数**；公式数值优先于文本数值
- [ ] 查 `TMT-functions.md`：有没有原生 hook/组件/工具能用？有就不手写
- [ ] 判断这条内容属于哪个层、什么口径（`pcs`/`effPcs`/`pricePcs`/`amt`）

## 1. 代码落地（按"新增机制"的典型链路）

| # | 位置 | 什么时候要改 |
|---|---|---|
| 1 | `js/layers/core-*.js`（按层找） | **必改**：公式/数值唯一真相。改完保留三段标记（`// —— 第X步：YY ——`） |
| 2 | `js/layers/<层>.js`（row1–4/side） | **必改**：节点/按钮/upgrade/buyable/clickable 定义、显示名、tooltip、布局 |
| 3 | `js/layers/ui-text.js` | **若玩家可见**：说明页文字同步（sim 有精确字符串断言，改数值必须同步） |
| 4 | `js/layers/core-*.js` 或 `mod.js` 的 `addedPlayerData()` | **若有新存档字段**：加初始值并考虑 `fixSave()` 补旧档 |
| 5 | `js/mod.js` 的 `doNotCallTheseFunctionsEveryTick` | **若新增副作用函数**：登记，否则每 tick 被误调 |
| 6 | `index.html` / `mod.css` | **若改样式/结构**：注意 `<head>` 禁外链（国内白屏） |

**高频遗漏点**：
- 重置级别/保留级别：新层要接入 `ADI_RESET_LEVELS`，判定 `ADI_isResetBy`，确认被哪些重置清、清哪些内容
- 四类数量口径：价格公式只认 `pricePcs`、效果只认 `effPcs`、生产只认 `amt`，禁写裸「数量」
- 运算顺序：加减 → 乘除 → 乘方；有底数的幂归乘除
- 按钮显示：免费购买显示与实际购买同源；小于 1 的系数显示倒数

## 2. 文档同步（三处同步铁律）

- [ ] `GAME-MECHANICS.md`：公式/数值汇总（与 core 一致）
- [ ] `GLOSSARY.md`：新命名/简称/存档字段登记
- [ ] `AGENTS.md`：仅当架构/铁律/坑表/当前阻塞变化时改（版本号每次必改）
- [ ] 版本号四处一致：`js/mod.js` 的 `VERSION.num` = git tag = `index-mobile.html` 内联值 = 文档头版本

## 3. 验证（三关，缺一不可）

- [ ] 关1 `node --check <改过的每个 js>` —— 语法、反引号、注释里的 `*/`
- [ ] 关2 `node test/sim.js` —— 退出码 0、stderr 空、无 NaN、机制断言过、静态防坑自检过
  - **新增机制要在 sim.js 加精确断言**（首价/效果/重置/边界），否则回归抓不到
  - sim sandbox 只 shim 了部分原生函数，用新函数要补 shim
- [ ] 关3 `python tools/build_mobile.py` → `node tools/verify.mjs` —— 单文件版重灌、双页面版本号一致、JS 异常 0
- [ ] 一键：`powershell -ExecutionPolicy Bypass -File tools\gates.ps1`（退出码 0 = 全过）

## 4. 收尾

- [ ] `changelog` 按下方 §4.1 规则加一条（游戏内可见）
- [ ] `git add -A && git commit -m "说明"` + `git tag vX.Y.Z`
- [ ] 工作日志追加到 `.workbuddy/memory/YYYY-MM-DD.md`

### 4.1 changelog 写法（YG 定：每项游戏可见内容只留首次出现与最后更改）

游戏内更新日志**不是逐步流水账**。同一项内容被反复调整时，玩家只需看到「它诞生了」和「它现在是什么」，中间的迭代过程不写（完整历史由 git log 承担）。判定标准：

- **首次出现**：写「新增/实装 X」——第一次让玩家看到这个功能/机制/数值。保留。
- **最后更改**：写「X 改为 Y（最终形态）」——该项到目前为止的最后一次修改，直接写当前值，不写「从 A→B→C」的链条。保留。
- **中间迭代**：同一项的第 2…n−1 次修改，删掉不写。例：IPB1.4 经历 v0.2.61 新增 / v0.2.62 改 / v0.2.63 改 → 日志只留「新增 IPB1.4」+「现效果/价格」。
- **一次性内容**：纯工程重构、UI 文案、bug 修复等没有迭代链的，照常写一条即可。
- 一条版本记录只写**该版本实际做出的最终变更**，不写被同版本内后续改动覆盖的中间方案。

> 现有历史 changelog（v0.1.3–v0.2.71）保持原样不回填；本规则从新版本起执行。

## 5. 按内容类型的专项勾选项

**新增一层**：`core-*.js` 公式 + `row*.js` 节点定义 + `side.js`（若侧栏）+ `tree.js` 布局 + `layerShown()` 门槛 + `branches` 连线 + `GAME-MECHANICS.md`/`GLOSSARY.md` + sim 断言 + `AGENTS.md` 架构表与 modFiles 顺序。

**新增 upgrade/buyable**：id = 行×10+列（网格 `行×100+列`） + `cost()`/`effect()` 标口径 + `canAfford()` + `display()` 显示值 + 接入点（哪个函数乘它） + 说明页文字 + sim 断言。

**新增挑战**：目标 `goal` + `canComplete()` + `onEnter/onExit`（`type:"none"` 层要手写 `ADI_fullReset()`） + 完成奖励接入 + 保留级别 + 自动化开关 + 说明页 + sim 断言。

**改数值/公式**：先确认公式数值（以代码为准）→ core 函数体 → ui-text 说明页 → GAME-MECHANICS → sim 断言期望值 → changelog。四处缺一不可。

**纯文案/样式**：只改显示层，不改公式；若涉及版本号仍需四处同步 + 三关。
