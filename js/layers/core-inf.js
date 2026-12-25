/* core-inf.js —— 无限层：IP / ID1–ID8 / IPB1.1–1.4 / IU1.1–3.4
 */

// 无限 I：重置 AM 层全部内容（维度/Tkspd/DS/DB/星系/反物质），不动挑战层。
// IP gain = 10^(log10(重置前 AM) ÷ (300 + 20×NG点²))；门槛 AM ≥ 1.79e308；任何挑战中进行无限不给 IP。
const ADI_INF_THRESHOLD = new Decimal("1.79e308")

// CC5B 奖励：ID Basecost^0.9（永久；挑战因子先进 Nerf2.2 乘方）
function ADI_cc5IdBase(b) { return ADI_ccDone(5) ? new Decimal(b).pow(0.9) : new Decimal(b) }

// IP（无限点数）
function ADI_infPoints() {
	if (!player.inf || player.inf.points === undefined) return new Decimal(0)
	return new Decimal(player.inf.points)
}

// 本次无限可得 IP（= Nerf1.2 之后的 IP 收益公式）
function ADI_infGain() {
	return ADI_infIPGain()
}

// 无限门槛：当前反物质 ≥ 1.79e308（按钮会自动跟着灰显/点亮）
function ADI_canInf() {
	if (!player.inf || !player.points) return false
	return new Decimal(player.points).gte(ADI_INF_THRESHOLD)
}

// 无限层级整行显示条件：NG1 且当前反物质达到无限门槛；本次 NG 内达成后锁存
function ADI_infRowShown() {
	if (player && player.adiInfRowUnlocked === true) return true
	return ADI_ngMilestone1() && !!player && !!player.points && new Decimal(player.points).gte(ADI_INF_THRESHOLD)
}

// I 级重置内容（无限重置 / C、IC 挑战进出共用；不含 IP 入账与无限次数收益）。
// keepMilestones 只给挑战进出用：里程碑锁存标记已在 player.adiAmFree，保留 a.milestones 避免下 tick 重复弹窗。
function ADI_iResetContent(keepMilestones) {
	if (!player.inf) return

	// 更高层重置：清除 a 层「AM 免费」里程碑的锁存标记（adiIdFree 只在 NG 清）
	player.adiAmFree = false

	ADI_resetInfTimer()   // 先记录本次时长/峰值，再清 a 层
	// 维度次数 / 生产累积 / dsMult / dsCount / Tkspd / DB / 星系 全部回 startData。
	// a 层里程碑：挑战进出(keepMilestones)必保留；否则按保留级别判定——永恒里程碑10达成后 aMilestones 提到 E，I 级重置不再清。
	const aKeep = []
	if (keepMilestones || !ADI_isResetBy("aMilestones", ADI_RESET_LEVELS.i)) aKeep.push("milestones")
	layerDataReset("a", aKeep)
	player.points = new Decimal(0)
	updateBuyableTemp("a")
	// 重置链 I 在最高级：连带清 Ctn 全部（CP+CD+res）；core-ctn.js 在 core-inf.js 之前加载，函数已定义
	if (typeof ADI_resetCtnContent === "function") ADI_resetCtnContent(ADI_RESET_LEVELS.i)   // 重置级别 I=6

	// ID 等级保留（layerDataReset("a") 不动 inf 层）；
	// 数量累积/Infinity Power 保留级别 G(5)：无限重置(I=6)清（生产累积清零→数量回到 effPcs），星系重置(G=5)不清。
	// 用级别框架判定，避免把「清」写死；YG 2026-12-07。
	if (ADI_isResetBy("infPower", ADI_RESET_LEVELS.i)) player.inf.power = new Decimal(0)
	const clearIdAmt = ADI_isResetBy("idAmt", ADI_RESET_LEVELS.i)
	if (clearIdAmt) for (let i = 1; i <= 8; i++) ADI_idSetProdAmt(i, new Decimal(0))

	// 复制品数量/计时保留级别 G(5)，IC8B 后 I(6)：按 ADI_keepLevel("rep") 判定是否清。
	// 升级等级(repBuyables=I)始终保留——无限重置同级不清，只有 E/NG 清。
	if (player.rep && ADI_isResetBy("rep", ADI_RESET_LEVELS.i)) {
		player.rep.points = new Decimal(0)
		player.rep.timer = 0
	}
	if (player.a) { player.a.lastBuy = 0 }   // C3C：下次购买从 0.1% 起算
}

