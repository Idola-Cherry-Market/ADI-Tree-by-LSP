/* core.js —— 常量 + 全部 ADL_ 计算函数 + 挑战/机制元数据
 *
 * 位置：js/layers/core.js，modFiles 第 1 项，**必须最先加载**（其他文件依赖这里的函数）。
 *
 * 铁律：
 *   1. 这里的每个数值、每个指数都由 YG 给定，不许「为了平衡」改。
 *   2. 一个公式只在这一个地方实现；ui-text.js 的说明页文字、HANDOFF.md 的公式清单都必须与这里一致。
 *   3. 公式改了，说明页同步改（以代码为准，不反问「以哪个为准」）。
 *
 * 当前状态：只有购买次数的取值包装（v0.1.5），还没有任何常量与公式。
 *
 * 规划分组（按需启用，不要留空壳函数）：
 *   0. 全局常量           —— 目标值 / 速度倍率 / tick 长度 / 价格表参数
 *   1. 主资源             —— ADL_pointGen()（mod.js 的 getPointGen 调它）
 *   2. 维度               —— 数量、倍率、价格、生产
 *   3. 前置重置链         —— 维度提升 / 星系 / Tickspeed 等
 *   4. 挑战               —— ADL_c(n) / 挑战元数据 / 奖励函数
 *   5. 后续层资源         —— 按 YG 定的层树逐个加
 *   6. 重置函数           —— 各层 clean 与全量重置
 */

// ============================================================
// 四类数量（YG 2026-11-27 定，命名与用途不可混用）
//
//   ① 购买次数   purchase  / pcs       买了几次。引擎字段 player[layer].buyables[id]。
//                                      只用来定位"买到第几个"，不直接进价格或效果公式。
//   ② 有效购买数 effective / effPcs    **用于升级 / 效果计算**。是**表达式**，不是函数：
//                                      在用到的地方就地算（+ 增益、× 系数、^ 指数都可能出现）。
//   ③ 价格购买数 price     / pricePcs  **用于价格增长**。同样是表达式，就地算（− 减项、× 折扣…）。
//   ④ 数量       amount    / amt       维度实际持有数量。**用于维度生产**，各层自存字段。
//
// 初始：effPcs = pcs、pricePcs = pcs；amt 由生产累积。
//
// ⚠️ ②③ **不提供取值函数**（YG 2026-11-27 明确要求）：后续会出现加减乘除和乘方，
//    包成函数等于把公式锁死在函数体里，所以一律在使用处直接写表达式，例如：
//      价格： start × base^(pcs − 减项) × …
//      效果： base^(pcs + 增益 × 某系数)        ← 指数里直接算，不需要中间函数
//    ②③ 只作为**公式里的名字**存在（说明页也这么写），代码里没有同名函数。
//
// 与 TMT 原生能力的关系（查过引擎，结论见 HANDOFF 2.0）：
//   · ① 读：原生 `getBuyableAmount(layer, id)`；写：`setBuyableAmount` / `addBuyables`
//     （写的是 pcs；写完要 `updateBuyableTemp(layer)` 刷 tmp，否则效果显示是旧值）
//   · ②③ 引擎没有对应物，也不需要包成函数——直接用 pcs 做算式
//   · ④ 数量不是 buyable 的等级，**不能**塞进 buyables 字段，各层自存（如 player.a.amt1…）
//   · 效果读值可用原生 `buyableEffect(layer, id)`（读 tmp 里算好的 effect）
//   · 等级上限用原生 `purchaseLimit`；"买得起"判定走层内 `canAfford` 钩子
// ============================================================

// ① 购买次数：原生 getBuyableAmount 的薄包装，只多做一次 undefined 兜底（旧存档 / sim 缺字段时返回 0）
function ADL_pcs(layer, id) {
	if (!player[layer] || !player[layer].buyables) return new Decimal(0)
	const n = getBuyableAmount(layer, id)
	return n === undefined ? new Decimal(0) : new Decimal(n)
}

// ④ 数量：各层自己在 startData 里存字段（如 player.a.amt1…amt8），
//    生产公式直接读它，不能拿 pcs 当数量用。等 YG 给维度数据后再定字段名。
