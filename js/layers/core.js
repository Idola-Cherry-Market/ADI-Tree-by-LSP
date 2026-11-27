/* core.js —— 常量 + 全部 ADL_ 计算函数 + 挑战/机制元数据
 *
 * 位置：js/layers/core.js，modFiles 第 1 项，**必须最先加载**（其他文件依赖这里的函数）。
 *
 * 铁律：
 *   1. 这里的每个数值、每个指数都由 YG 给定，不许「为了平衡」改。
 *   2. 一个公式只在这一个地方实现；ui-text.js 的说明页文字、HANDOFF.md 的公式清单都必须与这里一致。
 *   3. 公式改了，说明页同步改（以代码为准，不反问「以哪个为准」）。
 *
 * 当前状态：只有四类数量的取值函数（v0.1.3），还没有任何常量与公式。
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
//   ① 购买次数   purchase  / pcs       买了几次。引擎字段 player[layer].buyables[id]，只增不减（重置清零）。
//                                      只用来定位"买到第几个"，不直接进价格或效果公式。
//   ② 有效购买数 effective / effPcs    = pcs 依次经过「先加减 → 后乘除 → 再乘方」。**用于升级 / 效果计算**。
//   ③ 价格购买数 price     / pricePcs  = pcs 依次经过「先加减 → 后乘除 → 再乘方」。**用于价格增长**。
//   ④ 数量       amount    / amt       维度实际持有数量。**用于维度生产**（生产公式只认它）。
//
// 初始：effPcs = pcs、pricePcs = pcs；amt 由生产累积。
// 三个 pcs 系现在恒等，但**必须分开取**——以后会加"增加有效购买数"和"降低价格购买数"的效果。
//
// 写法铁律（YG 2026-11-27）：
//   · ②③ 允许自造函数（就是下面这两个），但**变化项不许再包函数**——加/减/乘/除/乘方直接写在函数体里
//   · 顺序固定：先做完所有加减 → 再做所有乘除 → 最后做乘方（除非 YG 另有说明）
//   · 升级（upgrades）的效果同样按这个顺序算
//
// 与 TMT 原生能力的关系（查过引擎，结论见 HANDOFF 2.0）：
//   · ① 读：原生 `getBuyableAmount(layer, id)`；写：`setBuyableAmount` / `addBuyables`
//     （写的是 pcs；写完要 `updateBuyableTemp(layer)` 刷 tmp，否则效果显示是旧值）
//   · ②③ 引擎没有对应物——这是本项目唯一必须自造的部分
//   · ④ 数量不是 buyable 的等级，**不能**塞进 buyables 字段，各层自存（如 player.a.amt1…）
//   · 效果读值可用原生 `buyableEffect(layer, id)`（读 tmp 里算好的 effect）
//   · 等级上限用原生 `purchaseLimit`；"买得起"判定走层内 `canAfford` 钩子
// ============================================================

// ① 购买次数：走 TMT 原生读取（别直接摸 player[layer].buyables）
function ADL_pcs(layer, id) {
	if (!player[layer] || !player[layer].buyables) return new Decimal(0)
	const n = getBuyableAmount(layer, id)
	return n === undefined ? new Decimal(0) : new Decimal(n)
}

// ② 有效购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADL_effPcs(layer, id) {
	let v = ADL_pcs(layer, id)

	// —— 第一步：加减（增加/减少有效购买数的效果都写在这一段，直接写表达式，不包函数）——
	// 暂无

	// —— 第二步：乘除 ——
	// 暂无

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// ③ 价格购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADL_pricePcs(layer, id) {
	let v = ADL_pcs(layer, id)

	// —— 第一步：加减（降低/提高价格购买数的效果都写在这一段）——
	// 暂无

	// —— 第二步：乘除 ——
	// 暂无

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// ④ 数量：各层自己在 startData 里存字段（如 player.a.amt1…amt8），
//    生产公式必须读数量，不能拿 pcs 当数量用。等 YG 给维度数据后再加取值函数。