// 引擎原生重置的 onPrestige 钩子：只调 I 级重置内容，IP 入账由引擎 addPoints 负责。
// 注意：不动 activeChallenge（挑战层不重置，进行中的挑战不该被打断）；
//       inf 层自身不在这里复原，否则会抹掉本次要入账的 IP 与已买的 IU / IPB / ID。
function ADI_onInfPrestige(gain) {
	if (!player.inf) return
	player.inf.times = ADI_infTimes().add(ADI_infTimesGain())   // 本次无限获得的次数（C13B 可放大）
	ADI_iResetContent(false)
}

// 兼容入口：sim 里的 ADI_doInfReset() 转发到引擎原生 doReset("inf")，
// 真正流程是 prestige-button → doReset → onPrestige（范围）→ addPoints（IP 入账）。
function ADI_doInfReset() {
	if (!player.inf || typeof doReset !== "function") return false
	doReset("inf")
	return true
}

// 无限维度 ID1–ID8：花 IP 买，价格/效果同 AD 口径（表在下方）。
// 数量口径与 AD / TD 统一：数量 = effPcs + 生产累积（player.inf.idProd1..8）。
// 链式 ID8→…→ID1→Infinity Power；产量 = amt × IDMult（不吃 Tickspeed）。
const ADI_ID_DIMS = [
	{ n: 1, id: 21, MultpP: new Decimal(15), Startcost: new Decimal("2e8"),   Basecost: new Decimal("1e3"),   Basescale: new Decimal(4) },
	{ n: 2, id: 22, MultpP: new Decimal(20), Startcost: new Decimal("1e12"),  Basecost: new Decimal("2e4"),   Basescale: new Decimal(6) },
	{ n: 3, id: 23, MultpP: new Decimal(25), Startcost: new Decimal("1e18"),  Basecost: new Decimal("1e6"),   Basescale: new Decimal(10) },
	{ n: 4, id: 24, MultpP: new Decimal(30), Startcost: new Decimal("1e30"),  Basecost: new Decimal("1e8"),   Basescale: new Decimal(20) },
	{ n: 5, id: 25, MultpP: new Decimal(35), Startcost: new Decimal("1e48"),  Basecost: new Decimal("3e12"),  Basescale: new Decimal(50) },
	{ n: 6, id: 26, MultpP: new Decimal(40), Startcost: new Decimal("1e90"),  Basecost: new Decimal("1e16"),  Basescale: new Decimal(160) },
	{ n: 7, id: 27, MultpP: new Decimal(45), Startcost: new Decimal("1e120"), Basecost: new Decimal("1e24"),  Basescale: new Decimal(700) },
	{ n: 8, id: 28, MultpP: new Decimal(50), Startcost: new Decimal("1e180"), Basecost: new Decimal("1e30"),  Basescale: new Decimal(3600) },
]

function ADI_idCostAt(n) { return ADI_idRawCostAt(n) }

function ADI_idMultBase(n) {
	const dim = ADI_ID_DIMS[n - 1]
	if (!dim) return new Decimal(1)
	const effPcs = ADI_effPcs("inf", dim.id)

	// —— 第一步：加减 ——
	let v = new Decimal(1)

	// —— 第二步：乘除 ——
	let mp = ADI_nerf24IdMultpP(dim.MultpP)
	if (ADI_erHas(1, 24)) mp = mp.times(new Decimal("1e1024").add(ADI_dsMult()).log10().pow(0.25))
	if (ADI_erHas(2, 41)) mp = mp.times(5)   // ER2.4.1（表2第4行第1列）：IDMultpP ×20
	v = v.times(mp.pow(effPcs))
	// ER2.4.1 已改为 IDMultpP ×20（见上方 multpP 底数）
	// ER1.24 已改为 ID MultpP ×(lg(1e1024+DSMult))^0.25（见上方 multpP 底数）
	if (ADI_erHas(1, 64)) v = v.times(ADI_repBonusAmt().pow(0.006))   // ER6.4（Rep→Inf）：复制品提供的ID倍率 ×Rep^0.06

	return v
}

// 逐维公开名：一行转发
function ADI_ID1cost() { return ADI_idCostAt(1) }
function ADI_ID2cost() { return ADI_idCostAt(2) }
function ADI_ID3cost() { return ADI_idCostAt(3) }
function ADI_ID4cost() { return ADI_idCostAt(4) }
function ADI_ID5cost() { return ADI_idCostAt(5) }
function ADI_ID6cost() { return ADI_idCostAt(6) }
function ADI_ID7cost() { return ADI_idCostAt(7) }
function ADI_ID8cost() { return ADI_idCostAt(8) }

function ADI_ID1mult() { return ADI_idMultBase(1) }
function ADI_ID2mult() { return ADI_idMultBase(2) }
function ADI_ID3mult() { return ADI_idMultBase(3) }
function ADI_ID4mult() { return ADI_idMultBase(4) }
function ADI_ID5mult() { return ADI_idMultBase(5) }
function ADI_ID6mult() { return ADI_idMultBase(6) }
function ADI_ID7mult() { return ADI_idMultBase(7) }
function ADI_ID8mult() { return ADI_idMultBase(8) }

