/* core-a.js —— 反物质层：A1D–A8D / Tkspd / DS / DB / 星系 G / TB / 保底
 * ADMult 口径（YG 2026-12-02）：一律指 A0D~A8D 的倍率统称；A1D–A8D 走本文件各自的 ADI_A<n>Dmult，
 * A0D 走 ADI_a0Mult（^0.5 专属公式），两者公式不同但都叫 ADMult。改文案时别把 ADMult 缩回 8 维。
 * 从 core.js 拆出（2026-12-01，原 @@ [03] [04] [06] [07] [08] [10]）；函数名与数值不变，仅物理位置变化。
 * 所有 core-*.js 必须在 ui-text/side/row1/row2/row3/tree 之前加载；顺序见 js/mod.js 的 modFiles。
 */

// @@ [03] 反物质层 A1D–A8D / Tkspd @@
// ============================================================
// 反物质层：8 个反物质维度（AM / A1D–A8D）+ 计数频率（Tkspd）
//
// 已定：
//   · A1D 生产反物质；A2D→A1D … A8D→A7D（每个维度只生产前一个）
//   · 8 个维度的产量都 × 计数频率（Tkspd）
//   · 价格：A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs / 5)^2)
//     其中 costpcs = 价格购买数（pricePcs，就是 ADI_pricePcs("a", 该维度按钮 id)）
//   · 每个维度的每一项都单独设常量 + 单独的价格函数，不共用参数表
// ============================================================

const ADI_DIM_COUNT = 8

// 「买满」循环的次数上限（防死循环的保险，不是玩法数值；正常每维只买几十次）
const ADI_BUYMAX_LIMIT = 2000

// 维度按钮 id：A1D–A4D = 11–14，A5D–A8D = 21–24（= 行×10 + 列）
function ADI_dimBuyableId(i) {
	return i <= 4 ? 10 + i : 20 + (i - 4)
}

// ---- C1–C13 效果量（供各计算函数调用；这里可以有幂，ADI_A<n>Dmult 内保持只有一处 pow）----
function ADI_dimMultpP(n) {
	switch (n) {
		case 1: return ADI_A1D_MultpP
		case 2: return ADI_A2D_MultpP
		case 3: return ADI_A3D_MultpP
		case 4: return ADI_A4D_MultpP
		case 5: return ADI_A5D_MultpP
		case 6: return ADI_A6D_MultpP
		case 7: return ADI_A7D_MultpP
		case 8: return ADI_A8D_MultpP
	}
	return new Decimal(1)
}
// C1B：Startcost ÷ 4^已完成普通挑战数
function ADI_ch1StartDiv() { return ADI_chDone(1) ? new Decimal(4).pow(ADI_normalDone()) : new Decimal(1) }
// C2C：该维倍率 ÷ 3^序号（序号 1..8）
function ADI_ch2Curse(n) { return ADI_c(2) ? new Decimal(3).pow(n) : new Decimal(1) }
// C2B：×(1 + DB×0.1 + TB×0.25 + G×0.5)^2
function ADI_ch2Reward() {
	if (!ADI_chDone(2)) return new Decimal(1)
	const b = new Decimal(1)
		.add(ADI_pcs("a", 32).times(0.1))   // DB（buyable 32）
		.add(ADI_pcs("a", 34).times(0.25))  // TB（buyable 34）
		.add(ADI_pcs("a", 33).times(0.5))   // G（buyable 33）
	return b.pow(2)
}
// C3B：×(1 + 0.1×本次无限秒数)
function ADI_ch3Reward() { return ADI_chDone(3) ? new Decimal(1).add(new Decimal(ADI_infElapsed()).times(0.1)) : new Decimal(1) }
// C4B：MultpP +0.1；C4C：MultpP^0.75（都作用在底数上）
function ADI_ch4Base(n) {
	let b = ADI_dimMultpP(n)
	if (ADI_chDone(4)) b = b.add(0.1)
	if (ADI_c(4)) b = b.pow(0.75)
	return b
}
// C7B：A0D–A8D 各取 log10(100 + 该维数量)，9 项叠乘后再 ^0.5
function ADI_ch7Reward() {
	if (!ADI_chDone(7)) return new Decimal(1)
	let v = new Decimal(1)
	for (let i = 0; i <= ADI_DIM_COUNT; i++) {
		const amt = i === 0 ? ADI_a0Amt() : ADI_dimAmt(i)
		v = v.times(amt.add(100).log10())
	}
	return v.pow(0.5)
}
// C13C：偶数反物质维度倍率 ×0
function ADI_ch13Curse(n) { return (ADI_c(13) && n % 2 === 0) ? new Decimal(0) : new Decimal(1) }
// C10C：DB 效果失效，改为 ADcost ÷ DBMult^2（n 保留兼容调用点，不参与计算）
function ADI_ch10CostDiv(n) {
	if (!ADI_c(10)) return new Decimal(1)
	return ADI_dbDimMult().pow(2)
}

// ---- Continuum（QoL 开关 player.adiContinuumOn）----
// 只作用于 A1D–A8D / Tickspeed 的「效果购买数」；价格与真实购买数仍走整数 pcs。
// 价格曲线 cost(q) 在 log10 空间是 a·q² + b·q + c，现场用 cost(0/1/2) 拟合三个系数，
// 不复制任何价格常量（避免公式数值与价格函数脱钩）。q 是 pricePcs 口径，
// 除以 ADI_pricePcs(...,1) 还原真实 pcs；效果侧取 max(已购, continuum)，保证开启只会变强。
function ADI_continuumOn() {
	return player && player.adiContinuumOn === true
}

// 通用反解：cost(q) 在 log10 空间是 a·q²+b·q+c，用 cost(0/1/2) 拟合系数，
// 再用当前货币量解出 q，除以价格变换因子还原真实 pcs。
// 性能：curve 拟合（3 次价格计算）与解都按 tick 缓存；解锁 Continuum / CC1 后每帧会调用上千次，
// 不缓存会在每次 ADI_effPcs 里重复算 3 次完整价格，造成明显卡顿。
let ADI_CURVE_CACHE = {}
function ADI_continuumClearCache() { ADI_CURVE_CACHE = {} }
function ADI_decimalKey(d) { return d ? d.sign + ":" + d.mag + ":" + d.layer : "0" }

function ADI_curveFit(costAt, priceFactor) {
	if (!priceFactor || !priceFactor.isFinite() || priceFactor.lte(0)) return null
	const c0 = costAt(0), c1 = costAt(1), c2 = costAt(2)
	if (!c0 || !c1 || !c2 || !c0.isFinite() || !c1.isFinite() || !c2.isFinite()) return null
	const l0 = c0.log10(), l1 = c1.log10(), l2 = c2.log10()
	const a = l2.minus(l1.times(2)).plus(l0).div(2)
	const b = l1.minus(l0).minus(a)
	return { a: a, b: b, c: l0, priceFactor: priceFactor }
}
function ADI_curveSolve(currency, curve) {
	if (!currency || currency.lte(0) || !curve) return new Decimal(0)
	const M = currency.log10()
	let q
	if (curve.a.eq(0)) {
		if (curve.b.lte(0)) return new Decimal(0)
		q = M.minus(curve.c).div(curve.b)
	} else {
		const disc = curve.b.times(curve.b).minus(curve.a.times(4).times(curve.c.minus(M)))
		if (disc.lt(0)) return new Decimal(0)
		q = curve.b.neg().plus(disc.sqrt()).div(curve.a.times(2))
	}
	if (!q.isFinite() || q.lt(0)) return new Decimal(0)
	return q.div(curve.priceFactor).max(0)
}
function ADI_curveRealPcs(currency, costAt, priceFactor) {
	return ADI_curveSolve(currency, ADI_curveFit(costAt, priceFactor))
}
// 带缓存的调用：同一 tick 内曲线只拟合一次，同一货币值只解一次。
function ADI_curveCached(key, currency, costAt, priceFactor) {
	const valueKey = key + "|" + ADI_decimalKey(currency)
	if (ADI_CURVE_CACHE[valueKey] !== undefined) return ADI_CURVE_CACHE[valueKey]
	const curveKey = key + "|curve"
	if (ADI_CURVE_CACHE[curveKey] === undefined) ADI_CURVE_CACHE[curveKey] = ADI_curveFit(costAt, priceFactor)
	const value = ADI_curveSolve(currency, ADI_CURVE_CACHE[curveKey])
	ADI_CURVE_CACHE[valueKey] = value
	return value
}

