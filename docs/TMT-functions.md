# TMT 2.7 引擎函数总览（按内嵌源码整理）

> **用途**：改机制前先查这份表，确认引擎已有原生函数就直接用，别手写等价逻辑（YG 2026-11-25 指定的长期规则）。
> **版本**：引擎 TMT **2.7（Δ）**，见 `js/game.js` 顶部 `TMT_VERSION`。本文档随 v0.1.19 建立，函数清单按源码逐个核对。
> **覆盖范围**：`js/game.js`、`js/utils.js`、`js/utils/*.js`、`js/components.js`、`js/technical/*.js`。
> **不含**：`break_eternity.js`（Decimal 大数库，第三方）、`vue.min.js`（Vue 2 运行时）、`js/Demo/*`（上游示例）、`js/layers/*`（mod 自己的层内容，见 `docs/GAME-MECHANICS.md`）。
>
> **记号约定**：`D` = 返回 `Decimal` 对象（不能当普通数字用，需 `.add/.mul/.gte` 等）；`this` = 引擎用 `run()` 调用时绑定的对象（该层的层定义对象，或该升级/挑战/购买项对象）。
> 标注 **★** 的是容易踩坑或行为与直觉不同的地方。

---

## 0. 速查：我要做的事 → 用哪个函数

| 我想…… | 用 | 在哪 |
| --- | --- | --- |
| 算「重置一次能得多少」 | `getResetGain(layer)` | game.js |
| 算「还差多少才能重置」 | `getNextAt(layer, canMax)` | game.js |
| 判断「现在能不能重置」 | `canReset(layer)` | game.js |
| 执行一次重置 | `doReset(layer, force)` | game.js |
| 把某层数据清回初始 | `layerDataReset(layer, keep)` | game.js |
| 推进挑战（进入/退出/结算） | `startChallenge` / `completeChallenge` | game.js |
| 判断「是否在某个挑战里」 | `inChallenge(layer, id)` | utils.js |
| 加/扣资源 | `addPoints(layer, gain)` | game.js |
| 让某层每秒自动产资源 | 层上填 `passiveGeneration` | （字段，非函数） |
| 买升级/购买项/可点击项 | `buyUpgrade` / `buyBuyable` / `clickClickable` | utils.js |
| 判断买得起 | `canAffordUpgrade` / `canBuyBuyable` / `canAffordPurchase` | utils.js |
| 读/写购买次数、点击状态、网格 | `getBuyableAmount` / `setBuyableAmount` / … | easyAccess.js |
| 读升级/购买项算出来的效果 | `upgradeEffect` / `buyableEffect` / … | easyAccess.js |
| 把函数-safe 地当值调用 | `run(func, target, args)` | utils.js |
| 数字/时间转人类可读 | `format` / `formatWhole` / `formatTime` | NumberFormating.js |
| 存档读写/迁移/修 NaN | `save` / `load` / `fixSave` / `fixOldSave` | save.js / mod.js |
| 注册新层/新节点 | `addLayer` / `addNode` | layerSupport.js |
| 让树节点发光/红字提醒 | 层上填 `shouldNotify` / `prestigeNotify`，或 `notifyLayer` | utils.js |
| 弹提示框 | `doPopup(type, text, title, timer, color)` | utils.js |
| 触发飘字/粒子 | `makeParticles` / `makeShinies` | particleSystem.js |
| 切页签 | `showTab` / `showNavTab` / `goBack` | utils.js |

---

## 1. 主循环与重置链（`js/game.js`）

这一组是引擎的心脏：`getResetGain` / `getNextAt` / `canReset` 由 `updateTemp()` 每 tick 各算一次并写进 `tmp[layer]`，`doReset` 由「重置按钮」「自动重置」「挑战进出」触发。

### 1.1 数值计算

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `getResetGain` | `(layer, useType = null)` → D | 本次重置能获得的层资源量 | 层上定义了 `getResetGain()` 且未传 `useType` 时**优先用层的自定义版**；`type:"none"` → 0；`gainExp` 为 0 → 0 |
| `getNextAt` | `(layer, canMax = false, useType = null)` → D | 下一次重置所需的 baseAmount 门槛 | 优先级同上（层上 `getNextAt(canMax)`）；`roundUpCost` 为真时向上取整 |
| `softcap` | `(value, cap, power = 0.5)` → D | 通用软上限压缩：超 `cap` 后 `value^power × cap^(1-power)` | 纯函数，`normal` 型重置里引擎自己也会用同一公式 |
| `shouldNotify` | `(layer)` → bool | 该层节点要不要发光（有买得起又没买的升级 / 挑战可完成 / `tmp.shouldNotify` / 子页签提醒） | 结果写进 `tmp[layer].notify`，树节点据此加光晕 |
| `canReset` | `(layer)` → bool | 能否执行重置 | 层上 `canReset()` 优先（`this` = 层定义）；否则 `type:"normal"` 比 `baseAmount ≥ requires`，`static` 比 `baseAmount ≥ nextAt`，其它一律 false |
| `prestigeNotify`（在 utils.js） | `(layer)` → bool | 节点要不要「红字提醒」（重置有收益） | 见 §3 |

**`getResetGain` 的三条分支**（要自定义时按这几条对照）