// 无限维度倍率分发：1..8 → 各自的 IDMult，再乘复制品倍率 / PU0.1 / CU3.2 / EU1.1 / IC1B
function ADI_idMult(i) {
	if (ADI_ec(9) && i >= 6) return new Decimal(0)
	if (!ADI_ID_DIMS[i - 1]) return new Decimal(1)
	let v = ADI_idMultBase(i)
	v = ADI_ic(6) ? v.div(ADI_repMult()) : v.times(ADI_repMult())
	v = v.times(ADI_pu11IdMult(i))
	v = v.times(ADI_cu32IdMult())
	v = v.times(ADI_euEffect(11))
	if (ADI_autoOwned(101) && ADI_autoActive(100 + i)) {
		const tsLog = ADI_tsMult().log10()
		if (tsLog.gt(0)) v = v.times(tsLog.pow(1.5))   // IC1B：×(lg TsMult)^1.5；lg=0 时跳过避免归零
	}
	v = v.times(ADI_ec11MultReward("inf", 20 + i))   // EC11B：在整体指数之前生效
	if (ADI_ec(5)) v = v.pow(0.01)
	v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：与 Nerf2.3 同指数，在整体指数/膨胀前
	return ADI_ec11DimOut("inf", 20 + i, v)
}

function ADI_idCost(i) { return ADI_idRawCostAt(i) }

function ADI_idRawCostAt(i, q) {
	const dim = ADI_ID_DIMS[i - 1]
	if (!dim) return new Decimal(Infinity)
	const costPcs = ADI_costPcs("inf", dim.id, q)
	return ADI_dimStdCost(ADI_nerf22Start(dim.Startcost), ADI_nerf22Base(ADI_cc5IdBase(dim.Basecost)), dim.Basescale, costPcs)
}

// 无限维度生产累积（与 player.a.prodN / player.e.tdProdN 同口径），存 player.inf.idProd1..8。
function ADI_idProdAmt(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	const v = player.inf && player.inf["idProd" + i]
	return v === undefined ? new Decimal(0) : new Decimal(v)
}
function ADI_idSetProdAmt(i, v) {
	if (!player.inf || i < 1 || i > 8) return
	player.inf["idProd" + i] = new Decimal(v)
}
function ADI_idAddProdAmt(i, x) {
	if (!player.inf || i < 1 || i > 8) return
	player.inf["idProd" + i] = ADI_idProdAmt(i).add(x)
}

// 无限维度数量（amt）= 有效购买数 + 生产累积，与 AD / TD 完全同口径。
function ADI_idAmt(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	return ADI_effPcs("inf", 20 + i).add(ADI_idProdAmt(i))
}

// 单维产量（每秒）= 数量(amt) × IDMult
function ADI_idProd(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	return ADI_idAmt(i).times(ADI_idMult(i))
}

// Infinity Power（ID 链的产物）
function ADI_infPower() {
	if (!player.inf || player.inf.power === undefined) return new Decimal(0)
	return new Decimal(player.inf.power)
}

// powerMult = max(1, Infinity Power)^3.2（IC8C 指数 ÷5 → 0.64；IC7C 指数 ×0；IC7B 指数 +0.8）
// 无限力量的「指数」（3.2 起，受 IC7B / ER4.4 / IC8C / IC7C 影响）；效果 = max(1, PWR)^该指数
function ADI_powerExp() {
	let exp = new Decimal(3.2)
	// —— 第一步：加减 ——
	if (ADI_icDone(7)) exp = exp.add(0.8)   // IC7B：指数 +0.8
	if (ADI_erHas(1, 44)) exp = exp.add(new Decimal(0.2).times(ADI_powerTbPcs().pow(0.25)))   // ER4.4（TB→Inf）：指数 +0.2×TB^0.25
	// —— 第二步：乘除 ——
	if (ADI_ic(8)) exp = exp.div(5)   // IC8C：指数 ÷5（3.2→0.64）
	if (ADI_ic(7)) exp = exp.times(0)  // IC7C：指数 ×0（无限力量效果归 1）
	return exp
}
function ADI_powerMult() {
	return new Decimal(1).max(ADI_infPower()).pow(ADI_powerExp())
}

// 链式生产：ID8→ID7→…→ID1→Infinity Power。
// 与 AM / TD 共用 ADI_chainSettle：同一 tick 先收集全部增量再统一写回，禁止同 tick 连锁。
function ADI_idProduce(diff) {
	ADI_chainSettle(
		diff,
		8,
		(i) => ADI_idProd(i),
		(i) => i === 1 ? 0 : i - 1,
		ADI_idAddProdAmt,
		(gain) => { player.inf.power = ADI_infPower().add(gain) }
	)
}

