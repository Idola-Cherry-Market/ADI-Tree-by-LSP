/* core-rep.js —— 复制品 Rep
 */

// 复制品 Rep：数量存 player.rep.points（≥1），timer 累加；每 interval 秒数量 × 复制能力。
// 两条升级花 IP；Rep 倍率 (lg(10+Rep))^3 乘进 ID 倍率；无限重置清数量与计时（IC8B 例外）。

const ADI_REP_INTERVAL_ID = 11
const ADI_REP_POWER_ID = 12

function ADI_repAmt() {
	if (!player.rep || player.rep.points === undefined) return new Decimal(1)
	return new Decimal(player.rep.points).max(1)   // 数量下限 1（重置后为 0 时也按 1 计）
}
// CC5C：计算加成时的复制品数量 ^0.2（只影响加成，不影响复制间隔/成长）
function ADI_cc5RepAmt() { return ADI_cc(5) ? ADI_repAmt().pow(0.2) : ADI_repAmt() }
// 计算「加成」时用的复制品数量：CC5C 口径。ER2.36 已改为 RepU 价格效果（见 ADI_repCost）。
// 只用于加成公式（Rep 倍率 / IC8C / ER6.3-6.5），不用于复制间隔与成长。
function ADI_repBonusAmt() {
	return ADI_cc5RepAmt()
}

// 价格（花 IP）：指数按三段式构造，有底数的幂全归乘除步；rawPcs 供免费二分买满
function ADI_repCost(id, rawPcs) {
	const repPcs = ADI_costPcs("rep", id, rawPcs)

	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const expBase = id === ADI_REP_INTERVAL_ID
		? new Decimal(60).add(repPcs.times(12))
		: new Decimal(60).add(repPcs.times(6))

	// —— 第二步：乘除 ——
	const divPart = repPcs.div(ADI_costScaleDiv())
	const tail = id === ADI_REP_INTERVAL_ID
		? new Decimal(3).times(divPart.pow(2))
		: new Decimal(0.2).times(divPart.pow(new Decimal(1.5)))
	const exp = expBase.add(tail)
	v = v.times(new Decimal(10).pow(exp))
	// ER2.56（E→Rep）：RepU 价格 ÷ EP^69；EP=0 时该除项按 1（避免 /0 变 NaN）
	if (ADI_erHas(2, 56)) {
		const ep = ADI_eternityPoints()
		if (ep.gt(0)) v = v.div(ep.pow(69))
	}
	// ER2.36（Ctn→Rep）：RepU 价格 ÷(Ctn5 资源乘积)^3；乘积=0 时该除项按 1
	if (ADI_erHas(2, 36)) {
		const ctnProd = ADI_erCtn5Product()
		if (ctnProd.gt(0)) v = v.div(ctnProd.pow(3))
	}

	// —— 第三步：乘方 ——
	if (ADI_ec(10)) v = v.pow(3)   // EC10C：价格整体 ^3（pcs×3 已在 costPcs 规则表）

	return v
}

// 复制速度（相对倍率）：所有速度效果直接作用于速度；ER2.46 乘 49^力量指数，EC10C 再对速度 ^0.75。
// 升级 11 从「复制间隔升级」改为「复制速度升级」：每 effPcs ×1.09（等价于原间隔 ÷1.09^effPcs）。
function ADI_repSpeed() {
	// —— 第一步：加减 ——
	let v = new Decimal(1)

	// —— 第二步：乘除 ——
	v = v.times(new Decimal(1.09).pow(ADI_effPcs("rep", ADI_REP_INTERVAL_ID)))
	if (ADI_icDone(6)) v = v.times(ADI_tsEffPcs().pow(0.25).max(1))   // IC6B：复制速度 ×Ts有效数量^0.25
	if (ADI_erHas(2, 16)) v = v.times(2880)   // ER2.6（直接→Rep）：复制速度 ×28
	if (ADI_erHas(2, 26)) v = v.times(ADI_tsEffPcs().pow(2.75).max(1))   // ER2.26（AM→Rep）：复制速度 ×Ts有效数量^1.75
	if (ADI_erHas(2, 46)) v = v.times(new Decimal(49).pow(ADI_powerExp()))   // ER2.46（Inf→Rep）：复制速度 ×49^(Inf PWR 指数)

	// —— 第三步：乘方 ——
	if (ADI_ec(10)) v = v.pow(0.5)   // EC10C：复制速度 ^0.5

	return v
}

// 复制间隔（秒）= 基础间隔 ÷ 复制速度（间隔另算，不再对间隔取指数）
function ADI_repInterval() {
	const lr = ADI_repAmt().log10()

	// —— 第一步：加减 ——
	const base = new Decimal(1).add(lr.times(0.001))

	// —— 第二步：乘除 ——
	return new Decimal(1.2).times(base)
		.times(new Decimal(2.5).pow(lr.div(5000).pow(1.5)))
		.div(ADI_repSpeed())
}