- `static`：`baseAmount ÷ requires ÷ gainMult`（`max 1`）→ 取 `log(底数 = base)` → `× gainExp` → `^(1/exponent)` → `× directMult` → `floor()` → 减去已有 `points` 再 `+1`，`max(1)`。即「买得到第几个」。
- `normal`：`(baseAmount ÷ requires)^exponent × gainMult` → `^gainExp` → 过 `softcap` 压缩 → `× directMult` → `floor()`。
- `custom`：直接 `return layers[layer].getResetGain()`。

### 1.2 重置与清理

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `doReset` | `(layer, force = false)` → void | 执行一次重置：结算收益 → 跑重置链 → 清 `resetTime` | **★ `type:"none"` 的层会在这里直接 `return`**，层上定义的 `doReset` 钩子根本不会被调用——这类层要重置，必须绕开引擎另设入口（例如挂到挑战的 `onEnter/onExit`） |
| `rowReset` | `(row, layer)` → void | 把 `ROW_LAYERS[row]` 里的层逐个重置：有 `doReset` 钩子就调（并清 `activeChallenge`），没有且本层行号更低就 `layerDataReset` | 由 `doReset` 内部遍历调用，一般不用手调 |
| `layerDataReset` | `(layer, keep = [])` → void | 把层数据重置为初始值 | 恒定保留 `unlocked` / `forceTooltip` / `noRespecConfirm` / `prevTab`；`keep` 里列的字段额外保留 |
| `resetRow` | `(row)` → void | 调试用：整行重置（带 `prompt` 确认） | `ROW_LAYERS[row-1]` 不存在时会炸，别在正式流程里用 |
| `addPoints` | `(layer, gain)` → void | 给层加资源，顺手更新 `best` / `total`，下限夹 0 | 只有 `player[layer].best/total` **存在**时才更新 |
| `generatePoints` | `(layer, diff)` → void | `addPoints(resetGain × diff)` | `passiveGeneration` 走的就是这条 ★（只加 `points`，不管自定义资源） |
| `hardReset` | `(resetOptions)` → void | 清档并重载页面（带 `confirm`） | 选项页「HARD RESET」用它 |

**`doReset` 的完整执行顺序**（写钩子时按这个顺序对时序）

1. `type === "none"` → 直接返回。
2. 非 `force` 时：`canReset === false` 或 `baseAmount < requires` → 返回；`static` 型还要求 `baseAmount ≥ nextAt`，且 gain 取 `canBuyMax ? resetGain : 1`。
3. `updateMilestones(layer)` → 有 `onPrestige` 就 `run(onPrestige, layers[layer], gain)`（**收益入账前**）。
4. `addPoints(layer, gain)` → `updateMilestones` → `updateAchievements` → 首次重置时置 `unlocked = true`。
5. 层上 `resetsNothing` 为真 → **在这里 return**（跳过整条重置链，只拿收益）。
6. `baseAmount = 0` → 对行号 ≥ 本层的层 `completeChallenge`（强制退出挑战）→ 重置 `player.points`（第 0 行归 0，否则 `getStartPoints()`）。
7. `rowReset` 从本行往下逐行跑 + `OTHER_LAYERS` 全部 → `resetTime = 0` → `updateTemp()` 两次。

### 1.3 挑战

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `startChallenge` | `(layer, x)` → void | 进入/退出挑战 | 已在该挑战里 → 可退出则 `completeChallenge` 后清空；否则先 `doReset(layer, true)` 再置 `activeChallenge` 并跑 `onEnter` |
| `canCompleteChallenge` | `(layer, x)` → bool | 当前挑战是否达成 | 层上 `canComplete` 优先；否则比较 `currencyLocation` / `currencyLayer` / 顶层同名资源或 `player.points` 与 `goal` |
| `completeChallenge` | `(layer, x)` → void | 结算挑战 | ★ 函数体第一行就用 `player[layer].activeChallenge` 覆盖了参数 `x`，**只对「当前进行中的挑战」有效**；未达成 → 清 `activeChallenge` + `onExit`；达成 → 完成数 +1（封顶 `completionLimit`）→ `onComplete` → 清 `activeChallenge` → `onExit` |
| `autobuyUpgrades` | `(layer)` → void | 遍历该层升级，买得起的全买 | 由 `autoUpgrade` 字段每 tick 触发 |

### 1.4 主循环

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `gameLoop` | `(diff)` → void | 每 tick 的全部推进逻辑 | 顺序：终局判定 → 修正 `diff`（NaN/负数→0，终局且未 `keepGoing`→0，`maxTickLength()` 截断）→ `addTime` → 主资源产量 → 逐行 `resetTime += diff`、`passiveGeneration`、`update(diff)` → 倒序跑 `autoPrestige`、`automate()`、`autoUpgrade` → 全层 `updateMilestones` / `updateAchievements` |

> 驱动它的定时器在 `game.js` 末尾：`setInterval(..., 50)`，即 **20 tick/秒**，`diff` 取真实时间差（含离线补偿、`player.devSpeed` 倍速）。另有 500ms 一次 `needCanvasUpdate = true` 触发重绘。

---