// IP 超过无限里程碑门槛后，买 ID 不再消耗 IP（严格大于，等于门槛仍照常扣费）。
// 纯读：标记未锁存时按当前 IP 判定；锁存写入在 ADI_checkLatchMilestones()（每 tick 一次）。
const ADI_ID_FREE_THRESHOLD = new Decimal("1e1000")
function ADI_idFreeBuy() {
	if (player.adiIdFree === true) return true
	return ADI_infPoints().gt(ADI_ID_FREE_THRESHOLD)
}
function ADI_canBuyId(i) {
	// 免费只免扣费，不免门槛：价格高于当前 IP 仍不可买（与 AD 免费口径一致）
	return ADI_infPoints().gte(ADI_idCost(i))
}

// 单次购买（不刷 tmp）：供「买满」与自动化批量调用，本 tick 末尾统一刷一次 inf 层
function ADI_buyIdOnce(i) {
	if (i < 1 || i > 8) return false
	if (!player.inf || !player.inf.points) return false
	const free = ADI_idFreeBuy()
	const cost = ADI_idCost(i)
	// 免费=不扣费，但仍需买得起：IP ≥ 价格。否则按钮灰、买满停。
	if (player.inf.points.lt(cost)) return false
	const id = 20 + i
	if (!free) player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("inf", id, ADI_pcs("inf", id).add(1))
	return true
}

// 买一个 ID：花 IP → 购买次数 +1；数量由 effPcs 自动增加，不再单独写数量字段。
function ADI_buyId(i) {
	if (!ADI_buyIdOnce(i)) return false
	updateBuyableTemp("inf")
	return true
}

// 买满单维 ID：refresh=false 供自动化批量调用（以前是 while(ADI_buyId) 每买一次刷一次全层 tmp）
// IP 免费时二分跳级一次写入（不扣 IP，但仍要买得起）；数量随 effPcs 自动同步。
function ADI_buyMaxId(i, refresh = true) {
	if (!ADI_canBuyId(i)) return false
	const id = 20 + i
	return ADI_bulkBuy(
		"inf", id, ADI_pcs("inf", id), ADI_infPoints(), (n) => ADI_idRawCostAt(i, n),
		(spent) => { player.inf.points = ADI_infPoints().sub(spent) },
		ADI_idFreeBuy(), refresh
	)
}

// 供 row2.js 生成 ID1–ID8 的 8 个 buyable（id 21–28）：按钮逻辑写一次，文案与以前逐字相同。
// 以前这 8 个 buyable 在 row2 里手写 107 行，改一条显示要复制 8 遍。
function ADI_idBuyables() {
	const out = {}
	for (let i = 1; i <= 8; i++) {
		const id = 20 + i
		out[id] = ADI_dimBuyableDef({
			title: "无限维度 " + i,
			cost: () => ADI_idCost(i),
			canAfford: () => ADI_canBuyId(i),
			buy: () => ADI_buyId(i),
			buyMax: () => ADI_buyMaxId(i),
			amount: () => ADI_idAmt(i),
			mult: () => ADI_idMult(i),
			prod: () => ADI_idProd(i),
			priceUnit: " IP",
		})
	}
	return out
}