// ER1.6.1（Rep→直接）平方前的复制能力 = 基础复制能力 ×7.5（未 ^2 的值）。
// 供 ER 按钮显示「只显示 ^2 带来的倍率」= 平方前的底数（x² 相对 x 的倍率就是 x 本身）。
function ADI_er161BeforeSquare() {
	let v = new Decimal(1).add(ADI_effPcs("rep", ADI_REP_POWER_ID).times(0.04)).add(ADI_cu42RepPowerAdd())   // CU4.2：+0.03×(lg(100+Exponent))^0.75
	if (ADI_erHas(2, 46)) v = v.times(new Decimal(49).pow(ADI_powerExp()))   // ER2.46（Inf→Rep）：复制能力 ×49^(Inf PWR 的指数)
	return v.times(7.5)
}
// 复制能力 = 1 + 0.04×effPcs
function ADI_repPower() {
	// —— 第一步：加减 ——
	let v = new Decimal(1).add(ADI_effPcs("rep", ADI_REP_POWER_ID).times(0.04)).add(ADI_cu42RepPowerAdd())   // CU4.2：+0.03×(lg(100+Exponent))^0.75
	if (ADI_erHas(2, 46)) v = v.times(new Decimal(49).pow(ADI_powerExp()))   // ER2.46（Inf→Rep）：复制能力 ×49^(Inf PWR 的指数)
	if (ADI_erHas(1, 61)) v = ADI_er161BeforeSquare().pow(2)   // ER6.1（Rep→直接）：复制能力 ×7.5 后 ^2
	if (ADI_ec(10)) v = v.pow(0.5)   // EC10C：复制能力 ^0.5
	return v
}

// 复制品倍率 = (lg(10+Rep))^3，乘进每个 ID 的倍率
function ADI_repMult() {
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(10).add(ADI_repBonusAmt()).log10()

	// —— 第二步：乘除 ——
	v = v.times(base.pow(3))

	return v
}

// 每 interval 秒 Rep 数量 × 能力（guard 防止极端小间隔死循环）
// 旧写法在触发 guard 时把 timer 直接清零 —— 会静默丢掉「本次所有未处理的复制时间」，
// 长离线补帧时表现为复制品少涨一大截。改为保留余数（下一帧继续消化）+ 只提示一次。
let ADI_REP_GUARD_WARNED = false
function ADI_repTick(diff) {
	if (!player.rep) return
	player.rep.timer = (player.rep.timer || 0) + diff
	let guard = 0
	const interval = ADI_repInterval().toNumber()
	if (!(interval > 0)) {
		// 复制速度过快时 interval.toNumber() 会被压成 0（或上游异常变 NaN），
		// 此时不能空转不复制：按 YG 口径直接给一次 1.79e308 倍跳跃。
		player.rep.timer = 0
		player.rep.points = ADI_repAmt().times(new Decimal("1.79e308"))
		return
	}
	while (player.rep.timer >= interval && guard++ < 1000) {
		player.rep.timer -= interval
		player.rep.points = ADI_repAmt().times(ADI_repPower())
	}
	if (guard >= 1000) {
		if (!ADI_REP_GUARD_WARNED) {
			ADI_REP_GUARD_WARNED = true
			console.warn("[ADI] Replicanti 单帧复制次数达到上限 1000，剩余 " + player.rep.timer + " 秒将顺延到后续帧（不再清零）")
		}
	}
}

// 单次购买复制品升级（不刷 tmp；口径 effPcs = costPcs = pcs）
function ADI_buyRepOnce(id) {
	if (id !== ADI_REP_INTERVAL_ID && id !== ADI_REP_POWER_ID) return false
	const cost = ADI_repCost(id)
	if (!player.rep || !player.inf || !player.inf.points) return false
	// 无限里程碑2（IP>1e1000，ID 免费）扩展到 RepU1/2：只免花费不免门槛
	const free = ADI_idFreeBuy()
	// 免费=不扣费，但仍需买得起：IP ≥ 价格。
	if (player.inf.points.lt(cost)) return false
	if (!free) player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("rep", id, ADI_pcs("rep", id).add(1))
	return true
}

// 买一次：花 IP → pcs +1
function ADI_buyRep(id) {
	if (!ADI_buyRepOnce(id)) return false
	updateBuyableTemp("rep")
	return true
}

// 买满单个复制品升级：refresh=false 供自动化批量调用
// IP 免费时二分跳级一次写入（不扣 IP，但仍要买得起）。
function ADI_buyMaxRep(id, refresh = true) {
	if (ADI_infPoints().lt(ADI_repCost(id))) return false
	return ADI_bulkBuy(
		"rep", id, ADI_pcs("rep", id), ADI_infPoints(), (n) => ADI_repCost(id, n),
		(spent) => { player.inf.points = ADI_infPoints().sub(spent) },
		ADI_idFreeBuy(), refresh
	)
}