## 2. 购买与交互（`js/utils.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `canAffordUpgrade` | `(layer, id)` → bool | 升级买得起吗 | 层 `deactivated` 直接 false；升级 `canAfford` 可覆盖；无 `cost` 视为买得起 |
| `canAffordPurchase` | `(layer, thing, cost)` → bool | 通用「钱够不够」判定 | 货币来源三选一：`thing.currencyLocation`（某个对象）→ `thing.currencyLayer`（某层）→ 顶层 `player[name]`；都没配则用本层 `points` |
| `canBuyBuyable` | `(layer, id)` → bool | 购买项现在能不能买 | 读的是 **`temp`（= `tmp`）** 里的 `unlocked` / `canAfford`，不是 `layers` |
| `buyUpgrade` | `(layer, id)` → void | `buyUpg` 的别名 | 组件 `upgrade` 按钮调的是 `buyUpg` |
| `buyUpg` | `(layer, id)` → void | 买升级：校验 → 扣费（或走 `pay` 钩子）→ 记入 `upgrades` → `onPurchase` | 已买过直接返回；扣费同样支持三种货币来源 |
| `buyBuyable` | `(layer, id)` → void | 买一次购买项 | 转发层的 `buy()`，**不代扣费**（扣费要在 `buy` 里自己写）；买完 `updateBuyableTemp` |
| `buyMaxBuyable` | `(layer, id)` → void | 「买满」按钮 | ★ **只是转发层的 `buyMax()`**，引擎没有买满数学；没写 `buyMax` 就什么都不做 |
| `clickClickable` | `(layer, id)` → void | 点击可点击项 | 转发 `onClick`，之后 `updateClickableTemp` |
| `clickGrid` | `(layer, id)` → void | 点击网格格 | 先查 `getUnlocked` / `getCanClick`，再跑 `onClick` |
| `respecBuyables` | `(layer)` → void | 重置购买项（洗点） | 需要层 `buyables.respec`；有 `noRespecConfirm` 时跳过确认 |
| `inChallenge` | `(layer, id)` → bool | 当前是否处在指定挑战里 | 支持挑战的 `countsAs` 数组（一个挑战算作多个） |

---

## 3. 导航、提示与其他工具（`js/utils.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `showTab` | `(name, prev)` → void | 切到某个层的页签 | 未解锁的层拒绝进入；切走时清该层粒子 |
| `showNavTab` | `(name, prev)` → void | 切左侧导航页（树/信息/选项…） | 记录 `prevTab` 供返回 |
| `goBack` | `(layer)` → void | 返回上一页 | 依据 `prevTab` / `lastSafeTab` |
| `layerunlocked` | `(layer)` → bool | 层是否已解锁（能不能进） | `type:"none"` 只看 `player[layer].unlocked` |
| `nodeShown` | `(layer)` → bool | 树节点是否显示 | 就是 `layerShown()` 的别名 |
| `notifyLayer` | `(name)` → void | 手动给某层打「有新东西」标记 | 写 `player.notify[name] = 1` |
| `prestigeNotify` | `(layer)` → bool | 是否「红字提醒」= 现在重置划算 | 层上 `prestigeNotify()` 优先；`normal` 型要求本次收益 ≥ 现有资源的 1/10 |
| `subtabShouldNotify` | `(layer, family, id)` → bool | 某个子页签是否要发光 | `embedLayer` 时透传到被嵌入层 |
| `subtabResetNotify` | `(layer, family, id)` → bool | 子页签是否要红字 | 同上 |
| `keepGoing` | `()` → void | 终局后继续玩（解除 `gameEnded` 冻结） | 对应 `player.keepGoing` |
| `updateMilestones` | `(layer)` → void | 检查并发放满足条件的里程碑（含弹窗） | 每 tick 全层跑一次 |
| `updateAchievements` | `(layer)` → void | 同上，成就 | 同上 |
| `addTime` | `(diff, layer)` → void | 累加游戏时长（总时长或某层时长） | 带内存泄漏自愈逻辑（时间变成非数字时修） |
| `doPopup` | `(type, text, title, timer, color)` → void | 弹提示框 | `type` 支持 `achievement` / `challenge` / 其它走默认样式 |
| `adjustPopupTime` | `(diff)` → void | 递减提示框存活时间并清理 | 每 tick 调用 |
| `focused` | `(x)` → void | 标记输入框是否聚焦（聚焦时屏蔽热键） | `text-input` 组件自动调 |
| `run` | `(func, target, args = null)` → any | **把「值或函数」统一当值取**：是函数就 `bind(target)` 后调用，否则原样返回 | ★ 只传**一个**参数；这就是层字段「可写常量也可写函数」的实现基础 |
| `gridRun` | `(layer, func, data, id)` → any | 网格版的 `run`：调 `layers[layer].grid[func]`，`this` 绑到 `grid` | 网格的 `onClick/getStyle/getTitle` 等必须走它 |
| `layOver` | `(obj1, obj2)` → void | 用 `obj2` 递归覆盖 `obj1`（`Decimal` 会新建实例） | 存档初始化/重置时用 |
| `toNumber` | `(x)` → number | `Decimal` → 原生 number | `toNumber(id)` 常用于把字符串 id 转数字 |
| `toValue` | `(value, oldValue)` → any | 按旧值类型解析输入框字符串（Decimal / number / string） | `text-input` 用它写回 |
| `isFunction` / `isPlainObject` | `(obj)` → bool | 类型判定 | 引擎内部到处用（`isPlainObject` 判的是 `constructor === Object`） |