// ---- IPB1.1–1.4：花 IP 的 buyable（id 11–14）----
// 四条的差别只有「效果 / 价格 / 显示文案 / 是否 NG2 解锁」，所以统一成一张表：
// 数值改这里；界面由 row2.js 调的 ADI_ipbBuyables() 生成，不用再手抄四份 buyable。
const ADI_IPB_DEFS = [
	{
		id: 11, title: "IPB1.1",
		// 效果 = 1 + 0.1 × effPcs（DBMult 底数的倍率）
		effect: function () {
			const pcs = ADI_effPcs("inf", 11)
			return new Decimal(1).add(new Decimal(0.1).times(pcs))
		},
		// 价格 = 6^(costPcs^1.5)；rawPcs 供免费二分买满传入指定购买数
		cost: function (rawPcs) {
			const pcs = ADI_costPcs("inf", 11, rawPcs)
			return new Decimal(5).pow(pcs).times(new Decimal(32).pow(pcs.div(ADI_costScaleDiv()).pow(1.5)))
		},
		display: function () {
			return "根据有效购买数增加 DB 倍率底数" +
				"\n当前：×" + format(ADI_ipbEffect(1))
		},
	},
	{
		id: 12, title: "IPB1.2",
		// 效果 = 1 + 0.06 × effPcs（ADMult 底数的倍率）
		effect: function () {
			const pcs = ADI_effPcs("inf", 12)
			return new Decimal(1).add(new Decimal(0.06).times(pcs))
		},
		// 价格 = 75^costPcs × 1e5^((costPcs/7)^2)
		cost: function (rawPcs) {
			const pcs = ADI_costPcs("inf", 12, rawPcs)
			return new Decimal(75).pow(pcs).times(new Decimal("1e5").pow(pcs.div(ADI_costScaleDiv()).pow(2)))
		},
		display: function () {
			return "根据有效购买数增加所有 AD 倍率底数" +
				"\n当前：×" + format(ADI_ipbEffect(2))
		},
	},
	{
		id: 13, title: "IPB1.3",
		// 效果 = (2 + EPB1.2 加值)^effPcs（乘在 IP gain 上）
		effect: function () {
			const pcs = ADI_effPcs("inf", 13)
			return new Decimal(1).times(new Decimal(2).add(ADI_ebEffect(32)).pow(pcs))
		},
		// 价格 = 16^costPcs × 70^((costPcs/s)^1.5)
		cost: function (rawPcs) {
			const pcs = ADI_costPcs("inf", 13, rawPcs)
			return new Decimal(16).pow(pcs).times(new Decimal(70).pow(pcs.div(ADI_costScaleDiv()).pow(1.5)))
		},
		display: function () {
			return "根据有效购买数和 EPB1.2 增加 IP 获取" +
				"\n当前：×" + format(ADI_ipbEffect(3))
		},
	},
	{
		id: 14, title: "IPB1.4",
		unlocked: function () { return ADI_ngMilestone2() },
		// 效果 = (log10(100+Inf Power))^(0.5×effPcs)（乘在 IP gain 上）
		effect: function () {
			if (!ADI_ngMilestone2()) return new Decimal(1)   // NG2 解锁前不生效
			const pcs = ADI_effPcs("inf", 14)
			if (pcs.lte(0)) return new Decimal(1)            // 未购买时不生效
			return new Decimal(100).add(ADI_infPower()).log10().pow(pcs.times(0.5))
		},
		// 价格 = 1e110 × (1e8)^costPcs × 8000^((costPcs/7)^1.5)
		cost: function (rawPcs) {
			const pcs = ADI_costPcs("inf", 14, rawPcs)
			return new Decimal("1e110")
				.times(new Decimal("1e8").pow(pcs))
				.times(new Decimal(8000).pow(pcs.div(ADI_costScaleDiv()).pow(1.5)))
		},
		display: function () {
			return "根据有效购买数和 Infinity Power 增加 IP 获取" +
				"\n当前：×" + format(ADI_ipbEffect(4))
		},
	},
]

function ADI_ipbDef(n) { return ADI_IPB_DEFS[n - 1] }
// 对外统一入口：n = 1..4（原来的 ADI_ipb11Effect 这类具名函数已并入表）
function ADI_ipbEffect(n) { const d = ADI_ipbDef(n); return d ? d.effect() : new Decimal(1) }
function ADI_ipbCost(n) { const d = ADI_ipbDef(n); return d ? d.cost() : new Decimal(Infinity) }

// 供 row2.js 生成 4 个 buyable：文案在表里，按钮逻辑在这里写一次
function ADI_ipbBuyables() {
	const out = {}
	for (let n = 1; n <= ADI_IPB_DEFS.length; n++) {
		const d = ADI_IPB_DEFS[n - 1]
		const b = {
			title: d.title,
			cost: function () { return d.cost() },
			canAfford: function () { return ADI_infPoints().gte(d.cost()) },
			buy: function () { ADI_buyIpb(n) },
			buyMax: function () { ADI_buyMaxIpb(n) },
			display: function () { return d.display() + "\n价格 " + format(d.cost()) + " IP" },
		}
		if (d.unlocked) b.unlocked = function () { return d.unlocked() }
		out[d.id] = b
	}
	return out
}

// 单次购买 IPB（不刷 tmp；effPcs = costPcs = pcs，无需额外字段）
function ADI_buyIpbOnce(n) {
	const d = ADI_ipbDef(n)
	if (!d) return false
	if (!player.inf || !player.inf.points) return false
	const cost = d.cost()
	// 无限里程碑2（IP>1e1000，ID 免费）扩展到全部 IPB：只免花费不免门槛
	const free = ADI_idFreeBuy()
	if (player.inf.points.lt(cost)) return false
	if (!free) player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("inf", d.id, ADI_pcs("inf", d.id).add(1))
	return true
}

// 买一个 IPB：花 IP → 价格次数 +1
function ADI_buyIpb(n) {
	if (!ADI_buyIpbOnce(n)) return false
	updateBuyableTemp("inf")
	return true
}

