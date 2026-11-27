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
//    生产公式必须读数量，不能拿 pcs 当数量用。

// ============================================================
// 反物质层：8 个反物质维度（AM / A1D–A8D）+ 计数频率（Tkspd）
//
// 已定（YG 2026-11-27）：
//   · A1D 生产反物质；A2D→A1D、A3D→A2D … A8D→A7D（每个维度只生产前一个）
//   · 8 个维度的产量都 × 计数频率（Tkspd）
// 待 YG 给定（下面用 null 占位，缺项时按钮禁用、显示「待定」）：
//   · 每个维度的价格参数与价格公式形式
//   · 计数频率的价格与每级效果
// ============================================================

const ADL_DIM_COUNT = 8

// 维度价格参数（待 YG 给）：start = 起始价格，base = 价格增长，scale = 规模项
// 全部为 null 时视为"数值未给"，ADL_dimCost 返回 null，按钮不可买。
const ADL_DIM_DATA = {}
for (let i = 1; i <= ADL_DIM_COUNT; i++) {
	ADL_DIM_DATA[i] = { start: null, base: null, scale: null }
}

// —— ④ 数量 ——
// 数量存 player.a.amt1…amt8（**不是** buyables 等级：买一次会同时 +1，生产会继续累积）
function ADL_dimAmt(i) {
	if (!player.a) return new Decimal(0)
	const v = player.a["amt" + i]
	return v === undefined ? new Decimal(0) : new Decimal(v)
}
function ADL_addDimAmt(i, x) {
	if (!player.a) return
	player.a["amt" + i] = ADL_dimAmt(i).add(x)
}

// —— 计数频率（Tkspd）——
function ADL_tsPcs() {
	return ADL_pcs("a", 31)
}

// 计数频率效果：直接乘在 8 个维度的产量上
// ⚠️ 每级效果公式待 YG 给定；未给时恒 ×1（不凭空造数值）
function ADL_tsMult() {
	return new Decimal(1)
}

// —— 产量 ——
// 单维产量（每秒）= 该维数量 × 计数频率
function ADL_dimProd(i) {
	if (i < 1 || i > ADL_DIM_COUNT) return new Decimal(0)
	return ADL_dimAmt(i).times(ADL_tsMult())
}

// 主资源产量：A1D 生产反物质（mod.js 的 getPointGen 调它）
function ADL_pointGen() {
	return ADL_dimProd(1)
}

// 维度链：A2D→A1D … A8D→A7D。
// 同一 tick 内先算完全部增量再统一累加，避免"同 tick 连锁加速"（A8D 的产出不会在同一 tick 里
// 又被 A7D 拿去生产）。
function ADL_produceDims(diff) {
	const step = ADL_tsMult().times(new Decimal(diff))
	const gains = []
	for (let i = 2; i <= ADL_DIM_COUNT; i++) gains.push([i - 1, ADL_dimAmt(i).times(step)])
	for (let k = 0; k < gains.length; k++) ADL_addDimAmt(gains[k][0], gains[k][1])
}

// —— 价格 / 购买 ——
// 价格公式形式与参数均待 YG 给定；未给时返回 null（按钮禁用、界面显示「待定」）
function ADL_dimCost(i) {
	const d = ADL_DIM_DATA[i]
	if (!d || d.start === null) return null
	// TODO(YG)：参数到位后在这里实现价格公式
	return null
}

function ADL_canBuyDim(i) {
	const cost = ADL_dimCost(i)
	if (cost === null) return false
	return player.points.gte(cost)
}

// 买一次维度：扣钱 → 购买次数 +1（原生 addBuyables）→ 数量 +1
// ⚠️ "买一次数量 +1" 是按经典 AD 的默认行为先这么写，待 YG 确认。
function ADL_buyDim(i) {
	const cost = ADL_dimCost(i)
	if (cost === null || !ADL_canBuyDim(i)) return
	player.points = player.points.sub(cost)
	addBuyables("a", 10 + i, new Decimal(1))
	ADL_addDimAmt(i, new Decimal(1))
	updateBuyableTemp("a")
}