---

## 4. 存档（`js/utils/save.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `getModID` | `()` → string | 存档 key（`modInfo.id` 优先，否则 `名字-作者`） | 改 `modInfo.id` 等于换存档 key |
| `save` | `(force)` → void | 把 `player` + `options` 编码写入存储 | 先 `NaNcheck`，发现 NaN 且非 `force` 则不存 |
| `load` | `()` → void | 读档 → 修档 → 版本迁移 → 初始化层/临时数据 → 挂载 Vue | 页面启动的唯一入口 |
| `getStartPlayer` | `()` → obj | 全新存档对象（含所有层的初始数据） | 导入存档时用它做底，缺字段自动补 |
| `startPlayerBase` | `()` → obj | 存档的「全局部分」初始值（`tab` / `time` / `version` …） | 由 `getStartPlayer` 调用 |
| `getStartLayerData` | `(layer)` → obj | 单层初始数据（`buyables` / `clickables` / `challenges` / `grid` / `upgrades` 等） | 层上 `startData()` 的返回值会被它补齐默认字段 |
| `getStartBuyables` / `getStartClickables` / `getStartChallenges` / `getStartGrid` | `(layer)` → obj | 各类子项的初始值表 | 购买项=0、点击项=`""`、挑战=0、网格取 `grid.getStartData()` |
| `fixSave` | `()` → void | 读档后修补：补缺失字段、`Decimal` 化、校验子页签合法性 | 每次 `load` / 导入都跑 |
| `fixData` | `(defaultData, newData)` → void | 递归用默认结构补齐旧存档 | `fixSave` 的底层 |
| `fixNaNs` / `NaNcheck` | `(data)` → void | 递归找 NaN（含 `Decimal` NaN），弹窗并停表 | 每 tick 结束跑一次 `fixNaNs` |
| `exportSave` | `()` → void | 导出存档码到剪贴板 | 手机不可持久化时的唯一出路 |
| `importSave` | `(imported, forced)` → void | 导入存档码并重载 | 存档属于别的 mod 时会二次确认 |
| `loadOptions` | `()` → void | 读设置并补默认值 | 主题非法时回落 `default` |
| `setupModInfo` | `()` → void | 把 `changelog` / `winText` 挂到 `modInfo` | `load` 时调用 |
| `versionCheck` | `()` → void | 比较存档版本与当前版本，必要时调 `fixOldSave` | 只在存档版本更旧时触发迁移 |
| `saveInterval` | （定时器） | 每 5 秒自动存档一次 | 需 `options.autosave`；终局且未 `keepGoing` 时跳过 |

---

## 5. 数字与时间格式化（`js/utils/NumberFormating.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `format` | `(decimal, precision = 2, small)` → string | **主力格式化**：按量级自动选样式 | 分级：`≥eeee1000` 用 `F` 记号（slog）→ `≥1e1000000` 用 `e` 无尾数 → `≥1e10000` → `≥1e9` 科学计数 → `≥1e3` 千分位 → `≥1e-4` 常规 → 更小走 `⁻¹` 倒数表示；遇到 NaN 会置 `player.hasNaN` |
| `formatWhole` | `(decimal)` → string | 整数向显示（价格、次数） | `≥1e9` 或 `<0.99` 时退回 `format` |
| `formatTime` | `(s)` → string | 秒 → `1y 2d 3h 4m 5s` | 逐级裁掉为 0 的高位 |
| `formatSmall` | `(x, precision = 2)` → string | 允许显示极小值（`small = true`） | 顶部资源/秒用 |
| `exponentialFormat` | `(num, precision, mantissa = true)` → string | 科学计数 `1.23e45` / `e45` | 尾数进位到 10 时自动进指数 |
| `commaFormat` | `(num, precision)` → string | 千分位 `1,234` | `<0.001` 直接 0 |
| `regularFormat` | `(num, precision)` → string | 常规小数 | `<0.0001` 直接 0 |
| `toPlaces` | `(x, precision, maxAccepted)` → string | 定点，并夹在 `maxAccepted` 以内 | 进度条百分比常用 |
| `invertOOM` | `(x)` → D | 倒数（用于极小值显示） | `format` 内部用 |
| `fixValue` | `(x, y = 0)` → D | 空值兜底成 `Decimal(y)` | 防 `undefined` |
| `sumValues` | `(x)` → D | 把对象里的所有值求和 | 常用于「全部维度倍率之和」 |

---