function ADI_continuumRealPcs(layer, id) {
	if (!ADI_continuumOn() || layer !== "a") return new Decimal(0)
	const isTs = id === 31
	const isDim = id >= 11 && id <= 24
	if (!isTs && !isDim) return new Decimal(0)
	const dim = isDim ? (id <= 14 ? id - 10 : id - 16) : 0
	const costAt = (q) => isTs ? ADI_tsCost(q) : ADI_dimCost(dim, q)
	return ADI_curveCached("cont:" + layer + ":" + id, player.points, costAt, ADI_pricePcs(layer, id, 1))
}

// CC1 奖励：用「前一种维度数量」按 AM 同一套价格公式反解额外 effPcs；
// 此方式 costpcs×5（价格曲线入参 q 乘 5，等效更贵）。A1D 的前一种取 A0D。
function ADI_cc1PrevDimPcs(i) {
	if (!ADI_ccDone(1)) return new Decimal(0)
	const currency = i === 1 ? ADI_a0Amt() : ADI_dimAmt(i - 1)
	const id = ADI_dimBuyableId(i)
	return ADI_curveCached("cc1:" + i, currency, (q) => ADI_dimCost(i, new Decimal(q).times(5)), ADI_pricePcs("a", id, 1))
}

// ---------------- A1D ----------------
const ADI_A1D_MultpP = new Decimal(2.125)
const ADI_A1D_Startcost = new Decimal(10)
const ADI_A1D_Basecost = new Decimal("1e2")
const ADI_A1D_Basescale = new Decimal(3)