// 买满单个 IPB：refresh=false 供自动化批量调用，本 tick 末尾统一刷一次 inf 层
// IP 免费时二分跳级一次写入（不扣 IP，但仍要买得起）。
function ADI_buyMaxIpb(n, refresh = true) {
	const d = ADI_ipbDef(n)
	if (!d || ADI_infPoints().lt(d.cost())) return false
	return ADI_bulkBuy(
		"inf", d.id, ADI_pcs("inf", d.id), ADI_infPoints(), (q) => d.cost(q),
		(spent) => { player.inf.points = ADI_infPoints().sub(spent) },
		ADI_idFreeBuy(), refresh
	)
}
// IU1.1–3.4：原生 upgrades（player.inf.upgrades）；未购买返回中性值（乘 1 / 加 0）。

const ADI_IU11_PRICE = new Decimal(10)
const ADI_IU12_PRICE = new Decimal(325)
const ADI_IU13_PRICE = new Decimal(114514)
const ADI_IU14_PRICE = new Decimal(123)
const ADI_IU21_PRICE = new Decimal(1919810)
const ADI_IU22_PRICE = new Decimal(2880)
const ADI_IU23_PRICE = new Decimal(7.7e7)
const ADI_IU24_PRICE = new Decimal("1e69")
const ADI_IU31_PRICE = new Decimal("1e240")
const ADI_IU32_PRICE = new Decimal("1e202")
const ADI_IU33_PRICE = new Decimal("1e10")
const ADI_IU34_PRICE = new Decimal("1e170")

const ADI_IU11_ID = 11
const ADI_IU12_ID = 12
const ADI_IU13_ID = 13
const ADI_IU14_ID = 14
const ADI_IU21_ID = 21
const ADI_IU22_ID = 22
const ADI_IU23_ID = 23
const ADI_IU24_ID = 24
const ADI_IU31_ID = 31
const ADI_IU32_ID = 32
const ADI_IU33_ID = 33
const ADI_IU34_ID = 34

// 无限次数（player.inf.times，每次无限重置 +1；IU3.3 还会自动加）
function ADI_infTimes() {
	if (!player.inf || player.inf.times === undefined) return new Decimal(0)
	return new Decimal(player.inf.times)
}

// 无限次数在「效果公式」里的取值（YG 2026-12-08）：ER2.1.1 不再改这里，改为放大每次获得的无限次数（见 ADI_infTimesGain）。
// 产量/存档/显示与效果公式现在都走 ADI_infTimes()（原始次数）。
function ADI_infTimesEff() {
	const t = ADI_infTimes()
	// 用连乘而非 pow(3)：Decimal.pow 对整数幂会带浮点误差（2^3 → 7.999999999999999）
	return t
}

// 本次无限可获得的无限次数：C13B 完成后 = max(1, 本次无限最高 DB^0.75)，否则 1（IU3.3 的输入）
function ADI_infTimesGain() {
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(1)

	// —— 第二步：乘除 ——
	v = v.times(base)
	if (ADI_chDone(13)) {
		const peak = (player.a && player.a.peakDimBoost) || new Decimal(0)
		v = peak.pow(0.75).max(1)
	}
	if (ADI_erHas(2, 11)) v = v.times(ADI_gPcs())   // ER2.11（直接→直接）：无限次数获取 ×星系数量

	return v
}

// C13B 的被动 IP 属于自动化（开关开启即生效，跨 NG 保留）
// 每秒 IP = 可获得IP × 0.01 / log10(1e10 + 可获得IP)；系数与 CC4B 被动 CP 共用 ADI_passiveRate。
// 本函数返回「系数」，由引擎 passiveGeneration 按 resetGain(=ADI_infGain()) × 系数 × diff 入账。
function ADI_ch13PassiveIPRate() {
	if (!ADI_infRowShown()) return new Decimal(0)
	if (!ADI_autoActive(13)) return new Decimal(0)
	return ADI_passiveRate(ADI_infGain())
}

// 已完成的挑战数（IU2.2 的输入）= 普通挑战完成数 + 2 × 无限挑战完成数。
// 挑战全部单次完成（全仓没有 completionLimit），所以「完成数」= 「完成了几个」：
//   normalDone 已含 普通 13 + CC 5；每个 IC 再额外算 2 个（YG 2026-11-29）。
function ADI_completedChallenges() {
	return ADI_normalDone() + 2 * ADI_icDoneCount()
}

// IU1.1 效果（乘进 ADMult）= (log10(10 + 4 × 游玩分钟数))^3
function ADI_iu11Effect() {
	if (!ADI_iuOn(ADI_IU11_ID)) return new Decimal(1)
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const minutes = new Decimal(player.timePlayed || 0).div(60)
	const base = new Decimal(10).add(minutes.times(4))
	// —— 第二步：乘除 ——
	v = v.times(base.log10().pow(3))
	return v
}