## 6. 选项与主题（`js/utils/options.js`、`js/utils/themes.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `getStartOptions` | `()` → obj | 默认设置对象 | 新增设置项要同时加到 `fixData` 的补全路径里 |
| `toggleOpt` | `(name)` → void | 翻转某个设置并触发副作用 | `hqTree` → 重设 CSS 变量；`oldStyle` → 换样式表 |
| `updateStyle` | `()` → void | 切换 `oldStyle` / `style.css` | 有 1 帧冷却（`styleCooldown`） |
| `changeTreeQuality` | `()` → void | 按 `hqTree` 设置 CSS 变量 `--hqProperty1..3` | |
| `toggleAuto` | `(toggle)` → void | 翻转 `player[层][字段]`（里程碑上的自动化开关） | 参数是 `[层, 字段]` 数组 |
| `adjustMSDisp` | `()` → void | 循环切换「里程碑显示策略」 | 与 `MS_SETTINGS` / `MS_DISPLAYS` 配对 |
| `milestoneShown` | `(layer, id)` → bool | 按当前策略决定这个里程碑要不要显示 | 组件 `milestones` / `milestone` 用它过滤 |
| `formatOption` | `(opt)` → `"ON"/"OFF"` | 布尔 → 显示文本 | 箭头函数常量 |
| `changeTheme` | `()` → void | 把主题色写进 CSS 变量 | 主题表在 `colors` |
| `getThemeName` | `()` → string | 当前主题名（给按钮显示） | |
| `switchTheme` | `()` → void | 切下一个主题 | ★ 函数里硬编码了 `options.theme = themes[1]`，**只有 2 个主题时才是正确的循环**；加到 3 个以上要改这里 |

---

## 7. 层注册与 `tmp` 系统（`js/technical/layerSupport.js`、`js/technical/temp.js`）

### 7.1 注册与初始化

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `addLayer` | `(layerName, layerData, tabLayers = null)` → void | 注册一个新层 | 传 `tabLayers` 会自动生成一组「嵌入其它层」的页签格式 |
| `addNode` | `(layerName, layerData)` → void | 注册一个**非层**节点（纯按钮/占位） | `isLayer = false`；幽灵节点（`layerShown: "ghost"`）用它 |
| `updateLayers` | `()` → void | 扫描所有层，建 `LAYERS` / `ROW_LAYERS` / `TREE_LAYERS` / `OTHER_LAYERS` 并排序 | `load()` 里调；**新增层后要重跑**（一般重开页面即可） |
| `setupLayer` | `(layer)` → void | 给单个层补齐默认字段、给子项注入 `id` / `layer` / `canBuy`，并归入行列 | 默认值见下表 |
| `setRowCol` | `(upgrades)` → void | 由 id 推断网格行列（`id = 行*10 + 列`） | 写了 `rows` 和 `cols` 就直接返回，不推断 |
| `updateHotkeys` | `()` → void | 汇总所有层的热键到 `hotkeys` 表 | `document.onkeydown` 查这张表 |
| `someLayerUnlocked` | `(row)` → bool | 该行有没有已解锁的层 | 画树枝用 |
| `layerShown` | `(layer)` → bool | 节点的显示状态 | 返回 `tmp[layer].layerShown`；`"ghost"` 表示占位不显示 |

**`setupLayer` 自动注入的默认值**（层里没写就是这些，写代码时别再手填一遍）

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `type` | `"none"` | 不做重置的层 |
| `base` | `2`（`≤1` 或未定义时） | 重置公式的底数 |
| `softcap` / `softcapPower` | `e1e7` / `0.5` | |
| `gainMult` / `gainExp` / `directMult` | `1` | |
| `displayRow` | = `row` | 显示行（可与实际行不同） |
| `name` / `symbol` | `layer` / 首字母大写 | |
| `layerShown` | `true` | |
| `glowColor` | `#ff0000` | |
| 各子项 `unlocked` | `true` | |
| 挑战 `completionLimit` | `1` | |
| 购买项 `purchaseLimit` | `Infinity` | |
| 购买项 `canBuy` | 注入 `canBuyBuyable` | 自动绑定 `this` |

### 7.2 `tmp` / `temp` 系统

`layers` 是「你写的定义」，`tmp`（别名 `temp`）是「把里面所有函数求值后的快照」，每 tick 刷新。**读实时数值请读 `tmp`，不要自己在 `display` 里重算。**

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `setupTemp` | `()` → void | 建空的 `tmp` 骨架 + `tmp.other`（`oomps` / 屏幕尺寸等） | `load()` 里调一次 |
| `setupTempData` | `(layerData, tmpData, funcsData)` → void | 递归复制 `layers` 结构到 `tmp`，常规函数先占位成 `1`，函数本身存进 `funcs` | 白名单 `activeFunctions` 里的函数**不求值** |
| `updateTemp` | `()` → void | 每 tick 刷一遍 `tmp`：先 `updateTempData`，再算各层 `resetGain` / `nextAt` / `canReset` / `notify` / `prestigeNotify`，最后 `tmp.pointGen` 与顶部展示文本 | 主循环里每 tick 调一次 |
| `updateTempData` | `(layerData, tmpData, funcsData, useThis)` → void | 递归把 `funcs` 里的函数调用结果写回 `tmp` | `tabFormat` / `content` 跳过（按需更新） |
| `updateChallengeTemp` / `updateBuyableTemp` / `updateClickableTemp` | `(layer)` → void | 只刷某层某类子项的 `tmp` | 挑战进出/购买后调用，省一次全量刷新 |
| `setupBuyables` | `(layer)` → void | 包装购买项的 `cost` / `effect`：**不传参数时自动填当前等级** | 所以 `effect(x)` 里的 `x` 默认就是「已买次数」；原函数存在 `actualCostFunction` / `actualEffectFunction` |
| `checkDecimalNaN` | `(x)` → bool | 判断是不是 `Decimal` 型 NaN | `fixNaNs` / `toValue` 用 |

