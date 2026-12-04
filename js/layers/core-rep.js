/* core-rep.js —— 复制品 Rep
 * 从 core.js 拆出（2026-12-01，原 @@ [14]）；函数名与数值不变，仅物理位置变化。
 * 所有 core-*.js 必须在 ui-text/side/row1/row2/row3/tree 之前加载；顺序见 js/mod.js 的 modFiles。
 */

// @@ [14] 复制品 Rep @@
// ============================================================
// 复制品 / Replicanti / Rep（数值照旧版，写法按新版四类口径 + 三段式）
//   · 资源 = player.rep.points（初值 1）；player.rep.timer = 秒累加器
//   · 两条升级花 IP：11 = 复制间隔（间隔 ×0.9^pcs），12 = 复制能力（能力 = 1 + 1.5%×effPcs）
//   · 价格：11 = 10^(70 + 10×pcs + (pcs÷7)^2)；12 = 10^(70 + 5×pcs + 0.2×(pcs÷7)^1.5)
//   · 间隔 = 1.2 × (1 + 0.01×lg(Rep)^0.5) × 1.8^(lg(Rep)/500) × 0.9^effPcs
//   · 能力 = 1 + effPcs×0.015；每 interval 秒 Rep 数量 × 能力
//   · Rep 倍率 = (lg(10+Rep))^3，乘进每个 ID 的倍率（ADI_idMult）
//   · 无限重置清 Rep 数量与计时（等级保留）；IC8B 完成后不清
// ============================================================

const ADI_REP_INTERVAL_ID = 11
const ADI_REP_POWER_ID = 12

function ADI_repAmt() {
	if (!player.rep || player.rep.points === undefined) return new Decimal(1)
	return new Decimal(player.rep.points).max(1)   // 数量下限 1（重置后为 0 时也按 1 计）
}
// CC5C：计算加成时的复制品数量 ^0.2（只影响加成，不影响复制间隔/成长）
function ADI_cc5RepAmt() { return ADI_cc(5) ? ADI_repAmt().pow(0.2) : ADI_repAmt() }

// 价格（花 IP）：指数按三段式构造，有底数的幂全归乘除步
function ADI_repCost(id) {
	const repPcs = ADI_pricePcs("rep", id)

	// —— 第一步：加减（指数的常数项 + 线性项）——
	let v = new Decimal(1)
	const expBase = id === ADI_REP_INTERVAL_ID
		? new Decimal(70).add(repPcs.times(10))
		: new Decimal(70).add(repPcs.times(5))

	// —— 第二步：乘除（(repPcs÷7)^n 与 10^指数 都归乘除）——
	const divPart = repPcs.div(7)
	const tail = id === ADI_REP_INTERVAL_ID
		? divPart.pow(2)
		: new Decimal(0.2).times(divPart.pow(1.5))
	const exp = expBase.add(tail)
	v = v.times(new Decimal(10).pow(exp))

	// —— 第三步：乘方（暂无）——

	return v
}

// 复制间隔（秒）= 1.2 × (1+0.01×lg(Rep)^0.5) × 1.8^(lg(Rep)/500) × 0.9^effPcs
function ADI_repInterval() {
	const lr = ADI_repAmt().log10()

	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(1).add(lr.pow(0.5).times(0.01))

	// —— 第二步：乘除（有底数的幂全在这里）——
	v = v.times(new Decimal(1.2).times(base))
		.times(new Decimal(1.8).pow(lr.div(500)))
		.times(new Decimal(0.9).pow(ADI_effPcs("rep", ADI_REP_INTERVAL_ID)))
	if (ADI_icDone(6)) v = v.div(ADI_tsEffPcs().pow(0.25).max(1))   // IC6B：复制速度 ×Ts有效数量^0.25（间隔取倒数）

	// —— 第三步：乘方（暂无）——

	return v
}

// 复制能力 = 1 + 0.015×effPcs
function ADI_repPower() {
	// —— 第一步：加减 ——
	const v = new Decimal(1).add(ADI_effPcs("rep", ADI_REP_POWER_ID).times(0.015)).add(ADI_cu42RepPowerAdd())   // CU4.2：+0.01×(lg(100+Exponent))^0.75

	// —— 第二步：乘除 ——
	// 暂无

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// 复制品倍率 = (lg(10+Rep))^3，乘进每个 ID 的倍率
function ADI_repMult() {
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(10).add(ADI_cc5RepAmt()).log10()

	// —— 第二步：乘除（有底数的幂归乘除）——
	v = v.times(base.pow(3))

	// —— 第三步：乘方（暂无）——

	return v
}

// 每 interval 秒 Rep 数量 × 能力（guard 防止极端小间隔死循环）
function ADI_repTick(diff) {
	if (!player.rep) return
	player.rep.timer = (player.rep.timer || 0) + diff
	let guard = 0
	const interval = ADI_repInterval().toNumber()
	while (player.rep.timer >= interval && guard++ < 1000) {
		player.rep.timer -= interval
		player.rep.points = ADI_repAmt().times(ADI_repPower())
	}
	if (guard >= 1000) player.rep.timer = 0
}

// 买复制品升级：花 IP → pcs +1（口径 effPcs = pricePcs = pcs）
function ADI_buyRep(id) {
	if (id !== ADI_REP_INTERVAL_ID && id !== ADI_REP_POWER_ID) return false
	const cost = ADI_repCost(id)
	if (!player.rep || !player.inf || !player.inf.points || player.inf.points.lt(cost)) return false
	player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("rep", id, ADI_pcs("rep", id).add(1))
	updateBuyableTemp("rep")
	return true
}