// IU1.4（价格 123 IP）：让 IU1.1 的倍率也乘进 CD 倍率与 CP gain；未购买返回中性 1。
function ADI_iu14Effect() {
	return ADI_iuOn(ADI_IU14_ID) ? ADI_iu11Effect() : new Decimal(1)
}

// IU1.2 效果（乘进 AD 价格）= 1 / IP^1.5；IP=0 时按中性 1 处理
function ADI_iu12Effect() {
	if (!ADI_iuOn(ADI_IU12_ID)) return new Decimal(1)
	const ip = ADI_infPoints().max(1)
	return new Decimal(1).div(ip.pow(1.5))
}

// IU1.3 加成（加到 TB 第一效果系数）= +2
function ADI_iu13TBExtra() {
	return ADI_iuOn(ADI_IU13_ID) ? new Decimal(2) : new Decimal(0)
}

// IU2.1 效果（加到 AD 的 effPcs）= 1.5 × (log10(1 + 无限次数))^1.5
// ER2.1.1（表2 直接→直接）：无限次数在所有效果公式中按 ^3 计
function ADI_iu21Effect() {
	if (!ADI_iuOn(ADI_IU21_ID)) return new Decimal(0)
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const itBase = ADI_infTimesEff()   // ER2.1.1：无限次数按 ^3 计
	const base = new Decimal(1).add(itBase)
	// —— 第二步：乘除 ——
	v = v.times(base.log10().pow(1.5)).times(1.5)
	return v
}

// IU2.2 效果（乘进 Tkspd）= 2^(已完成挑战数)
function ADI_iu22Effect() {
	if (!ADI_iuOn(ADI_IU22_ID)) return new Decimal(1)
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	// —— 第二步：乘除 ——
	v = v.times(new Decimal(2).pow(ADI_completedChallenges()))
	return v
}

// IU2.3 效果（乘进 ADMult）= IP^0.15 × (log10(100 + IP))^2
// IP=0 时 0^0.15=0 会把所有 AD / A0D 倍率乘成 0（永恒/无限重置后 IP 归零即死锁），
// 故按「乘数中性值」口径取 1：有 IP 才按公式加成。
function ADI_iu23Effect() {
	if (!ADI_iuOn(ADI_IU23_ID)) return new Decimal(1)
	const ip = ADI_infPoints()
	if (ip.lte(0)) return new Decimal(1)
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(100).add(ip)
	// —— 第二步：乘除 ——
	v = v.times(ip.pow(new Decimal(0.15)).times(base.log10().pow(2)))
	return v
}

// IU2.4 效果（乘进 CD 倍率）= (log10(IP))^3；IP=0 时按中性 1 处理
function ADI_iu24Effect() {
	if (!ADI_iuOn(ADI_IU24_ID)) return new Decimal(1)
	const ip = ADI_infPoints()
	if (ip.lte(1)) return new Decimal(1)   // IP≤1 时 log10≤0，按中性 1 处理
	return ip.log10().pow(3)
}

// IU3.1 效果：Tickspeed升级效果 ×(1 + 0.015×星系有效数量)（未买则 ×1）
function ADI_iu31Effect() {
	if (!ADI_iuOn(ADI_IU31_ID)) return new Decimal(1)
	return new Decimal(1).add(ADI_effPcs("a", 33).times(0.015))
}

// IU3.2 效果（加进 DB / TB / G 的有效购买数）= 2 × (log10(10 + IP))^0.25
function ADI_iu32Effect() {
	if (!ADI_iuOn(ADI_IU32_ID)) return new Decimal(0)
	const ip = ADI_infPoints()
	// —— 第一步：加减 ——
	const base = new Decimal(10).add(ip)
	return base.log10().pow(new Decimal(0.25)).times(2)
}

// IU3.3 每秒自动获得的无限次数 = 本次无限可获得的无限次数（ADI_infTimesGain，含 C13B 的 DB 峰值^0.75）× 10%
function ADI_iu33Effect() {
	if (!ADI_iuOn(ADI_IU33_ID)) return new Decimal(0)
	return ADI_infTimesGain().times(new Decimal(0.1))
}

// IU3.4 效果：CPB4.1 指数系数 +0.1（未买则 +0）；另使 CPB4.1 的 costPcs ×0.9（见 core.js COST_MULS）
function ADI_iu34Effect() {
	return ADI_iuOn(ADI_IU34_ID) ? new Decimal(0.1) : new Decimal(0)
}

// —— IP gain（无限重置可得 IP = 10^(log10(AM)÷(300+coef×NG²)) × IPB1.3 × IPB1.4 × CPB5.1 × EU1.1 × ER）——
const ADI_INF_IPGainBase = new Decimal(300)
const ADI_INF_IPGainNGCoef = new Decimal(20)