> **★ 副作用函数必须登记**：`activeFunctions` 白名单 + `js/mod.js` 的 `doNotCallTheseFunctionsEveryTick` 里的名字，`tmp` **不会**自动求值。不登记的话，你写的「有副作用的函数」会被每 tick 调用一次。`tabFormat` / `content` 也在白名单里，靠 `updateTabFormats()` 按需刷新。

---

## 8. 显示计算（`js/technical/displays.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `prestigeButtonText` | `(layer)` → string(HTML) | 重置按钮上的文字 | 层上 `prestigeButtonText()` 优先；`normal` / `static` 各有一套默认文案（`normal` 会显示「Next at …」） |
| `constructNodeStyle` | `(layer)` → array | 树节点的内联样式（底色、图片、光晕） | 组件 `tree-node` 用 |
| `challengeStyle` | `(layer, id)` → `"canComplete"/"done"/"locked"` | 挑战卡片的 CSS 类 | |
| `challengeButtonText` | `(layer, id)` → string | 挑战按钮文字（Start / Finish / Exit Early / Completed） | |
| `achievementStyle` | `(layer, id)` → array | 成就格样式（未获得则 `visibility:hidden` 但保留占位） | |
| `updateWidth` | `()` → void | 记录窗口尺寸、是否分屏（`tmp.other.*`） | 每 tick 调 |
| `updateOomps` | `(diff)` → void | 算「每秒几个数量级」（OOM/s） | 资源 >`1e100` 才显示；极大值走 slog |
| `constructBarStyle` | `(layer, id)` → obj | 进度条的裁剪/填充样式 | 方向常量 `UP/DOWN/LEFT/RIGHT`；`instant` 关过渡动画 |
| `constructTabFormat` | `(layer, id, family)` → array | 把页签/微页签的 `content` 求值成组件数组 | `tabFormat` 是函数时直接绑定 `{layer,id,family}` 调用 |
| `updateTabFormats` | `()` → void | 刷当前页签 + 当前导航页 | 切页签时调 |
| `updateTabFormat` | `(layer)` → void | 刷某一层的页签（含 `embedLayer` 递归、微页签） | ★ 层上没有 `tabFormat` 就直接返回；对象型格式依赖 `player.subtabs[layer].mainTabs` 存在 |

---

## 9. 树画布（`js/technical/canvas.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `retrieveCanvasData` | `()` → bool | 抓 `#treeCanvas` 与 2D 上下文 | 找不到（不在树页）返回 false，后续函数据此早退 |
| `resizeCanvas` | `()` → void | 画布铺满窗口并重画 | 窗口 `resize`、`needCanvasUpdate` 时调 |
| `drawTree` | `()` → void | 画整棵树的所有连线 | 遍历层 `branches` + 升级/购买项/点击项自己的 `branches` |
| `drawComponentBranches` | `(layer, data, prefix)` → void | 画某类子项的连线 | `prefix` 拼成 DOM id（如 `upgrade-a-`） |
| `drawTreeBranch` | `(num1, data, prefix)` → void | 画一条线：`data` 可为 `[目标, 颜色, 线宽]` | 端点用 `getBoundingClientRect()` 取，所以元素必须已渲染 |

---

## 10. 粒子系统（`js/technical/particleSystem.js`）

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `makeParticles` | `(data, amount = 1, type = "normal")` → void | 从鼠标位置喷粒子 | `data` 里除 `onClick/onMouseEnter/onMouseLeave/update` 外，其余值都会 `run()` 求值（可写函数） |
| `makeShinies` | `(data, amount = 1)` → void | 屏幕随机位置生成闪光（`type = "shiny"`，10 秒） | |
| `updateParticles` | `(diff)` → void | 每帧推进粒子（位置、旋转、重力、淡出），到期删除 | 主循环里调 |
| `clearParticles` | `(check)` → void | 清粒子；`check(particle)` 返回真的才清 | 切页签/终局时调 |
| `setDir` / `setSpeed` | `(particle, dir / speed)` → void | 改粒子方向/速度（同步换算速度分量） | |
| `updateMouse` | `(event)` → void | 记录鼠标坐标（粒子出生点） | |
| `getOpacity` | `(particle)` → number | 按淡入/淡出计时算透明度 | |
| `constructParticleStyle` | `(particle)` → obj | 粒子内联样式 | 有 `color` 时走 SVG mask 染色 |
| `sin` `cos` `tan` `asin` `acos` `atan` | `(x)` → number | **角度制**三角函数 | 覆盖了 `Math` 的同名概念，粒子系统内部用 |

---

## 11. 快捷访问（`js/utils/easyAccess.js`）

这一组是给层代码用的「读数据」糖函数，全部基于 `player` / `tmp`。