// A1Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs/7)^2)
function ADI_A1Dcost(rawPcs) {
	const a1CostPcs = ADI_pricePcs("a", 11, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A1D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a1CostPcs、Basescale^((a1CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A1D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(1))).pow(a1CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A1D_Basescale.pow(a1CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(1))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 1 维）= MultpP^effpcs
function ADI_A1Dmult() {
	const a1EffPcs = ADI_effPcs("a", 11)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(1).times(ADI_ipb12Effect()).pow(a1EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(1))                            // PU0.1：读该维自己的 a1EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(1))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(1))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A2D ----------------
const ADI_A2D_MultpP = new Decimal(2.25)
const ADI_A2D_Startcost = new Decimal(100)
const ADI_A2D_Basecost = new Decimal("1e3")
const ADI_A2D_Basescale = new Decimal(4)

function ADI_A2Dcost(rawPcs) {
	const a2CostPcs = ADI_pricePcs("a", 12, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A2D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a2CostPcs、Basescale^((a2CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A2D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(2))).pow(a2CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A2D_Basescale.pow(a2CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(2))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 2 维）= MultpP^effpcs
function ADI_A2Dmult() {
	const a2EffPcs = ADI_effPcs("a", 12)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(2).times(ADI_ipb12Effect()).pow(a2EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(2))                            // PU0.1：读该维自己的 a2EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(2))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(2))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A3D ----------------
const ADI_A3D_MultpP = new Decimal(2.375)
const ADI_A3D_Startcost = new Decimal("1e4")
const ADI_A3D_Basecost = new Decimal("1e4")
const ADI_A3D_Basescale = new Decimal(6)

function ADI_A3Dcost(rawPcs) {
	const a3CostPcs = ADI_pricePcs("a", 13, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A3D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a3CostPcs、Basescale^((a3CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A3D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(3))).pow(a3CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A3D_Basescale.pow(a3CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(3))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 3 维）= MultpP^effpcs
function ADI_A3Dmult() {
	const a3EffPcs = ADI_effPcs("a", 13)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(3).times(ADI_ipb12Effect()).pow(a3EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(3))                            // PU0.1：读该维自己的 a3EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(3))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(3))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A4D ----------------
const ADI_A4D_MultpP = new Decimal(2.5)
const ADI_A4D_Startcost = new Decimal("1e7")
const ADI_A4D_Basecost = new Decimal("1e6")
const ADI_A4D_Basescale = new Decimal(9)

function ADI_A4Dcost(rawPcs) {
	const a4CostPcs = ADI_pricePcs("a", 14, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A4D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a4CostPcs、Basescale^((a4CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A4D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(4))).pow(a4CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A4D_Basescale.pow(a4CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(4))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 4 维）= MultpP^effpcs
function ADI_A4Dmult() {
	const a4EffPcs = ADI_effPcs("a", 14)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(4).times(ADI_ipb12Effect()).pow(a4EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(4))                            // PU0.1：读该维自己的 a4EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(4))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(4))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A5D ----------------
const ADI_A5D_MultpP = new Decimal(2.625)
const ADI_A5D_Startcost = new Decimal("1e11")
const ADI_A5D_Basecost = new Decimal("1e9")
const ADI_A5D_Basescale = new Decimal(13)

function ADI_A5Dcost(rawPcs) {
	const a5CostPcs = ADI_pricePcs("a", 21, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A5D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a5CostPcs、Basescale^((a5CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A5D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(5))).pow(a5CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A5D_Basescale.pow(a5CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(5))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 5 维）= MultpP^effpcs
function ADI_A5Dmult() {
	const a5EffPcs = ADI_effPcs("a", 21)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(5).times(ADI_ipb12Effect()).pow(a5EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(5))                            // PU0.1：读该维自己的 a5EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(5))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(5))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A6D ----------------
const ADI_A6D_MultpP = new Decimal(2.75)
const ADI_A6D_Startcost = new Decimal("1e15")
const ADI_A6D_Basecost = new Decimal("1e12")
const ADI_A6D_Basescale = new Decimal(18)

function ADI_A6Dcost(rawPcs) {
	const a6CostPcs = ADI_pricePcs("a", 22, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A6D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a6CostPcs、Basescale^((a6CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A6D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(6))).pow(a6CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A6D_Basescale.pow(a6CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(6))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 6 维）= MultpP^effpcs
function ADI_A6Dmult() {
	const a6EffPcs = ADI_effPcs("a", 22)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(6).times(ADI_ipb12Effect()).pow(a6EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(6))                            // PU0.1：读该维自己的 a6EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(6))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(6))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A7D ----------------
const ADI_A7D_MultpP = new Decimal(2.875)
const ADI_A7D_Startcost = new Decimal("1e20")
const ADI_A7D_Basecost = new Decimal("1e15")
const ADI_A7D_Basescale = new Decimal(24)

function ADI_A7Dcost(rawPcs) {
	const a7CostPcs = ADI_pricePcs("a", 23, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A7D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a7CostPcs、Basescale^((a7CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A7D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(7))).pow(a7CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A7D_Basescale.pow(a7CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(7))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 7 维）= MultpP^effpcs
function ADI_A7Dmult() {
	const a7EffPcs = ADI_effPcs("a", 23)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(7).times(ADI_ipb12Effect()).pow(a7EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(7))                            // PU0.1：读该维自己的 a7EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(7))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(7))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A8D ----------------
const ADI_A8D_MultpP = new Decimal(3)
const ADI_A8D_Startcost = new Decimal("1e25")
const ADI_A8D_Basecost = new Decimal("1e20")
const ADI_A8D_Basescale = new Decimal(31)

function ADI_A8Dcost(rawPcs) {
	const a8CostPcs = ADI_pricePcs("a", 24, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_A8D_Startcost).div(ADI_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^a8CostPcs、Basescale^((a8CostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_A8D_Basecost.times(ADI_chDone(5) ? 0.95 : 1).times(ADI_nerf11Mult(8))).pow(a8CostPcs))   // C5B：Basecost ×0.95
	v = v.times(ADI_A8D_Basescale.pow(a8CostPcs.div(7).pow(2)))
	v = v.times(ADI_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADI_ch10CostDiv(8))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（CU4.1：ADcost 最终值 ^0.98）——
	v = v.pow(ADI_cu41AdCostPow())

	return v
}

// ADMult（第 8 维）= MultpP^effpcs
function ADI_A8Dmult() {
	const a8EffPcs = ADI_effPcs("a", 24)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADI_ch4Base(8).times(ADI_ipb12Effect()).pow(a8EffPcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADI_dsMult())                                // DSMult：只乘 A8D
		.times(ADI_dbDimMult())                                // DBMult：所有维度共用
		.times(ADI_pu11Mult(8))                             // PU0.1：读该维自己的 a8EffPcs
		.times(ADI_pu12Mult())                              // PU0.2：全体
		.times(ADI_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADI_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADI_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADI_ch2Curse(8))                        // C2C：倍率 ÷3^序号
		.times(ADI_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADI_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADI_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADI_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADI_ch13Curse(8))                     // C13C：偶数维度倍率 ×0
		.times(ADI_ic(8) ? ADI_cc5RepAmt().max(1).pow(0.5) : 1)   // IC8C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADI_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADI_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// —— ④ 数量 ——
// 数量 = 有效购买数 + 上一维度生产出来的数量
//   · 有效购买数（effPcs）：买一次涨一点，带挑战/升级效果
//   · 生产累积：上一维度按产量持续灌进来的，存 player.a.prod1…prod8
//   注意：**数量不单独存储**，每次现算；买维度只涨购买次数（→ 有效购买数 → 数量）。
function ADI_dimProdAmt(i) {
	if (!player.a) return new Decimal(0)
	const v = player.a["prod" + i]
	return v === undefined ? new Decimal(0) : new Decimal(v)
}
function ADI_addProdAmt(i, x) {
	if (!player.a) return
	player.a["prod" + i] = ADI_dimProdAmt(i).add(x)
}
function ADI_dimAmt(i) {
	if (i < 1 || i > ADI_DIM_COUNT) return new Decimal(0)
	// 数量读效果 pcs：C1C/C7C 的数量与效果数量都走 effPcs 口径
	let v = ADI_effPcs("a", ADI_dimBuyableId(i)).add(ADI_dimProdAmt(i))
	// C1C：A1D 数量 ^0.5；C7C：奇数维度数量 ^0.75
	if (i === 1 && ADI_c(1)) v = v.pow(0.5)
	if (i % 2 === 1 && ADI_c(7)) v = v.pow(0.75)
	return v
}
// A1D–A8D 有效数量总和（旧 C7B 的输入；v0.1.105 起 C7B 改为逐维叠乘，此函数保留备用）
function ADI_totalDimAmt() {
	let t = new Decimal(0)
	for (let i = 1; i <= ADI_DIM_COUNT; i++) t = t.add(ADI_dimAmt(i))
	return t
}

// —— 第 0 反物质维度 A0D（PU1.1 解锁）——
//   · 数量存 player.a.prod0（初值 1；解锁后不低于 1），没有 buyable，靠自产增长
//   · 自产：每 tick 数量 += 数量^0.5 × A0D倍率；**不吃 Tickspeed**
//   · A0D 倍率 = (DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5，IC4B 再 ^1.05
//     不吃 C3C 惩罚 / IC4C / 专属倍率（MultpP^effPcs / PU0.1 自己那项 / DSMult / IC8C）
//   · A0D 数量乘进 Tickspeed 倍率（见 ADI_tsMult）
function ADI_a0Unlocked() { return ADI_puHas(ADI_PU_UPG_PU21) }
function ADI_a0Amt() {
	if (!ADI_a0Unlocked() || !player.a) return new Decimal(0)
	const v = player.a.prod0
	return (v === undefined ? new Decimal(0) : new Decimal(v)).max(1)
}
function ADI_a0Mult() {
	// 【v0.1.93 YG 口径】A0D 倍率吃：维度提升 DBMult、C2B、C3B、C7B、无限力量 Power、
	//   PU0.1 第二个部分（全体项 1+0.1×8维总有效数）、PU0.2、IC4B、IU1.1、IU2.3；
	//   **不吃** C3C 惩罚 / IC4C / 专属倍率（MultpP^effPcs / PU0.1 自己那项 / DSMult / IC8C）。
	let v = new Decimal(1)
		.times(ADI_dbDimMult())          // 维度提升：DBMult
		.times(ADI_ch2Reward())       // C2B
		.times(ADI_ch3Reward())       // C3B
		.times(ADI_ch7Reward())       // C7B
		.times(ADI_powerMult())       // 无限力量 Power
		.times(ADI_pu12Mult())        // PU0.2：全体
		.times(ADI_iu11Effect())      // IU1.1
		.times(ADI_iu23Effect())      // IU2.3
	if (ADI_puHas(ADI_PU_UPG_PU11)) v = v.times(ADI_pu11AllFactor())   // PU0.1 第二个部分（全体项；需买 PU0.1）
	v = v.pow(0.5)                    // 全部以 ^0.5 效果作用于 A0D
	if (ADI_icDone(4)) v = v.pow(1.05)  // IC4B：与 A1D–A8D 同位置（^0.5 之后再 ^1.05）
	v = v.pow(ADI_nerf23Exp())        // Nerf2.3：A0D 倍率也 ^(1/(1+0.04×NG点))（YG 2026-12-02）
	return v
}
// 自产：数量 += 数量^0.5 × A0D倍率 × diff（不吃 Tickspeed）
function ADI_a0Produce(diff) {
	if (!ADI_a0Unlocked() || !player.a) return
	const amt = ADI_a0Amt()
	const gain = amt.pow(0.5).times(ADI_a0Mult()).times(diff)
	const cur = player.a.prod0 === undefined ? new Decimal(1) : new Decimal(player.a.prod0)
	player.a.prod0 = cur.max(1).add(gain)
}

// —— 计数频率（Tkspd）——
// 与维度同构：MultpP = 1.13，价格 Startcost 1 / Basecost 20 / Basescale 3
const ADI_Tkspd_MultpP = new Decimal(1.13)
const ADI_Tkspd_Startcost = new Decimal(1)
const ADI_Tkspd_Basecost = new Decimal(20)
const ADI_Tkspd_Basescale = new Decimal(3)

function ADI_tsPcs() {
	return ADI_pcs("a", 31)
}

// Tkspd 效果 = Tkspd_upg_effect^effpcs（底数是星系加成后的 Tkspd_upg_effect）
// 星系为 0 时 Geffect1 = 0.015×(1+0)^1.5、Geffect2 = 1 → 底数 = MultpP + 0.015
function ADI_tsMult() {
	const tsEffPcs = ADI_tsEffPcs()   // = 自己买的 Tkspd 有效购买数 + TB 的总效果

	// —— 第一步：加减 / 第二步：乘除（底数在 ADI_tsUpgEffect 里：MultpP + Geffect1，再 × Geffect2）——
	// Tkspd_upg_effect^tsEffPcs 也是「来源倍率的幂」→ 归乘除
	let v = ADI_tsUpgEffect().pow(tsEffPcs).times(ADI_iu22Effect())   // IU2.2：×2^(已完成挑战数)
	if (ADI_a0Unlocked()) v = v.times(ADI_a0Amt())             // A0D：Tickspeed 倍率 × A0D 数量（PU1.1 解锁后）

	// —— 第三步：乘方（Nerf2.3：NG2 后 Tickspeed 最终倍率 ^(1/(1+0.04×NG点))）——
	v = v.pow(ADI_nerf23Exp())

	return v
}

// Tkspd 价格 = Startcost × Basecost^costpcs × Basescale^((costpcs/7)^2)
function ADI_tsCost(rawPcs) {
	const tsCostPcs = ADI_pricePcs("a", 31, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_Tkspd_Startcost))

	// —— 第二步：乘除（Basecost^tsCostPcs、Basescale^((tsCostPcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_Tkspd_Basecost.times(ADI_nerf11TsMult()).div(ADI_cu31TsBaseDiv())).pow(tsCostPcs))   // Nerf1.1：×3^(NG点)；CU3.1：÷32
	v = v.times(ADI_Tkspd_Basescale.pow(tsCostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

function ADI_canBuyTs() {
	// 免费=不扣钱，但仍需「买得起」：反物质 ≥ 价格。否则按钮灰色、买满停在此级。
	return player.points.gte(ADI_tsCost())
}

// 买一次 Tkspd：扣钱 → 购买次数 +1（Tkspd 只加等级，不加任何"数量"）
function ADI_buyTsOnce() {
	const cost = ADI_tsCost()
	const free = ADI_amFreeBuy()
	if (player.points.lt(cost)) return false        // 免费=不扣钱，但仍需买得起
	if (!free) player.points = player.points.sub(cost)
	addBuyables("a", 31, new Decimal(1))
	if (player.a) player.a.lastBuy = player.timePlayed || 0   // C3C
	return true
}

function ADI_buyTs() {
	if (!ADI_buyTsOnce()) return
	updateBuyableTemp("a")
}

// 【v0.1.92 恢复用于批量购买】免费模式二分跳级：找「按当前反物质能买得起的最高购买数」，一次设置到位。
// 价格随 pcs 单调上升（底数 >1），二分 O(log pcs)，替代逐次循环 2000 次——C10B 免费 + 自动 DB
// 每 0.05s 重置维度后要重新买满，逐次循环是掉帧主因。
// 口径：costAt(n) = 买「第 n+1 个」的价格（costpcs=n）。买得起第 n+1 个 ⟺ costAt(n) ≤ AM。
//   所以目标 pcs = 最大满足 costAt(n) ≤ AM 的 n 再加 1（买到第 n+1 个）。
// 前置必须用 ADI_canBuyDim/Ts 保证 AM ≥ 首价（历史 bug：AM=0 时二分仍买入）。
const ADI_FREE_MAX_BOUND = 1e6
function ADI_freeMaxPcs(costAt, curPcs) {
	const points = player.points
	const affordable = (n) => costAt(n).lte(points)
	let lo = Math.floor(curPcs)          // 已买 pcs：视为「买得起」的起点
	let hi = lo + 1
	// 前置 ADI_canBuyDim 已保证 affordable(curPcs)（能买下一级）；
	// 若 affordable(curPcs+1) 为 false → 只能买这一个 → 目标 pcs = curPcs+1
	if (!affordable(hi)) return lo + 1
	let guard = 0
	while (affordable(hi) && guard++ < 64 && hi < ADI_FREE_MAX_BOUND) {
		lo = hi
		hi = Math.min(hi * 2, ADI_FREE_MAX_BOUND + 1)
	}
	while (lo + 1 < hi) {
		const mid = Math.floor((lo + hi) / 2)
		if (affordable(mid)) lo = mid
		else hi = mid
	}
	return lo + 1                        // 目标 pcs = 最大可买的「第 n+1 个」
}

// 按钮「价格」一行：免费与非免费都与实际购买同源 —— ADI_dimCost(i) / ADI_tsCost() 本身
// 就是「买下一级」的价格（pricePcs = 当前 pcs，buyOnce 用同一个值扣费/判定）。
// 注意不要再 +1：曾按「当前 pcs + 1」显示，比实际购买价格贵一级，造成显示与实际不符。免费模式不扣费，价格仅作参考。
function ADI_displayDimCost(i) {
	return ADI_dimCost(i)
}
function ADI_displayTsCost() {
	return ADI_tsCost()
}

// refresh=false 供自动化批量调用：本 tick 末尾统一刷一次 tmp，避免每维各刷全层
function ADI_buyMaxTs(refresh = true) {
	if (!ADI_canBuyTs()) return false
	// 免费模式：二分跳级一次设置到位（O(log pcs)），避免逐次循环（见 ADI_buyMaxDim 注释）
	if (ADI_amFreeBuy()) {
		const cur = ADI_tsPcs().toNumber()
		const target = ADI_freeMaxPcs((n) => ADI_tsCost(n), cur)
		if (target <= cur) return false
		setBuyableAmount("a", 31, new Decimal(target))
		if (player.a) player.a.lastBuy = player.timePlayed || 0
		if (refresh) updateBuyableTemp("a")
		return true
	}
	let bought = false
	let guard = 0
	while (guard++ < ADI_BUYMAX_LIMIT && ADI_buyTsOnce()) bought = true
	if (refresh && bought) updateBuyableTemp("a")
	return bought
}

// 维度倍率分发：1..8 → 各自的 ADMult 函数（ADMult 口径含 A0D~A8D；A0D 走 ADI_a0Mult 专属公式）
// Nerf2.3（NG2）：AD 最终倍率 ^(1 / (1 + 0.04×NG点数))，统一在这里做（在各维 IC4C/IC4B 之后）
function ADI_dimMult(i) {
	if (ADI_c(6) && i >= 7) return new Decimal(0)   // C6C：A7D / A8D 倍率 ×0
	let v = new Decimal(1)
	switch (i) {
		case 1: v = ADI_A1Dmult(); break
		case 2: v = ADI_A2Dmult(); break
		case 3: v = ADI_A3Dmult(); break
		case 4: v = ADI_A4Dmult(); break
		case 5: v = ADI_A5Dmult(); break
		case 6: v = ADI_A6Dmult(); break
		case 7: v = ADI_A7Dmult(); break
		case 8: v = ADI_A8Dmult(); break
		default: return new Decimal(1)
	}
	v = v.pow(ADI_nerf23Exp())
	v = v.times(ADI_cb21AdMult())   // CtnB2.1：ADMult ×(lg(20+Continum))^effPcs
	return v
}

// —— 产量 ——
// 单维产量（每秒）= 该维数量 × 该维 ADMult × 计数频率
function ADI_dimProd(i) {
	if (i < 1 || i > ADI_DIM_COUNT) return new Decimal(0)
	return ADI_dimAmt(i).times(ADI_dimMult(i)).times(ADI_tsMult())
}

// 主资源产量：A1D 生产反物质（mod.js 的 getPointGen 调它）
function ADI_pointGen() {
	return ADI_dimProd(1)
}

// 维度链：A2D→A1D … A8D→A7D。
// 每个维度的产量都吃自己的 ADMult 与计数频率；同一 tick 内先算完全部增量再统一累加，
// 避免"同 tick 连锁加速"（A8D 的产出不会在同一 tick 里又被 A7D 拿去生产）。
// 产出累加进**下一维的生产累积**（数量 = 有效购买数 + 生产累积，见 ADI_dimAmt）。
function ADI_produceDims(diff) {
	const step = new Decimal(diff)
	const gains = []
	for (let i = 2; i <= ADI_DIM_COUNT; i++) {
		if (ADI_c(13) && i % 2 === 0) continue   // C13C：偶数维度不产出
		const target = ADI_c(13) ? i - 2 : i - 1 // C13C：奇数维度链式生成 A3D→A1D 等
		if (target < 1) continue
		gains.push([target, ADI_dimProd(i).times(step)])
	}
	// C13C：A1D 仍产反物质（ADI_pointGen 走 ADI_dimProd(1)，无需改这里）
	for (let k = 0; k < gains.length; k++) ADI_addProdAmt(gains[k][0], gains[k][1])
}

// —— 价格分发 ——
// 每个维度有自己独立的价格函数，这里只做 1..8 → 对应函数的转发
function ADI_dimCost(i, rawPcs) {
	switch (i) {
		case 1: return ADI_A1Dcost(rawPcs)
		case 2: return ADI_A2Dcost(rawPcs)
		case 3: return ADI_A3Dcost(rawPcs)
		case 4: return ADI_A4Dcost(rawPcs)
		case 5: return ADI_A5Dcost(rawPcs)
		case 6: return ADI_A6Dcost(rawPcs)
		case 7: return ADI_A7Dcost(rawPcs)
		case 8: return ADI_A8Dcost(rawPcs)
	}
	return null
}

// 反物质超过无限门槛后，AD / Tickspeed 的购买不再消耗反物质（严格大于，等于门槛时仍照常扣费）。
// 里程碑「达成一次即锁存」：达标时写 player.adiAmFree（根字段，跨本层重置保留）；
// 效果读标记而非当前数值，故本层（a）重置后仍生效，只在更高层（inf / NG）重置时清除。
function ADI_amFreeBuy() {
	if (!player.adiAmFree && player.points.gt(ADI_INF_THRESHOLD)) player.adiAmFree = true
	return player.adiAmFree === true
}

function ADI_canBuyDim(i) {
	const cost = ADI_dimCost(i)
	if (cost === null) return false
	// EU1.3：A8D 可以用 IP 买（pcs 倍率 = 1，价格口径不变）
	if (i === 8 && ADI_eu13IpBuyA8d()) return ADI_infPoints().gte(cost)
	// 免费=不扣钱，但仍需「买得起」：反物质 ≥ 价格。否则按钮灰色、买满停在此级。
	return player.points.gte(cost)
}

// 买一次维度：扣钱 → 购买次数 +1（原生 addBuyables）。
// 数量不单独加：数量 = 有效购买数 + 生产累积，购买次数涨了，数量自然跟着涨。
// 单次购买（不刷 tmp）：买成功返回 true。供「买满」循环内部使用，避免每次购买都重算全层 tmp
function ADI_buyDimOnce(i) {
	const cost = ADI_dimCost(i)
	if (cost === null) return false
	const free = ADI_amFreeBuy()
	if (i === 8 && ADI_eu13IpBuyA8d()) {
		if (ADI_infPoints().lt(cost)) return false
		player.inf.points = ADI_infPoints().sub(cost)
	} else {
		if (player.points.lt(cost)) return false    // 免费=不扣钱，但仍需买得起
		if (!free) player.points = player.points.sub(cost)
	}
	addBuyables("a", ADI_dimBuyableId(i), new Decimal(1))
	if (player.a) player.a.lastBuy = player.timePlayed || 0   // C3C
	return true
}

function ADI_buyDim(i) {
	if (!ADI_buyDimOnce(i)) return
	updateBuyableTemp("a")
}

// refresh=false 供自动化批量调用：本 tick 末尾统一刷一次 tmp，避免每维各刷全层
function ADI_buyMaxDim(i, refresh = true) {
	if (!ADI_canBuyDim(i)) return false
	const id = ADI_dimBuyableId(i)
	// 免费模式（AM > 门槛，不扣钱）：二分找目标 pcs 一次写入，O(log pcs) 替代逐次循环。
	// C10B 下 DB 重置不清 AM → 免费 + 自动 DB 每 0.05s 买一次 → 维度反复从 0 买满，是掉帧主因。
	if (ADI_amFreeBuy()) {
		const cur = ADI_pcs("a", id).toNumber()
		const target = ADI_freeMaxPcs((n) => ADI_dimCost(i, n), cur)
		if (target <= cur) return false
		setBuyableAmount("a", id, new Decimal(target))
		if (player.a) player.a.lastBuy = player.timePlayed || 0   // C3C
		if (refresh) updateBuyableTemp("a")
		return true
	}
	// 非免费：逐次购买并扣累计价格（二分无法直接算累计扣费）
	let bought = false
	let guard = 0
	while (guard++ < ADI_BUYMAX_LIMIT && ADI_buyDimOnce(i)) bought = true
	if (refresh && bought) updateBuyableTemp("a")
	return bought
}

// —— 一键买满（所有维度 + Tickspeed）——
// 批量调用各 buyMax(refresh=false)，最后统一刷一次 a 层 tmp：
// 避免 buyMaxBuyable 每次都 updateBuyableTemp("a")（长按 M 时 9 次全层重算会掉帧）。
// DB / 星系是重置项，故意不含在内。
function ADI_canBuyMaxAny() {
	for (let i = 1; i <= ADI_DIM_COUNT; i++) {
		if (ADI_canBuyDim(i)) return true
	}
	return ADI_canBuyTs()
}

function ADI_buyMaxAll() {
	let bought = false
	for (let i = 1; i <= ADI_DIM_COUNT; i++) {
		if (ADI_buyMaxDim(i, false)) bought = true
	}
	if (ADI_buyMaxTs(false)) bought = true
	if (bought) updateBuyableTemp("a")
}


// @@ [04] DS 献祭 @@
// ============================================================
// 维度献祭 / Dimensional Sacrifice / DS
//
//   · 效果：把第 1–7 反物质维度的**生产累积清零**（A8D 不受影响）
//   · 保留：A1D–A7D 的**购买次数不动**（价格不回落）
//           → 数量 = 有效购买数 + 生产累积，所以献祭后数量降到「有效购买数」
//   · 收益：DSMult = ( log10(A1D数量) ÷ 7 )^2，取献祭**前**的 A1D 数量
//   · 生效：A8Dmult × DSMult（只乘第 8 维倍率，见 ADI_A8Dmult）
//   · 条件：有 A8D（数量 > 0）且本次 DSMult > 当前 DSMult；不满足就是不能点，无额外提示
//
//   DSMult 存 player.a.dsMult（当前生效的献祭倍率，初值 **1**）；
//   初值必须为 1：DSMult 是乘在 A8Dmult 上的因子，若初值 0，A8D 在首次献祭前产量恒为 0，
//   而首次献祭又要求「倍率高于当前」，会死锁。取 1 也等价于"倍率 <1 的献祭永远不会被允许"。
//   A8D 上一维不存在，prod8 永远为 0，数量只由自己的有效购买数决定。
// ============================================================

const ADI_DS_LogDivisor = new Decimal(7)   // 公式里的 ÷7
const ADI_DS_Exponent = new Decimal(2)      // 公式里的 ^2

// 当前生效的献祭倍率（上一次献祭得到的值；没献祭过是 1）
function ADI_dsMult() {
	if (!player.a) return new Decimal(1)
	const v = player.a.dsMult
	return v === undefined ? new Decimal(1) : new Decimal(v)
}

// 本次献祭能拿到的倍率 = (log10(A1D数量) ÷ 7)^2
// 用献祭前的 A1D 数量算；A1D 数量为 0 时 log10 无意义，直接返回 0
function ADI_dsMultGain() {
	const amt = ADI_dimAmt(1)
	if (amt.lte(0)) return new Decimal(0)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（q^2 —— 有底数 q、指数是常量 2 → 归乘除）——
	const q = amt.log10().div(ADI_DS_LogDivisor)
	v = v.times(q.pow(ADI_DS_Exponent))
	if (ADI_ic(2)) v = v.times(ADI_dimAmt(1).pow(0.25))     // IC2C：×A1D^0.25
	if (ADI_icDone(2)) v = v.times(ADI_dimAmt(1).pow(0.02)) // IC2B：×A1D^0.02
	if (ADI_cc(2)) v = v.times(ADI_dbMult())                // CC2C：DB 只加成 DS
	// C8B：每次献祭都吃到 ×(1 + 献祭前 A8D 有效数量)^3（放进 gain，canSacrifice 也用同一口径）
	if (ADI_chDone(8)) v = v.times(ADI_dimAmt(8).add(1).pow(3))

	// —— 第三步：乘方（暂无）——

	return v
}

// 能否献祭：要有 A8D，且本次倍率严格高于当前倍率
function ADI_canSacrifice() {
	if (ADI_dimAmt(8).lte(0)) return false
	if (ADI_c(8)) return ADI_dsMultGain().gt(1)   // C8C：相乘制，只要本次获得倍率 >1 即可
	return ADI_dsMultGain().gt(ADI_dsMult())
}

// 执行献祭：记下新倍率 → 清空 A1D–A7D 的生产累积（购买次数保留）
function ADI_doSacrifice() {
	if (!ADI_canSacrifice()) return

	let gain = ADI_dsMultGain()   // C8B 已包含在 gain 里（见 ADI_dsMultGain）
	// C8C：本次倍率 × 当前倍率^0.8（否则替换为本次获得倍率）
	if (ADI_c(8)) gain = gain.times(ADI_dsMult().pow(0.8))

	if (ADI_c(8)) {
		// C8C：献祭重置所有维度 —— A1D–A8D 的购买次数 + 生产累积全清（A8D 也清）
		// Tkspd / DB / 星系 不在「维度」内，保持不动。gain 已在上面用献祭前的数据算好。
		for (let i = 1; i <= 8; i++) {
			if (!player.a) break
			player.a.buyables[ADI_dimBuyableId(i)] = new Decimal(0)
			player.a["prod" + i] = new Decimal(0)
		}
	} else if (!ADI_icDone(2)) {
		// 普通献祭：只清 A1D–A7D 生产累积；购买次数（→ 有效购买数 → 数量的一部分）不动，A8D 不动
		// IC2B：DS 不重置任何东西
		for (let i = 1; i <= 7; i++) {
			if (player.a) player.a["prod" + i] = new Decimal(0)
		}
	}

	player.a.dsMult = gain
	player.a.dsCount = new Decimal(player.a.dsCount || 0).add(1)
}


// @@ [06] DB 提升 @@
// ============================================================
// 维度提升 / Dimension Boost / DB
//
//   · 重置范围：**所有维度 + Tickspeed + 反物质 + DSMult**
//       维度：A1D–A8D 的购买次数与生产累积都清 → 数量归零、价格回到 Startcost
//       Tkspd：购买次数清零
//       反物质：归 0（由 ADI_antiStall 保底补到能买 1 个 A1D，见下）
//       DSMult：回到初值 1（献祭倍率不跨 DB）
//   · 保留：DB 自己的购买次数（→ DBMult）、TB 次数、星系次数、dsCount
//   · 收益：DBMult = MultpP^effpcs（DB 的有效购买数）
//   · 生效：ADMult × DBMult（8 个维度的倍率全部乘上，见各 ADI_A<n>Dmult）
//   · 花费：**A8D**（不是反物质）。数量 ≥ DBcost 才能买
//   · 价格：DBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
//       线性项与平方项都用**价格购买数**（pricePcs）；Scalebase 0.1
// ============================================================

const ADI_DB_BUYABLE_ID = 32          // 购买项 id（与 Tkspd 的 31 同一行）
const ADI_DB_MultpP = new Decimal(3)
const ADI_DB_Startcost = new Decimal(2)
const ADI_DB_Basecost = new Decimal(1.25)
const ADI_DB_Scalebase = new Decimal(0.2)

// DBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
function ADI_dbCost() {
	const dbCostPcs = ADI_pricePcs("a", ADI_DB_BUYABLE_ID)

	// —— 第一步：加减（三项相加；平方项里的乘与幂都是「加减来源的内部构成」→ 全归加减）——
	let v = new Decimal(0).add(ADI_DB_Startcost.add(ADI_DB_Basecost.times(ADI_chDone(6) ? 0.95 : 1).times(dbCostPcs)))   // C6B：Basecost ×0.95
	v = v.add(ADI_DB_Scalebase.times(dbCostPcs).pow(2))

	// —— 第二步：乘除 ——
	v = v.times(ADI_c(6) ? 2 : 1)   // C6C：价格 ×2（界面/门槛/扣款统一读这里）

	// —— 第三步：乘方（暂无）——

	return v
}

// DBMult = MultpP^effpcs（乘在所有维度倍率上）
function ADI_dbMult() {
	const dbEffPcs = ADI_effPcs("a", ADI_DB_BUYABLE_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = DBMultpP × IPB1.1 效果；有底数的幂归乘除）——
	v = v.times(ADI_DB_MultpP.add(ADI_ccDone(2) ? 1 : 0).times(ADI_ipb11Effect()).pow(dbEffPcs))   // CC2B：每个 DB 的基础倍率 +1（3→4）

	// —— 第三步：乘方（暂无）——

	return v
}

// CC2：DB 只加成 DS，所有维度/UI/价格里的 DBMult 都走这个壳（挑战中返回 1）
function ADI_dbDimMult() { return ADI_cc(2) ? new Decimal(1) : ADI_dbMult() }

// 花的是 A8D（C6C 改吃 A6D）；C8C 中 DB 失效
function ADI_canBuyDB() {
	if (ADI_c(8)) return false
	const need = ADI_c(6) ? 6 : 8
	return ADI_dimAmt(need).gte(ADI_dbCost())
}

// —— a 层的重置（DB / 星系 / TB 共用）——
// 用引擎原生 `layerDataReset(layer, keep)`（js/game.js:140）：
//   · 148 行 Vue.set 把 buyables 换成**新对象**，153 行 layOver 只覆盖新对象，
//     158–160 行再把 keep 里存的**旧对象引用**装回 → keep:["buyables"] 能原生保留全部购买次数（已达成效果）。
//   · dsCount 是 startData 字段（row1.js:67），必须一起 keep，否则会被 layOver 复原成 0。
//   · 引擎没有「只保留某几个 buyable」的原生 API，所以保留全部后，再用原生 setBuyableAmount
//     把本次重置范围内、不该留的 id 清零（js/utils/easyAccess.js:37）。
// 反物质不归 layerDataReset 管（本层 startData 没有 points），手动归 0，由 ADI_antiStall 兜底补回。
// a 层 buyable 的**数字** id（引擎会往 buyables 对象注入 layer/rows/cols 等非数字键，
// 必须滤掉——旧版 Number("rows")=NaN 会让 setBuyableAmount 在 buyables 上塞 "NaN" 垃圾键）
function ADI_aBuyableIds() {
	const out = []
	const def = layers && layers.a && layers.a.buyables
	if (!def) return out
	for (const id in def) {
		if (!/^\d+$/.test(id)) continue
		out.push(Number(id))
	}
	return out
}

// a 层重置（DB / 星系 / TB / Ctn 共用）。keepBuyableIds = 要保留次数的 buyable id（1–3 个）。
// resetLevel = 本次重置级别（Ctn=2 / DB=3 / TB=4 / G=5），传给 ADI_resetCtnContent 由保留级别框架判定是否清 Ctn。
// 重置链 AD/Tkspd —— DS —— Ctn —— DB —— TB —— G —— I：高层重置清低层所有内容。
// 统一按保留级别决定 DB/TB/G 次数是否保留（C10B / C12B / 无限里程碑1 都改保留级别）。
function ADI_aKeepBuyables(resetLevel) {
	const keep = []
	if (!ADI_isResetBy("db", resetLevel)) keep.push(ADI_DB_BUYABLE_ID)
	if (!ADI_isResetBy("tb", resetLevel)) keep.push(ADI_TB_BUYABLE_ID)
	if (!ADI_isResetBy("g", resetLevel)) keep.push(ADI_G_BUYABLE_ID)
	return keep
}
// 用引擎原生 layerDataReset 复用旧 buyables 对象（快路径，避免 layOver 深拷贝），再逐个清零不在 keep 里的 id。
function ADI_resetLayerA(keepBuyableIds, keepAM, resetLevel) {
	// keep milestones / infTimer / peakDimBoost：C3B 的「本次无限秒数」与 C13B 的「本次无限 DB 峰值」跨普通重置保留；
	//   只有无限重置 / 挑战进出走 ADI_resetInfTimer() 才清零
	// keep buyables：复用旧对象（引擎快路径），下面只清零本次重置范围内的 id
	layerDataReset("a", ["buyables", "dsCount", "milestones", "infTimer", "peakDimBoost"])

	const ids = ADI_aBuyableIds()
	for (let i = 0; i < ids.length; i++) {
		if (keepBuyableIds.indexOf(ids[i]) >= 0) continue
		setBuyableAmount("a", ids[i], new Decimal(0))
	}

	if (!keepAM) player.points = new Decimal(0)
	updateBuyableTemp("a")
	if (typeof ADI_resetCtnContent === "function") ADI_resetCtnContent(resetLevel)
}

// DB 的重置范围：所有维度 + Tkspd + 反物质 + DSMult
// 保留：DB 自己的次数（32）、TB 次数（34）、星系次数（33）、献祭次数（dsCount）
function ADI_doDBReset() {
	if (ADI_autoActive(17)) return   // QoL「DB 不重置」（CC2B 完成后解锁）
	// C13B 峰值在 ADI_buyDB() 买完 DB 时记录（QoL 早退时不能依赖这里）
	// C10B 改 DB 保留级别到 TB：DB 重置仍清 AM，但 DB 次数在更高级重置中保留
	ADI_resetLayerA(ADI_aKeepBuyables(3), false, 3)   // 重置级别 DB=3
}

// 买一次 DB：扣 A8D → DB 购买次数 +1（→ DBMult）→ 重置所有维度 / Tkspd / 反物质 / DSMult
// 注：A8D 随后也会被重置清零（"重置所有维度"），所以扣款的实际效果等价于"门槛检查"；
//     这里仍然先扣，是为了语义完整、以及以后若把 A8D 排除出重置范围时行为仍然正确。
function ADI_buyDB() {
	if (!ADI_canBuyDB()) return
	const cost = ADI_dbCost()
	setBuyableAmount("a", ADI_dimBuyableId(ADI_c(6) ? 6 : 8), ADI_dimAmt(ADI_c(6) ? 6 : 8).sub(cost))
	addBuyables("a", ADI_DB_BUYABLE_ID, new Decimal(1))
	// C13B：追踪本次无限期间 DB 峰值（必须在重置前取；CC2B 下 doDBReset 早退，只有买 DB 这一条路径）
	{
		const dbNow = ADI_pcs("a", ADI_DB_BUYABLE_ID)
		if (player.a && dbNow.gt(player.a.peakDimBoost || 0)) player.a.peakDimBoost = dbNow
	}
	// 不在这里刷 tmp：紧接着的 ADI_doDBReset → ADI_resetLayerA 末尾已刷一次，
	// 买前那次是重复的（自动 DB 高频触发时白白多刷一遍全层 tmp）。ADI_dimAmt 走 player 不依赖 tmp。
	ADI_doDBReset()
}


// @@ [07] 星系 G @@
// ============================================================
// 星系 / Galaxy / G
//
//   · 重置范围：**反物质维度（A1D–A8D，购买次数 + 生产累积） + Tickspeed + DS + DB**
//       DS：dsMult 归 1；dsCount 不在 DS 保留级别框架里，跨普通重置保留（YG 2026-12-02：只在 IC2C 自动献祭间隔有用）
//       DB：购买次数归 0 → DBMult 归 1
//       反物质：归 0（由 ADI_antiStall 补回能买 1 个 A1D 的钱，不会死锁）
//   · 保留：星系自己的购买次数、反物质
//   · 花费：**A8D**（与 DB 同）；A8D 数量 ≥ Gcost 才能买
//   · 价格：Gcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
//       4.1 + 4.5 × costpcs + (0.8 × costpcs)^2  (Startcost 4.1 / Basecost 4.5 / Scalebase 0.8)
//       两项都用**价格购买数**（与 DB 同口径；当前 pricePcs = pcs，数值无差别）
//   · 效果（没有 MultpP）：
//       Geffect1 = 0.015 × (1 + G)^1.5
//       Geffect2 = 1.01^G
//       Tkspd_upg_effect = (TkspdMultP + Geffect1) × Geffect2     ← TkspdMultP = 1.13
//       Tkspd 效果 = Tkspd_upg_effect ^ (Tkspd 的有效购买数)
// ============================================================

const ADI_G_BUYABLE_ID = 33          // 购买项 id（第 3 行：31 Tkspd / 32 DB / 33 星系）
const ADI_G_Startcost = new Decimal(4.1)
const ADI_G_Basecost = new Decimal(4.5)
const ADI_G_Scalebase = new Decimal(0.8)
const ADI_G_Eff1Coef = new Decimal(0.015)  // Geffect1 的系数
const ADI_G_Eff1Exp = new Decimal(1.5)   // Geffect1 的指数 (1+G)^1.5
const ADI_G_Eff2Base = new Decimal(1.01)   // Geffect2 的底数

// 星系数量（效果读有效购买数；当前 effPcs = pcs）
function ADI_gPcs() {
	return ADI_effPcs("a", ADI_G_BUYABLE_ID)
}

// Gcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
function ADI_gCost() {
	const gCostPcs = ADI_pricePcs("a", ADI_G_BUYABLE_ID)

	// —— 第一步：加减（三项相加；平方项里的乘与幂都是「加减来源的内部构成」→ 全归加减）——
	let v = new Decimal(0).add(ADI_G_Startcost.add(ADI_G_Basecost.times(ADI_chDone(6) ? 0.95 : 1).times(gCostPcs)))   // C6B：Basecost ×0.95
	v = v.add(ADI_G_Scalebase.times(gCostPcs).pow(2))

	// —— 第二步：乘除 ——
	v = v.times(ADI_c(6) ? 2 : 1)   // C6C：价格 ×2

	// —— 第三步：乘方（暂无）——

	return v
}

// Geffect1 = 0.015 × (1 + G)^1.5
function ADI_geffect1() {
	let G = ADI_gPcs()
	if (ADI_c(11)) G = G.times(0.2)   // C11C：计算加成时 G ×0.2

	// —— 第一步：加减（系数 0.015 + C11B 的 0.005；底数 1 + G）——
	let v = new Decimal(1)
	let coef = ADI_G_Eff1Coef.add(ADI_chDone(11) ? 0.005 : 0)   // C11B：系数 +0.005
	let base = new Decimal(1).add(G)

	// —— 第二步：乘除（(1+G)^1.5 是「作用于该因子的乘方」→ 归乘除）——
	v = v.times(coef.times(base.pow(ADI_G_Eff1Exp)))

	// —— 第三步：乘方（暂无：没有「对最终结果」的乘方）——

	return v
}

// Geffect2 = 1.01^G
function ADI_geffect2() {
	let G = ADI_gPcs()
	if (ADI_c(11)) G = G.times(0.2)   // C11C

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（1.01^G —— 有底数 1.01、指数是星系数 → 归乘除）——
	v = v.times(ADI_G_Eff2Base.add(ADI_icDone(3) ? 0.005 : 0).add(ADI_cu52GBaseAdd()).pow(G))

	// —— 第三步：乘方（暂无）——

	return v
}

// Tkspd_upg_effect = (TkspdMultP + Geffect1) × Geffect2
function ADI_tsUpgEffect() {
	// —— 第一步：加减 ——
	let v = new Decimal(0).add(ADI_Tkspd_MultpP.add(ADI_chDone(9) ? 0.01 : 0).add(ADI_geffect1()).add(ADI_pu22Effect()).add(ADI_cb31TsMultpPAdd()))   // C9B：+0.01；PU1.2：+0.01×PU数量；CtnB3.1：+0.003×effPcs

	// —— 第二步：乘除 ——
	v = v.times(ADI_geffect2())
	if (ADI_ic(3)) v = v.times(new Decimal(1.1).pow(ADI_gPcs()))   // IC3C：×1.1^G

	// —— 第三步：乘方（在 ADI_tsMult 里对 effpcs 做）——

	return v
}

// 花的是 A8D（C6C 改吃 A6D）；C8C 中星系失效
function ADI_canBuyG() {
	if (ADI_c(8)) return false
	const need = ADI_c(6) ? 6 : 8
	return ADI_dimAmt(need).gte(ADI_gCost())
}

// 星系的重置范围：所有维度 + Tkspd + DS + DB + 反物质
// 保留：星系自己的次数（33）、献祭次数（dsCount）
function ADI_doGalaxyReset() {
	if (ADI_autoActive(19)) return   // QoL「G 不重置」（CC4B 完成后解锁）
	ADI_resetLayerA(ADI_aKeepBuyables(5), false, 5)   // 重置级别 G=5
}

// 买一次星系：扣 A8D → 星系次数 +1 → 重置维度 / Tkspd / DS / DB / **TB**（反物质与星系次数保留）
function ADI_buyG() {
	if (!ADI_canBuyG()) return
	const cost = ADI_gCost()
	setBuyableAmount("a", ADI_dimBuyableId(ADI_c(6) ? 6 : 8), ADI_dimAmt(ADI_c(6) ? 6 : 8).sub(cost))
	addBuyables("a", ADI_G_BUYABLE_ID, new Decimal(1))
	// tmp 刷新交给 ADI_doGalaxyReset → ADI_resetLayerA（避免重复刷全层）
	ADI_doGalaxyReset()
}


// @@ [08] TB 计数频率强化 @@
// ============================================================
// 计数频率强化 / Tickspeed Boost / TB
//
//   · 解锁：达成「1 NG 点」里程碑后才出现（ADI_ngMilestone1()）
//   · 花费：**A8D**（数量 ≥ TBcost），与 DB / 星系同一套重置价格公式
//       TBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
//       Startcost 3 / Basecost 2 / Scalebase 0.4
//   · 重置范围：**DB 及 DB 之前的一切** —— 维度（购买次数 + 生产累积）、Tkspd、DS、DB 次数、反物质归 0；
//       保留 TB 自己、星系、献祭次数。→ 层级顺序：DS < DB < TB < 星系
//   · **会被星系（G）重置**（G 的重置范围含 TB）
//   · **没有 MultpP**；效果直接加在「Tkspd 的有效购买数」上：
//       第一效果 = 4 × TB 有效购买数
//       第二效果 = 10 × (TB 有效购买数)^0.75
//       Tkspd 效果 = Tkspd_upg_effect ^ (Tkspd 有效购买数 + 第一效果 + 第二效果)
// ============================================================

const ADI_TB_BUYABLE_ID = 34          // 购买项 id（页面排在 DB 32 与星系 33 之间）
const ADI_TB_Startcost = new Decimal(3)
const ADI_TB_Basecost = new Decimal(2)
const ADI_TB_Scalebase = new Decimal(0.4)
const ADI_TB_Eff1Coef = new Decimal(4)     // 第一效果系数
const ADI_TB_Eff2Coef = new Decimal(10)    // 第二效果系数
const ADI_TB_Eff2Exp = new Decimal(0.75)    // 第二效果的指数

function ADI_tbPcs() {
	return ADI_pcs("a", ADI_TB_BUYABLE_ID)
}

// inf 层里程碑 12：DB 购买数达到 75 后，DB 保留级别提高到 G(5)。
// 锁存标记 adiDbKeepG 存 player 根字段（DB 次数会被无限重置清零，故必须锁存）；NG / E 重置时清。
const ADI_DB_KEEP_G_THRESHOLD = new Decimal(75)
function ADI_dbKeepGMilestone() {
	if (!player.adiDbKeepG && ADI_pcs("a", ADI_DB_BUYABLE_ID).gte(ADI_DB_KEEP_G_THRESHOLD)) player.adiDbKeepG = true
	return player.adiDbKeepG === true
}

// TB 有效购买数（效果读它；当前 = pcs）
function ADI_tbEffPcs() {
	return ADI_effPcs("a", ADI_TB_BUYABLE_ID)
}

// TBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
function ADI_tbCost() {
	const tbCostPcs = ADI_pricePcs("a", ADI_TB_BUYABLE_ID)

	// —— 第一步：加减（三项相加；平方项里的乘与幂都是「加减来源的内部构成」→ 全归加减）——
	let v = new Decimal(0).add(ADI_TB_Startcost.add(ADI_TB_Basecost.times(ADI_chDone(6) ? 0.95 : 1).times(tbCostPcs)))   // C6B：Basecost ×0.95
	v = v.add(ADI_TB_Scalebase.times(tbCostPcs).pow(2))

	// —— 第二步：乘除（暂无）——

	// —— 第三步：乘方（暂无）——

	return v
}

// 第一效果 = 4 × TB 有效购买数
function ADI_tbEff1() {
	if (ADI_c(12)) return new Decimal(0)   // C12C：第一效果失效
	const tb = ADI_tbEffPcs()

	// —— 第一步：加减（TB 第一效果的系数：4 + IU1.3 的 2）——
	let v = new Decimal(1)
	let coef = ADI_TB_Eff1Coef.add(ADI_iu13TBExtra())   // IU1.3：系数 +2

	// —— 第二步：乘除 ——
	v = v.times(coef.times(tb))

	// —— 第三步：乘方（暂无）——

	return v
}

// 第二效果 = 10 × (TB 有效购买数)^0.75
function ADI_tbEff2() {
	const tb = ADI_tbEffPcs()

	// —— 第一步：加减（第二效果的系数：10 − C12C 的 6）——
	let v = new Decimal(1)
	let coef = ADI_TB_Eff2Coef.sub(ADI_c(12) ? 6 : 0).add(ADI_cu22TBCoefAdd())   // C12C：−6；CU2.2：+3

	// —— 第二步：乘除（TB^0.75 是「作用于该因子的乘方」→ 归乘除）——
	v = v.times(coef.times(tb.pow(ADI_TB_Eff2Exp.add(ADI_ccDone(3) ? 0.05 : 0))))

	// —— 第三步：乘方（暂无：没有「对最终结果」的乘方）——

	return v
}

// 总效果（按钮上显示的就是它）：第一效果 + 第二效果 = 加给 Tkspd 有效购买数的量
function ADI_tbEffect() {
	return ADI_tbEff1().add(ADI_tbEff2())
}

// Tkspd 的效果指数 = 自己买的数量 + TB 的总效果 + IU3.1 的 8×星系有效数量
function ADI_tsEffPcs() {
	// —— 第一步：加减 ——
	let v = ADI_effPcs("a", 31).add(ADI_tbEffect()).add(ADI_iu31Effect())
	// —— 第二步：乘除 ——
	if (ADI_c(9)) v = v.times(0.5)   // C9C：有效购买数 ×0.5（不取整）
	if (ADI_cc(3)) v = v.div(5)      // CC3C：Tickspeed 效果数量 ÷5
	// —— 第三步：乘方 ——
	if (ADI_ic(3)) v = v.pow(0.75)   // IC3C：有效数量 ^0.75
	return v
}

function ADI_canBuyTB() {
	if (!ADI_ngMilestone1()) return false
	return ADI_dimAmt(8).gte(ADI_tbCost())
}

// 单次购买（不刷 tmp）：扣 A8D → TB 次数 +1
function ADI_buyTBOnce() {
	if (!ADI_canBuyTB()) return false
	setBuyableAmount("a", ADI_dimBuyableId(8), ADI_dimAmt(8).sub(ADI_tbCost()))
	addBuyables("a", ADI_TB_BUYABLE_ID, new Decimal(1))
	return true
}

function ADI_buyTB() {
	if (!ADI_buyTBOnce()) return
	// tmp 刷新交给 ADI_doTBReset → ADI_resetLayerA（避免重复刷全层）
	ADI_doTBReset()
}

// TB 的重置范围：DB 及 DB 之前的一切；保留 TB 自己、星系、献祭次数
function ADI_doTBReset() {
	if (ADI_autoActive(18)) return   // QoL「TB 不重置」（CC3B 完成后解锁）
	// C12B 改为 TB 保留级别提升到 G，由 ADI_keepLevel("tb") 统一判定
	ADI_resetLayerA(ADI_aKeepBuyables(4), false, 4)   // 重置级别 TB=4
}


// @@ [10] 保底 Anti-stall @@
// ============================================================
// 保底 / Anti-stall
//
//   条件：**没有 A1D（数量 = 0）且反物质不足以买 1 个 A1D**
//   动作：把反物质补到正好能买 1 个 A1D 的价格（不做别的，玩家仍需自己点）
//
//   用途：DB 会把反物质归 0、维度全清，没有它就会卡死在"没钱也没产量"。
//   每 tick 在 a 层 update() 里先跑，所以任何清零后最多一帧就恢复。
// ============================================================
function ADI_antiStall() {
	if (!player.a) return
	if (ADI_dimAmt(1).gt(0)) return          // 还有 A1D 就不干预
	const cost = ADI_A1Dcost()
	if (player.points.lt(cost)) player.points = cost
}