function ADI_infIPGain() {
	const am = (player && player.points) ? player.points : new Decimal(0)
	if (am.lte(0) || ADI_inAnyChallenge()) return new Decimal(0)
	const ngCoef = ADI_erHas(1, 14) ? ADI_INF_IPGainNGCoef.sub(8) : ADI_INF_IPGainNGCoef
	const divisor = ADI_INF_IPGainBase.add(ngCoef.times(ADI_ngPoints().pow(2)))
	const exp = am.log10().div(divisor)
	let v = new Decimal(10).pow(exp).times(ADI_ipbEffect(3)).times(ADI_ipbEffect(4))
		.times(ADI_cb51IpGainMult()).times(ADI_euEffect(11))
	if (ADI_erHas(1, 34)) v = v.times(new Decimal(6).pow(ADI_effPcs("a", 32)))
	v = v.times(ADI_dltU22Mult())   // DltU2.2：乘除项在膨胀前，×dt^50（Dlt 内 dt^150）
	v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：IPgain 与 Nerf2.3 同指数，在膨胀前
	return ADI_dltExp(v)            // Dlt：膨胀指数最后生效
}

// —— IU1.1–3.4 升级定义表（供 row2.js 构造 inf.upgrades）——
const ADI_IU_DEFS = [
	{ id: 11, title: "IU1.1 游玩加成",       cost: ADI_IU11_PRICE, desc: () => "根据游玩时间增加所有反物质维度倍率<br><i>当前：×" + format(ADI_iu11Effect()) + "</i>" },
	{ id: 12, title: "IU1.2 无限减速",       cost: ADI_IU12_PRICE, desc: () => "根据 IP 减少 AD 价格<br><i>当前：÷" + format(new Decimal(1).div(ADI_iu12Effect())) + "</i>" },
	{ id: 13, title: "IU1.3 TB 强化",        cost: ADI_IU13_PRICE, desc: () => "TB 第一效果系数 +2" },
	{ id: 14, title: "IU1.4 连续生效",       cost: ADI_IU14_PRICE, desc: () => "根据 IU1.1 的加成增加 CD 倍率与 CP 获取<br><i>当前：×" + format(ADI_iu14Effect()) + "</i>", unlocked: () => ADI_ngMilestone2() },
	{ id: 21, title: "IU2.1 效果加成",       cost: ADI_IU21_PRICE, desc: () => "根据无限次数增加所有反物质维度的有效购买数<br><i>当前：+" + format(ADI_iu21Effect()) + "</i>" },
	{ id: 22, title: "IU2.2 挑战加成",       cost: ADI_IU22_PRICE, desc: () => "根据已完成挑战数增加 Tickspeed 倍率<br><i>当前：×" + format(ADI_iu22Effect()) + "</i>" },
	{ id: 23, title: "IU2.3 IP 加成",        cost: ADI_IU23_PRICE, desc: () => "根据 IP 增加所有反物质维度倍率<br><i>当前：×" + format(ADI_iu23Effect()) + "</i>" },
	{ id: 24, title: "IU2.4 CD 加成",        cost: ADI_IU24_PRICE, desc: () => "根据 IP 增加 CD 倍率<br><i>当前：×" + format(ADI_iu24Effect()) + "</i>", unlocked: () => ADI_ngMilestone2() },
	{ id: 31, title: "IU3.1 Tickspeed升级效果强化", cost: ADI_IU31_PRICE, desc: () => "根据星系有效数量增加 Tickspeed升级效果<br><i>当前：×" + format(ADI_iu31Effect()) + "</i>" },
	{ id: 32, title: "IU3.2 有效数量强化",   cost: ADI_IU32_PRICE, desc: () => "根据 IP 增加 DB、TB、星系的有效购买数<br><i>当前：+" + format(ADI_iu32Effect()) + "</i>" },
	{ id: 33, title: "IU3.3 自动无限次数",   cost: ADI_IU33_PRICE, desc: () => "根据本次无限可获得的无限次数增加无限次数<br><i>当前：+" + format(ADI_iu33Effect()) + "/s</i>" },
	{ id: 34, title: "IU3.4 CPB4.1 强化",     cost: ADI_IU34_PRICE, desc: () => "CPB4.1 指数系数 +0.1；costPcs ×0.9", unlocked: () => ADI_ngMilestone2() },
]

function ADI_iuUpgrades() {
	const out = {}
	for (const d of ADI_IU_DEFS) {
		out[d.id] = {
			title: d.title,
			description: d.desc,
			cost: d.cost,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		}
		if (d.unlocked) out[d.id].unlocked = d.unlocked
	}
	return out
}