| 函数 | 签名 | 用途 | 备注 |
| --- | --- | --- | --- |
| `hasUpgrade` / `hasMilestone` / `hasAchievement` | `(layer, id)` → bool | 是否已获得 | 层 `deactivated` 时一律 false；id 同时按数字/字符串匹配 |
| `hasChallenge` | `(layer, id)` → bool | 该挑战**完成次数 > 0** | 注意是「完成过」，不是「正在进行」 |
| `maxedChallenge` | `(layer, id)` → bool | 完成次数达 `completionLimit` | |
| `challengeCompletions` | `(layer, id)` → number | 完成次数 | |
| `canEnterChallenge` / `canExitChallenge` | `(layer, id)` → bool | 挑战能否进入/退出 | 读挑战的 `canEnter` / `canExit`，默认 `true` |
| `inChallenge`（utils.js） | `(layer, id)` → bool | 是否**正在**该挑战中 | 支持 `countsAs` |
| `getBuyableAmount` / `setBuyableAmount` / `addBuyables` | `(layer, id[, amt])` | 读/写/加购买次数 | 写操作直接改 `player`，**不受 `tmp` 缓存影响** |
| `getClickableState` / `setClickableState` | `(layer, id[, state])` | 读/写可点击项状态 | |
| `getGridData` / `setGridData` | `(layer, id[, data])` | 读/写网格数据 | |
| `upgradeEffect` | `(layer, id)` → any | 升级的 `effect`（从 `tmp` 读，已按当前等级算好） | 等价 `tmp[layer].upgrades[id].effect` |
| `challengeEffect` | `(layer, id)` → any | 挑战奖励效果 `tmp[...].rewardEffect` | |
| `buyableEffect` | `(layer, id)` → any | 购买项效果 | |
| `clickableEffect` | `(layer, id)` → any | 可点击项效果 | |
| `achievementEffect` | `(layer, id)` → any | 成就效果 | |
| `gridEffect` | `(layer, id)` → any | 网格效果（走 `gridRun('getEffect')`） | |

---

## 12. Vue 组件（`js/components.js` + `js/technical/systemComponents.js`）

唯一函数是 `loadVue()`（注册全部组件 + 挂载 `#app` 实例）。组件在 `tabFormat` 里这样写：`"组件名"` 或 `["组件名", data]` 或 `["组件名", data, styleObj]`。

| 组件 | `data` | 用途 |
| --- | --- | --- |
| `display-text` / `raw-html` | HTML 字符串 | 直接渲染 HTML（说明文字用这个） |
| `blank` | 高度 px / `[宽, 高]` | 空白占位 |
| `display-image` | 图片 URL | 插图 |
| `row` / `column` | 组件数组 | 横排 / 竖排容器 |
| `layer-proxy` | `[层, tabFormat]` | 借用别的层的格式渲染 |
| `infobox` | infobox id | 可折叠说明框（`infoboxes` 定义） |
| `h-line` / `v-line` | 宽度 / 高度 | 分隔线 |
| `upgrades` / `upgrade` | （全部 / id） | 升级网格 / 单个升级 |
| `milestones` / `milestone` | （全部 / id） | 里程碑表格 / 单个 |
| `challenges` / `challenge` | （全部 / id） | 挑战网格 / 单卡 |
| `achievements` / `achievement` | （全部 / id） | 成就网格 / 单格 |
| `buyables` / `buyable` | （全部 / id） | 购买项网格 / 单个（自带长按连点、`sellOne/sellAll`） |
| `respec-button` | — | 购买项洗点按钮 + 「不再确认」勾选 |
| `clickables` / `clickable` | （全部 / id） | 可点击项网格 / 单个（支持 `onHold` 长按） |
| `master-button` | — | 可点击项的「主按钮」 |
| `grid` / `gridable` | （行数组 / id） | 网格 / 单格 |
| `microtabs` | 微页签族名 | 带按钮的子页签容器 |
| `bar` | bar id | 进度条 |
| `prestige-button` | — | 重置按钮（`type:"none"` 不显示） |
| `main-display` | 精度（可选） | 本层主资源 |
| `resource-display` | — | base 资源 / 每秒产出 / best / total |
| `toggle` | `[层, 字段]` | ON/OFF 开关（里程碑上的自动化） |
| `text-input` / `slider` / `drop-down` | 字段名 / `[字段, min, max]` / `[字段, 选项数组]` | 输入控件 |
| `sell-one` / `sell-all` | 购买项 id | 出售按钮 |
| `tree` | 树结构数组 | 树页主体 |
| `upgrade-tree` / `buyable-tree` / `clickable-tree` / `thing-tree` | 结构数组 | 子项树状排布 |
| `tree-node`（系统） | — | 树节点按钮（引擎自动用） |
| `tab-buttons` / `layer-tab`（系统） | — | 页签按钮条 / 整层页面容器 |
| `overlay-head`（系统） | — | 顶部资源栏 |
| `info-tab` / `options-tab`（系统） | — | 信息页 / 设置页 |
| `tooltip`（系统） | 文本 | 悬浮提示 |
| `node-mark`（系统） | `true`（星标）或图片 URL | 节点角标 |
| `particle` / `bg`（系统） | — | 粒子渲染 / 背景层 |

---

## 13. 引擎反向调用的钩子（这些是「你提供、引擎调」）

引擎本身不定义它们，但**没有就会崩或有功能缺失**。写在这些位置：

**`js/mod.js`（全局）**

| 名字 | 签名 | 何时被调 |
| --- | --- | --- |
| `getPointGen` | `()` → D | 每 tick，算主资源产量 |
| `canGenPoints` | `()` → bool | 每 tick，决定是否显示「/秒」 |
| `getStartPoints` | `()` → D | 重置时主资源回到多少 |
| `addedPlayerData` | `()` → obj | 新建存档时追加自定义字段 |
| `isEndgame` | `()` → bool | 每 tick，判定通关 |
| `maxTickLength` | `()` → number | 每 tick，限制单次 `diff` 上限（防离线爆表） |
| `fixOldSave` | `(oldVersion)` → void | 读档且版本更旧时 |
| `doNotCallTheseFunctionsEveryTick` | 数组 | 启动时读一次，登记「别自动求值」的副作用函数名 |
| `displayThings` | 字符串/函数数组 | 每 tick，顶部额外信息 |
| `backgroundStyle` / `modInfo` / `VERSION` / `changelog` / `winText` / `layoutInfo` | — | 启动/渲染时 |

**层定义对象上（引擎会调）**

`startData` / `doReset` / `onPrestige(gain)` / `resetsNothing` / `canReset` / `getResetGain` / `getNextAt` / `update(diff)` / `automate()` / `passiveGeneration` / `autoPrestige` / `autoUpgrade` / `layerShown` / `prestigeButtonText` / `prestigeNotify` / `shouldNotify` / `hotkeys` / `branches` / `row` / `displayRow` / `position` / `tabFormat` / `style` / `midsection`。

**子项（升级/购买项/点击项/挑战/里程碑/成就/网格）上**

`cost(x)` / `effect(x)` / `canAfford` / `buy(x)` / `buyMax` / `pay` / `display` / `title` / `tooltip` / `style` / `unlocked` / `purchaseLimit` / `onPurchase` / `onComplete` / `onEnter` / `onExit` / `rewardEffect` / `rewardDisplay` / `goal` / `canComplete` / `countsAs` / `canEnter` / `canExit` / `done` / `toggles` / `marked` / 网格的 `getUnlocked` `getCanClick` `getStyle` `getTitle` `getDisplay` `getTooltip` `getEffect` `onClick` `onHold`。

---

## 14. 启动与每 tick 时序

```
页面加载
  └ js/technical/loader.js     按 modInfo.modFiles 顺序插入 <script>（core → ui-text → row1-3 → tree）
      └ utils/save.js  load()
          ├ 读存储 → getStartPlayer() 兜底 → fixSave() → versionCheck()/fixOldSave()
          ├ changeTheme() / changeTreeQuality() / updateLayers() / setupModInfo()
          ├ setupTemp() → updateTemp() ×2 → updateTabFormats()
          └ loadVue()  注册组件 + 挂载 #app

每 50ms（game.js 末尾 interval）
  ├ 时间差 diff（离线补偿 / devSpeed）
  ├ needCanvasUpdate → resizeCanvas()
  ├ updateTemp()            ← 所有层函数在此求值（tmp 快照）
  ├ updateOomps() / updateWidth() / updateTabFormats()
  ├ gameLoop(diff)          ← 产量 → update/passiveGeneration → autoPrestige/automate/autoUpgrade → 里程碑/成就
  ├ fixNaNs()
  └ adjustPopupTime() / updateParticles()
```

---

## 15. 已知坑与注意点（本条与 HANDOFF 6.4 互补）

1. **`type:"none"` 的层 `doReset` 早退**（`game.js` 第 176 行）——挑战进出、自定义重置必须手写并在 `onEnter/onExit` 里调。
2. **`buyMaxBuyable` 只转发**，没有买满数学；要「买满」得自己在层的 `buyMax()` 里循环算。
3. **`passiveGeneration` 只加层 `points`**（走 `generatePoints`），自定义资源（如 `player.inf.times`）要自己加。
4. **副作用函数必须登记**到 `doNotCallTheseFunctionsEveryTick`，否则被 `tmp` 每 tick 调用。
5. **`tmp` 里函数已被替换成值**：想在运行时拿到「函数本身」（如动态拼 `tabFormat`）要走 `layers[...]` 而不是 `tmp[...]`。
6. **`run(func, target, args)` 只传一个参数**；要传多个就包一层对象。
7. **`completeChallenge(layer, x)` 的 `x` 会被 `activeChallenge` 覆盖**，只能结算当前挑战。
8. **`layerDataReset` 恒定保留** `unlocked` / `forceTooltip` / `noRespecConfirm` / `prevTab` 四个字段。
9. **`switchTheme` 硬编码 `themes[1]`**，主题超过 2 个会失灵。
10. **`window.onbeforeunload` 判断的是 `player.autosave`**（实际字段在 `options` 上），所以关页面时并不会补存——靠 5 秒自动存档兜底。
11. **`Decimal` 不能与数字混算**：`1 + x` ≠ `x.add(1)`；比较用 `.gte/.lt/.eq`，字面量用 `new Decimal("1e100")`。
12. **网格/挑战/升级的 id 决定位置**：`id = 行*10 + 列`（网格是 `行*100 + 列`）。
13. **`setRowCol` 只在没写 `rows`/`cols` 时推断**，写了就完全按你写的来。
14. **`effect(x)` 的 `x` 默认是当前购买次数**（`setupBuyables` 注入），要拿「指定等级的效果」必须显式传参。

---

*维护说明*：本文件只记录**引擎自带**的函数；mod 侧自己实现的机制函数（层计算、自定义重置、存档改造等）不在本表内。引擎升级（换 TMT 版本）后需重新核对本表。
